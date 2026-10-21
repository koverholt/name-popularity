FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PORT=8080 \
    PYTHONUNBUFFERED=1 \
    NAMES_DB_PATH=/app/names.db

# Pre-build indexed SQLite DB during Docker build for sub-200ms cold starts
RUN python -c "import main; main.ensure_db(force=True)"

EXPOSE 8080

CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
