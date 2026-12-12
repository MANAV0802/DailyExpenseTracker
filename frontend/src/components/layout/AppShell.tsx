import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import { Sidebar, USER_NAV_ITEMS, DEV_NAV_ITEMS } from './Sidebar';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { CommandPalette } from '@/components/common/CommandPalette';
import { cn } from '@/utils/cn';

interface AppShellProps {
  title: string;
  children: React.ReactNode;
}

export function AppShell({ title, children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const allItems = [...USER_NAV_ITEMS, ...DEV_NAV_ITEMS];

  return (
    <div className="relative flex min-h-[100dvh] w-full">
      <div aria-hidden="true" className="aurora-bg" />

      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      <MobileBottomNav />
      <CommandPalette />

      {/* Mobile Navigation Drawer */}
      <Drawer.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} direction="left">
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
          <Drawer.Content className="fixed inset-y-0 left-0 z-50 w-72 outline-none">
            <LiquidGlass strong className="flex h-full flex-col rounded-none rounded-r-xl p-4">
              <div className="mb-5 flex items-center justify-between">
                <span className="font-display text-base font-bold text-text">LedgerGlass</span>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-sm p-1.5 text-text-muted hover:bg-surface-2 hover:text-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {allItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : 'text-text-muted hover:bg-surface-2 hover:text-text',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </LiquidGlass>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
