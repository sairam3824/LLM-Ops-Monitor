import { minutesFromWindow } from '@/lib/utils';

export type QueryFilters = {
  orgId: string;
  projectId?: string | null;
  environmentId?: string | null;
  deploymentId?: string | null;
  provider?: string | null;
  model?: string | null;
  window?: string | null;
};

export function buildClickhouseFilter(filters: QueryFilters) {
  const conditions = ['org_id = {orgId:String}', 'timestamp >= now() - toIntervalMinute({windowMinutes:UInt32})'];
  const params: Record<string, unknown> = {
    orgId: filters.orgId,
    windowMinutes: minutesFromWindow(filters.window ?? '1h'),
  };

  if (filters.projectId) {
    conditions.push('project_id = {projectId:String}');
    params.projectId = filters.projectId;
  }
  if (filters.environmentId) {
    conditions.push('environment_id = {environmentId:String}');
    params.environmentId = filters.environmentId;
  }
  if (filters.deploymentId) {
    conditions.push('deployment_id = {deploymentId:String}');
    params.deploymentId = filters.deploymentId;
  }
  if (filters.provider) {
    conditions.push('provider = {provider:String}');
    params.provider = filters.provider;
  }
  if (filters.model) {
    conditions.push('model = {model:String}');
    params.model = filters.model;
  }

  return {
    whereClause: conditions.join(' AND '),
    params,
  };
}

