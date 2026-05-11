import { NextResponse } from 'next/server';

import { auth } from '@/auth';
import { getTraceList } from '@/server/queries/traces';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const session = await auth();

  if (!session?.user?.orgId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);

  const traces = await getTraceList(
    {
      orgId: session.user.orgId,
      projectId: searchParams.get('projectId'),
      environmentId: searchParams.get('environmentId'),
      deploymentId: searchParams.get('deploymentId'),
      provider: searchParams.get('provider'),
      model: searchParams.get('model'),
      window: searchParams.get('window'),
    },
    searchParams.get('search'),
  );

  return NextResponse.json({ traces });
}

