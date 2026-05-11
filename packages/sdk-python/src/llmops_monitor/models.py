from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


def to_camel(value: str) -> str:
    head, *tail = value.split("_")
    return head + "".join(part.capitalize() for part in tail)


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class LatencyBreakdown(CamelModel):
    end_to_end_ms: int
    provider_ms: int = 0
    ttft_ms: int = 0
    tool_ms: int = 0
    retrieval_ms: int = 0


class MonitorEvent(CamelModel):
    event_id: str = Field(default_factory=lambda: str(uuid4()))
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    org_id: str
    project_id: str
    environment_id: str
    deployment_id: str
    trace_id: str
    session_id: str
    request_id: str = Field(default_factory=lambda: str(uuid4()))
    user_id: str | None = None
    provider: str
    model: str
    route: str
    use_case: str = "chat"
    deployment_name: str
    environment_name: str
    project_name: str
    prompt_template_id: str | None = None
    prompt_template_version: str | None = None
    prompt_text: str
    response_text: str = ""
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    latency: LatencyBreakdown
    cost_estimated: float | None = None
    cache_status: str = "none"
    status: str = "success"
    error_type: str | None = None
    retry_count: int = 0
    tags: dict[str, str] = Field(default_factory=dict)
    metadata: dict[str, Any] = Field(default_factory=dict)
    tool_calls: list[dict[str, Any]] = Field(default_factory=list)
    retrieval_events: list[dict[str, Any]] = Field(default_factory=list)
    spans: list[dict[str, Any]] = Field(default_factory=list)
    evaluations: list[dict[str, Any]] = Field(default_factory=list)


class FeedbackEvent(CamelModel):
    event_id: str = Field(default_factory=lambda: str(uuid4()))
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    org_id: str
    project_id: str
    environment_id: str
    deployment_id: str
    trace_id: str
    request_id: str
    score: int
    sentiment: str
    comment: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)

