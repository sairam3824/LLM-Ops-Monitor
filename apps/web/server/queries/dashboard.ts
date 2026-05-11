import { chQuery } from '@/server/db/clickhouse';
import { emptyDashboardData } from '@/server/queries/fallbacks';
import { buildClickhouseFilter, type QueryFilters } from '@/server/queries/helpers';
import { safe } from '@/server/queries/safe';

type DashboardData = {
  overview: {
    requests: number;
    rpm: number;
    total_tokens: number;
    input_tokens: number;
    output_tokens: number;
    avg_cost: number;
    total_cost: number;
    error_rate: number;
    p50: number;
    p95: number;
    p99: number;
    hallucination_rate: number;
  };
  timeseries: Array<{
    bucket: string;
    requests: number;
    cost: number;
    p95_latency: number;
    error_rate: number;
    hallucination_rate: number;
    total_tokens: number;
  }>;
  modelDistribution: Array<{
    provider: string;
    model: string;
    requests: number;
    total_cost: number;
  }>;
  environmentBreakdown: Array<{
    environment_name: string;
    requests: number;
    total_cost: number;
    error_rate: number;
  }>;
  topFailingDeployments: Array<{
    deployment_name: string;
    errors: number;
    error_rate: number;
    p95_latency: number;
  }>;
  topExpensiveDeployments: Array<{
    deployment_name: string;
    total_cost: number;
    avg_cost: number;
    total_tokens: number;
  }>;
  anomaly: {
    deployment_name: string;
    anomaly_score: number;
    metric: string;
    current_value: number;
    baseline_value: number;
  } | null;
};

export async function getDashboardData(filters: QueryFilters): Promise<DashboardData> {
  return safe<DashboardData>('dashboard query', async () => {
    const { whereClause, params } = buildClickhouseFilter(filters);

    const [overview] = await chQuery<{
      requests: number;
      rpm: number;
      total_tokens: number;
      input_tokens: number;
      output_tokens: number;
      avg_cost: number;
      total_cost: number;
      error_rate: number;
      p50: number;
      p95: number;
      p99: number;
      hallucination_rate: number;
    }>(
      `
      SELECT
        count() AS requests,
        count() / greatest({windowMinutes:UInt32}, 1) AS rpm,
        sum(total_tokens) AS total_tokens,
        sum(input_tokens) AS input_tokens,
        sum(output_tokens) AS output_tokens,
        avg(cost_estimated) AS avg_cost,
        sum(cost_estimated) AS total_cost,
        countIf(status != 'success') / greatest(count(), 1) AS error_rate,
        quantileTDigest(0.5)(latency_ms) AS p50,
        quantileTDigest(0.95)(latency_ms) AS p95,
        quantileTDigest(0.99)(latency_ms) AS p99,
        avg(if(status = 'hallucinated', 1, 0)) AS hallucination_rate
      FROM llm_requests
      WHERE ${whereClause}
      `,
      params,
    );

    const timeseries = await chQuery<{
      bucket: string;
      requests: number;
      cost: number;
      p95_latency: number;
      error_rate: number;
      hallucination_rate: number;
      total_tokens: number;
    }>(
      `
      SELECT
        toStartOfMinute(timestamp) AS bucket,
        count() AS requests,
        sum(cost_estimated) AS cost,
        quantileTDigest(0.95)(latency_ms) AS p95_latency,
        countIf(status != 'success') / greatest(count(), 1) AS error_rate,
        avg(if(status = 'hallucinated', 1, 0)) AS hallucination_rate,
        sum(total_tokens) AS total_tokens
      FROM llm_requests
      WHERE ${whereClause}
      GROUP BY bucket
      ORDER BY bucket ASC
      `,
      params,
    );

    const modelDistribution = await chQuery<{
      provider: string;
      model: string;
      requests: number;
      total_cost: number;
    }>(
      `
      SELECT provider, model, count() AS requests, sum(cost_estimated) AS total_cost
      FROM llm_requests
      WHERE ${whereClause}
      GROUP BY provider, model
      ORDER BY requests DESC
      LIMIT 8
      `,
      params,
    );

    const environmentBreakdown = await chQuery<{
      environment_name: string;
      requests: number;
      total_cost: number;
      error_rate: number;
    }>(
      `
      SELECT
        environment_name,
        count() AS requests,
        sum(cost_estimated) AS total_cost,
        countIf(status != 'success') / greatest(count(), 1) AS error_rate
      FROM llm_requests
      WHERE ${whereClause}
      GROUP BY environment_name
      ORDER BY requests DESC
      `,
      params,
    );

    const topFailingDeployments = await chQuery<{
      deployment_name: string;
      errors: number;
      error_rate: number;
      p95_latency: number;
    }>(
      `
      SELECT
        deployment_name,
        countIf(status != 'success') AS errors,
        countIf(status != 'success') / greatest(count(), 1) AS error_rate,
        quantileTDigest(0.95)(latency_ms) AS p95_latency
      FROM llm_requests
      WHERE ${whereClause}
      GROUP BY deployment_name
      ORDER BY errors DESC, error_rate DESC
      LIMIT 5
      `,
      params,
    );

    const topExpensiveDeployments = await chQuery<{
      deployment_name: string;
      total_cost: number;
      avg_cost: number;
      total_tokens: number;
    }>(
      `
      SELECT
        deployment_name,
        sum(cost_estimated) AS total_cost,
        avg(cost_estimated) AS avg_cost,
        sum(total_tokens) AS total_tokens
      FROM llm_requests
      WHERE ${whereClause}
      GROUP BY deployment_name
      ORDER BY total_cost DESC
      LIMIT 5
      `,
      params,
    );

    const anomalyBanner = await chQuery<{
      deployment_name: string;
      anomaly_score: number;
      metric: string;
      current_value: number;
      baseline_value: number;
    }>(
      `
      WITH recent AS (
        SELECT deployment_name, avg(latency_ms) AS current_latency, avg(cost_estimated) AS current_cost, count() AS current_requests
        FROM llm_requests
        WHERE ${whereClause}
        GROUP BY deployment_name
      ),
      baseline AS (
        SELECT
          deployment_name,
          avg(latency_ms) AS baseline_latency,
          avg(cost_estimated) AS baseline_cost,
          avg(toFloat64(1)) AS baseline_requests
        FROM llm_requests
        WHERE org_id = {orgId:String}
          AND timestamp BETWEEN now() - toIntervalDay(7) AND now() - toIntervalHour(1)
        GROUP BY deployment_name
      )
      SELECT
        recent.deployment_name AS deployment_name,
        greatest(
          abs((recent.current_latency - baseline.baseline_latency) / greatest(baseline.baseline_latency, 1)),
          abs((recent.current_cost - baseline.baseline_cost) / greatest(baseline.baseline_cost, 0.0001))
        ) AS anomaly_score,
        if(recent.current_latency > baseline.baseline_latency, 'latency', 'cost') AS metric,
        if(recent.current_latency > baseline.baseline_latency, recent.current_latency, recent.current_cost) AS current_value,
        if(recent.current_latency > baseline.baseline_latency, baseline.baseline_latency, baseline.baseline_cost) AS baseline_value
      FROM recent
      INNER JOIN baseline USING (deployment_name)
      ORDER BY anomaly_score DESC
      LIMIT 1
      `,
      { orgId: filters.orgId, ...params },
    );

    return {
      overview: overview ?? emptyDashboardData.overview,
      timeseries,
      modelDistribution,
      environmentBreakdown,
      topFailingDeployments,
      topExpensiveDeployments,
      anomaly: anomalyBanner[0] ?? null,
    };
  }, emptyDashboardData);
}
