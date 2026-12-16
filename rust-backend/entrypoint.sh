#!/bin/sh
set -eu

mkdir -p /data

if [ -n "${BUCKET_NAME:-}" ] && [ -n "${AWS_ENDPOINT_URL_S3:-}" ]; then
  echo "[new-group-api] Tigris bucket '${BUCKET_NAME}' detected — restoring SQLite DB via Litestream if replica exists..."
  litestream restore -if-db-not-exists -if-replica-exists -config /app/litestream.yml /data/newgroup.db || true
  echo "[new-group-api] Launching Rust Axum backend with continuous Litestream -> Tigris WAL replication..."
  exec litestream replicate -config /app/litestream.yml -exec "/app/newgroup-rust-backend"
else
  echo "[new-group-api] Running Rust Axum backend directly on local SQLite (/data/newgroup.db)..."
  exec /app/newgroup-rust-backend
fi
