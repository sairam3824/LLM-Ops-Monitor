'use client';

import { useCallback } from 'react';
import { AlertTriangle, BarChart3, CircleOff, RefreshCw, Sparkles } from 'lucide-react';
import useSWR, { useSWRConfig } from 'swr';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { useLiveMetrics } from '@/hooks/use-live-metrics';
import { formatNumber, formatUsd } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Unable to load dashboard');
  return response.json();
};

function MetricCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  accent: string;
}) {
  return (
    <Card className="overflow-hidden">
      <CardBody className="relative space-y-3">
        <div className={`absolute inset-x-0 top-0 h-1 ${accent}`} />
        <p className="eyebrow">{label}</p>
        <p className="font-display text-5xl font-semibold tracking-[-0.05em] text-white">{value}</p>
        <p className="text-sm leading-6 text-muted">{detail}</p>
      </CardBody>
    </Card>
  );
}

function EmptyAnalyticsState({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: typeof Sparkles;
}) {
  return (
    <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-white/10 bg-[radial-gradient(circle_at_top,rgba(84,214,185,0.08),transparent_40%)] px-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
        <Icon className="h-5 w-5 text-accent" />
      </div>
      <p className="mt-4 font-display text-2xl font-semibold tracking-[-0.04em] text-white">{title}</p>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>
    </div>
  );
}

