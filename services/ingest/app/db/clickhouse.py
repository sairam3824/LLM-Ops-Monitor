from __future__ import annotations

import json
from typing import Any

import httpx


class ClickHouseStore:
    def __init__(self, base_url: str, database: str):
        self.base_url = base_url.rstrip("/")
        self.database = database
        self.client = httpx.AsyncClient(timeout=20)

    @classmethod
    async def create(cls, base_url: str, database: str) -> "ClickHouseStore":
        store = cls(base_url, database)
        await store.query("SELECT 1")
        return store

    async def insert_rows(self, table: str, rows: list[dict[str, Any]]) -> None:
        if not rows:
            return

        payload = "\n".join(json.dumps(row, ensure_ascii=False) for row in rows)
        query = f"INSERT INTO {self.database}.{table} FORMAT JSONEachRow"
        response = await self.client.post(f"{self.base_url}/", params={"query": query}, content=payload)
        response.raise_for_status()

    async def query(self, sql: str) -> list[dict[str, Any]]:
        response = await self.client.post(
            f"{self.base_url}/",
            params={"database": self.database, "query": f"{sql} FORMAT JSON"},
        )
        response.raise_for_status()
        payload = response.json()
        return payload.get("data", [])

    async def query_params(self, sql: str, params: dict[str, Any]) -> list[dict[str, Any]]:
        query_params = {"database": self.database, "query": f"{sql} FORMAT JSON"}
        for key, value in params.items():
            query_params[f"param_{key}"] = str(value)
        response = await self.client.post(f"{self.base_url}/", params=query_params)
        response.raise_for_status()
        payload = response.json()
        return payload.get("data", [])

    async def close(self) -> None:
        await self.client.aclose()

