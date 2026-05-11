import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { PageHero } from '@/components/layout/page-hero';
import { PromptsView } from '@/components/prompts/prompts-view';
import { getPromptInsights } from '@/server/queries/prompts';

export default async function PromptsPage() {
  const session = await auth();
  if (!session?.user?.orgId) {
    redirect('/login');
  }
  const data = await getPromptInsights(session.user.orgId);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Prompt Governance"
        title="Version prompt assets and watch for drift before quality slips"
        description="Track template revisions, frequency shifts, and fingerprint volatility to see when prompting behavior changes faster than your evaluation posture."
        badge="Drift intelligence"
        stats={[
          { label: 'Templates', value: String(data.templates.length) },
          { label: 'Drift clusters', value: String(data.drift.length) },
          { label: 'Method', value: 'Lexical fingerprints' },
          { label: 'Surface', value: 'Template + ad hoc' },
        ]}
      />
      <PromptsView data={data} />
    </div>
  );
}
