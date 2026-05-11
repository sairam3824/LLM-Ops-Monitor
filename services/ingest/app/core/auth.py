from __future__ import annotations

import hashlib
from dataclasses import dataclass

from fastapi import Header, HTTPException, Request, status

from app.db.postgres import PostgresStore


@dataclass
class AuthContext:
    api_key_id: str
    org_id: str
    project_id: str | None
    environment_id: str | None
    scopes: list[str]


def validate_scope(auth_context: AuthContext, *, org_id: str, project_id: str, environment_id: str) -> None:
    if auth_context.org_id != org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Org scope mismatch")
    if auth_context.project_id and auth_context.project_id != project_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project scope mismatch")
    if auth_context.environment_id and auth_context.environment_id != environment_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Environment scope mismatch")


async def require_api_key(
    request: Request,
    x_api_key: str = Header(default="", alias="x-api-key"),
) -> AuthContext:
    services = request.app.state.services
    store: PostgresStore = services.postgres
    if not x_api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing API key")

    digest = hashlib.sha256(x_api_key.encode("utf-8")).hexdigest()
    record = await store.fetchrow(
        """
        SELECT id, org_id, project_id, environment_id, scopes, is_active
        FROM api_keys
        WHERE key_hash = $1
        LIMIT 1
        """,
        digest,
    )

    if not record or not record["is_active"]:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key")

    is_allowed = await services.bus.rate_limit(str(record["id"]), services.settings.default_rate_limit_per_minute)
    if not is_allowed:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Rate limit exceeded")

    await store.execute("UPDATE api_keys SET last_used_at = NOW() WHERE id = $1", record["id"])

    return AuthContext(
        api_key_id=str(record["id"]),
        org_id=str(record["org_id"]),
        project_id=str(record["project_id"]) if record["project_id"] else None,
        environment_id=str(record["environment_id"]) if record["environment_id"] else None,
        scopes=list(record["scopes"] or []),
    )
