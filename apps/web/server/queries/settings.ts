import { getOrgMetadata } from '@/server/queries/metadata';

export async function getSettingsData(orgId: string) {
  const metadata = await getOrgMetadata(orgId);

  return {
    apiKeys: metadata.apiKeys,
    evaluatorConfigs: metadata.evaluatorConfigs,
    openRouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
  };
}

