import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Drawer } from 'vaul';
import {
  LayoutDashboard,
  Receipt,
  Plus,
  ArrowUpRight,
  Sparkles,
  Handshake,
  CreditCard,
  Upload,
} from 'lucide-react';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { cn } from '@/utils/cn';
import { useEffectsLevel, EFFECTS_CONFIG } from '@/lib/effects';

const LEFT_TABS = [
  { to: '/app/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/app/expenses', label: 'Expenses', icon: Receipt },
];

const RIGHT_TABS = [
  { to: '/app/payables', label: 'Pay', icon: ArrowUpRight },
  ...(import.meta.env.DEV
    ? [{ to: '/design-lab', label: 'Lab', icon: Sparkles }]
    : [{ to: '/app/debts', label: 'Debts', icon: Handshake }]),
];

const QUICK_ACTIONS = [
  {
    label: 'Add Expense',
    description: 'Split a bill with your team',
    icon: Receipt,
    to: '/app/expenses/new',
  },
  {
    label: 'Record Debt',
    description: 'Log a direct person-to-person loan',
    icon: Handshake,
    to: '/app/debts',
  },
  {
    label: 'Record Payment',
    description: 'Mark an obligation as paid',
    icon: CreditCard,
    to: '/app/payables',
  },
  {
    label: 'Upload Receipt',
    description: 'Attach proof to an expense',
    icon: Upload,
    to: '/app/expenses',
  },
];

export function MobileBottomNav() {
  const [fabOpen, setFabOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { effectiveLevel } = useEffectsLevel();

  const renderTab = (tab: { to: string; label: string; icon: typeof LayoutDashboard }) => {
    const Icon = tab.icon;
    const isActive = location.pathname === tab.to;

    return (
      <NavLink
        key={tab.to}
        to={tab.to}
        className={cn(
          'relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors',
          isActive ? 'text-primary dark:text-accent' : 'text-text-muted',
        )}
      >
        {isActive && effectiveLevel !== 'off' && (
          <motion.span
            layoutId="mobile-nav-pill"
            transition={EFFECTS_CONFIG.easing.spring}
            className="absolute inset-x-1.5 inset-y-0.5 -z-10 rounded-md bg-accent/15"
          />
        )}
        {isActive && effectiveLevel === 'off' && (
          <span className="absolute inset-x-1.5 inset-y-0.5 -z-10 rounded-md bg-accent/15" />
        )}
        <Icon className="h-5 w-5" />
        <span>{tab.label}</span>
      </NavLink>
    );
  };

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-safe pt-1 lg:hidden"
      >
        <LiquidGlass strong className="mx-auto flex max-w-md items-center justify-between rounded-xl px-2 py-1">
          {LEFT_TABS.map(renderTab)}

          <div className="px-2">
            <button
              type="button"
              onClick={() => setFabOpen(true)}
              aria-label="Quick actions"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-elev-2 transition-transform active:scale-95"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          {RIGHT_TABS.map(renderTab)}
        </LiquidGlass>
      </nav>

      {/* Vaul Quick-Action Bottom Sheet */}
      <Drawer.Root open={fabOpen} onOpenChange={setFabOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 outline-none">
            <LiquidGlass strong className="rounded-b-none rounded-t-xl p-5 pb-safe">
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" />
              <Drawer.Title className="font-display text-base font-bold text-text">
                Quick Actions
              </Drawer.Title>
              <Drawer.Description className="mt-0.5 text-xs text-text-muted">
                Choose an action to record
              </Drawer.Description>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {QUICK_ACTIONS.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => {
                        setFabOpen(false);
                        navigate(action.to);
                      }}
                      className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:bg-surface-2 active:scale-[0.98]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent/15 text-accent">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text">{action.label}</p>
                        <p className="truncate text-xs text-text-muted">{action.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </LiquidGlass>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
