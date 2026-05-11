import { chQuery } from '@/server/db/clickhouse';
import { pgQuery } from '@/server/db/postgres';
import { fallbackPromptTemplates } from '@/server/queries/fallbacks';
import { pgResultFallback, safe } from '@/server/queries/safe';

export async function getPromptInsights(orgId: string) {
  const [templates, drift] = await Promise.all([
    safe(
      'prompt templates query',
      () => pgQuery(`SELECT * FROM prompt_templates WHERE org_id = $1 ORDER BY created_at DESC`, [orgId]),
      pgResultFallback(fallbackPromptTemplates),
    ),
    safe(
      'prompt drift query',
      () =>
        chQuery<{
          deployment_id: string;
          template_key: string;
          template_version: string;
          prompt_fingerprint: string;
          requests: number;
          prompt_tokens: number;
          drift_score: number;
        }>(
          `
        WITH recent AS (
          SELECT
            deployment_id,
            coalesce(template_key, 'adhoc') AS template_key,
            coalesce(template_version, 'unknown') AS template_version,
            prompt_fingerprint,
            count() AS requests,
            avg(prompt_tokens) AS prompt_tokens
          FROM prompt_fingerprint_events
          WHERE org_id = {orgId:String}
            AND timestamp >= now() - toIntervalDay(2)
          GROUP BY deployment_id, template_key, template_version, prompt_fingerprint
        ),
        historical AS (
          SELECT
            deployment_id,
            coalesce(template_key, 'adhoc') AS template_key,
            uniq(prompt_fingerprint) AS historical_fingerprints
          FROM prompt_fingerprint_events
          WHERE org_id = {orgId:String}
            AND timestamp BETWEEN now() - toIntervalDay(14) AND now() - toIntervalDay(2)
          GROUP BY deployment_id, template_key
        )
        SELECT
          recent.deployment_id,
          recent.template_key,
          recent.template_version,
          recent.prompt_fingerprint,
          recent.requests,
          toUInt32(recent.prompt_tokens) AS prompt_tokens,
          round(recent.requests / greatest(historical.historical_fingerprints, 1), 3) AS drift_score
        FROM recent
        LEFT JOIN historical
          ON recent.deployment_id = historical.deployment_id
         AND recent.template_key = historical.template_key
        ORDER BY drift_score DESC, requests DESC
        LIMIT 25
          `,
          { orgId },
        ),
      [],
    ),
  ]);

  return {
    templates: templates.rows,
    drift,
  };
}
