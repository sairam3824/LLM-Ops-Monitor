import type { ReactNode } from 'react';
import { Activity, ArrowUpRight, ShieldCheck, Sparkles } from 'lucide-react';

import { signOut } from '@/auth';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { Button } from '@/components/ui/button';

export async function AppShell({
  children,
  session,
}: {
  children: ReactNode;
  session: {
    user: {
      name?: string | null;
      email?: string | null;
      orgId: string;
      role: string;
    };
  };
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(84,214,185,0.16),transparent_16%),radial-gradient(circle_at_top_right,rgba(45,140,255,0.14),transparent_16%),linear-gradient(180deg,#07111b,#0b1624)] lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="border-b border-white/10 bg-[linear-gradient(180deg,rgba(10,21,34,0.96),rgba(7,15,25,0.94))] px-5 py-6 backdrop-blur-2xl lg:border-b-0 lg:border-r">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-accent/20 bg-gradient-to-br from-accent/20 via-teal-400/10 to-cyan-400/10 p-3 text-accent shadow-glow">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-xl font-semibold tracking-[-0.03em] text-white">LLM Ops Monitor</p>
            <p className="mt-0.5 text-sm text-muted">AI reliability command center</p>
          </div>
        </div>

        <SidebarNav />

        <div className="mt-8 rounded-[1.9rem] border border-white/10 bg-gradient-to-br from-white/8 to-white/[0.03] p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Premium Ops View
          </div>
          <p className="mt-4 text-lg font-semibold leading-8 tracking-[-0.03em] text-white">Live KPIs, traces, alerts, prompt drift, and evaluator health in one surface.</p>
          <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/8 bg-slate-950/45 px-3 py-2 text-xs text-slate-300">
            <span>Grafana included</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-accent" />
          </div>
        </div>

        <div className="mt-8 rounded-[1.9rem] border border-white/10 bg-white/[0.04] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Signed in</p>
          <p className="mt-3 text-lg font-semibold tracking-[-0.03em] text-white">{session.user.name ?? session.user.email}</p>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="h-4 w-4 text-accent" />
            {session.user.role}
          </div>
          <form
            action={async () => {
              'use server';
              await signOut({ redirectTo: '/login' });
            }}
            className="mt-4"
          >
            <Button type="submit" variant="secondary" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      <main className="data-grid px-4 py-4 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-white/10 bg-[linear-gradient(180deg,rgba(7,15,25,0.82),rgba(9,19,31,0.62))] px-5 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2">
              <Activity className="h-4 w-4 text-accent" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">LLM Ops Monitor</p>
              <p className="text-xs text-muted">Observability, quality, and reliability operations for production AI systems.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              Live updates enabled
            </div>
            <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">Org: {session.user.orgId.slice(0, 8)}…</div>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
