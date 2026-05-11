#!/usr/bin/env bash
set -euo pipefail

cp -n .env.example .env || true
docker compose up -d
pnpm install
echo "Bootstrap complete."
echo "Start web: pnpm dev"
echo "Start ingest: uv run --directory services/ingest uvicorn app.main:app --reload --port 8000"

