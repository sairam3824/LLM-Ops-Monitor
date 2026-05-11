import { NextResponse } from 'next/server';

import { alertRuleSchema } from '@llmops/shared';

import { auth } from '@/auth';
import { createAlertRule, getAlertRules } from '@/server/queries/alerts';

export const runtime = 'nodejs';

export async function GET() {
  const session = await auth();

  if (!session?.user?.orgId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const data = await getAlertRules(session.user.orgId);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.orgId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = alertRuleSchema.safeParse({
    ...(body as Record<string, unknown>),
    orgId: session.user.orgId,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const rule = await createAlertRule(parsed.data);
  return NextResponse.json(rule, { status: 201 });
}

