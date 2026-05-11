import { z } from 'zod';

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  AUTH_SECRET: z.string().min(16),
  AUTH_TRUST_HOST: z.coerce.boolean().default(false),
  DATABASE_URL: z.string().min(1),
  CLICKHOUSE_URL: z.string().url(),
  CLICKHOUSE_DATABASE: z.string().default('llmops'),
  REDIS_URL: z.string().min(1),
  INGEST_BASE_URL: z.string().url(),
  DEMO_AUTH_ENABLED: z.coerce.boolean().default(false),
  DEMO_USER_EMAIL: z.string().email().optional(),
  DEMO_USER_PASSWORD: z.string().min(8).optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_EVALUATOR_MODEL: z.string().default('openai/gpt-4o-mini'),
});

export const ingestionEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  CLICKHOUSE_URL: z.string().url(),
  CLICKHOUSE_DATABASE: z.string().default('llmops'),
  REDIS_URL: z.string().min(1),
  INGEST_SHARED_SECRET: z.string().min(8),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_EVALUATOR_MODEL: z.string().default('openai/gpt-4o-mini'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type IngestionEnv = z.infer<typeof ingestionEnvSchema>;
