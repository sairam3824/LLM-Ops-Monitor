'use client';

import { useState } from 'react';
import { BellRing, Siren, Zap } from 'lucide-react';
import useSWR from 'swr';

import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { formatPercentage } from '@/lib/utils';

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Unable to load alerts');
  return response.json();
};

export function AlertsView({ orgId }: { orgId: string }) {
  const { data, mutate } = useSWR('/api/alerts', fetcher);
  const [form, setForm] = useState({
    name: 'Latency watch',
    metric: 'latency_p95',
    condition: 'gt',
    threshold: 2500,
    windowMinutes: 5,
    cooldownMinutes: 15,
    severity: 'high',
    status: 'active',
    channel: { type: 'in_app' },
  });

  const defaultForm = {
    name: 'Latency watch',
    metric: 'latency_p95',
    condition: 'gt',
    threshold: 2500,
    windowMinutes: 5,
    cooldownMinutes: 15,
    severity: 'high',
    status: 'active',
    channel: { type: 'in_app' },
  };

  const createRule = async () => {
    if (!form.name.trim() || form.threshold < 0 || form.windowMinutes < 1) {
      return;
    }
    const response = await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, orgId }),
    });
    if (response.ok) {
      setForm(defaultForm);
    }
    await mutate();
  };

  const toggleRule = async (ruleId: string, currentStatus: string) => {
    await fetch(`/api/alerts/${ruleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: currentStatus === 'muted' ? 'active' : 'muted' }),
    });
    await mutate();
  };

  const rules = data?.rules ?? [];
  const events = data?.events ?? [];
  const activeRules = rules.filter((rule: any) => rule.status === 'active').length;
  const mutedRules = rules.filter((rule: any) => rule.status === 'muted').length;
  const activeEvents = events.filter((event: any) => event.status === 'active').length;

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader title="Alert rules" description="Threshold and anomaly-based protections for latency, reliability, quality, and spend." />
        <CardBody className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <BellRing className="h-4 w-4 text-accent" />
                Active rules
              </div>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{activeRules}</p>
            </div>
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Zap className="h-4 w-4 text-warning" />
                Open incidents
              </div>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{activeEvents}</p>
            </div>
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Siren className="h-4 w-4 text-slate-300" />
                Muted rules
              </div>
              <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em] text-white">{mutedRules}</p>
            </div>
          </div>
          {!data ? (
            <p className="text-sm text-muted">Loading alert rules…</p>
          ) : (
            <div className="space-y-3">
              {rules.map((rule: any, index: number) => (
                <div key={`${rule.id ?? rule.name}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-white">{rule.name}</p>
                        <Badge variant={rule.status === 'active' ? 'success' : rule.status === 'muted' ? 'warning' : 'default'}>{rule.status}</Badge>
                        <Badge>{rule.severity ?? 'medium'} severity</Badge>
                      </div>
                      <p className="text-sm leading-6 text-muted">
                        Trigger when <span className="text-slate-200">{rule.metric}</span> is <span className="text-slate-200">{rule.condition}</span>{' '}
                        <span className="text-slate-200">{rule.threshold}</span> for {rule.window_minutes} minutes with a cooldown of {rule.cooldown_minutes ?? 0} minutes.
                      </p>
                    </div>
                    <Button variant="secondary" onClick={() => toggleRule(rule.id, rule.status)}>
                      {rule.status === 'muted' ? 'Unmute rule' : 'Mute rule'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader title="Create rule" description="Shape a new guardrail with a focused threshold and cooldown policy." />
          <CardBody className="space-y-3">
            <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            <Select value={form.metric} onChange={(event) => setForm((current) => ({ ...current, metric: event.target.value }))}>
              <option value="latency_p95">Latency p95</option>
              <option value="error_rate">Error rate</option>
              <option value="hallucination_rate">Hallucination rate</option>
              <option value="cost_burn">Cost burn</option>
              <option value="request_volume">Request volume</option>
              <option value="prompt_drift_score">Prompt drift score</option>
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" value={form.threshold} onChange={(event) => setForm((current) => ({ ...current, threshold: Number(event.target.value) }))} />
              <Input type="number" value={form.windowMinutes} onChange={(event) => setForm((current) => ({ ...current, windowMinutes: Number(event.target.value) }))} />
            </div>
            <div className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-300">
              <p className="font-medium text-white">Rule preview</p>
              <p className="mt-2 leading-6">
                Alert when <span className="text-slate-100">{form.metric}</span> is above <span className="text-slate-100">{form.threshold}</span> for{' '}
                <span className="text-slate-100">{form.windowMinutes}</span> minutes.
              </p>
            </div>
            <Button className="w-full" onClick={createRule}>
              Save alert rule
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recent alert events" description="Latest active or resolved incidents." />
          <CardBody className="space-y-3">
            {!data ? null : events.map((event: any, index: number) => (
              <div key={`${event.id ?? event.title}-${index}`} className="rounded-[1.35rem] border border-white/8 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-white">{event.title}</p>
                  <Badge variant={event.status === 'active' ? 'danger' : 'success'}>{event.status}</Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">{event.body}</p>
              </div>
            ))}
            {data && !events.length ? (
              <div className="rounded-[1.35rem] border border-dashed border-white/10 bg-white/[0.03] p-5 text-sm leading-6 text-muted">
                No alert events have fired yet. Your current on-call posture is effectively quiet.
              </div>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
