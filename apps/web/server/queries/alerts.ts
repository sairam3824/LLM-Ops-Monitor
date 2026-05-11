import { randomUUID } from 'node:crypto';

import type { AlertRuleInput } from '@llmops/shared';

import { pgQuery } from '@/server/db/postgres';
import { fallbackAlertEvents, fallbackAlertRules } from '@/server/queries/fallbacks';
import { pgResultFallback, safe } from '@/server/queries/safe';

export async function getAlertRules(orgId: string) {
  const [rules, events] = await Promise.all([
    safe(
      'alert rules query',
      () => pgQuery(`SELECT * FROM alert_rules WHERE org_id = $1 ORDER BY updated_at DESC`, [orgId]),
      pgResultFallback(fallbackAlertRules),
    ),
    safe(
      'alert events query',
      () => pgQuery(`SELECT * FROM alert_events WHERE org_id = $1 ORDER BY created_at DESC LIMIT 50`, [orgId]),
      pgResultFallback(fallbackAlertEvents),
    ),
  ]);

  return {
    rules: rules.rows,
    events: events.rows,
  };
}

export async function createAlertRule(input: AlertRuleInput) {
  const id = randomUUID();
  const result = await pgQuery(
    `
      INSERT INTO alert_rules (
        id, org_id, project_id, environment_id, deployment_id, name, metric, condition,
        threshold, window_minutes, cooldown_minutes, severity, status, channel
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14::jsonb
      )
      RETURNING *
    `,
    [
      id,
      input.orgId,
      input.projectId ?? null,
      input.environmentId ?? null,
      input.deploymentId ?? null,
      input.name,
      input.metric,
      input.condition,
      input.threshold,
      input.windowMinutes,
      input.cooldownMinutes,
      input.severity,
      input.status,
      JSON.stringify(input.channel),
    ],
  );

  return result.rows[0];
}

export async function updateAlertRule(id: string, orgId: string, input: Partial<AlertRuleInput>) {
  const result = await pgQuery(
    `
      UPDATE alert_rules
      SET
        name = COALESCE($3, name),
        metric = COALESCE($4, metric),
        condition = COALESCE($5, condition),
        threshold = COALESCE($6, threshold),
        window_minutes = COALESCE($7, window_minutes),
        cooldown_minutes = COALESCE($8, cooldown_minutes),
        severity = COALESCE($9, severity),
        status = COALESCE($10, status),
        channel = COALESCE($11::jsonb, channel),
        updated_at = NOW()
      WHERE id = $1 AND org_id = $2
      RETURNING *
    `,
    [
      id,
      orgId,
      input.name ?? null,
      input.metric ?? null,
      input.condition ?? null,
      input.threshold ?? null,
      input.windowMinutes ?? null,
      input.cooldownMinutes ?? null,
      input.severity ?? null,
      input.status ?? null,
      input.channel ? JSON.stringify(input.channel) : null,
    ],
  );

  return result.rows[0] ?? null;
}
