import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CreditCard, Handshake } from 'lucide-react';
import { GlassCard } from '@/components/glass/GlassCard';
import { AmountText } from '@/components/common/AmountText';
import { Button } from '@/components/ui/Button';
import { PondRipple } from '@/components/effects';
import { useEffectsLevel } from '@/lib/effects';

interface LiquidWaveHeroProps {
  netPaise: number;
  receivablePaise: number;
  payablePaise: number;
  teamName: string;
  rippleActive: boolean;
  onRippleDone: () => void;
}

export function LiquidWaveHero({
  netPaise,
  receivablePaise,
  payablePaise,
  teamName,
  rippleActive,
  onRippleDone,
}: LiquidWaveHeroProps) {
  const { effectiveLevel } = useEffectsLevel();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const showWave = effectiveLevel === 'full' && inView;

  return (
    <GlassCard
      ref={cardRef}
      strong
      refract
      interactive
      padding="lg"
      className="relative overflow-hidden"
    >
      <PondRipple active={rippleActive} color="var(--accent)" onComplete={onRippleDone} />

      {/* Subtle internal liquid wave (paused when off-screen or non-full) */}
      {showWave && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 160"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-20 dark:opacity-15"
        >
          <path
            d="M0,96 C240,144 420,48 660,96 C900,144 1050,64 1200,96 L1200,160 L0,160 Z"
            fill="var(--accent)"
          >
            <animate
              attributeName="d"
              dur="9s"
              repeatCount="indefinite"
              values="
                M0,96 C240,144 420,48 660,96 C900,144 1050,64 1200,96 L1200,160 L0,160 Z;
                M0,84 C260,48 480,136 720,84 C940,42 1080,126 1200,84 L1200,160 L0,160 Z;
                M0,96 C240,144 420,48 660,96 C900,144 1050,64 1200,96 L1200,160 L0,160 Z
              "
            />
          </path>
        </svg>
      )}

      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            {teamName} · Net Balance
          </p>
          <AmountText paise={netPaise} direction="auto" showSign size="hero" className="mt-1 block" />
          <p className="mt-1.5 text-sm text-text-muted">
            To receive <AmountText paise={receivablePaise} size="sm" direction="in" /> · To pay{' '}
            <AmountText paise={payablePaise} size="sm" direction="out" />
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/app/expenses/new">
            <Button variant="accent" size="sm">
              <Plus className="h-4 w-4" />
              Add Expense
            </Button>
          </Link>
          <Link to="/app/payables">
            <Button variant="secondary" size="sm">
              <CreditCard className="h-4 w-4" />
              Pay
            </Button>
          </Link>
          <Link to="/app/debts">
            <Button variant="secondary" size="sm">
              <Handshake className="h-4 w-4" />
              Direct Debt
            </Button>
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
