import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { PageHero } from '@/components/layout/page-hero';
import { SettingsView } from '@/components/settings/settings-view';
import { getSettingsData } from '@/server/queries/settings';

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.orgId) {
    redirect('/login');
  }
  const data = await getSettingsData(session.user.orgId);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Settings"
        title="Provider readiness, evaluator posture, and ingestion credential hygiene"
        description="Manage operational access and judge configuration from one place, with safe fallbacks when optional providers such as OpenRouter are not enabled."
        badge="Secure by default"
        stats={[
          { label: 'API keys', value: String(data.apiKeys.length) },
          { label: 'Evaluators', value: String(data.evaluatorConfigs.length) },
          { label: 'OpenRouter', value: data.openRouterConfigured ? 'Configured' : 'Optional' },
          { label: 'Mode', value: 'Server-side only' },
        ]}
      />
      <SettingsView data={data} />
    </div>
  );
}
