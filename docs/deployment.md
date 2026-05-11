# Deployment

## MVP deployment shape

- `apps/web`
  - deploy to Vercel, Fly.io, Railway, Render, or any Node-compatible platform

- `services/ingest`
  - deploy as a long-running Python service
  - requires persistent network access to Postgres, ClickHouse, and Redis

- Data services
  - managed Postgres
  - managed ClickHouse Cloud or self-hosted ClickHouse
  - managed Redis

## Required environment variables

Web:

- `NEXT_PUBLIC_APP_URL`
- `AUTH_SECRET`
- `DATABASE_URL`
- `CLICKHOUSE_URL`
- `CLICKHOUSE_DATABASE`
- `REDIS_URL`
- `INGEST_BASE_URL`
- optional OpenRouter vars

Ingest:

- `DATABASE_URL`
- `CLICKHOUSE_URL`
- `CLICKHOUSE_DATABASE`
- `REDIS_URL`
- `INGEST_SHARED_SECRET`
- optional OpenRouter vars

## Production hardening recommendations

- replace demo credentials with a real auth provider or enterprise SSO
- rotate and hash ingestion keys with a creation UI
- put the ingest service behind TLS and a load balancer
- move alert scans and evaluator jobs to a dedicated worker process
- add managed secrets storage
- add retention rules and ClickHouse TTLs
- add stronger OTel ingestion compatibility and sampling controls
- add webhook retries with durable queues

## Cloud notes

- Vercel is a good fit for `apps/web`
- A small container service works well for `services/ingest`
- Keep ClickHouse close to the ingest service region to reduce write latency
- Redis should be shared between ingest and web to keep live updates and idempotency consistent

