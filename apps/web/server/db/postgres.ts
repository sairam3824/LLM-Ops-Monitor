import { Pool, type QueryResultRow } from 'pg';

import { env } from '@/lib/env';

declare global {
  var __llmopsPgPool: Pool | undefined;
}

const pool = global.__llmopsPgPool ?? new Pool({ connectionString: env.DATABASE_URL });

if (process.env.NODE_ENV !== 'production') {
  global.__llmopsPgPool = pool;
}

export async function pgQuery<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  return pool.query<T>(text, values);
}

export { pool };

