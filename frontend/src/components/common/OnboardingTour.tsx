import { CheckCircle2 } from 'lucide-react';
import { BookFlip, type BookPage } from '@/components/effects';
import { GlassCard } from '@/components/glass/GlassCard';
import { Button } from '@/components/ui/Button';

interface OnboardingTourProps {
  onComplete: () => void;
}

export function OnboardingTour({ onComplete }: OnboardingTourProps) {
  const pages: BookPage[] = [
    {
      id: 'tour-1',
      title: 'Shared Expenses',
      content: (
        <p className="text-sm text-text-muted">
          Split bills equally, by exact amounts, percentages, ratios, or individual items. Every split creates clear person-to-person obligations.
        </p>
      ),
    },
    {
      id: 'tour-2',
      title: 'Direct Debts',
      content: (
        <p className="text-sm text-text-muted">
          Record direct loans with counterparty acknowledgment before they count toward balances.
        </p>
      ),
    },
    {
      id: 'tour-3',
      title: 'Verified Repayments',
      content: (
        <p className="text-sm text-text-muted">
          Mark UPI, cash, or bank payments and allocate them across obligations. Only receiver-confirmed payments reduce outstanding balances.
        </p>
      ),
    },
    {
      id: 'tour-4',
      title: 'Statements & Controls',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            Review monthly ledger statements and customize light/dark theme and effects level anytime in Settings.
          </p>
          <Button variant="accent" onClick={onComplete}>
            <CheckCircle2 className="h-4 w-4" />
            Finish Tour
          </Button>
        </div>
      ),
    },
  ];

  return (
    <GlassCard strong className="mb-6 p-5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Quick Onboarding Tour
        </span>
        <button type="button" onClick={onComplete} className="text-xs text-text-muted hover:text-text">
          Skip
        </button>
      </div>
      <BookFlip pages={pages} label="Onboarding tour" />
    </GlassCard>
  );
}
