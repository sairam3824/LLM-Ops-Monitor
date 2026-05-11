import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { AlertsView } from '@/components/alerts/alerts-view';
import { PageHero } from '@/components/layout/page-hero';

export default async function AlertsPage() {
  const session = await auth();
  if (!session?.user?.orgId) {
    redirect('/login');
  }

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Alerting"
        title="Escalation rules for latency, spend, quality, and prompt drift"
        description="Define guardrails at the project, environment, or deployment level, then monitor current incidents and mute noise without losing operator context."
        badge="In-app first"
        stats={[
          { label: 'Rule types', value: 'Threshold + anomaly' },
          { label: 'Status', value: 'Active / muted / resolved' },
          { label: 'Scope', value: 'Project to deployment' },
          { label: 'Channels', value: 'In-app + webhook' },
        ]}
      />
      <AlertsView orgId={session.user.orgId} />
    </div>
  );
}
