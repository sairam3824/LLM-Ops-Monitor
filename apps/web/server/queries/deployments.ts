import { chQuery } from '@/server/db/clickhouse';
import { pgQuery } from '@/server/db/postgres';
import { fallbackMetadata } from '@/server/queries/fallbacks';
import { pgResultFallback, safe } from '@/server/queries/safe';

export async function getDeploymentOverview(orgId: string) {
  const [deployments, metrics] = await Promise.all([
    safe(
      'deployment metadata query',
      () =>
        pgQuery(
          `
        SELECT d.*, p.name AS project_name, e.name AS environment_name
        FROM deployments d
        INNER JOIN projects p ON p.id = d.project_id
        INNER JOIN environments e ON e.id = d.environment_id
        WHERE d.org_id = $1
        ORDER BY d.created_at DESC
      `,
          [orgId],
        ),
      pgResultFallback(
        fallbackMetadata.deployments.map((deployment) => ({
          ...deployment,
          project_name: fallbackMetadata.projects.find((project) => project.id === deployment.project_id)?.name ?? 'Project',
          environment_name: fallbackMetadata.environments.find((environment) => environment.id === deployment.environment_id)?.name ?? 'Environment',
        })),
      ),
    ),
    safe(
      'deployment metrics query',
      () =>
        chQuery<{
          deployment_id: string;
          requests: number;
          error_rate: number;
          p95_latency: number;
          hallucination_rate: number;
          total_cost: number;
        }>(
          `
        SELECT
          deployment_id,
          count() AS requests,
          countIf(status != 'success') / greatest(count(), 1) AS error_rate,
          quantileTDigest(0.95)(latency_ms) AS p95_latency,
          avg(if(status = 'hallucinated', 1, 0)) AS hallucination_rate,
          sum(cost_estimated) AS total_cost
        FROM llm_requests
        WHERE org_id = {orgId:String}
          AND timestamp >= now() - toIntervalHour(24)
        GROUP BY deployment_id
          `,
          { orgId },
        ),
      [],
    ),
  ]);

  return {
    deployments: deployments.rows.map((deployment) => ({
      ...deployment,
      metrics: metrics.find((metric) => metric.deployment_id === deployment.id) ?? null,
    })),
  };
}
