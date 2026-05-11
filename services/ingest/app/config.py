from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "LLM Ops Monitor Ingest"
    environment: str = Field(default="development", alias="NODE_ENV")
    database_url: str = Field(
        default="postgres://llmops:llmops@localhost:5432/llmops", alias="DATABASE_URL"
    )
    clickhouse_url: str = Field(default="http://localhost:8123", alias="CLICKHOUSE_URL")
    clickhouse_database: str = Field(default="llmops", alias="CLICKHOUSE_DATABASE")
    redis_url: str = Field(default="redis://localhost:6379", alias="REDIS_URL")
    ingest_shared_secret: str = Field(default="llmops-shared-secret", alias="INGEST_SHARED_SECRET")
    openrouter_api_key: str | None = Field(default=None, alias="OPENROUTER_API_KEY")
    openrouter_base_url: str = Field(default="https://openrouter.ai/api/v1", alias="OPENROUTER_BASE_URL")
    openrouter_evaluator_model: str = Field(
        default="openai/gpt-4o-mini", alias="OPENROUTER_EVALUATOR_MODEL"
    )
    cost_catalog_path: str = str(
        (Path(__file__).resolve().parents[3] / "infra" / "catalogs" / "cost-catalog.json")
    )
    batch_size: int = 50
    batch_flush_interval_ms: int = 1500
    alert_scan_interval_seconds: int = 60
    evaluation_poll_interval_seconds: float = 0.3
    default_rate_limit_per_minute: int = 600


@lru_cache
def get_settings() -> Settings:
    return Settings()
