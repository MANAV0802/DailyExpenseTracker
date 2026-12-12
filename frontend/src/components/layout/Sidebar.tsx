import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  Handshake,
  FileText,
  Sparkles,
  Settings,
  History,
  Bell,
  Shield,
} from 'lucide-react';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const USER_NAV_ITEMS: NavItem[] = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/expenses', label: 'My Expenses', icon: Receipt },
  { to: '/app/payables', label: 'To Pay', icon: ArrowUpRight },
  { to: '/app/receivables', label: 'To Receive', icon: ArrowDownLeft },
  { to: '/app/debts', label: 'Direct Debts', icon: Handshake },
  { to: '/app/payment-history', label: 'Payment History', icon: History },
  { to: '/app/reports', label: 'Reports', icon: FileText },
  { to: '/app/statements', label: 'Statements', icon: FileText },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export const DEV_NAV_ITEMS: NavItem[] = import.meta.env.DEV
  ? [{ to: '/design-lab', label: 'Design Lab', icon: Sparkles }]
  : [];

export function Sidebar() {
  const { isAdmin } = useAuth();
  const items = [
    ...USER_NAV_ITEMS,
    ...(isAdmin ? [{ to: '/admin/dashboard', label: 'Admin Portal', icon: Shield }] : []),
    ...DEV_NAV_ITEMS,
  ];

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden w-64 shrink-0 p-4 lg:block"
    >
      <LiquidGlass strong className="sticky top-4 flex h-[calc(100dvh-2rem)] flex-col rounded-xl p-4">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground font-display font-bold text-sm">
            LG
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-text">LedgerGlass</p>
            <p className="truncate text-xs text-text-muted">Team Expense &amp; Debt</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-elev-1'
                      : 'text-text-muted hover:bg-surface-2/70 hover:text-text',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-4 rounded-md border border-border bg-surface/60 p-3 text-xs text-text-muted">
          <p className="font-medium text-text">Phase 1 Foundation</p>
          <p className="mt-0.5">Liquid Glass &amp; Effects Engine</p>
        </div>
      </LiquidGlass>
    </aside>
  );
}
