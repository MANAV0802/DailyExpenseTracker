import { Menu } from 'lucide-react';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  title: string;
  onOpenMobileMenu: () => void;
}

export function Header({ title, onOpenMobileMenu }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6 lg:pt-4">
      <LiquidGlass strong className="flex items-center justify-between gap-3 rounded-xl px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-surface/70 text-text hover:bg-surface-2 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="truncate font-display text-base font-bold text-text sm:text-lg">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </LiquidGlass>
    </header>
  );
}
