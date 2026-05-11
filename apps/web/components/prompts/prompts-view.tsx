import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function PromptsView({ data }: { data: any }) {
  const highDriftCount = data.drift.filter((item: any) => Number(item.drift_score) > 2).length;

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <Card>
        <CardHeader title="Prompt templates" description="Versioned prompt assets tracked from metadata." />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <p className="eyebrow">Tracked templates</p>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{data.templates.length}</p>
            </div>
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <p className="eyebrow">High-drift clusters</p>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{highDriftCount}</p>
            </div>
          </div>
          {data.templates.map((template: any, index: number) => (
            <div key={`${template.id ?? template.template_key}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-white">{template.template_key}</p>
                  <p className="text-sm text-muted">Version {template.version}</p>
                </div>
                <Badge>{new Date(template.created_at).toLocaleDateString()}</Badge>
              </div>
              <p className="mt-4 line-clamp-4 text-sm leading-6 text-slate-300">{template.content}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Prompt drift indicators" description="High-change fingerprint clusters across recent traffic." />
        <CardBody className="space-y-3">
          {data.drift.map((item: any, index: number) => (
            <div key={`${item.deployment_id}-${item.prompt_fingerprint}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-white">{item.template_key}</p>
                  <p className="text-sm text-muted">{item.template_version} · {item.prompt_fingerprint.slice(0, 12)}</p>
                </div>
                <Badge variant={item.drift_score > 2 ? 'warning' : 'default'}>drift {item.drift_score}</Badge>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                  <p className="eyebrow">Requests</p>
                  <p className="mt-2 text-lg font-semibold text-white">{item.requests}</p>
                </div>
                <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                  <p className="eyebrow">Prompt tokens</p>
                  <p className="mt-2 text-lg font-semibold text-white">{item.prompt_tokens}</p>
                </div>
                <div className="rounded-2xl border border-white/8 bg-slate-950/35 px-3 py-3">
                  <p className="eyebrow">Cluster score</p>
                  <p className="mt-2 text-lg font-semibold text-white">{item.drift_score}</p>
                </div>
              </div>
            </div>
          ))}
          {!data.drift.length ? (
            <div className="rounded-[1.45rem] border border-dashed border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-muted">
              Drift indicators will appear after prompts start changing in production traffic.
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
