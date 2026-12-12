import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Handshake,
  History,
  LayoutDashboard,
  Plus,
  Receipt,
  Settings,
  SunMoon,
} from 'lucide-react';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();
  const { isAdmin } = useAuth();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!open) return null;

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[15vh]">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <LiquidGlass strong className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl p-2">
        <Command label="Command Menu" className="w-full">
          <Command.Input
            autoFocus
            placeholder="Jump to page or action (⌘K / Ctrl+K)..."
            className="w-full border-b border-border bg-transparent px-3 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none"
          />
          <Command.List className="max-h-72 overflow-y-auto p-1.5">
            <Command.Empty className="py-6 text-center text-xs text-text-muted">
              No matching commands.
            </Command.Empty>

            <Command.Group heading="Quick Actions" className="text-[11px] font-semibold text-text-muted">
              <Command.Item
                onSelect={() => go('/app/expenses/new')}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text aria-selected:bg-surface-2"
              >
                <Plus className="h-4 w-4 text-accent" />
                Add New Expense
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  toggleTheme();
                  setOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text aria-selected:bg-surface-2"
              >
                <SunMoon className="h-4 w-4 text-accent" />
                Toggle Light / Dark Theme
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Navigation" className="mt-2 text-[11px] font-semibold text-text-muted">
              {[
                { label: 'Dashboard', to: '/app/dashboard', icon: LayoutDashboard },
                { label: 'My Expenses', to: '/app/expenses', icon: Receipt },
                { label: 'Money I Need to Pay', to: '/app/payables', icon: ArrowUpRight },
                { label: 'Money I Need to Receive', to: '/app/receivables', icon: ArrowDownLeft },
                { label: 'Direct Debts', to: '/app/debts', icon: Handshake },
                { label: 'Payment History', to: '/app/payment-history', icon: History },
                { label: 'Notifications', to: '/app/notifications', icon: Bell },
                { label: 'Settings', to: '/app/settings', icon: Settings },
                ...(isAdmin
                  ? [{ label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard }]
                  : []),
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.to}
                    onSelect={() => go(item.to)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm text-text aria-selected:bg-surface-2"
                  >
                    <Icon className="h-4 w-4 text-text-muted" />
                    {item.label}
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </LiquidGlass>
    </div>
  );
}
