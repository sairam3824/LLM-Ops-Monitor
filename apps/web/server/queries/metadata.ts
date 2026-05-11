import { pgQuery } from '@/server/db/postgres';
import { fallbackMetadata } from '@/server/queries/fallbacks';
import { pgResultFallback, safe } from '@/server/queries/safe';

export async function getOrgMetadata(orgId: string) {
  const [projects, environments, deployments, apiKeys, evaluatorConfigs] = await Promise.all([
    safe(
      'projects metadata query',
      () =>
        pgQuery<{ id: string; name: string; slug: string; description: string | null }>(
          `SELECT id, name, slug, description FROM projects WHERE org_id = $1 ORDER BY name ASC`,
          [orgId],
        ),
      pgResultFallback(fallbackMetadata.projects),
    ),
    safe(
      'environments metadata query',
      () =>
        pgQuery<{ id: string; project_id: string; name: string; slug: string }>(
          `SELECT id, project_id, name, slug FROM environments WHERE org_id = $1 ORDER BY name ASC`,
          [orgId],
        ),
      pgResultFallback(fallbackMetadata.environments),
    ),
    safe(
      'deployments metadata query',
      () =>
        pgQuery<{
          id: string;
          project_id: string;
          environment_id: string;
          name: string;
          provider: string;
          model: string;
          endpoint: string | null;
          is_active: boolean;
        }>(
          `SELECT id, project_id, environment_id, name, provider, model, endpoint, is_active FROM deployments WHERE org_id = $1 ORDER BY created_at DESC`,
          [orgId],
        ),
      pgResultFallback(fallbackMetadata.deployments),
    ),
    safe(
      'api keys metadata query',
      () => pgQuery(`SELECT id, label, key_prefix, scopes, is_active, last_used_at, created_at FROM api_keys WHERE org_id = $1 ORDER BY created_at DESC`, [orgId]),
      pgResultFallback(fallbackMetadata.apiKeys),
    ),
    safe(
      'evaluator configs metadata query',
      () =>
        pgQuery(
          `SELECT id, project_id, deployment_id, name, evaluator_type, is_enabled, config, created_at FROM evaluator_configs WHERE org_id = $1 ORDER BY created_at DESC`,
          [orgId],
        ),
      pgResultFallback(fallbackMetadata.evaluatorConfigs),
    ),
  ]);

  return {
    projects: projects.rows,
    environments: environments.rows,
    deployments: deployments.rows,
    apiKeys: apiKeys.rows,
    evaluatorConfigs: evaluatorConfigs.rows,
  };
}
