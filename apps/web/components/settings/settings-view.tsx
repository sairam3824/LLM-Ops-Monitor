import { AlertTriangle, KeyRound, ShieldCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';

export function SettingsView({ data }: { data: any }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader title="OpenRouter evaluator config" description="Model-based judges are optional and only power estimator pipelines." />
          <CardBody>
            <div className="flex items-start gap-3 rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              {data.openRouterConfigured ? <ShieldCheck className="h-5 w-5 text-accent" /> : <AlertTriangle className="h-5 w-5 text-warning" />}
              <div>
                <p className="font-semibold text-white">{data.openRouterConfigured ? 'OpenRouter configured' : 'OpenRouter not configured'}</p>
                <p className="mt-1 text-sm text-muted">
                  {data.openRouterConfigured
                    ? 'LLM-as-judge evaluators can run when enabled in project configs.'
                    : 'Rule-based evaluators still run. Add OPENROUTER_API_KEY to enable judge jobs.'}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Evaluator configs" description="Per-project and per-deployment evaluator toggles." />
          <CardBody className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
                <p className="eyebrow">Configured evaluators</p>
                <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{data.evaluatorConfigs.length}</p>
              </div>
              <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
                <p className="eyebrow">Enabled</p>
                <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">
                  {data.evaluatorConfigs.filter((config: any) => config.is_enabled).length}
                </p>
              </div>
            </div>
            {data.evaluatorConfigs.map((config: any, index: number) => (
              <div key={`${config.id ?? config.name}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">{config.name}</p>
                    <p className="text-sm text-muted">{config.evaluator_type}</p>
                  </div>
                  <Badge variant={config.is_enabled ? 'success' : 'warning'}>{config.is_enabled ? 'enabled' : 'disabled'}</Badge>
                </div>
                <div className="mt-4 rounded-2xl border border-white/8 bg-slate-950/35 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-muted">Config</p>
                  <pre className="mt-3 overflow-x-auto text-xs text-slate-300">{JSON.stringify(config.config ?? {}, null, 2)}</pre>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="API keys and ingestion tokens" description="Project-scoped credentials used by SDKs and direct telemetry senders." />
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <p className="eyebrow">Credential count</p>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{data.apiKeys.length}</p>
            </div>
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <p className="eyebrow">Active credentials</p>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">
                {data.apiKeys.filter((key: any) => key.is_active).length}
              </p>
            </div>
          </div>
          {data.apiKeys.map((key: any, index: number) => (
            <div key={`${key.id ?? key.label}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <KeyRound className="h-4 w-4 text-slate-200" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">{key.label}</p>
                    <p className="text-sm text-muted">{key.key_prefix}…</p>
                  </div>
                </div>
                <Badge variant={key.is_active ? 'success' : 'warning'}>{key.is_active ? 'active' : 'inactive'}</Badge>
              </div>
              <p className="mt-3 text-sm text-muted">Scopes: {(key.scopes ?? []).join(', ')}</p>
              <p className="mt-2 text-xs text-muted">Created {new Date(key.created_at).toLocaleDateString()}</p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
