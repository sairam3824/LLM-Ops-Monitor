from __future__ import annotations

import asyncio
import random
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import httpx

BASE_URL = "http://127.0.0.1:8000"
API_KEY = "llmops_demo_local_secret"

PROJECTS = [
    {
        "project_id": "00000000-0000-0000-0000-000000000101",
        "project_name": "Support Copilot",
        "environment_id": "00000000-0000-0000-0000-000000000201",
        "environment_name": "Production",
        "deployment_id": "00000000-0000-0000-0000-000000000301",
        "deployment_name": "support-prod-primary",
        "provider": "openai",
        "model": "gpt-4o-mini",
        "route": "/chat/support",
        "template_id": "support_answer",
        "template_version": "v12",
    },
    {
        "project_id": "00000000-0000-0000-0000-000000000102",
        "project_name": "RAG Search",
        "environment_id": "00000000-0000-0000-0000-000000000203",
        "environment_name": "Production",
        "deployment_id": "00000000-0000-0000-0000-000000000303",
        "deployment_name": "rag-prod",
        "provider": "google",
        "model": "gemini-2.0-flash",
        "route": "/rag/answer",
        "template_id": "rag_grounded_answer",
        "template_version": "v7",
    },
]


def make_event(offset_minutes: int):
    project = random.choice(PROJECTS)
    input_tokens = random.randint(250, 1900)
    output_tokens = random.randint(120, 950)
    total_tokens = input_tokens + output_tokens
    latency_ms = max(180, int(random.gauss(1200, 450)))
    hallucinated = random.random() < 0.09
    errored = random.random() < 0.05
    status = "success"
    error_type = None
    if hallucinated:
        status = "hallucinated"
    if errored:
        status = "error"
        error_type = random.choice(["timeout", "provider_429", "guardrail_reject"])

    prompt = (
        "You are a grounded assistant. Use retrieved context and cite source ids."
        if project["project_name"] == "RAG Search"
        else "You are a helpful support copilot. Be concise, cite policy, and escalate billing exceptions."
    )
    if random.random() < 0.13:
        prompt += " Mention launch campaign terms if the user seems confused."

    retrieval_events = []
    if project["project_name"] == "RAG Search":
        retrieval_events = [
            {
                "retrievalId": str(uuid4()),
                "sourceId": f"doc-{random.randint(100, 999)}",
                "score": round(random.uniform(0.71, 0.98), 3),
                "chunkText": "The refund policy allows 30-day returns on annual plans and excludes custom enterprise contracts.",
                "metadata": {"collection": "policies"},
            }
        ]

    response = (
        "The refund policy allows 30-day returns on annual plans. Source: doc-241."
        if not hallucinated
        else "The refund policy guarantees full refunds on any plan for 90 days without question."
    )

    timestamp = (datetime.now(timezone.utc) - timedelta(minutes=offset_minutes)).isoformat()

    return {
        "eventId": str(uuid4()),
        "timestamp": timestamp,
        "orgId": "00000000-0000-0000-0000-000000000001",
        "projectId": project["project_id"],
        "environmentId": project["environment_id"],
        "deploymentId": project["deployment_id"],
        "traceId": str(uuid4()),
        "sessionId": str(uuid4()),
        "requestId": str(uuid4()),
        "provider": project["provider"],
        "model": project["model"],
        "route": project["route"],
        "useCase": "qa" if project["project_name"] == "RAG Search" else "support",
        "deploymentName": project["deployment_name"],
        "environmentName": project["environment_name"],
        "projectName": project["project_name"],
        "promptTemplateId": project["template_id"],
        "promptTemplateVersion": project["template_version"],
        "promptText": prompt,
        "responseText": response if status != "error" else "",
        "inputTokens": input_tokens,
        "outputTokens": output_tokens if status != "error" else 0,
        "totalTokens": total_tokens if status != "error" else input_tokens,
        "latency": {
            "endToEndMs": latency_ms,
            "providerMs": max(80, latency_ms - random.randint(40, 140)),
            "ttftMs": random.randint(80, 420),
            "toolMs": random.randint(0, 140),
            "retrievalMs": random.randint(0, 90),
        },
        "costEstimated": round(total_tokens / 1000 * 0.0017, 6),
        "cacheStatus": "hit" if random.random() < 0.12 else "miss",
        "status": status,
        "errorType": error_type,
        "retryCount": random.randint(0, 2),
        "tags": {"region": random.choice(["us-east-1", "eu-west-1"]), "tier": random.choice(["gold", "free"])},
        "metadata": {"sampleData": True, "customerSegment": random.choice(["enterprise", "growth", "mid-market"])},
        "toolCalls": [
            {
                "toolName": "policy_lookup",
                "status": "success",
                "latencyMs": random.randint(25, 130),
                "input": "refund policy annual plan",
                "output": "Matched policy section 4.2",
                "metadata": {"sampleData": True},
            }
        ],
        "retrievalEvents": retrieval_events,
        "spans": [
            {
                "spanId": str(uuid4()),
                "spanName": "provider_call",
                "spanType": "llm",
                "startMs": 0,
                "endMs": latency_ms - 25,
                "latencyMs": latency_ms - 25,
                "status": "error" if status == "error" else "success",
                "metadata": {"sampleData": True},
            }
        ],
        "evaluations": [],
    }


async def main():
    async with httpx.AsyncClient(timeout=30) as client:
        events = [make_event(offset) for offset in range(720)]
        for batch_start in range(0, len(events), 50):
            batch = {"events": events[batch_start : batch_start + 50]}
            response = await client.post(
                f"{BASE_URL}/v1/events/batch",
                headers={"x-api-key": API_KEY},
                json=batch,
            )
            response.raise_for_status()


if __name__ == "__main__":
    asyncio.run(main())

