# name-popularity

Display name popularity by year

Data from https://www.ssa.gov/OACT/babynames/limits.html

## Deployment

Frontend (`site/`) deploys automatically to Cloudflare Pages (`names.koverholt.com`) on push to `main`.

Backend (`src/`) deploys automatically to Cloud Run via Cloud Build trigger (`name-popularity`) on push to `main`, or manually via:

```
gcloud run deploy name-popularity --source src/ --region us-central1 --allow-unauthenticated
```

## Updating SSA Data

Run `python data/prepare.py` on a local machine to download the latest `names.zip` from SSA, generate `output.csv`, and upload it to `gs://name-popularity/data.csv`.
