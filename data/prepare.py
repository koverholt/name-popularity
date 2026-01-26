"""
Prepare SSA baby names data.

Usage:
  1. Download names.zip from https://www.ssa.gov/oact/babynames/names.zip
  2. Place it in this directory (data/names.zip)
  3. Run: python prepare.py
  4. Upload: gsutil cp output.csv gs://name-popularity/data.csv
"""

import os
import subprocess
import zipfile
from glob import glob

import pandas as pd

# All paths relative to this script's directory
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ZIP_FILE = os.path.join(SCRIPT_DIR, "names.zip")
OUTPUT_FILE = os.path.join(SCRIPT_DIR, "output.csv")
GCS_BUCKET = "gs://name-popularity/data.csv"

# Check zip file exists
if not os.path.isfile(ZIP_FILE):
    print(f"Error: {ZIP_FILE} not found.")
    print("Download it from: https://www.ssa.gov/oact/babynames/names.zip")
    exit(1)

# Extract zip
print(f"Extracting {ZIP_FILE}...")
with zipfile.ZipFile(ZIP_FILE, "r") as zip_ref:
    zip_ref.extractall(SCRIPT_DIR)

# Process all year files
columns = ["name", "gender", "birthcount"]
dfs = []

year_files = sorted(glob(os.path.join(SCRIPT_DIR, "yob*.txt")))
print(f"Processing {len(year_files)} year files...")

for path in year_files:
    year = int(os.path.basename(path)[3:7])
    df = pd.read_csv(path, names=columns)
    df["year"] = year
    dfs.append(df)

result = pd.concat(dfs, ignore_index=True)

print(f"Total rows: {len(result):,}")
print(f"Year range: {result.year.min()} - {result.year.max()}")
print(f"Unique names: {result.name.nunique():,}")

result.to_csv(OUTPUT_FILE, index=False)
print(f"Saved to {OUTPUT_FILE}")

# Upload to GCS
print(f"Uploading to {GCS_BUCKET}...")
subprocess.run(["gsutil", "cp", OUTPUT_FILE, GCS_BUCKET], check=True)
print("Done!")
