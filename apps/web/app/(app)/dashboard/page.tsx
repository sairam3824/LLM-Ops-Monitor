import { redirect } from 'next/navigation';

import { DashboardView } from '@/components/dashboard/dashboard-view';
import { FilterBar } from '@/components/dashboard/filter-bar';
import { PageHero } from '@/components/layout/page-hero';
import { auth } from '@/auth';
import { getOrgMetadata } from '@/server/queries/metadata';

export default async function DashboardPage({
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
        eyebrow="Live Overview"
        title="Operational health for every request path in your LLM estate"
        description="Track throughput, latency, spend, model mix, evaluator signals, and regressions from a single production-grade command surface."
        badge="Realtime analytics"
        stats={[
          { label: 'Operator mode', value: 'Always on' },
          { label: 'Signals', value: 'Cost + quality + drift' },
          { label: 'Rollups', value: 'ClickHouse powered' },
          { label: 'Scope', value: 'Org to deployment' },
        ]}
      />
      <FilterBar projects={metadata.projects} environments={metadata.environments} deployments={metadata.deployments} />
      <DashboardView queryString={queryString} />
    </div>
  );
}
