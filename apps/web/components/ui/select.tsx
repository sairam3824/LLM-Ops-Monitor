import * as React from 'react';

import { cn } from '@/lib/utils';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] focus:border-accent/40 focus:bg-white/[0.06] focus:outline-none',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);

Select.displayName = 'Select';
