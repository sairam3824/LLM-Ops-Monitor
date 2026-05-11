from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any
from uuid import uuid4


@dataclass
class LLMTraceContext:
    client: Any
    route: str
    metadata: dict
    trace_id: str = field(default_factory=lambda: str(uuid4()))
    session_id: str = field(default_factory=lambda: str(uuid4()))
    start_time: float = field(default_factory=time.perf_counter)

    def __enter__(self):
        return self

    def log(
        self,
        *,
        provider: str,
        model: str,
        prompt_text: str,
        response_text: str,
        input_tokens: int = 0,
        output_tokens: int = 0,
        status: str = "success",
        error_type: str | None = None,
        retrieval_events: list[dict] | None = None,
        tool_calls: list[dict] | None = None,
        tags: dict[str, str] | None = None,
    ):
        latency_ms = int((time.perf_counter() - self.start_time) * 1000)
        return self.client.monitor_llm_call(
            trace_id=self.trace_id,
            session_id=self.session_id,
            route=self.route,
            provider=provider,
            model=model,
            prompt_text=prompt_text,
            response_text=response_text,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            latency_ms=latency_ms,
            status=status,
            error_type=error_type,
            retrieval_events=retrieval_events or [],
            tool_calls=tool_calls or [],
            tags=tags or {},
            metadata=self.metadata,
        )

    def __exit__(self, exc_type, exc, tb):
        return False

