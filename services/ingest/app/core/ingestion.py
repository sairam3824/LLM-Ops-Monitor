from __future__ import annotations

import asyncio
import json
from datetime import timezone
from typing import Any

from app.core.costs import CostCatalog
from app.core.drift import fingerprint_prompt, normalize_prompt
from app.core.redis_bus import RedisBus
from app.db.clickhouse import ClickHouseStore
from app.models.events import EvaluationResult, FeedbackEventIn, LlmEventIn


class IngestionService:
    def __init__(self, clickhouse: ClickHouseStore, bus: RedisBus, cost_catalog: CostCatalog, batch_size: int):
        self.clickhouse = clickhouse
        self.bus = bus
        self.cost_catalog = cost_catalog
        self.batch_size = batch_size
        self.queue: list[LlmEventIn] = []
        self.feedback_queue: list[FeedbackEventIn] = []
        self.evaluation_queue: asyncio.Queue[LlmEventIn] = asyncio.Queue()
        self.flush_lock = asyncio.Lock()

    async def ingest_event(self, event: LlmEventIn) -> bool:
        if not await self.bus.mark_idempotent(event.event_id):
            return False

        normalized = normalize_prompt(event.prompt_text)
        event.normalized_prompt = event.normalized_prompt or normalized
        event.prompt_fingerprint = event.prompt_fingerprint or fingerprint_prompt(normalized)
        event.total_tokens = event.total_tokens or event.input_tokens + event.output_tokens
        event.cost_estimated = self.cost_catalog.estimate(
            event.provider,
            event.model,
            event.input_tokens,
            event.output_tokens,
            event.cost_estimated,
        )

        self.queue.append(event)
        if event.response_text:
            await self.evaluation_queue.put(event)
        if len(self.queue) >= self.batch_size:
            await self.flush()
        return True

    async def ingest_feedback(self, event: FeedbackEventIn) -> bool:
        if not await self.bus.mark_idempotent(event.event_id):
            return False
        self.feedback_queue.append(event)
        if len(self.feedback_queue) >= self.batch_size:
            await self.flush()
        return True

    async def record_evaluation(self, event: LlmEventIn, evaluations: list[EvaluationResult]) -> None:
        rows = [
            {
                "event_id": event.event_id,
                "timestamp": event.timestamp.astimezone(timezone.utc).isoformat(),
                "org_id": event.org_id,
                "project_id": event.project_id,
                "environment_id": event.environment_id,
                "deployment_id": event.deployment_id,
                "trace_id": event.trace_id,
                "request_id": event.request_id,
                "evaluation_type": item.evaluation_type,
                "evaluator_name": item.evaluator_name,
                "evaluator_method": item.evaluator_method,
                "score": item.score,
                "label": 1 if item.label else 0,
                "confidence": item.confidence,
                "reason": item.reason,
                "metadata": json.dumps(item.metadata),
            }
            for item in evaluations
        ]
        await self.clickhouse.insert_rows("evaluation_events", rows)

        hallucination = next((item for item in evaluations if item.evaluation_type == "hallucination"), None)
        if hallucination and hallucination.label and event.status == "success":
            event.status = "hallucinated"
            await self.clickhouse.insert_rows(
                "error_events",
                [
                    {
                        "event_id": event.event_id,
                        "timestamp": event.timestamp.astimezone(timezone.utc).isoformat(),
                        "org_id": event.org_id,
                        "project_id": event.project_id,
                        "environment_id": event.environment_id,
                        "deployment_id": event.deployment_id,
                        "trace_id": event.trace_id,
                        "request_id": event.request_id,
                        "error_type": "hallucination_estimate",
                        "message": hallucination.reason,
                        "retry_count": event.retry_count,
                        "metadata": json.dumps(hallucination.metadata),
                    }
                ],
            )

    async def flush(self) -> None:
        async with self.flush_lock:
            if not self.queue and not self.feedback_queue:
                return

            event_batch = self.queue[:]
            feedback_batch = self.feedback_queue[:]
            self.queue.clear()
            self.feedback_queue.clear()

            if event_batch:
                request_rows = [self._request_row(item) for item in event_batch]
                response_rows = request_rows
                span_rows = [row for item in event_batch for row in self._span_rows(item)]
                tool_rows = [row for item in event_batch for row in self._tool_rows(item)]
                retrieval_rows = [row for item in event_batch for row in self._retrieval_rows(item)]
                token_rows = [self._token_row(item) for item in event_batch]
                latency_rows = [self._latency_row(item) for item in event_batch]
                cost_rows = [self._cost_row(item) for item in event_batch]
                prompt_rows = [self._prompt_row(item) for item in event_batch]
                error_rows = [self._error_row(item) for item in event_batch if item.error_type]
                inline_evaluations = [row for item in event_batch for row in self._evaluation_rows(item)]

                await self.clickhouse.insert_rows("llm_requests", request_rows)
                await self.clickhouse.insert_rows("llm_responses", response_rows)
                await self.clickhouse.insert_rows("llm_spans", span_rows)
                await self.clickhouse.insert_rows("tool_calls", tool_rows)
                await self.clickhouse.insert_rows("retrieval_events", retrieval_rows)
                await self.clickhouse.insert_rows("token_usage_events", token_rows)
                await self.clickhouse.insert_rows("latency_events", latency_rows)
                await self.clickhouse.insert_rows("cost_events", cost_rows)
                await self.clickhouse.insert_rows("prompt_fingerprint_events", prompt_rows)
                await self.clickhouse.insert_rows("error_events", error_rows)
                await self.clickhouse.insert_rows("evaluation_events", inline_evaluations)

                await self.bus.publish_live(
                    json.dumps(
                        {
                            "type": "metrics",
                            "orgId": event_batch[0].org_id,
                            "count": len(event_batch),
                        }
                    )
                )

            if feedback_batch:
                await self.clickhouse.insert_rows(
                    "feedback_stream",
                    [self._feedback_row(item) for item in feedback_batch],
                )

    def _base(self, item: LlmEventIn) -> dict[str, Any]:
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "session_id": item.session_id,
            "request_id": item.request_id,
            "user_id": item.user_id,
        }

    def _request_row(self, item: LlmEventIn) -> dict[str, Any]:
        return {
            **self._base(item),
            "provider": item.provider,
            "model": item.model,
            "route": item.route,
            "use_case": item.use_case,
            "prompt_template_id": item.prompt_template_id,
            "prompt_template_version": item.prompt_template_version,
            "prompt_text": item.prompt_text,
            "prompt_fingerprint": item.prompt_fingerprint,
            "response_text": item.response_text,
            "input_tokens": item.input_tokens,
            "output_tokens": item.output_tokens,
            "total_tokens": item.total_tokens,
            "latency_ms": item.latency.end_to_end_ms,
            "provider_latency_ms": item.latency.provider_ms,
            "ttft_ms": item.latency.ttft_ms,
            "tool_latency_ms": item.latency.tool_ms,
            "retrieval_latency_ms": item.latency.retrieval_ms,
            "cost_estimated": item.cost_estimated,
            "cache_status": item.cache_status,
            "status": item.status,
            "error_type": item.error_type,
            "retry_count": item.retry_count,
            "tags": item.tags,
            "metadata": json.dumps(item.metadata),
            "deployment_name": item.deployment_name,
            "environment_name": item.environment_name,
            "project_name": item.project_name,
        }

    def _span_rows(self, item: LlmEventIn) -> list[dict[str, Any]]:
        return [
            {
                "event_id": item.event_id,
                "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
                "org_id": item.org_id,
                "project_id": item.project_id,
                "environment_id": item.environment_id,
                "deployment_id": item.deployment_id,
                "trace_id": item.trace_id,
                "span_id": span.span_id,
                "parent_span_id": span.parent_span_id,
                "request_id": item.request_id,
                "span_name": span.span_name,
                "span_type": span.span_type,
                "start_ms": span.start_ms,
                "end_ms": span.end_ms,
                "latency_ms": span.latency_ms,
                "status": span.status,
                "metadata": json.dumps(span.metadata),
            }
            for span in item.spans
        ]

    def _tool_rows(self, item: LlmEventIn) -> list[dict[str, Any]]:
        return [
            {
                "event_id": item.event_id,
                "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
                "org_id": item.org_id,
                "project_id": item.project_id,
                "environment_id": item.environment_id,
                "deployment_id": item.deployment_id,
                "trace_id": item.trace_id,
                "request_id": item.request_id,
                "tool_name": tool.tool_name,
                "tool_status": tool.status,
                "latency_ms": tool.latency_ms,
                "input": tool.input or "",
                "output": tool.output or "",
                "metadata": json.dumps(tool.metadata),
            }
            for tool in item.tool_calls
        ]

    def _retrieval_rows(self, item: LlmEventIn) -> list[dict[str, Any]]:
        return [
            {
                "event_id": item.event_id,
                "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
                "org_id": item.org_id,
                "project_id": item.project_id,
                "environment_id": item.environment_id,
                "deployment_id": item.deployment_id,
                "trace_id": item.trace_id,
                "request_id": item.request_id,
                "retrieval_id": retrieval.retrieval_id,
                "source_id": retrieval.source_id,
                "score": retrieval.score,
                "chunk_text": retrieval.chunk_text,
                "metadata": json.dumps(retrieval.metadata),
            }
            for retrieval in item.retrieval_events
        ]

    def _token_row(self, item: LlmEventIn) -> dict[str, Any]:
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "request_id": item.request_id,
            "provider": item.provider,
            "model": item.model,
            "input_tokens": item.input_tokens,
            "output_tokens": item.output_tokens,
            "total_tokens": item.total_tokens,
        }

    def _latency_row(self, item: LlmEventIn) -> dict[str, Any]:
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "request_id": item.request_id,
            "latency_ms": item.latency.end_to_end_ms,
            "provider_latency_ms": item.latency.provider_ms,
            "ttft_ms": item.latency.ttft_ms,
            "tool_latency_ms": item.latency.tool_ms,
            "retrieval_latency_ms": item.latency.retrieval_ms,
        }

    def _cost_row(self, item: LlmEventIn) -> dict[str, Any]:
        input_cost = item.cost_estimated * (item.input_tokens / max(item.total_tokens, 1))
        output_cost = item.cost_estimated - input_cost
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "request_id": item.request_id,
            "provider": item.provider,
            "model": item.model,
            "cost_estimated": item.cost_estimated,
            "input_cost": round(input_cost, 6),
            "output_cost": round(output_cost, 6),
        }

    def _prompt_row(self, item: LlmEventIn) -> dict[str, Any]:
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "request_id": item.request_id,
            "template_key": item.prompt_template_id,
            "template_version": item.prompt_template_version,
            "prompt_fingerprint": item.prompt_fingerprint,
            "normalized_prompt": item.normalized_prompt,
            "prompt_tokens": len((item.normalized_prompt or "").split()),
        }

    def _error_row(self, item: LlmEventIn) -> dict[str, Any]:
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "request_id": item.request_id,
            "error_type": item.error_type or "unknown",
            "message": json.dumps(item.metadata.get("error", item.error_type or "error")),
            "retry_count": item.retry_count,
            "metadata": json.dumps(item.metadata),
        }

    def _evaluation_rows(self, item: LlmEventIn) -> list[dict[str, Any]]:
        return [
            {
                "event_id": item.event_id,
                "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
                "org_id": item.org_id,
                "project_id": item.project_id,
                "environment_id": item.environment_id,
                "deployment_id": item.deployment_id,
                "trace_id": item.trace_id,
                "request_id": item.request_id,
                "evaluation_type": evaluation.evaluation_type,
                "evaluator_name": evaluation.evaluator_name,
                "evaluator_method": evaluation.evaluator_method,
                "score": evaluation.score,
                "label": 1 if evaluation.label else 0,
                "confidence": evaluation.confidence,
                "reason": evaluation.reason,
                "metadata": json.dumps(evaluation.metadata),
            }
            for evaluation in item.evaluations
        ]

    def _feedback_row(self, item: FeedbackEventIn) -> dict[str, Any]:
        return {
            "event_id": item.event_id,
            "timestamp": item.timestamp.astimezone(timezone.utc).isoformat(),
            "org_id": item.org_id,
            "project_id": item.project_id,
            "environment_id": item.environment_id,
            "deployment_id": item.deployment_id,
            "trace_id": item.trace_id,
            "request_id": item.request_id,
            "score": item.score,
            "sentiment": item.sentiment,
            "comment": item.comment or "",
            "metadata": json.dumps(item.metadata),
        }

