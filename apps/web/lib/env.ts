import { serverEnvSchema } from '@llmops/shared';

const nodeEnv = process.env.NODE_ENV ?? 'development';
const resolvedAppUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const appHost = (() => {
  try {
    return new URL(resolvedAppUrl).hostname;
  } catch {
    return 'localhost';
  }
})();
const allowLocalFallback = nodeEnv !== 'production' || appHost === 'localhost' || appHost === '127.0.0.1';

const parsed = serverEnvSchema.safeParse({
  NODE_ENV: nodeEnv,
  NEXT_PUBLIC_APP_URL: resolvedAppUrl,
  AUTH_SECRET: process.env.AUTH_SECRET ?? (allowLocalFallback ? 'llmops-local-dev-secret-change-me' : undefined),
  AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST ?? (allowLocalFallback ? 'true' : 'false'),
  DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://llmops:llmops@localhost:5432/llmops',
  CLICKHOUSE_URL: process.env.CLICKHOUSE_URL ?? 'http://localhost:8123',
  CLICKHOUSE_DATABASE: process.env.CLICKHOUSE_DATABASE ?? 'llmops',
  REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379',
  INGEST_BASE_URL: process.env.INGEST_BASE_URL ?? 'http://localhost:8000',
  DEMO_AUTH_ENABLED: process.env.DEMO_AUTH_ENABLED ?? (allowLocalFallback ? 'true' : 'false'),
  DEMO_USER_EMAIL: process.env.DEMO_USER_EMAIL ?? (allowLocalFallback ? 'demo@llmops.local' : undefined),
  DEMO_USER_PASSWORD: process.env.DEMO_USER_PASSWORD ?? (allowLocalFallback ? 'demo1234' : undefined),
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  OPENROUTER_BASE_URL: process.env.OPENROUTER_BASE_URL ?? 'https://openrouter.ai/api/v1',
  OPENROUTER_EVALUATOR_MODEL: process.env.OPENROUTER_EVALUATOR_MODEL ?? 'openai/gpt-4o-mini',
});

if (!parsed.success) {
  console.error(parsed.error.flatten().fieldErrors);
  throw new Error('Invalid server environment');
}

export const env = parsed.data;
