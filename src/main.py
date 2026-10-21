import bisect
import csv
import io
import os
import sqlite3
import threading
import time
from collections import defaultdict

import requests
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware

DATA_URL = "https://storage.googleapis.com/name-popularity/data.csv"
DB_PATH = os.environ.get("NAMES_DB_PATH", "/app/names.db")
ETAG_CHECK_INTERVAL_SECONDS = 3600

_db_lock = threading.Lock()
_last_etag_check = 0.0
_sorted_totals: list[tuple[str, str, int]] = []
_sorted_keys: list[str] = []

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_remote_etag() -> str:
    try:
        resp = requests.head(DATA_URL, timeout=5)
        if resp.ok:
            return (resp.headers.get("ETag") or resp.headers.get("Last-Modified") or "").strip()
    except requests.RequestException:
        pass
    return ""


def _get_stored_etag(db_path: str) -> str:
    if not os.path.exists(db_path):
        return ""
    try:
        conn = sqlite3.connect(db_path)
        cur = conn.cursor()
        row = cur.execute("SELECT value FROM meta WHERE key = 'etag'").fetchone()
        conn.close()
        return row[0] if row else ""
    except sqlite3.Error:
        return ""


def _load_suggest_index(db_path: str):
    global _sorted_totals, _sorted_keys
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    cur = conn.cursor()
    rows = cur.execute(
        "SELECT name_lower, name, total FROM name_totals ORDER BY name_lower ASC"
    ).fetchall()
    conn.close()
    _sorted_totals = [(r[0], r[1], int(r[2])) for r in rows]
    _sorted_keys = [r[0] for r in _sorted_totals]


def build_db(db_path: str = DB_PATH):
    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    tmp_path = f"{db_path}.tmp"
    if os.path.exists(tmp_path):
        os.remove(tmp_path)

    resp = requests.get(DATA_URL, timeout=60)
    resp.raise_for_status()
    etag = (resp.headers.get("ETag") or resp.headers.get("Last-Modified") or "").strip()

    conn = sqlite3.connect(tmp_path)
    cur = conn.cursor()
    cur.execute("CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT)")
    cur.execute("INSERT INTO meta VALUES ('etag', ?)", (etag,))
    cur.execute("CREATE TABLE names (name TEXT, gender TEXT, birthcount INTEGER, year INTEGER)")

    reader = csv.reader(io.StringIO(resp.text))
    next(reader, None)
    cur.executemany(
        "INSERT INTO names VALUES (?, ?, ?, ?)",
        (
            (r[0].strip(), r[1].strip(), int(r[2]), int(r[3]))
            for r in reader
            if len(r) >= 4 and r[2].strip().isdigit() and r[3].strip().isdigit()
        ),
    )
    cur.execute("CREATE INDEX idx_name ON names(name)")
    cur.execute(
        "CREATE TABLE name_totals ("
        "name TEXT PRIMARY KEY, name_lower TEXT, total INTEGER)"
    )
    cur.execute(
        "INSERT INTO name_totals "
        "SELECT name, LOWER(name), SUM(birthcount) FROM names GROUP BY name"
    )
    cur.execute("CREATE INDEX idx_name_lower ON name_totals(name_lower)")
    conn.commit()
    conn.close()

    os.replace(tmp_path, db_path)
    _load_suggest_index(db_path)


def ensure_db(force: bool = False):
    global _last_etag_check
    now = time.monotonic()

    if force or not os.path.exists(DB_PATH):
        with _db_lock:
            if force or not os.path.exists(DB_PATH):
                build_db(DB_PATH)
                _last_etag_check = now
        return

    if not _sorted_keys:
        with _db_lock:
            if not _sorted_keys:
                try:
                    _load_suggest_index(DB_PATH)
                except sqlite3.Error:
                    build_db(DB_PATH)
                _last_etag_check = now

    if (now - _last_etag_check) >= ETAG_CHECK_INTERVAL_SECONDS:
        _last_etag_check = now
        remote_etag = _get_remote_etag()
        stored_etag = _get_stored_etag(DB_PATH)
        if remote_etag and stored_etag and remote_etag != stored_etag:
            with _db_lock:
                build_db(DB_PATH)


def suggest_names(query: str, limit: int = 8):
    ensure_db()
    q = (query or "").strip().lower()
    if not q or not _sorted_keys:
        return []

    lo = bisect.bisect_left(_sorted_keys, q)
    hi_prefix = q[:-1] + chr(ord(q[-1]) + 1)
    hi = bisect.bisect_left(_sorted_keys, hi_prefix, lo)

    matches = _sorted_totals[lo:hi]
    matches.sort(key=lambda item: (len(q) >= 3 and item[0] == q, item[2]), reverse=True)
    return [{"name": item[1], "total": item[2]} for item in matches[:limit]]


def get_name_info(input_name: str):
    ensure_db()
    conn = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    cur = conn.cursor()
    rows = cur.execute(
        "SELECT gender, birthcount, year FROM names WHERE name = ? ORDER BY year",
        (input_name,),
    ).fetchall()
    conn.close()

    if not rows:
        return None

    name_sum = 0
    year_totals = defaultdict(int)
    male_year = []
    male_count = []
    female_year = []
    female_count = []

    for gender, count, year in rows:
        name_sum += count
        year_totals[year] += count
        if gender == "M":
            male_year.append(year)
            male_count.append(count)
        elif gender == "F":
            female_year.append(year)
            female_count.append(count)

    top_year = max(year_totals.keys(), key=lambda y: (year_totals[y], y))

    return {
        "input_name": input_name,
        "name_sum": name_sum,
        "formatted_name_sum": f"{name_sum:,}",
        "top_year": int(top_year),
        "male_year": male_year,
        "male_count": male_count,
        "female_year": female_year,
        "female_count": female_count,
    }


@app.get("/suggest")
async def get_suggestions(
    q: str = Query("", max_length=50),
    limit: int = Query(8, ge=1, le=25),
):
    return {"suggestions": suggest_names(q, limit)}


@app.post("/")
async def get_name_popularity(request: Request):
    try:
        request_json = await request.json()
    except Exception:
        request_json = {}

    raw_name = request_json.get("name", "Kristopher") if isinstance(request_json, dict) else "Kristopher"
    input_name = str(raw_name).strip().title() or "Kristopher"

    result = get_name_info(input_name)
    if result is None:
        raise HTTPException(status_code=404, detail=f"No data found for {input_name}")

    return result
