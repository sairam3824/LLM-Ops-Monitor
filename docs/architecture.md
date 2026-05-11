# Architecture

## Overview

LLM Ops Monitor is split into four layers:

1. `apps/web`
   - Next.js 15 App Router dashboard
   - Auth.js credentials auth for the seeded demo user
   - App API routes for dashboard metrics, traces, alerts, and live SSE updates
   - Server-side query modules for Postgres metadata and ClickHouse analytics

2. `services/ingest`
   - FastAPI ingestion service
   - API-key-protected telemetry ingestion
   - ClickHouse batch writer
   - Redis-backed idempotency, rate limiting, and live pub/sub
   - Background evaluator loop and alert scan loop

3. `packages/shared`
   - Shared zod contracts for events, filters, metrics, and alert rules
   - Shared server env validation

4. `packages/sdk-python`
   - Python instrumentation SDK
   - Sync and async event submission
   - Context manager and decorator instrumentation
   - Examples for plain scripts, FastAPI, LangChain-style usage, and RAG logging

## Data flow

```mermaid
flowchart LR
    A["LLM App + SDK"] --> B["FastAPI ingest"]
    B --> C["Redis live channel"]
    B --> D["ClickHouse raw events"]
    B --> E["Postgres metadata + alert events"]
    B --> F["Evaluator loop"]
    B --> G["Alert scan loop"]
    D --> H["Next.js query layer"]
    E --> H
    C --> I["SSE /api/live"]
    H --> J["Dashboard UI"]
    D --> K["Grafana"]
```

## Storage split

- Postgres stores low-volume relational entities:
  - organizations, users, memberships
  - projects, environments, deployments
  - api keys, alert rules, alert events
  - prompt templates, evaluator configs, feedback events

- ClickHouse stores high-volume telemetry:
  - `llm_requests`, `llm_responses`, `llm_spans`
  - `tool_calls`, `retrieval_events`
  - `token_usage_events`, `latency_events`, `cost_events`
  - `error_events`, `evaluation_events`, `prompt_fingerprint_events`, `feedback_stream`
  - `metrics_minute_rollup` materialized from request traffic

## Observability-specific behavior

- Estimated hallucination rate:
  - retrieval overlap heuristic
  - unsupported-claim regex checks
  - optional OpenRouter LLM judge

- Prompt drift:
  - normalized prompt text
  - SHA-256 prompt fingerprint
  - recent-vs-historical fingerprint diversity scoring

- Alerting:
  - threshold scans for latency, error rate, hallucination rate, cost burn, request volume, prompt drift
  - in-app notification path over Redis SSE
  - webhook and Slack-webhook-compatible placeholder delivery

