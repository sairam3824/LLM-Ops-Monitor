from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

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


class ToolCallEvent(CamelModel):
    tool_name: str
    status: Literal["success", "error"]
    latency_ms: int
    input: str | None = None
    output: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class RetrievalEvent(CamelModel):
    retrieval_id: str
    source_id: str
    score: float
    chunk_text: str
    metadata: dict[str, Any] = Field(default_factory=dict)


class SpanEvent(CamelModel):
    span_id: str
    parent_span_id: str | None = None
    span_name: str
    span_type: Literal["llm", "tool", "retrieval", "guardrail", "custom"]
    start_ms: int
    end_ms: int
    latency_ms: int
    status: Literal["success", "error"]
    metadata: dict[str, Any] = Field(default_factory=dict)


class EvaluationResult(CamelModel):
    evaluation_type: Literal["hallucination", "quality", "safety"]
    evaluator_name: str
    evaluator_method: Literal["rule", "retrieval_consistency", "llm_judge", "hybrid"]
    score: float
    label: bool
    confidence: float
    reason: str
    metadata: dict[str, Any] = Field(default_factory=dict)


class LlmEventIn(CamelModel):
    event_id: str
    timestamp: datetime
    org_id: str
    project_id: str
    environment_id: str
    deployment_id: str
    trace_id: str
    session_id: str
    request_id: str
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
    normalized_prompt: str | None = None
    prompt_fingerprint: str | None = None
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    latency: LatencyBreakdown
    cost_estimated: float | None = None
    cache_status: Literal["hit", "miss", "none"] = "none"
    status: Literal["success", "error", "hallucinated"] = "success"
    error_type: str | None = None
    retry_count: int = 0
    tags: dict[str, str] = Field(default_factory=dict)
    metadata: dict[str, Any] = Field(default_factory=dict)
    tool_calls: list[ToolCallEvent] = Field(default_factory=list)
    retrieval_events: list[RetrievalEvent] = Field(default_factory=list)
    spans: list[SpanEvent] = Field(default_factory=list)
    evaluations: list[EvaluationResult] = Field(default_factory=list)


class BatchLlmEvents(CamelModel):
    events: list[LlmEventIn]


class FeedbackEventIn(CamelModel):
    event_id: str
    timestamp: datetime
    org_id: str
    project_id: str
    environment_id: str
    deployment_id: str
    trace_id: str
    request_id: str
    score: int
    sentiment: Literal["up", "down", "neutral"]
    comment: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class ExternalEvaluationEventIn(CamelModel):
    event_id: str
    timestamp: datetime
    org_id: str
    project_id: str
    environment_id: str
    deployment_id: str
    trace_id: str
    request_id: str
    result: EvaluationResult

