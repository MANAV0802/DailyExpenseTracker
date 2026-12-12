import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Receipt,
  RefreshCw,
  Trash2,
  Wallet,
} from 'lucide-react';
import { GlassCard } from '@/components/glass/GlassCard';
import { Surface } from '@/components/glass/Surface';
import { Button } from '@/components/ui/Button';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type DataColumn } from '@/components/common/DataTable';
import {
  BookFlip,
  PondRipple,
  ShatterOnDismiss,
  type BookPage,
} from '@/components/effects';
import { EffectBoundary, useEffectsLevel, type EffectsLevel } from '@/lib/effects';
import { useTheme, type ThemeMode } from '@/contexts/ThemeContext';
import { formatDate } from '@/lib/format';

interface SampleRow {
  id: string;
  title: string;
  member: string;
  date: string;
  paise: number;
  status: 'confirmed' | 'pending' | 'disputed' | 'overdue';
}

const SAMPLE_ROWS: SampleRow[] = [
  {
    id: '1',
    title: 'Team Lunch — Koramangala',
    member: 'Aarav Sharma',
    date: '2026-12-10T13:15:00+05:30',
    paise: 245000,
    status: 'confirmed',
  },
  {
    id: '2',
    title: 'Cloud & Domain Renewal',
    member: 'Priya Nair',
    date: '2026-12-08T10:00:00+05:30',
    paise: 189900,
    status: 'pending',
  },
  {
    id: '3',
    title: 'Cab to Airport',
    member: 'Rohan Verma',
    date: '2026-12-02T07:30:00+05:30',
    paise: 84000,
    status: 'overdue',
  },
];

const COLUMNS: DataColumn<SampleRow>[] = [
  {
    key: 'title',
    header: 'Expense',
    cell: (row) => (
      <div>
        <p className="font-medium text-text">{row.title}</p>
        <p className="text-xs text-text-muted">{row.member}</p>
      </div>
    ),
  },
  {
    key: 'date',
    header: 'Date',
    cell: (row) => <span className="text-xs text-text-muted">{formatDate(row.date)}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    cell: (row) => <StatusBadge status={row.status} />,
  },
  {
    key: 'amount',
    header: 'Amount',
    align: 'right',
    cell: (row) => <AmountText paise={row.paise} direction="out" />,
  },
];

const BOOK_PAGES: BookPage[] = [
  {
    id: 'summary',
    title: 'Monthly Summary',
    content: (
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          December 2026 · Statement Page 1
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Opening Balance" paise={120000} direction="in" />
          <StatCard label="Total Paid" paise={450000} direction="neutral" />
          <StatCard label="Closing Net" paise={235000} direction="in" />
        </div>
      </div>
    ),
  },
  {
    id: 'expenses',
    title: 'Expenses Breakdown',
    content: (
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Expenses · Statement Page 2
        </p>
        <p className="text-sm text-text-muted">
          Use Arrow Left / Arrow Right, swipe, or the List View toggle to inspect ledger pages.
        </p>
        <div className="flex items-center justify-between rounded-md border border-border bg-surface-2 p-3">
          <span className="text-sm font-medium text-text">Team Lunch — Koramangala</span>
          <AmountText paise={245000} />
        </div>
      </div>
    ),
  },
  {
    id: 'payments',
    title: 'Confirmed Repayments',
    content: (
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Repayments · Statement Page 3
        </p>
        <div className="flex items-center justify-between rounded-md border border-border bg-surface-2 p-3">
          <span className="text-sm font-medium text-text">UPI Transfer from Rohan</span>
          <AmountText paise={50000} direction="in" showSign />
        </div>
      </div>
    ),
  },
];

