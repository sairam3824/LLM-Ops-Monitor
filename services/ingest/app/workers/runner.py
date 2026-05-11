from __future__ import annotations

import asyncio
import logging

from app.core.alerts import scan_alerts
from app.core.ingestion import IngestionService
from app.core.evaluator import EvaluationService

logger = logging.getLogger(__name__)

MAX_BACKOFF_SECONDS = 60


async def flush_loop(service: IngestionService, interval_ms: int) -> None:
    while True:
        await asyncio.sleep(interval_ms / 1000)
        try:
            await service.flush()
        except Exception as exc:
            logger.warning("flush loop failed: %s", exc)


async def evaluation_loop(service: IngestionService, evaluator: EvaluationService, poll_interval_seconds: float) -> None:
    consecutive_failures = 0
    while True:
        event = await service.evaluation_queue.get()
        try:
            evaluations = await evaluator.evaluate(event)
            await service.record_evaluation(event, evaluations)
            consecutive_failures = 0
        except Exception as exc:
            consecutive_failures += 1
            backoff = min(poll_interval_seconds * (2 ** consecutive_failures), MAX_BACKOFF_SECONDS)
            logger.warning("evaluation loop failed (attempt %d, backoff %.1fs): %s", consecutive_failures, backoff, exc)
            await asyncio.sleep(backoff)
            continue
        await asyncio.sleep(poll_interval_seconds)


async def alert_loop(services: object, interval_seconds: int) -> None:
    consecutive_failures = 0
    while True:
        try:
            await scan_alerts(services.postgres, services.clickhouse, services.bus)  # type: ignore[attr-defined]
            consecutive_failures = 0
        except Exception as exc:
            consecutive_failures += 1
            backoff = min(interval_seconds * (2 ** consecutive_failures), MAX_BACKOFF_SECONDS)
            logger.warning("alert scan failed (attempt %d, backoff %.1fs): %s", consecutive_failures, backoff, exc)
            await asyncio.sleep(backoff)
            continue
        await asyncio.sleep(interval_seconds)
