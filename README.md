# LLM Ops Monitor

[![CI](https://github.com/your-org/llm-ops-monitor/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/llm-ops-monitor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

Production-grade observability platform for LLM-powered applications. Monitor throughput, latency, cost, quality, prompt drift, and hallucination signals across your entire AI estate from a single dashboard.

---

## Architecture

```
                         +-------------------+
                         |   Next.js 15 Web  |
                         |   (Dashboard UI)  |
                         +--------+----------+
                                  |
              +-------------------+-------------------+
              |                   |                   |
     +--------v------+  +--------v------+   +--------v------+
     |   PostgreSQL   |  |  ClickHouse   |   |    Redis      |
     |  (metadata,    |  |  (traces,     |   |  (pub/sub,    |
     |   auth, rules) |  |   analytics)  |   |   rate limit) |
     +--------^------+  +--------^------+   +--------^------+
              |                   |                   |
              +-------------------+-------------------+
                                  |
                         +--------v----------+
                         |  FastAPI Ingest   |
                         |  (telemetry API)  |
                         +-------------------+
                                  ^
                                  |
                     +------------+------------+
                     |  Python SDK / OTel      |
                     |  (your application)     |
                     +-------------------------+
```

## Features

- **Live Dashboard** -- KPI cards, time-series charts, model distribution, environment breakdown, and anomaly detection backed by ClickHouse rollups
- **Trace Explorer** -- Drill into individual LLM requests with prompt, response, timing breakdown, tool calls, retrieval context, and evaluation results
- **Alert Engine** -- Threshold-based rules for latency, error rate, hallucination rate, cost burn, request volume, and prompt drift with cooldown policies and webhook delivery
- **Prompt Governance** -- Template inventory, version tracking, fingerprint-based drift scoring, and volatility indicators
- **Deployment Health** -- Per-deployment metrics, provider mix visibility, and spend concentration signals
- **Evaluator Pipeline** -- Hybrid hallucination detection (lexical heuristics + optional LLM judge via OpenRouter), quality scoring, and safety checks
- **Python SDK** -- Sync/async instrumentation with decorator, context manager, and manual call patterns
- **Real-time Updates** -- Redis pub/sub with Server-Sent Events for live dashboard refresh
- **Grafana Integration** -- Pre-provisioned ClickHouse dashboards for deeper operational exploration

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, SWR |
| Auth | Auth.js v5 with credentials provider, JWT sessions, and demo fallback |
| Web API | Next.js route handlers (dashboard, traces, alerts, live SSE) |
| Ingest API | FastAPI with background workers (evaluator, alert scanner, flush loop) |
| Analytics DB | ClickHouse (traces, metrics, evaluations, materialized rollups) |
| Relational DB | PostgreSQL (orgs, users, projects, deployments, keys, alert rules) |
| Real-time | Redis pub/sub + SSE, idempotency keys, rate limiting |
| SDK | Python (httpx, Pydantic, OpenTelemetry bridge) |
| Infra | Docker Compose, Grafana with provisioned datasources |
| CI/CD | GitHub Actions (lint, test, build, Docker smoke test) |

---

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/) 10+
- [Python](https://www.python.org/) 3.11+
- [uv](https://docs.astral.sh/uv/) (recommended Python package manager)

### 1. Clone and configure

```bash
git clone https://github.com/your-org/llm-ops-monitor.git
cd llm-ops-monitor
cp .env.example .env
```

### 2. Start infrastructure

```bash
docker compose up -d
```

This starts:
- **PostgreSQL** on `localhost:5432` (relational metadata, auth, alert rules)
- **ClickHouse** on `localhost:8123` (high-volume telemetry and analytics)
- **Redis** on `localhost:6379` (pub/sub, rate limiting, idempotency)
- **Grafana** on `localhost:3001` (pre-provisioned dashboards)

### 3. Install dependencies and run the dashboard

```bash
pnpm install
pnpm dev
```

### 4. Start the ingest service (second terminal)

```bash
uv run --directory services/ingest uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 5. Seed demo data (third terminal)

```bash
uv run --directory services/ingest python -m app.scripts.seed_traffic
```

This sends 720 realistic LLM events across two projects (Support Copilot and RAG Search) with varied latency, cost, hallucination rates, and error conditions.

### 6. Open the app

| Service | URL |
|---------|-----|
| Dashboard | [http://localhost:3000](http://localhost:3000) |
| Grafana | [http://localhost:3001](http://localhost:3001) (admin/admin) |
| Ingest health | [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) |

**Demo credentials:** `demo@llmops.local` / `demo1234`

### One-line bootstrap

```bash
pnpm bootstrap
```

This copies `.env.example`, starts Docker services, and installs dependencies.

---

## Monorepo Layout

```
.
├── apps/web/                  Next.js dashboard, auth, API routes, SSE
│   ├── app/                   App Router pages and API routes
│   │   ├── (app)/             Authenticated pages (dashboard, traces, alerts, ...)
│   │   ├── (auth)/            Login page
│   │   └── api/               REST + SSE endpoints
│   ├── components/            React components (UI primitives, views)
│   ├── hooks/                 Client-side hooks (live metrics SSE)
│   ├── lib/                   Utilities, env config
│   ├── server/                Server-only code (DB clients, queries, auth)
│   └── Dockerfile             Production multi-stage build
├── services/ingest/           FastAPI ingestion service
│   ├── app/
│   │   ├── api/               HTTP route handlers
│   │   ├── core/              Business logic (ingestion, evaluator, alerts, drift, costs)
│   │   ├── db/                Database clients (Postgres, ClickHouse)
│   │   ├── models/            Pydantic event schemas
│   │   ├── workers/           Background task runners
│   │   └── scripts/           Seed traffic generator
│   ├── tests/                 Python tests
│   └── Dockerfile             Production build
├── packages/shared/           Shared TypeScript package
│   └── src/                   Zod schemas (events, alerts, metrics, env)
├── packages/sdk-python/       Python instrumentation SDK
│   ├── src/llmops_monitor/    Client, models, context, OTel bridge
│   └── examples/              Usage examples
├── infra/
│   ├── postgres/              Schema bootstrap SQL with seed data
│   ├── clickhouse/            Analytics DDL, materialized views
│   ├── grafana/               Provisioned datasources and dashboards
│   └── catalogs/              Model cost catalog (JSON)
├── docs/                      Documentation
├── scripts/                   Bootstrap and utility scripts
├── .github/workflows/         CI pipeline
├── docker-compose.yml         Local development infrastructure
└── .env.example               Environment variable template
```

---

## API Reference

### Ingest Service (FastAPI -- port 8000)

All endpoints require an `x-api-key` header with a valid API key.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Readiness probe (checks DB connectivity) |
| `POST` | `/v1/events/llm` | Ingest a single LLM telemetry event |
| `POST` | `/v1/events/batch` | Ingest a batch of LLM events (up to 50) |
| `POST` | `/v1/feedback` | Submit user feedback for a trace |
| `POST` | `/v1/evaluations` | Submit external evaluation results |

### Web API (Next.js -- port 3000)

All endpoints require an authenticated session.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/metrics/dashboard` | Dashboard KPIs, time-series, model mix |
| `GET` | `/api/traces` | Trace list with filters and search |
| `GET` | `/api/traces/:traceId` | Trace detail (spans, tools, retrieval, evaluations) |
| `GET` | `/api/alerts` | List alert rules and recent events |
| `POST` | `/api/alerts` | Create a new alert rule |
| `PATCH` | `/api/alerts/:id` | Update/mute an alert rule |
| `GET` | `/api/live` | SSE stream for real-time dashboard updates |

---

## Python SDK Usage

### Installation

```bash
pip install -e packages/sdk-python
```

### Basic usage

```python
from llmops_monitor import LLMOpsClient

client = LLMOpsClient(
    base_url="http://127.0.0.1:8000",
    api_key="your-api-key",
    org_id="...",
    project_id="...",
    environment_id="...",
    deployment_id="...",
    project_name="My App",
    environment_name="Production",
    deployment_name="primary",
)

# Context manager pattern
with client.trace("rag.answer") as trace:
    response = call_your_llm(prompt)
    trace.log(
        provider="openai",
        model="gpt-4o-mini",
        prompt_text="What is the refund policy?",
        response_text=response,
        input_tokens=240,
        output_tokens=88,
    )

# Decorator pattern
@client.monitor(route="/chat", provider="openai", model="gpt-4o-mini")
async def chat(prompt: str):
    return await call_llm(prompt)

# Manual call
client.monitor_llm_call(
    route="/search",
    provider="openai",
    model="gpt-4o-mini",
    prompt_text="Search query",
    response_text="Result",
    latency_ms=450,
    input_tokens=120,
    output_tokens=60,
)

# Feedback tracking
client.track_feedback(
    trace_id="...",
    request_id="...",
    score=1,
    sentiment="up",
    comment="Helpful answer",
)
```

See [SDK documentation](./docs/sdk-usage.md) and [examples](./packages/sdk-python/examples/) for FastAPI integration, LangChain-style usage, and RAG logging patterns.

---

## Development Commands

```bash
# Web development
pnpm dev                  # Start Next.js dev server
pnpm build                # Build shared package + web app
pnpm lint                 # Lint all TypeScript packages
pnpm test                 # Run unit tests (shared + web)
pnpm test:e2e             # Run Playwright end-to-end tests

# Ingest service
cd services/ingest
uv run ruff check .       # Lint Python code
uv run pytest             # Run Python tests

# Docker builds
docker build -f apps/web/Dockerfile -t llmops-web .
docker build -f services/ingest/Dockerfile -t llmops-ingest .

# Bootstrap (first-time setup)
pnpm bootstrap
```

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AUTH_SECRET` | Yes (production) | Dev fallback | JWT signing secret (32+ chars in production) |
| `DATABASE_URL` | Yes | `postgres://llmops:llmops@localhost:5432/llmops` | PostgreSQL connection string |
| `CLICKHOUSE_URL` | Yes | `http://localhost:8123` | ClickHouse HTTP interface |
| `CLICKHOUSE_DATABASE` | No | `llmops` | ClickHouse database name |
| `REDIS_URL` | Yes | `redis://localhost:6379` | Redis connection string |
| `DEMO_AUTH_ENABLED` | No | `true` (dev) | Enable demo credentials login |
| `NEXT_PUBLIC_DEMO_AUTH_ENABLED` | No | `true` (dev) | Show demo credentials in UI |
| `DEMO_USER_EMAIL` | No | `demo@llmops.local` | Demo account email |
| `DEMO_USER_PASSWORD` | No | `demo1234` | Demo account password |
| `INGEST_BASE_URL` | No | `http://localhost:8000` | Ingest service URL |
| `INGEST_SHARED_SECRET` | Yes | `llmops-shared-secret` | Shared secret for ingest auth |
| `OPENROUTER_API_KEY` | No | -- | OpenRouter key for LLM judge evaluators |
| `OPENROUTER_BASE_URL` | No | `https://openrouter.ai/api/v1` | OpenRouter API base |
| `OPENROUTER_EVALUATOR_MODEL` | No | `openai/gpt-4o-mini` | Model for LLM-as-judge |
| `NEXT_PUBLIC_LIVE_UPDATES` | No | `true` | Enable SSE live dashboard updates |
| `NEXT_PUBLIC_APP_URL` | No | `http://localhost:3000` | Public app URL |

---

## Production Deployment

See [deployment guide](./docs/deployment.md) for full details.

### Critical production settings

```bash
# Disable demo auth
DEMO_AUTH_ENABLED=false
NEXT_PUBLIC_DEMO_AUTH_ENABLED=false

# Set a strong secret (32+ random characters)
AUTH_SECRET=$(openssl rand -base64 32)

# Configure real database URLs
DATABASE_URL=postgres://user:password@host:5432/llmops
CLICKHOUSE_URL=http://clickhouse-host:8123
REDIS_URL=redis://redis-host:6379
```

### Security checklist

- [ ] `DEMO_AUTH_ENABLED=false` in all non-local environments
- [ ] `AUTH_SECRET` is a strong, unique random string (32+ chars)
- [ ] API keys are rotated and scoped to specific projects/environments
- [ ] Database credentials use dedicated service accounts
- [ ] CORS origins are restricted in the ingest service for production
- [ ] TLS is terminated at the load balancer for all services
- [ ] Rate limiting is configured (`default_rate_limit_per_minute` in ingest settings)

### Docker deployment

```bash
# Build images
docker build -f apps/web/Dockerfile -t llmops-web .
docker build -f services/ingest/Dockerfile -t llmops-ingest .

# Run with production env
docker run -p 3000:3000 --env-file .env.production llmops-web
docker run -p 8000:8000 --env-file .env.production llmops-ingest
```

---

## Observability Features

### Hallucination Detection

The evaluator pipeline uses a hybrid approach:
1. **Lexical overlap** -- Compares response tokens against retrieved context chunks
2. **Unsupported claim detection** -- Regex patterns for absolute language ("guaranteed", "definitely")
3. **LLM judge** (optional) -- OpenRouter-powered scoring when `OPENROUTER_API_KEY` is set

Results are blended: heuristic-only when no judge is available, averaged when both run.

### Prompt Drift Monitoring

- Prompts are normalized (lowercased, punctuation stripped, whitespace collapsed)
- SHA-256 fingerprints track unique prompt variants
- Drift scores compare recent fingerprint diversity against a 14-day historical baseline
- High-drift clusters surface in the Prompts page

### Alert Engine

- Six metric types: `latency_p95`, `error_rate`, `hallucination_rate`, `cost_burn`, `request_volume`, `prompt_drift_score`
- Configurable window (1--1440 minutes) and cooldown periods
- Three severity levels with in-app, webhook, and Slack-compatible delivery
- Background scanner runs on a configurable interval (default: 60s)

---

## Documentation

- [Architecture](./docs/architecture.md) -- System design, data flow, storage split
- [Local Development](./docs/local-dev.md) -- Detailed setup and troubleshooting
- [Ingestion Schema](./docs/ingestion-schema.md) -- Event payload specification
- [Alerting](./docs/alerting.md) -- Alert rule configuration and delivery
- [SDK Usage](./docs/sdk-usage.md) -- Python SDK reference and examples
- [Deployment](./docs/deployment.md) -- Production deployment guide

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Make your changes
4. Run tests (`pnpm test` and `cd services/ingest && uv run pytest`)
5. Run linting (`pnpm lint` and `cd services/ingest && uv run ruff check .`)
6. Commit and push
7. Open a pull request

---

## License

[MIT](./LICENSE)
