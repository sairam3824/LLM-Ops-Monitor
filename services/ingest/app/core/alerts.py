from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import httpx

from app.db.clickhouse import ClickHouseStore
from app.db.postgres import PostgresStore
from app.core.redis_bus import RedisBus

logger = logging.getLogger(__name__)

ALLOWED_METRICS = {
    "latency_p95",
    "error_rate",
    "hallucination_rate",
    "cost_burn",
    "request_volume",
    "prompt_drift_score",
}


async def evaluate_rule(clickhouse: ClickHouseStore, rule: dict) -> float:
    metric = rule["metric"]
    if metric not in ALLOWED_METRICS:
        logger.warning("unknown alert metric: %s", metric)
        return 0.0

    where = ["org_id = {org_id:String}"]
    params: dict = {"org_id": str(rule["org_id"]), "window_minutes": int(rule["window_minutes"])}

    if rule["project_id"]:
        where.append("project_id = {project_id:String}")
        params["project_id"] = str(rule["project_id"])
    if rule["environment_id"]:
        where.append("environment_id = {environment_id:String}")
        params["environment_id"] = str(rule["environment_id"])
    if rule["deployment_id"]:
        where.append("deployment_id = {deployment_id:String}")
        params["deployment_id"] = str(rule["deployment_id"])
    where.append("timestamp >= now() - toIntervalMinute({window_minutes:UInt32})")

    base_where = " AND ".join(where)

    metric_queries = {
        "latency_p95": f"SELECT quantileTDigest(0.95)(latency_ms) AS value FROM llm_requests WHERE {base_where}",
        "error_rate": f"SELECT countIf(status != 'success') / greatest(count(), 1) AS value FROM llm_requests WHERE {base_where}",
        "hallucination_rate": f"SELECT avg(if(status = 'hallucinated', 1, 0)) AS value FROM llm_requests WHERE {base_where}",
        "cost_burn": f"SELECT sum(cost_estimated) AS value FROM llm_requests WHERE {base_where}",
        "request_volume": f"SELECT count() AS value FROM llm_requests WHERE {base_where}",
    }

    if metric in metric_queries:
        query = metric_queries[metric]
    else:
        query = f"""
        WITH recent AS (
          SELECT uniq(prompt_fingerprint) AS recent_fingerprints
          FROM prompt_fingerprint_events
          WHERE {base_where}
        ),
        historical AS (
          SELECT uniq(prompt_fingerprint) AS historical_fingerprints
          FROM prompt_fingerprint_events
          WHERE org_id = {{org_id:String}}
            AND timestamp BETWEEN now() - toIntervalDay(14) AND now() - toIntervalDay(1)
        )
        SELECT recent_fingerprints / greatest(historical_fingerprints, 1) AS value
        FROM recent, historical
        """

    result = await clickhouse.query_params(query, params)
    return float(result[0]["value"] or 0.0) if result else 0.0


async def deliver_alert(rule, event, bus: RedisBus) -> None:
    channel = rule["channel"] or {}
    if isinstance(channel, str):
        channel = json.loads(channel)

    if channel.get("type") in {"webhook", "slack"} and channel.get("url"):
        async with httpx.AsyncClient(timeout=10) as client:
            try:
                await client.post(channel["url"], json=event)
            except Exception as exc:  # pragma: no cover - best effort
                logger.warning("alert delivery failed: %s", exc)

    await bus.publish_live(json.dumps({"type": "alert", "orgId": str(rule["org_id"]), "alert": event}))


async def scan_alerts(postgres: PostgresStore, clickhouse: ClickHouseStore, bus: RedisBus) -> None:
    rules = await postgres.fetch("SELECT * FROM alert_rules WHERE status IN ('active', 'muted')")
    now = datetime.now(timezone.utc)
    for rule in rules:
        if rule["status"] == "muted":
            continue

        if rule["last_triggered_at"]:
            if now - rule["last_triggered_at"] < timedelta(minutes=rule["cooldown_minutes"]):
                continue

        observed_value = await evaluate_rule(clickhouse, rule)
        threshold = float(rule["threshold"])
        condition = rule["condition"]
        is_triggered = (
            (condition == "gt" and observed_value > threshold)
            or (condition == "lt" and observed_value < threshold)
            or (condition == "eq" and observed_value == threshold)
        )

        if not is_triggered:
            continue

        event_id = str(uuid4())
        title = f"{rule['name']} triggered"
        body = (
            f"{rule['metric']} observed {observed_value:.3f} against threshold {threshold:.3f} "
            f"over {rule['window_minutes']} minutes"
        )

        await postgres.execute(
            """
            INSERT INTO alert_events (
              id, alert_rule_id, org_id, project_id, environment_id, deployment_id,
              metric, observed_value, threshold, status, title, body, payload
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10, $11, $12::jsonb)
            """,
            event_id,
            rule["id"],
            rule["org_id"],
            rule["project_id"],
            rule["environment_id"],
            rule["deployment_id"],
            rule["metric"],
            observed_value,
            threshold,
            title,
            body,
            json.dumps({"condition": condition}),
        )
        await postgres.execute(
            "UPDATE alert_rules SET last_triggered_at = NOW(), updated_at = NOW() WHERE id = $1",
            rule["id"],
        )

        event_payload = {
            "id": event_id,
            "title": title,
            "body": body,
            "status": "active",
            "metric": rule["metric"],
            "observedValue": observed_value,
            "threshold": threshold,
        }
        await deliver_alert(rule, event_payload, bus)

