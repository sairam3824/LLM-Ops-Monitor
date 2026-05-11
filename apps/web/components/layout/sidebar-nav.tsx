'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Bot, Gauge, LayoutDashboard, Logs, Settings2 } from 'lucide-react';

import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/traces', label: 'Traces', icon: Logs },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/prompts', label: 'Prompts', icon: Bot },
  { href: '/deployments', label: 'Deployments', icon: Gauge },
  { href: '/settings', label: 'Settings', icon: Settings2 },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-10 space-y-1.5">
      {navItems.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'group flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium transition',
              isActive
                ? 'border border-accent/20 bg-gradient-to-r from-emerald-300/12 via-teal-300/10 to-sky-400/10 text-white shadow-glow'
                : 'border border-transparent text-slate-300 hover:border-white/8 hover:bg-white/5 hover:text-white',
            )}
          >
            <span
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-xl border transition',
                isActive
                  ? 'border-emerald-300/20 bg-emerald-300/10 text-accent'
                  : 'border-transparent bg-transparent text-slate-400 group-hover:border-white/8 group-hover:bg-white/5 group-hover:text-white',
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
