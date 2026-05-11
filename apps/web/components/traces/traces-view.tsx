'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ArrowUpRight, Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { formatNumber, formatPercentage, formatUsd } from '@/lib/utils';

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Unable to load traces');
  return response.json();
};

export function TracesView({ queryString }: { queryString: string }) {
  const [search, setSearch] = useState('');
  const key = useMemo(() => `/api/traces?${queryString}${search ? `&search=${encodeURIComponent(search)}` : ''}`, [queryString, search]);
  const { data, error, isLoading } = useSWR(key, fetcher, { refreshInterval: 30000 });
  const traces = useMemo(() => data?.traces ?? [], [data]);
  const overview = useMemo(() => {
    if (!traces.length) {
      return {
        total: 0,
        flagged: 0,
        successRate: 0,
        avgLatency: 0,
        totalCost: 0,
      };
    }

    const flagged = traces.filter((trace: any) => trace.hallucination_flag).length;
    const successCount = traces.filter((trace: any) => trace.status === 'success').length;
    const totalLatency = traces.reduce((sum: number, trace: any) => sum + Number(trace.latency_ms ?? 0), 0);
    const totalCost = traces.reduce((sum: number, trace: any) => sum + Number(trace.cost_estimated ?? 0), 0);

    return {
      total: traces.length,
      flagged,
      successRate: successCount / traces.length,
      avgLatency: totalLatency / traces.length,
      totalCost,
    };
  }, [traces]);

  return (
    <Card className="overflow-hidden">
      <CardHeader title="Trace explorer" description="Investigate individual calls, narrow by operator intent, and jump into request dossiers without losing production context." />
      <CardBody className="space-y-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,0.7fr))]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              placeholder="Search trace id, route, model, or provider"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-11"
            />
          </div>
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="eyebrow">Window traces</p>
            <p className="mt-2 font-display text-2xl font-semibold tracking-[-0.04em] text-white">{formatNumber(overview.total)}</p>
          </div>
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="eyebrow">Success rate</p>
            <p className="mt-2 font-display text-2xl font-semibold tracking-[-0.04em] text-white">{formatPercentage(overview.successRate)}</p>
          </div>
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="eyebrow">Avg latency</p>
            <p className="mt-2 font-display text-2xl font-semibold tracking-[-0.04em] text-white">{Math.round(overview.avgLatency)} ms</p>
          </div>
          <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="eyebrow">Flagged</p>
            <p className="mt-2 font-display text-2xl font-semibold tracking-[-0.04em] text-white">{formatNumber(overview.flagged)}</p>
          </div>
        </div>

        {error ? <p className="text-sm text-danger">Unable to load traces.</p> : null}
        {isLoading || !data ? (
          <p className="text-sm text-muted">Loading traces…</p>
        ) : !traces.length ? (
          <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-white/[0.03] p-10 text-center">
            <p className="font-display text-2xl font-semibold tracking-[-0.04em] text-white">No traces in the current slice</p>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted">
              Adjust filters or send traffic through the SDK to start inspecting prompts, responses, tools, retrieval context, and evaluator output.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-white">Request table</p>
                <p className="text-sm text-muted">Search results update automatically and preserve project-level filters.</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>Spend {formatUsd(overview.totalCost)}</Badge>
                <Badge variant={overview.flagged > 0 ? 'warning' : 'success'}>
                  {overview.flagged > 0 ? `${overview.flagged} estimated issues` : 'No flagged traces'}
                </Badge>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-[0.18em] text-muted">
                  <tr className="border-b border-white/8 bg-white/[0.03]">
                  <th className="pb-3">Timestamp</th>
                  <th className="pb-3">Project</th>
                  <th className="pb-3">Env</th>
                  <th className="pb-3">Model</th>
                  <th className="pb-3">Route</th>
                  <th className="pb-3">Tokens</th>
                  <th className="pb-3">Latency</th>
                  <th className="pb-3">Cost</th>
                  <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {traces.map((trace: any, index: number) => (
                    <tr key={`${trace.trace_id}-${trace.request_id}-${index}`} className="border-b border-white/6 text-slate-200 transition hover:bg-white/[0.04]">
                      <td className="px-5 py-4">
                        <Link href={`/traces/${trace.trace_id}`} className="inline-flex items-center gap-2 font-medium text-white transition hover:text-accent">
                          {new Date(trace.timestamp).toLocaleString()}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                      <td className="py-4">{trace.project_name}</td>
                      <td className="py-4">{trace.environment_name}</td>
                      <td className="py-4">
                        <div>{trace.model}</div>
                        <div className="text-xs text-muted">{trace.provider}</div>
                      </td>
                      <td className="py-4">{trace.route}</td>
                      <td className="py-4">{formatNumber(trace.total_tokens)}</td>
                      <td className="py-4">{trace.latency_ms} ms</td>
                      <td className="py-4">{formatUsd(trace.cost_estimated)}</td>
                      <td className="py-4 pr-5">
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={trace.status === 'success' ? 'success' : trace.status === 'hallucinated' ? 'warning' : 'danger'}>
                            {trace.status}
                          </Badge>
                          {trace.hallucination_flag ? <Badge variant="warning">estimated hallucination</Badge> : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
