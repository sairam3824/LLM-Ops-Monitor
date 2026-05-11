from __future__ import annotations

import asyncio
import inspect
import time
from dataclasses import dataclass
from functools import wraps
from typing import Any, Awaitable, Callable
from uuid import uuid4

import httpx

from .context import LLMTraceContext
from .models import FeedbackEvent, LatencyBreakdown, MonitorEvent
from .otel import current_trace_id


@dataclass
class ClientConfig:
    base_url: str
    api_key: str
    org_id: str
    project_id: str
    environment_id: str
    deployment_id: str
    project_name: str
    environment_name: str
    deployment_name: str


class LLMOpsClient:
    def __init__(self, **kwargs: str):
        self.config = ClientConfig(**kwargs)
        self._sync_client = httpx.Client(timeout=10)

    def trace(self, route: str, **metadata: Any) -> LLMTraceContext:
        return LLMTraceContext(client=self, route=route, metadata=metadata)

    def monitor(self, route: str, provider: str, model: str):
        def decorator(func: Callable[..., Any]):
            if inspect.iscoroutinefunction(func):
                @wraps(func)
                async def async_wrapper(*args, **kwargs):
                    prompt = kwargs.get("prompt", "") or (args[0] if args else "")
                    start = time.perf_counter()
                    status = "success"
                    error_type = None
                    response_text = ""
                    try:
                        result = await func(*args, **kwargs)
                        response_text = str(result)
                        return result
                    except Exception as exc:
                        status = "error"
                        error_type = exc.__class__.__name__
                        raise
                    finally:
                        await self.amonitor_llm_call(
                            route=route,
                            provider=provider,
                            model=model,
                            prompt_text=str(prompt),
                            response_text=response_text,
                            latency_ms=int((time.perf_counter() - start) * 1000),
                            status=status,
                            error_type=error_type,
                        )

                return async_wrapper

            @wraps(func)
            def sync_wrapper(*args, **kwargs):
                prompt = kwargs.get("prompt", "") or (args[0] if args else "")
                start = time.perf_counter()
                status = "success"
                error_type = None
                response_text = ""
                try:
                    result = func(*args, **kwargs)
                    response_text = str(result)
                    return result
                except Exception as exc:
                    status = "error"
                    error_type = exc.__class__.__name__
                    raise
                finally:
                    self.monitor_llm_call(
                        route=route,
                        provider=provider,
                        model=model,
                        prompt_text=str(prompt),
                        response_text=response_text,
                        latency_ms=int((time.perf_counter() - start) * 1000),
                        status=status,
                        error_type=error_type,
                    )

            return sync_wrapper

        return decorator

    def _build_event(self, **kwargs: Any) -> MonitorEvent:
        latency_ms = int(kwargs.pop("latency_ms"))
        input_tokens = int(kwargs.pop("input_tokens", 0))
        output_tokens = int(kwargs.pop("output_tokens", 0))
        event = MonitorEvent(
            org_id=self.config.org_id,
            project_id=self.config.project_id,
            environment_id=self.config.environment_id,
            deployment_id=self.config.deployment_id,
            trace_id=kwargs.pop("trace_id", current_trace_id() or str(uuid4())),
            session_id=kwargs.pop("session_id", str(uuid4())),
            provider=kwargs.pop("provider"),
            model=kwargs.pop("model"),
            route=kwargs.pop("route"),
            deployment_name=self.config.deployment_name,
            environment_name=self.config.environment_name,
            project_name=self.config.project_name,
            prompt_text=kwargs.pop("prompt_text"),
            response_text=kwargs.pop("response_text", ""),
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=kwargs.pop("total_tokens", input_tokens + output_tokens),
            latency=LatencyBreakdown(end_to_end_ms=latency_ms),
            cost_estimated=kwargs.pop("cost_estimated", None),
            status=kwargs.pop("status", "success"),
            error_type=kwargs.pop("error_type", None),
            tags=kwargs.pop("tags", {}),
            metadata=kwargs.pop("metadata", {}),
            tool_calls=kwargs.pop("tool_calls", []),
            retrieval_events=kwargs.pop("retrieval_events", []),
            spans=kwargs.pop("spans", []),
        )
        return event

    def monitor_llm_call(self, **kwargs: Any) -> dict[str, Any]:
        event = self._build_event(**kwargs)
        return self._post("/v1/events/llm", event.model_dump(by_alias=True, mode="json"))

    async def amonitor_llm_call(self, **kwargs: Any) -> dict[str, Any]:
        event = self._build_event(**kwargs)
        return await self._apost("/v1/events/llm", event.model_dump(by_alias=True, mode="json"))

    def track_feedback(self, trace_id: str, request_id: str, score: int, sentiment: str, comment: str | None = None):
        event = FeedbackEvent(
            org_id=self.config.org_id,
            project_id=self.config.project_id,
            environment_id=self.config.environment_id,
            deployment_id=self.config.deployment_id,
            trace_id=trace_id,
            request_id=request_id,
            score=score,
            sentiment=sentiment,
            comment=comment,
        )
        return self._post("/v1/feedback", event.model_dump(by_alias=True, mode="json"))

    async def atrack_feedback(self, trace_id: str, request_id: str, score: int, sentiment: str, comment: str | None = None):
        event = FeedbackEvent(
            org_id=self.config.org_id,
            project_id=self.config.project_id,
            environment_id=self.config.environment_id,
            deployment_id=self.config.deployment_id,
            trace_id=trace_id,
            request_id=request_id,
            score=score,
            sentiment=sentiment,
            comment=comment,
        )
        return await self._apost("/v1/feedback", event.model_dump(by_alias=True, mode="json"))

    def openrouter_metadata(self, response: dict[str, Any]) -> dict[str, Any]:
        usage = response.get("usage", {})
        return {
            "provider": "openrouter",
            "model": response.get("model", ""),
            "input_tokens": usage.get("prompt_tokens", 0),
            "output_tokens": usage.get("completion_tokens", 0),
            "total_tokens": usage.get("total_tokens", 0),
            "cost_estimated": response.get("cost"),
            "metadata": {"openrouter": response},
        }

    def _post(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        for attempt in range(3):
            response = self._sync_client.post(
                f"{self.config.base_url.rstrip('/')}{path}",
                headers={"x-api-key": self.config.api_key},
                json=payload,
            )
            if response.is_success:
                return response.json()
            time.sleep(0.2 * (attempt + 1))
        response.raise_for_status()
        return {}

    async def _apost(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=10) as client:
            for attempt in range(3):
                response = await client.post(
                    f"{self.config.base_url.rstrip('/')}{path}",
                    headers={"x-api-key": self.config.api_key},
                    json=payload,
                )
                if response.is_success:
                    return response.json()
                await asyncio.sleep(0.2 * (attempt + 1))
            response.raise_for_status()
            return {}


def monitor_llm_call(client: LLMOpsClient, **kwargs: Any) -> dict[str, Any]:
    return client.monitor_llm_call(**kwargs)

