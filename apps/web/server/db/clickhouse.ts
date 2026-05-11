import { createClient } from '@clickhouse/client';

import { env } from '@/lib/env';

declare global {
  var __llmopsClickhouse: ReturnType<typeof createClient> | undefined;
}

export const clickhouse =
  global.__llmopsClickhouse ??
  createClient({
    url: env.CLICKHOUSE_URL,
    database: env.CLICKHOUSE_DATABASE,
  });

if (process.env.NODE_ENV !== 'production') {
  global.__llmopsClickhouse = clickhouse;
}

export async function chQuery<T>(query: string, query_params: Record<string, unknown> = {}) {
  const result = await clickhouse.query({
    query,
    query_params,
    format: 'JSONEachRow',
  });

  return result.json<T>();
}