export function DashboardView({ queryString }: { queryString: string }) {
  const key = `/api/metrics/dashboard?${queryString}`;
  const { mutate } = useSWRConfig();
  const { data, error, isLoading } = useSWR(key, fetcher, { refreshInterval: 30000 });

  const refresh = useCallback(() => {
    mutate(key);
  }, [key, mutate]);

  useLiveMetrics(refresh);

  if (error) {
    return <div className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm text-rose-100">Failed to load dashboard metrics.</div>;
  }

  if (isLoading || !data) {
    return <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-sm text-muted">Loading dashboard metrics…</div>;
  }

  const { overview, anomaly, timeseries, modelDistribution, environmentBreakdown, topFailingDeployments, topExpensiveDeployments } = data;
  const hasLiveData = overview.requests > 0;
  const chartData =
    timeseries.length > 0
      ? timeseries
      : [
          { bucket: '00:00', requests: 0, cost: 0, p95_latency: 0, error_rate: 0, hallucination_rate: 0, total_tokens: 0 },
          { bucket: '00:15', requests: 0, cost: 0, p95_latency: 0, error_rate: 0, hallucination_rate: 0, total_tokens: 0 },
          { bucket: '00:30', requests: 0, cost: 0, p95_latency: 0, error_rate: 0, hallucination_rate: 0, total_tokens: 0 },
          { bucket: '00:45', requests: 0, cost: 0, p95_latency: 0, error_rate: 0, hallucination_rate: 0, total_tokens: 0 },
        ];

  return (
    <div className="space-y-6">
      {!hasLiveData ? (
        <div className="flex items-start gap-3 rounded-[1.75rem] border border-cyan-400/15 bg-[linear-gradient(90deg,rgba(84,214,185,0.08),rgba(45,140,255,0.08))] p-4 text-sm text-slate-100">
          <CircleOff className="mt-0.5 h-4 w-4 text-accent" />
          <div>
            <p className="font-semibold">Sample mode</p>
            <p className="mt-1 leading-6 text-slate-300">
              Live infrastructure is not streaming data yet. The layout is ready, filters work, and charts will populate as soon as ingest traffic arrives.
            </p>
          </div>
        </div>
      ) : null}

      {anomaly ? (
        <div className="flex items-start gap-3 rounded-[1.75rem] border border-warning/30 bg-warning/10 p-4 text-sm text-amber-50">
          <AlertTriangle className="mt-0.5 h-4 w-4 text-warning" />
          <div>
            <p className="font-semibold">Anomaly detected in {anomaly.deployment_name}</p>
            <p className="mt-1 text-amber-100/90">
              {anomaly.metric} shifted from {anomaly.baseline_value.toFixed(2)} to {anomaly.current_value.toFixed(2)} with anomaly score{' '}
              {anomaly.anomaly_score.toFixed(2)}.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Requests / minute" value={overview.rpm.toFixed(1)} detail={`${formatNumber(overview.requests)} requests in the selected window`} accent="bg-gradient-to-r from-emerald-300 to-teal-300" />
        <MetricCard label="Token usage" value={formatNumber(overview.total_tokens)} detail={`${formatNumber(overview.input_tokens)} input / ${formatNumber(overview.output_tokens)} output`} accent="bg-gradient-to-r from-cyan-300 to-sky-400" />
        <MetricCard label="Latency" value={`${Math.round(overview.p95)} ms`} detail={`p50 ${Math.round(overview.p50)} · p99 ${Math.round(overview.p99)}`} accent="bg-gradient-to-r from-violet-300 to-indigo-400" />
        <MetricCard label="Cost burn" value={formatUsd(overview.total_cost)} detail={`Average request cost ${formatUsd(overview.avg_cost)}`} accent="bg-gradient-to-r from-amber-300 to-orange-400" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Live system health"
            description="Requests, spend, error rate, and hallucination trend over the selected window."
            action={
              <button onClick={refresh} className="rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/5">
                <RefreshCw className="h-4 w-4" />
              </button>
            }
          />
          <CardBody className="h-[360px]">
            {hasLiveData ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="requestsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6ee7b7" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#6ee7b7" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="bucket" tick={{ fill: '#96a3ba', fontSize: 12 }} />
                <YAxis tick={{ fill: '#96a3ba', fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="requests" stroke="#6ee7b7" fill="url(#requestsFill)" />
                <Area type="monotone" dataKey="p95_latency" stroke="#38bdf8" fillOpacity={0} />
                <Area type="monotone" dataKey="error_rate" stroke="#f87171" fillOpacity={0} />
                <Area type="monotone" dataKey="hallucination_rate" stroke="#fbbf24" fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
            ) : (
              <EmptyAnalyticsState
                title="Awaiting live request volume"
                description="Send traffic through the SDK or seed generator to populate latency, cost, and hallucination trends here."
                icon={BarChart3}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Model distribution" description="Requests and spend by provider/model" />
          <CardBody className="grid gap-4 lg:grid-cols-1">
            <div className="h-[210px]">
              {modelDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={modelDistribution} dataKey="requests" nameKey="model" innerRadius={55} outerRadius={90} fill="#6ee7b7" />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              ) : (
                <EmptyAnalyticsState
                  title="No model mix yet"
                  description="Provider and model share will appear once requests start flowing through a deployment."
                  icon={Sparkles}
                />
              )}
            </div>
            <div className="space-y-3">
              {modelDistribution.length > 0 ? modelDistribution.map((item: any, index: number) => (
                <div key={`${item.provider}-${item.model}-${index}`} className="flex items-center justify-between rounded-xl border border-white/8 bg-white/5 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-white">{item.model}</p>
                    <p className="text-xs text-muted">{item.provider}</p>
                  </div>
                  <div className="text-right text-sm text-slate-200">
                    <p>{formatNumber(item.requests)} reqs</p>
                    <p className="text-xs text-muted">{formatUsd(item.total_cost)}</p>
                  </div>
                </div>
              )) : (
                <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-muted">
                  Connect a deployment or run seeded traffic to see provider distribution, cost mix, and model concentration.
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader title="Environment breakdown" description="Volume and spend by environment" />
          <CardBody className="h-[280px]">
            {environmentBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={environmentBreakdown}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                <XAxis dataKey="environment_name" tick={{ fill: '#96a3ba', fontSize: 12 }} />
                <YAxis tick={{ fill: '#96a3ba', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="requests" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            ) : (
              <EmptyAnalyticsState
                title="No environment breakdown yet"
                description="The environment chart will fill in as soon as telemetry arrives from development, staging, or production traffic."
                icon={BarChart3}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Top failing deployments" description="Highest error bursts right now" />
          <CardBody className="space-y-3">
            {topFailingDeployments.length > 0 ? topFailingDeployments.map((item: any, index: number) => (
              <div key={`${item.deployment_name}-${index}`} className="rounded-xl border border-white/8 bg-white/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-white">{item.deployment_name}</p>
                  <Badge variant={item.error_rate > 0.1 ? 'danger' : 'warning'}>{(item.error_rate * 100).toFixed(1)}%</Badge>
                </div>
                <p className="mt-2 text-sm text-muted">{formatNumber(item.errors)} errors · p95 {Math.round(item.p95_latency)} ms</p>
              </div>
            )) : (
              <EmptyAnalyticsState
                title="No active failures"
                description="Erroring deployments will be ranked here once the platform observes failures or evaluator-triggered regressions."
                icon={CircleOff}
              />
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Top expensive deployments" description="Cost concentration by deployment" />
          <CardBody className="space-y-3">
            {topExpensiveDeployments.length > 0 ? topExpensiveDeployments.map((item: any, index: number) => (
              <div key={`${item.deployment_name}-${index}`} className="rounded-xl border border-white/8 bg-white/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-white">{item.deployment_name}</p>
                  <Badge>{formatUsd(item.total_cost)}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted">
                  Avg {formatUsd(item.avg_cost)} / req · {formatNumber(item.total_tokens)} tokens
                </p>
              </div>
            )) : (
              <EmptyAnalyticsState
                title="Spend tracking ready"
                description="As soon as token usage lands, the most expensive deployments and cost concentration will surface here."
                icon={Sparkles}
              />
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
