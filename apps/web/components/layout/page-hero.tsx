import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type HeroStat = {
  label: string;
  value: string;
};

export function PageHero({
  eyebrow,
  title,
  description,
  badge,
  stats = [],
  actions,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
  stats?: HeroStat[];
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(84,214,185,0.14),transparent_28%),radial-gradient(circle_at_top_right,rgba(45,140,255,0.12),transparent_24%),linear-gradient(180deg,rgba(7,15,25,0.94),rgba(9,20,33,0.9))] px-6 py-6 shadow-glow sm:px-7 sm:py-7',
        className,
      )}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.3),transparent)]" />
      <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow text-slate-300">{eyebrow}</p>
            {badge ? <Badge>{badge}</Badge> : null}
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold leading-[0.98] tracking-[-0.05em] text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300 sm:text-lg">{description}</p>
        </div>

        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {stats.length ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={`${stat.label}-${stat.value}`}
              className="rounded-[1.35rem] border border-white/10 bg-white/[0.04] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
            >
              <p className="eyebrow">{stat.label}</p>
              <p className="mt-3 font-display text-[1.75rem] font-semibold tracking-[-0.05em] text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
