'use client';

import { useEffect } from 'react';
import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { authenticate } from './actions';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const demoAuthEnabled = process.env.NEXT_PUBLIC_DEMO_AUTH_ENABLED !== 'false';

const heroSignals = [
  {
    title: 'Latency Intelligence',
    value: 'p95 / p99',
    copy: 'Production-grade percentile tracking across projects, environments, and deployments.',
  },
  {
    title: 'Reliability Review',
    value: 'Drift + Hallucination',
    copy: 'Prompt change monitoring, evaluator signals, and anomaly detection in one control plane.',
  },
  {
    title: 'Spend Visibility',
    value: 'Burn by Model',
    copy: 'Track token burn, cost concentration, and deployment-level efficiency over time.',
  },
];

const heroCapabilities = [
  'Trace explorer with retrieval, tools, and raw request metadata',
  'Alerting for quality, spend, error bursts, and regressions',
  'Live dashboard cards and charts backed by ClickHouse analytics',
  'OpenRouter-ready evaluator pipeline with graceful fallback mode',
];

export default function LoginPage() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(authenticate, {});

  useEffect(() => {
    if (state?.success) {
      router.push('/dashboard');
      router.refresh();
    }
  }, [router, state?.success]);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(84,214,185,0.18),transparent_18%),radial-gradient(circle_at_top_right,rgba(45,140,255,0.18),transparent_18%),linear-gradient(180deg,#050c16,#09111c)]" />
      <div className="relative grid w-full max-w-[1440px] gap-8 rounded-[2.2rem] border border-white/10 bg-slate-950/68 p-6 backdrop-blur-2xl lg:grid-cols-[1.1fr_0.78fr] lg:p-10">
        <section className="rounded-[1.9rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(84,214,185,0.16),transparent_28%),linear-gradient(180deg,rgba(15,27,43,0.96),rgba(8,17,29,0.98))] p-8 lg:p-10">
          <p className="eyebrow text-accent">LLM Ops Monitor</p>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[0.98] tracking-[-0.06em] text-white sm:text-6xl">
            Reliability, quality, and spend oversight for production AI systems.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Monitor live request flow, latency percentiles, token burn, hallucination risk, prompt drift, and deployment regressions from a single operator-grade surface.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {heroSignals.map((signal) => (
              <div key={signal.title} className="rounded-[1.6rem] border border-white/10 bg-white/[0.04] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
                <p className="eyebrow">{signal.title}</p>
                <p className="mt-4 font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.05em] text-white">{signal.value}</p>
                <p className="mt-3 text-sm leading-6 text-slate-300">{signal.copy}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
            {heroCapabilities.map((capability) => (
              <div key={capability} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 leading-6">
                {capability}
              </div>
            ))}
          </div>
        </section>

        <section className="panel relative flex flex-col justify-center overflow-hidden px-6 py-8 lg:px-8">
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-accent/10 to-transparent" />
          <div>
            <p className="eyebrow">{demoAuthEnabled ? 'Demo Access' : 'Secure Access'}</p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-[-0.05em] text-white">Enter the control center</h2>
            <p className="mt-3 text-base leading-7 text-muted">
              {demoAuthEnabled
                ? 'Use the seeded demo account. The app will still render in sample mode while local infrastructure warms up.'
                : 'Sign in with your configured operator credentials. Demo access is disabled in this environment.'}
            </p>
          </div>
          {demoAuthEnabled ? (
            <div className="mt-7 rounded-[1.6rem] border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-300">
              <div className="flex items-center justify-between gap-3">
                <span>Demo email</span>
                <span className="font-mono text-white">demo@llmops.local</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span>Demo password</span>
                <span className="font-mono text-white">demo1234</span>
              </div>
            </div>
          ) : null}
          <form action={formAction} className="mt-8 space-y-4">
            <Input name="email" type="email" defaultValue={demoAuthEnabled ? 'demo@llmops.local' : ''} required className="h-12 rounded-2xl" />
            <Input name="password" type="password" defaultValue={demoAuthEnabled ? 'demo1234' : ''} required className="h-12 rounded-2xl" />
            {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
            <Button type="submit" className="h-12 w-full rounded-2xl text-base" disabled={isPending}>
              {isPending ? 'Signing in…' : 'Enter dashboard'}
            </Button>
            {demoAuthEnabled ? (
              <p className="text-center text-xs leading-6 text-muted">
                If login still fails, start the infra stack with <span className="font-mono text-slate-300">docker compose up -d</span>.
              </p>
            ) : null}
          </form>
        </section>
      </div>
    </main>
  );
}
