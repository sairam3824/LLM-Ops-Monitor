import { redirect } from 'next/navigation';

import { TracesView } from '@/components/traces/traces-view';
import { FilterBar } from '@/components/dashboard/filter-bar';
import { PageHero } from '@/components/layout/page-hero';
import { auth } from '@/auth';
import { getOrgMetadata } from '@/server/queries/metadata';

export default async function TracesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth();
  if (!session?.user?.orgId) {
    redirect('/login');
  }
  const metadata = await getOrgMetadata(session.user.orgId);
  const params = await searchParams;
  const queryString = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (typeof value === 'string' ? [[key, value]] : [])),
  ).toString();

  return (
    <div>
      <PageHero
        eyebrow="Trace Explorer"
        title="Inspect individual LLM requests like an investigation workspace"
        description="Search by route, model, or trace id, then drill into prompt resolution, retries, tools, retrieval context, latency segments, and evaluator output."
        badge="Deep request forensics"
        stats={[
          { label: 'Views', value: 'Timeline + raw metadata' },
          { label: 'Coverage', value: 'Prompt to response' },
          { label: 'Signals', value: 'Tokens, cost, status' },
          { label: 'Purpose', value: 'Root-cause faster' },
        ]}
      />
      <FilterBar projects={metadata.projects} environments={metadata.environments} deployments={metadata.deployments} />
      <TracesView queryString={queryString} />
    </div>
  );
}
