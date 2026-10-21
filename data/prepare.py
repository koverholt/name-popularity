"""
Prepare SSA baby names data, upload to Google Cloud Storage, and trigger Cloud Build.

Usage (from your local machine):
  python data/prepare.py

If data/names.zip is not already present, the script downloads it from
https://www.ssa.gov/oact/babynames/names.zip, extracts all yobYYYY.txt files,
builds data/output.csv, uploads it to gs://name-popularity/data.csv, cleans up
the extracted working files, and triggers the Cloud Build pipeline in us-central1
to bake the updated SQLite index into the production Cloud Run container image.
"""

import csv
import os
import subprocess
import urllib.request
import zipfile
from glob import glob

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ZIP_FILE = os.path.join(SCRIPT_DIR, "names.zip")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "output.csv")
SSA_URL = "https://www.ssa.gov/oact/babynames/names.zip"
GCS_BUCKET = "gs://name-popularity/data.csv"
GCP_PROJECT = "koverholt-apps-304316"


def ensure_zip():
    if os.path.isfile(ZIP_FILE):
        print(f"Using existing {ZIP_FILE}")
        return
    print(f"Downloading {SSA_URL} to {ZIP_FILE}...")
    req = urllib.request.Request(
        SSA_URL,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Referer": "https://www.ssa.gov/oact/babynames/limits.html",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp, open(ZIP_FILE, "wb") as out:
            out.write(resp.read())
    except Exception as exc:
        print(f"Automatic download failed ({exc}).")
        print(f"Please download {SSA_URL} in your browser and save it to {ZIP_FILE}")
        raise SystemExit(1)


def main():
    ensure_zip()

    print(f"Extracting {ZIP_FILE}...")
    with zipfile.ZipFile(ZIP_FILE, "r") as zip_ref:
        zip_ref.extractall(SCRIPT_DIR)

    year_files = sorted(glob(os.path.join(SCRIPT_DIR, "yob*.txt")))
    print(f"Processing {len(year_files)} year files...")

    total_rows = 0
    unique_names = set()
    years = []

    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as out_f:
        writer = csv.writer(out_f)
        writer.writerow(["name", "gender", "birthcount", "year"])

        for path in year_files:
            year = int(os.path.basename(path)[3:7])
            years.append(year)
            with open(path, "r", encoding="utf-8") as in_f:
                reader = csv.reader(in_f)
                for row in reader:
                    if len(row) >= 3:
                        writer.writerow([row[0], row[1], row[2], year])
                        unique_names.add(row[0])
                        total_rows += 1

    print(f"Total rows: {total_rows:,}")
    if years:
        print(f"Year range: {min(years)} - {max(years)}")
    print(f"Unique names: {len(unique_names):,}")
    print(f"Saved to {OUTPUT_FILE}")

    print(f"Uploading to {GCS_BUCKET}...")
    subprocess.run(
        ["gcloud", "storage", "cp", OUTPUT_FILE, GCS_BUCKET, f"--project={GCP_PROJECT}"],
        check=True,
    )

    for path in glob(os.path.join(SCRIPT_DIR, "yob*.txt")):
        os.remove(path)
    pdf_path = os.path.join(SCRIPT_DIR, "NationalReadMe.pdf")
    if os.path.exists(pdf_path):
        os.remove(pdf_path)

    print("Triggering Cloud Build (name-popularity in us-central1) to bake new SQLite index...")
    subprocess.run(
        [
            "gcloud",
            "builds",
            "triggers",
            "run",
            "name-popularity",
            "--region=us-central1",
            "--branch=main",
            f"--project={GCP_PROJECT}",
        ],
        check=True,
    )
    print("Done! Cloud Build is now building and deploying the updated container image.")


if __name__ == "__main__":
    main()
