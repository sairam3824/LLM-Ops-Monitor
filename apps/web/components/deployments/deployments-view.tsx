import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { formatPercentage, formatUsd } from '@/lib/utils';

export function DeploymentsView({ data }: { data: any }) {
  const healthyCount = data.deployments.filter((deployment: any) => deployment.is_active).length;
  const totalSpend = data.deployments.reduce((sum: number, deployment: any) => sum + Number(deployment.metrics?.total_cost ?? 0), 0);

  return (
    <Card className="overflow-hidden">
      <CardHeader title="Deployment inventory" description="Provider/model mapping, health, regressions, and spend concentration." />
      <CardBody className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
            <p className="eyebrow">Inventory</p>
            <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{data.deployments.length}</p>
          </div>
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
            <p className="eyebrow">Healthy endpoints</p>
            <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{healthyCount}</p>
          </div>
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
            <p className="eyebrow">24h spend</p>
            <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{formatUsd(totalSpend)}</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.deployments.map((deployment: any, index: number) => (
          <div key={`${deployment.id ?? deployment.name}-${index}`} className="rounded-[1.55rem] border border-white/8 bg-white/[0.04] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{deployment.name}</p>
                <p className="text-sm text-muted">{deployment.project_name} · {deployment.environment_name}</p>
              </div>
              <Badge variant={deployment.is_active ? 'success' : 'default'}>{deployment.is_active ? 'healthy' : 'inactive'}</Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge>{deployment.provider}</Badge>
              <Badge>{deployment.model}</Badge>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                <p className="eyebrow">Requests 24h</p>
                <p className="mt-2 text-lg font-semibold text-white">{deployment.metrics?.requests ?? 0}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                <p className="eyebrow">Cost 24h</p>
                <p className="mt-2 text-lg font-semibold text-white">{formatUsd(deployment.metrics?.total_cost ?? 0)}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                <p className="eyebrow">Error rate</p>
                <p className="mt-2 text-lg font-semibold text-white">{formatPercentage(deployment.metrics?.error_rate ?? 0)}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                <p className="eyebrow">Latency p95</p>
                <p className="mt-2 text-lg font-semibold text-white">{deployment.metrics?.p95_latency ?? 0} ms</p>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Estimated hallucination rate</span>
                <span className="font-medium text-white">{formatPercentage(deployment.metrics?.hallucination_rate ?? 0)}</span>
              </div>
            </div>
          </div>
        ))}
        </div>
      </CardBody>
    </Card>
  );
}
