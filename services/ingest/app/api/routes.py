from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.core.auth import AuthContext, require_api_key, validate_scope
from app.models.events import BatchLlmEvents, ExternalEvaluationEventIn, FeedbackEventIn, LlmEventIn

router = APIRouter()


@router.get("/health")
async def healthcheck(request: Request):
    await request.app.state.services.clickhouse.query("SELECT 1")
    await request.app.state.services.postgres.fetch("SELECT 1")
    return {"status": "ok"}


@router.post("/v1/events/llm")
async def ingest_llm_event(
    payload: LlmEventIn,
    request: Request,
    auth_context: AuthContext = Depends(require_api_key),
):
    validate_scope(
        auth_context,
        org_id=payload.org_id,
        project_id=payload.project_id,
        environment_id=payload.environment_id,
    )
    accepted = await request.app.state.services.ingestion.ingest_event(payload)
    return {"accepted": accepted, "orgId": auth_context.org_id}


@router.post("/v1/events/batch")
async def ingest_batch(
    payload: BatchLlmEvents,
    request: Request,
    auth_context: AuthContext = Depends(require_api_key),
):
    accepted = 0
    for event in payload.events:
        validate_scope(
            auth_context,
            org_id=event.org_id,
            project_id=event.project_id,
            environment_id=event.environment_id,
        )
        accepted += 1 if await request.app.state.services.ingestion.ingest_event(event) else 0
    return {"accepted": accepted, "orgId": auth_context.org_id}


@router.post("/v1/feedback")
async def ingest_feedback(
    payload: FeedbackEventIn,
    request: Request,
    auth_context: AuthContext = Depends(require_api_key),
):
    validate_scope(
        auth_context,
        org_id=payload.org_id,
        project_id=payload.project_id,
        environment_id=payload.environment_id,
    )
    accepted = await request.app.state.services.ingestion.ingest_feedback(payload)
    await request.app.state.services.postgres.execute(
        """
        INSERT INTO feedback_events (
          id, org_id, project_id, environment_id, deployment_id, trace_id, request_id,
          score, sentiment, comment, metadata
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
        ON CONFLICT DO NOTHING
        """,
        payload.event_id,
        payload.org_id,
        payload.project_id,
        payload.environment_id,
        payload.deployment_id,
        payload.trace_id,
        payload.request_id,
        payload.score,
        payload.sentiment,
        payload.comment,
        "{}",
    )
    return {"accepted": accepted, "orgId": auth_context.org_id}


@router.post("/v1/evaluations")
async def ingest_external_evaluation(
    payload: ExternalEvaluationEventIn,
    request: Request,
    auth_context: AuthContext = Depends(require_api_key),
):
    validate_scope(
        auth_context,
        org_id=payload.org_id,
        project_id=payload.project_id,
        environment_id=payload.environment_id,
    )
    event = LlmEventIn(
        event_id=payload.event_id,
        timestamp=payload.timestamp,
        org_id=payload.org_id,
        project_id=payload.project_id,
        environment_id=payload.environment_id,
        deployment_id=payload.deployment_id,
        trace_id=payload.trace_id,
        session_id=payload.trace_id,
        request_id=payload.request_id,
        provider="external",
        model="external",
        route="external_evaluation",
        deployment_name="external",
        environment_name="external",
        project_name="external",
        prompt_text="",
        response_text="",
        latency={"end_to_end_ms": 0},
    )
    await request.app.state.services.ingestion.record_evaluation(event, [payload.result])
    return {"accepted": True, "orgId": auth_context.org_id}
