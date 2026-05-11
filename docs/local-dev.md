# Local Development

## Prerequisites

- Docker
- Node 20+
- pnpm
- Python 3.11+
- `uv` recommended for Python environments

## 1. Configure environment

```bash
cp .env.example .env
```

Local defaults intentionally enable demo sign-in:

- `DEMO_AUTH_ENABLED=true`
- `NEXT_PUBLIC_DEMO_AUTH_ENABLED=true`
- `AUTH_SECRET=llmops-local-dev-secret-change-me`

For non-local deployments, disable demo auth and replace `AUTH_SECRET` with a strong secret.

## 2. Start infra

```bash
docker compose up -d
```

This starts:

- Postgres on `localhost:5432`
- ClickHouse on `localhost:8123`
- Redis on `localhost:6379`
- Grafana on `localhost:3001`

## 3. Install web dependencies

```bash
pnpm install
```

## 4. Run the web app

```bash
pnpm dev
```

Web UI: [http://localhost:3000](http://localhost:3000)

Demo login:

- email: `demo@llmops.local`
- password: `demo1234`

## 5. Run the ingest service

```bash
uv run --directory services/ingest uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Health endpoint: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

## 6. Seed realistic traffic

```bash
uv run --directory services/ingest python -m app.scripts.seed_traffic
```

Seed API key:

- `llmops_demo_local_secret`

## 7. Open Grafana

[http://localhost:3001](http://localhost:3001)

- user: `admin`
- password: `admin`

## Validation already run

- `pnpm --filter @llmops/shared lint`
- `pnpm --filter @llmops/web test`
- `pnpm --filter @llmops/web build`
- `python3 -m compileall services/ingest/app packages/sdk-python/src/llmops_monitor`
