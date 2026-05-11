import * as React from 'react';

import { cn } from '@/lib/utils';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
};

export function Button({ className, variant = 'primary', ...props }: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'border border-emerald-300/30 bg-gradient-to-r from-emerald-300 to-teal-300 text-slate-950 shadow-[0_10px_30px_rgba(84,214,185,0.22)] hover:brightness-105',
    secondary: 'border border-white/10 bg-white/5 text-white hover:bg-white/10',
    ghost: 'border border-transparent bg-transparent text-slate-300 hover:border-white/8 hover:bg-white/5',
    danger: 'border border-rose-400/25 bg-rose-500/90 text-white hover:bg-rose-500',
  };

  return (
    <button
      className={cn(
        'inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-semibold transition duration-200 focus:outline-none focus:ring-2 focus:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
