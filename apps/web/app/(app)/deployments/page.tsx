import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { DeploymentsView } from '@/components/deployments/deployments-view';
import { PageHero } from '@/components/layout/page-hero';
import { getDeploymentOverview } from '@/server/queries/deployments';

export default async function DeploymentsPage() {
  const session = await auth();
  if (!session?.user?.orgId) {
    redirect('/login');
  }
  const data = await getDeploymentOverview(session.user.orgId);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Deployments"
        title="Track endpoint health, provider mix, and regression posture"
        description="See how each deployment is performing across latency, reliability, hallucination estimates, and burn so rollouts stay grounded in production evidence."
        badge="Inventory + health"
        stats={[
          { label: 'Deployments', value: String(data.deployments.length) },
          { label: 'Providers', value: String(new Set(data.deployments.map((item: any) => item.provider)).size || 0) },
          { label: 'Health view', value: '24h metrics' },
          { label: 'Lens', value: 'Ops + cost + quality' },
        ]}
      />
      <DeploymentsView data={data} />
    </div>
  );
}
