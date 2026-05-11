# Ingestion Schema

## Endpoints

- `POST /v1/events/llm`
- `POST /v1/events/batch`
- `POST /v1/feedback`
- `POST /v1/evaluations`
- `GET /health`

All write endpoints require `x-api-key`.

## Core LLM event payload

Required high-signal fields:

- `eventId`
- `timestamp`
- `orgId`
- `projectId`
- `environmentId`
- `deploymentId`
- `traceId`
- `sessionId`
- `requestId`
- `provider`
- `model`
- `route`
- `promptText`
- `latency.endToEndMs`

Useful optional fields:

- `responseText`
- `promptTemplateId`
- `promptTemplateVersion`
- `inputTokens`, `outputTokens`, `totalTokens`
- `costEstimated`
- `toolCalls[]`
- `retrievalEvents[]`
- `spans[]`
- `evaluations[]`
- `tags`
- `metadata`

## Derived fields

The ingest service computes or normalizes:

- normalized prompt text
- prompt fingerprint hash
- total tokens when omitted
- estimated cost from the pricing catalog when raw cost is absent

## Idempotency

- Every event uses `eventId`
- Redis stores a 24-hour idempotency key
- Duplicate `eventId` submissions are accepted as no-ops

## ClickHouse write pattern

Each LLM event fans out into:

- `llm_requests`
- `llm_responses`
- `token_usage_events`
- `latency_events`
- `cost_events`
- `prompt_fingerprint_events`
- `llm_spans`
- `tool_calls`
- `retrieval_events`
- `error_events` when `errorType` is present
- `evaluation_events` when inline or background evaluations exist

