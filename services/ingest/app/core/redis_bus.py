from __future__ import annotations

from redis.asyncio import Redis


class RedisBus:
    def __init__(self, redis: Redis):
        self.redis = redis

    @classmethod
    def create(cls, redis_url: str) -> "RedisBus":
        return cls(Redis.from_url(redis_url, decode_responses=True))

    async def publish_live(self, payload: str) -> None:
        await self.redis.publish("llmops:live", payload)

    async def mark_idempotent(self, key: str) -> bool:
        return bool(await self.redis.set(f"idempotency:{key}", "1", ex=86400, nx=True))

    async def rate_limit(self, api_key_id: str, limit: int) -> bool:
        key = f"ratelimit:{api_key_id}"
        pipe = self.redis.pipeline()
        pipe.incr(key)
        pipe.expire(key, 60)
        results = await pipe.execute()
        return int(results[0]) <= limit

    async def close(self) -> None:
        await self.redis.aclose()

