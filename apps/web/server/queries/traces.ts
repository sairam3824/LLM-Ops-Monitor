import { chQuery } from '@/server/db/clickhouse';
import { buildClickhouseFilter, type QueryFilters } from '@/server/queries/helpers';
import { safe } from '@/server/queries/safe';

export async function getTraceList(filters: QueryFilters, search?: string | null) {
  return safe('trace list query', async () => {
    const { whereClause, params } = buildClickhouseFilter(filters);
    const searchClause = search ? ` AND (trace_id ILIKE {search:String} OR route ILIKE {search:String} OR model ILIKE {search:String})` : '';

    return chQuery<{
      timestamp: string;
      project_name: string;
      environment_name: string;
      deployment_name: string;
      trace_id: string;
      request_id: string;
      model: string;
      provider: string;
      route: string;
      total_tokens: number;
      latency_ms: number;
      cost_estimated: number;
      status: string;
      hallucination_flag: number;
    }>(
      `
      SELECT
        timestamp,
        project_name,
        environment_name,
        deployment_name,
        trace_id,
        request_id,
        model,
        provider,
        route,
        total_tokens,
        latency_ms,
        cost_estimated,
        status,
        if(status = 'hallucinated', 1, 0) AS hallucination_flag
      FROM llm_requests
      WHERE ${whereClause}${searchClause}
      ORDER BY timestamp DESC
      LIMIT 100
      `,
      search ? { ...params, search: `%${search}%` } : params,
    );
  }, []);
}

export async function getTraceDetail(orgId: string, traceId: string) {
  return safe('trace detail query', async () => {
    const [request] = await chQuery<any>(
      `
      SELECT *
      FROM llm_requests
      WHERE org_id = {orgId:String} AND trace_id = {traceId:String}
      ORDER BY timestamp DESC
      LIMIT 1
      `,
      { orgId, traceId },
    );

    if (!request) {
      return null;
    }

    const [spans, toolCalls, retrievalEvents, evaluations] = await Promise.all([
      chQuery<any>(
        `
        SELECT *
        FROM llm_spans
        WHERE org_id = {orgId:String} AND trace_id = {traceId:String}
        ORDER BY start_ms ASC
        `,
        { orgId, traceId },
      ),
      chQuery<any>(
        `
        SELECT *
        FROM tool_calls
        WHERE org_id = {orgId:String} AND trace_id = {traceId:String}
        ORDER BY timestamp ASC
        `,
        { orgId, traceId },
      ),
      chQuery<any>(
        `
        SELECT *
        FROM retrieval_events
        WHERE org_id = {orgId:String} AND trace_id = {traceId:String}
        ORDER BY score DESC
        `,
        { orgId, traceId },
      ),
      chQuery<any>(
        `
        SELECT *
        FROM evaluation_events
        WHERE org_id = {orgId:String} AND trace_id = {traceId:String}
        ORDER BY timestamp DESC
        `,
        { orgId, traceId },
      ),
    ]);

    return {
      request,
      spans,
      toolCalls,
      retrievalEvents,
      evaluations,
    };
  }, null);
}
