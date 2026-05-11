# SDK Usage

## Install locally

From the repo root:

```bash
pip install -e packages/sdk-python
```

## Basic client

```python
from llmops_monitor import LLMOpsClient

client = LLMOpsClient(
    base_url="http://127.0.0.1:8000",
    api_key="llmops_demo_local_secret",
    org_id="00000000-0000-0000-0000-000000000001",
    project_id="00000000-0000-0000-0000-000000000101",
    environment_id="00000000-0000-0000-0000-000000000201",
    deployment_id="00000000-0000-0000-0000-000000000301",
    project_name="Support Copilot",
    environment_name="Production",
    deployment_name="support-prod-primary",
)
```

## Track one LLM call

```python
client.monitor_llm_call(
    route="/chat/support",
    provider="openai",
    model="gpt-4o-mini",
    prompt_text="Summarize the refund policy",
    response_text="Annual plans allow 30-day refunds.",
    input_tokens=240,
    output_tokens=88,
    latency_ms=812,
)
```

## Context manager

```python
with client.trace("rag.answer") as trace:
    trace.log(
        provider="google",
        model="gemini-2.0-flash",
        prompt_text="Can I get a refund on an annual plan?",
        response_text="Annual plans allow 30-day refunds. Source: doc-241",
        retrieval_events=[...],
    )
```

## Decorator

```python
@client.monitor(route="/fastapi/answer", provider="openai", model="gpt-4o-mini")
async def answer(prompt: str):
    return f"Answering: {prompt}"
```

## Feedback

```python
client.track_feedback(trace_id=trace_id, request_id=request_id, score=1, sentiment="up")
```

## OpenTelemetry

The SDK exposes `current_trace_id()` via `llmops_monitor.otel` and automatically uses the current trace id when present.

## Examples

See:

- `packages/sdk-python/examples/plain_python.py`
- `packages/sdk-python/examples/fastapi_app.py`
- `packages/sdk-python/examples/langchain_style.py`
- `packages/sdk-python/examples/rag_logging.py`

