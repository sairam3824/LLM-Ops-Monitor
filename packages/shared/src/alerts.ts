import { z } from 'zod';

export const alertMetricSchema = z.enum([
  'latency_p95',
  'error_rate',
  'hallucination_rate',
  'cost_burn',
  'request_volume',
  'prompt_drift_score',
]);

export const alertRuleSchema = z.object({
  id: z.string().uuid().optional(),
  orgId: z.string().uuid(),
  projectId: z.string().uuid().optional().nullable(),
  environmentId: z.string().uuid().optional().nullable(),
  deploymentId: z.string().uuid().optional().nullable(),
  name: z.string().min(3),
  metric: alertMetricSchema,
  condition: z.enum(['gt', 'lt', 'eq']),
  threshold: z.number(),
  windowMinutes: z.number().int().min(1).max(1440).default(5),
  cooldownMinutes: z.number().int().min(1).max(1440).default(15),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  status: z.enum(['active', 'muted', 'resolved']).default('active'),
  channel: z
    .object({
      type: z.enum(['in_app', 'webhook', 'slack']),
      url: z.string().url().optional(),
    })
    .default({ type: 'in_app' }),
});

export const dashboardFilterSchema = z.object({
  projectId: z.string().optional(),
  environmentId: z.string().optional(),
  deploymentId: z.string().optional(),
  provider: z.string().optional(),
  model: z.string().optional(),
  window: z.enum(['15m', '1h', '6h', '24h', '7d']).default('1h'),
});

export type AlertRuleInput = z.infer<typeof alertRuleSchema>;
export type DashboardFilters = z.infer<typeof dashboardFilterSchema>;

