CREATE DATABASE IF NOT EXISTS llmops;

CREATE TABLE IF NOT EXISTS llmops.llm_requests (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  session_id String,
  request_id String,
  user_id Nullable(String),
  provider LowCardinality(String),
  model LowCardinality(String),
  route LowCardinality(String),
  use_case LowCardinality(String),
  prompt_template_id Nullable(String),
  prompt_template_version Nullable(String),
  prompt_text String,
  prompt_fingerprint String,
  response_text String,
  input_tokens UInt32,
  output_tokens UInt32,
  total_tokens UInt32,
  latency_ms UInt32,
  provider_latency_ms UInt32,
  ttft_ms UInt32,
  tool_latency_ms UInt32,
  retrieval_latency_ms UInt32,
  cost_estimated Float64,
  cache_status LowCardinality(String),
  status LowCardinality(String),
  error_type Nullable(String),
  retry_count UInt8,
  tags Map(String, String),
  metadata String,
  deployment_name String,
  environment_name String,
  project_name String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, environment_id, deployment_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.llm_responses AS llmops.llm_requests
ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.llm_spans (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  span_id String,
  parent_span_id Nullable(String),
  request_id String,
  span_name String,
  span_type LowCardinality(String),
  start_ms UInt64,
  end_ms UInt64,
  latency_ms UInt32,
  status LowCardinality(String),
  metadata String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, span_id);

CREATE TABLE IF NOT EXISTS llmops.tool_calls (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  tool_name String,
  tool_status LowCardinality(String),
  latency_ms UInt32,
  input String,
  output String,
  metadata String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id, tool_name);

CREATE TABLE IF NOT EXISTS llmops.retrieval_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  retrieval_id String,
  source_id String,
  score Float64,
  chunk_text String,
  metadata String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id, retrieval_id);

CREATE TABLE IF NOT EXISTS llmops.token_usage_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  provider String,
  model String,
  input_tokens UInt32,
  output_tokens UInt32,
  total_tokens UInt32
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.latency_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  latency_ms UInt32,
  provider_latency_ms UInt32,
  ttft_ms UInt32,
  tool_latency_ms UInt32,
  retrieval_latency_ms UInt32
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.error_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  error_type String,
  message String,
  retry_count UInt8,
  metadata String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.evaluation_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  evaluation_type LowCardinality(String),
  evaluator_name String,
  evaluator_method LowCardinality(String),
  score Float64,
  label UInt8,
  confidence Float64,
  reason String,
  metadata String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id, evaluation_type);

CREATE TABLE IF NOT EXISTS llmops.prompt_fingerprint_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  template_key Nullable(String),
  template_version Nullable(String),
  prompt_fingerprint String,
  normalized_prompt String,
  prompt_tokens UInt32
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, deployment_id, timestamp, prompt_fingerprint);

CREATE TABLE IF NOT EXISTS llmops.cost_events (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  provider String,
  model String,
  cost_estimated Float64,
  input_cost Float64,
  output_cost Float64
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.feedback_stream (
  event_id String,
  timestamp DateTime64(3, 'UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  trace_id String,
  request_id String,
  score Int8,
  sentiment LowCardinality(String),
  comment String,
  metadata String
) ENGINE = MergeTree
PARTITION BY toDate(timestamp)
ORDER BY (org_id, project_id, timestamp, trace_id, request_id);

CREATE TABLE IF NOT EXISTS llmops.metrics_minute_rollup (
  minute DateTime('UTC'),
  org_id String,
  project_id String,
  environment_id String,
  deployment_id String,
  provider String,
  model String,
  requests UInt64,
  errors UInt64,
  total_input_tokens UInt64,
  total_output_tokens UInt64,
  total_tokens UInt64,
  total_cost Float64,
  latency_p50 Float64,
  latency_p95 Float64,
  latency_p99 Float64,
  hallucination_labels UInt64,
  feedback_positive UInt64,
  feedback_negative UInt64
) ENGINE = MergeTree
PARTITION BY toDate(minute)
ORDER BY (org_id, project_id, environment_id, deployment_id, minute, provider, model);

CREATE MATERIALIZED VIEW IF NOT EXISTS llmops.mv_metrics_minute_rollup
TO llmops.metrics_minute_rollup
AS
SELECT
  toStartOfMinute(timestamp) AS minute,
  org_id,
  project_id,
  environment_id,
  deployment_id,
  provider,
  model,
  count() AS requests,
  countIf(status != 'success') AS errors,
  sum(toUInt64(input_tokens)) AS total_input_tokens,
  sum(toUInt64(output_tokens)) AS total_output_tokens,
  sum(toUInt64(total_tokens)) AS total_tokens,
  sum(cost_estimated) AS total_cost,
  quantileTDigest(0.5)(latency_ms) AS latency_p50,
  quantileTDigest(0.95)(latency_ms) AS latency_p95,
  quantileTDigest(0.99)(latency_ms) AS latency_p99,
  sum(toUInt64(if(status = 'hallucinated', 1, 0))) AS hallucination_labels,
  sum(toUInt64(0)) AS feedback_positive,
  sum(toUInt64(0)) AS feedback_negative
FROM llmops.llm_requests
GROUP BY minute, org_id, project_id, environment_id, deployment_id, provider, model;