export function DesignLabPage() {
  const { mode, setMode } = useTheme();
  const { level, effectiveLevel, prefersReducedMotion, setLevel } = useEffectsLevel();

  const [pondActive, setPondActive] = useState(false);
  const [shattered, setShattered] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="space-y-8">
      {/* Governance Controls */}
      <GlassCard strong refract interactive padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">
              Dev Only · /design-lab
            </span>
            <h2 className="mt-2 font-display text-xl font-bold text-text sm:text-2xl">
              Liquid Glass &amp; Effects Lab
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Active level: <strong className="text-text">{effectiveLevel}</strong>
              {prefersReducedMotion ? ' (forced off by prefers-reduced-motion)' : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {/* Theme Selector */}
            <div className="flex items-center gap-1 rounded-md border border-border bg-surface p-1">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    mode === m ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:text-text'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Effects Level Selector */}
            <div className="flex items-center gap-1 rounded-md border border-border bg-surface p-1">
              {(['full', 'lite', 'off'] as EffectsLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`rounded-sm px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    level === lvl ? 'bg-accent text-white' : 'text-text-muted hover:text-text'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 1. Liquid Glass Hero + Pond Ripple */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">
          1. Liquid Glass Hero &amp; Pond Ripple
        </h3>
        <EffectBoundary>
          <GlassCard
            refract
            interactive
            padding="lg"
            className="relative overflow-hidden"
          >
            <PondRipple
              active={pondActive}
              color="var(--success)"
              onComplete={() => setPondActive(false)}
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  Net Team Balance
                </p>
                <AmountText paise={485000} direction="in" showSign size="hero" className="mt-1 block" />
                <p className="mt-1 text-sm text-text-muted">
                  You are owed <AmountText paise={620000} size="sm" direction="in" /> · You owe{' '}
                  <AmountText paise={135000} size="sm" direction="out" />
                </p>
              </div>
              <Button variant="accent" onClick={() => setPondActive(true)}>
                <CheckCircle2 className="h-4 w-4" />
                Trigger Pond Ripple
              </Button>
            </div>
          </GlassCard>
        </EffectBoundary>
      </section>

      {/* 2. KPI Stat Cards & Status Badges */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">
          2. KPI Stat Cards &amp; Semantic Badges
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Money to Receive"
            paise={620000}
            direction="in"
            subtitle="From 3 team members"
            icon={<ArrowDownLeft className="h-4 w-4" />}
          />
          <StatCard
            label="Money to Pay"
            paise={135000}
            direction="out"
            subtitle="2 pending obligations"
            icon={<ArrowUpRight className="h-4 w-4" />}
          />
          <StatCard
            label="Total Expenses (Month)"
            paise={1450000}
            direction="neutral"
            subtitle="₹14.5K across 12 entries"
            icon={<Wallet className="h-4 w-4" />}
          />
        </div>

        <Surface padding="md" className="flex flex-wrap items-center gap-2">
          <StatusBadge status="confirmed" />
          <StatusBadge status="settled" />
          <StatusBadge status="pending" />
          <StatusBadge status="disputed" />
          <StatusBadge status="rejected" />
          <StatusBadge status="overdue" />
          <StatusBadge status="draft" />
        </Surface>
      </section>

      {/* 3. Glass Shatter (Destructive / Rejecting Actions) */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">
          3. Glass Shatter (Destructive / Reject)
        </h3>
        <EffectBoundary>
          <div className="space-y-3">
            {shattered ? (
              <Surface variant="subtle" padding="md" className="flex items-center justify-between">
                <span className="text-sm text-text-muted">Card dismissed via Glass Shatter.</span>
                <Button variant="secondary" size="sm" onClick={() => setShattered(false)}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Restore Card
                </Button>
              </Surface>
            ) : (
              <ShatterOnDismiss shattered={shattered}>
                <Surface padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-text">Pending Payment #PAY-104</p>
                    <p className="text-xs text-text-muted">
                      Rohan marked ₹840 as paid via Cash · Awaiting confirmation
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Reject &amp; Shatter
                    </Button>
                  </div>
                </Surface>
              </ShatterOnDismiss>
            )}
          </div>
        </EffectBoundary>

        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Reject this payment?"
          description="Rejecting keeps the obligation open and notifies the sender."
          confirmLabel="Reject Payment"
          destructive
          onConfirm={() => {
            setConfirmOpen(false);
            setShattered(true);
          }}
        />
      </section>

      {/* 4. Book Flip (Statements & Receipts) */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">
          4. Book Flip (Statements &amp; Receipts)
        </h3>
        <EffectBoundary>
          <BookFlip pages={BOOK_PAGES} label="Sample monthly statement" />
        </EffectBoundary>
      </section>

      {/* 5. Responsive DataTable + EmptyState */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">
          5. Responsive DataTable &amp; EmptyState
        </h3>
        <DataTable data={SAMPLE_ROWS} columns={COLUMNS} keyExtractor={(r) => r.id} />
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No unsettled disputes"
          description="All team expenses and repayments are reconciled for this period."
          action={<Button variant="secondary" size="sm">View Archive</Button>}
        />
      </section>
    </div>
  );
}
