import Redis from 'ioredis';

import { env } from '@/lib/env';

declare global {
  var __llmopsRedis: Redis | undefined;
}

export const redis =
  global.__llmopsRedis ??
  new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });

if (process.env.NODE_ENV !== 'production') {
  global.__llmopsRedis = redis;
}

export async function ensureRedis() {
  if (redis.status === 'wait') {
    await redis.connect();
  }

  return redis;
}

