import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function Badge({
  children,
  variant = 'default',
}: {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}) {
  const styles = {
    default: 'border border-white/10 bg-white/[0.06] text-slate-200',
    success: 'border border-emerald-400/15 bg-emerald-500/12 text-emerald-200',
    warning: 'border border-amber-400/15 bg-amber-500/12 text-amber-200',
    danger: 'border border-rose-400/15 bg-rose-500/12 text-rose-200',
  };

  return <span className={cn('inline-flex rounded-full px-3 py-1 text-[11px] font-medium tracking-[0.02em]', styles[variant])}>{children}</span>;
}
