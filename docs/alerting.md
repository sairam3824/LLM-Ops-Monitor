# Alerting

## Rule model

Alert rules live in Postgres and support:

- `metric`
- `condition`
- `threshold`
- `window_minutes`
- `cooldown_minutes`
- optional project/environment/deployment scope
- `status`: `active`, `muted`, `resolved`
- `channel`: `in_app`, `webhook`, `slack`

## Metrics currently scanned

- `latency_p95`
- `error_rate`
- `hallucination_rate`
- `cost_burn`
- `request_volume`
- `prompt_drift_score`

## Worker behavior

The FastAPI service runs a periodic scanner that:

1. Loads active rules from Postgres
2. Computes observed metric values from ClickHouse
3. Applies threshold logic
4. Respects cooldown windows
5. Inserts `alert_events`
6. Publishes in-app notifications to Redis
7. Optionally posts to webhook or Slack-compatible webhook URLs

## UI behavior

The `/alerts` page supports:

- listing rules
- muting/unmuting rules
- creating new threshold rules
- browsing recent alert events

## MVP note

This implementation is intentionally pragmatic:

- anomaly detection is simplified into scan-time metric evaluation
- escalation policies and notification batching are not yet implemented
- webhook delivery is best-effort

