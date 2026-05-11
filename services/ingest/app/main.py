from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager
from dataclasses import dataclass

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor

from app.api.routes import router
from app.config import Settings, get_settings
from app.core.costs import CostCatalog
from app.core.evaluator import EvaluationService, OpenRouterEvaluatorProvider
from app.core.ingestion import IngestionService
from app.core.redis_bus import RedisBus
from app.db.clickhouse import ClickHouseStore
from app.db.postgres import PostgresStore
from app.logging import configure_logging
from app.workers.runner import alert_loop, evaluation_loop, flush_loop

logger = logging.getLogger(__name__)


@dataclass
class Services:
    settings: Settings
    postgres: PostgresStore
    clickhouse: ClickHouseStore
    bus: RedisBus
    ingestion: IngestionService


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging()

    postgres = await PostgresStore.create(settings.database_url)
    clickhouse = await ClickHouseStore.create(settings.clickhouse_url, settings.clickhouse_database)
    bus = RedisBus.create(settings.redis_url)
    cost_catalog = CostCatalog.load(settings.cost_catalog_path)
    ingestion = IngestionService(clickhouse, bus, cost_catalog, settings.batch_size)

    provider = None
    if settings.openrouter_api_key:
        provider = OpenRouterEvaluatorProvider(
            settings.openrouter_api_key,
            settings.openrouter_base_url,
            settings.openrouter_evaluator_model,
        )
    evaluator = EvaluationService(provider=provider)

    app.state.services = Services(
        settings=settings,
        postgres=postgres,
        clickhouse=clickhouse,
        bus=bus,
        ingestion=ingestion,
    )

    tasks = [
      asyncio.create_task(flush_loop(ingestion, settings.batch_flush_interval_ms)),
      asyncio.create_task(evaluation_loop(ingestion, evaluator, settings.evaluation_poll_interval_seconds)),
      asyncio.create_task(alert_loop(app.state.services, settings.alert_scan_interval_seconds)),
    ]

    logger.info("ingestion service started")
    try:
        yield
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        await ingestion.flush()
        await postgres.close()
        await clickhouse.close()
        await bus.close()
        logger.info("ingestion service stopped")


app = FastAPI(title="LLM Ops Monitor Ingest", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)
FastAPIInstrumentor.instrument_app(app)

