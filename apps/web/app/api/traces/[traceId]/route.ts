import { NextResponse } from 'next/server';

import { auth } from '@/auth';
import { getTraceDetail } from '@/server/queries/traces';

export const runtime = 'nodejs';

export async function GET(_request: Request, context: { params: Promise<{ traceId: string }> }) {
  const session = await auth();

  if (!session?.user?.orgId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { traceId } = await context.params;
  const trace = await getTraceDetail(session.user.orgId, traceId);

  if (!trace) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(trace);
}

