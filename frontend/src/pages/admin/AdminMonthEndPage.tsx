import { useEffect, useMemo, useState } from 'react';
import { BookCheck, Lock, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useObligations, usePayments } from '@/hooks/useFinancial';
import { useExpenses } from '@/hooks/useTeamData';
import { formatDate } from '@/lib/format';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { BookFlip, PondRipple, type BookPage } from '@/components/effects';

interface PeriodRow {
  id: string;
  name: string;
  period_start: string;
  period_end: string;
  status: 'open' | 'closed' | 'reopened';
  closed_at: string | null;
}

export function AdminMonthEndPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: expenses = [] } = useExpenses(teamId);
  const { data: payments = [] } = usePayments(teamId);
  const { data: obligations = [] } = useObligations(teamId);

  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [notes, setNotes] = useState('');
  const [sealedRipple, setSealedRipple] = useState(false);

  const loadPeriods = async () => {
    if (!supabase || !teamId) return;
    const { data } = await supabase
      .from('settlement_periods')
      .select('id, name, period_start, period_end, status, closed_at')
      .eq('team_id', teamId)
      .order('period_start', { ascending: false });
    setPeriods((data ?? []) as PeriodRow[]);
  };

  useEffect(() => {
    loadPeriods().catch(() => {});
  }, [teamId]);

  const stats = useMemo(() => {
    const activeExp = expenses.filter((e) => e.status === 'active');
    const expSum = activeExp.reduce((s, e) => s + e.amount_paise, 0);
    const confPay = payments.filter((p) => p.status === 'confirmed');
    const paySum = confPay.reduce((s, p) => s + p.amount_paise, 0);
    const carryForward = obligations
      .filter((o) => ['open', 'partially_paid', 'disputed'].includes(o.status))
      .reduce((s, o) => s + (o.original_paise - o.confirmed_paid_paise), 0);
    return { expCount: activeExp.length, expSum, payCount: confPay.length, paySum, carryForward };
  }, [expenses, payments, obligations]);

  const handleClosePeriod = async () => {
    if (!supabase || !teamId) return;
    const start = `${month}-01`;
    const d = new Date(`${month}-01T00:00:00Z`);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);

    const { error } = await supabase.rpc('close_settlement_period', {
      p_team_id: teamId,
      p_name: `Period ${month}`,
      p_period_start: start,
      p_period_end: end,
      p_notes: notes.trim() || null,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setSealedRipple(true);
    window.setTimeout(() => setSealedRipple(false), 850);
    toast.success(`Period ${month} closed & sealed. Outstanding balances carried forward.`);
    await loadPeriods();
  };

  const handleReopen = async (id: string) => {
    if (!supabase) return;
    const { error } = await supabase.rpc('reopen_settlement_period', {
      p_period_id: id,
      p_reason: 'Admin correction requested',
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.info('Period reopened (audited)');
    await loadPeriods();
  };

  const wizardPages: BookPage[] = [
    {
      id: 'me-1',
      title: '1. Expenses Review',
      content: (
        <StatCard
          label="Active Expenses"
          paise={stats.expSum}
          subtitle={`${stats.expCount} active expense entries`}
        />
      ),
    },
    {
      id: 'me-2',
      title: '2. Repayments Review',
      content: (
        <StatCard
          label="Confirmed Repayments"
          paise={stats.paySum}
          direction="in"
          subtitle={`${stats.payCount} confirmed payment(s)`}
        />
      ),
    },
    {
      id: 'me-3',
      title: '3. Outstanding Carry-Forward',
      content: (
        <div className="space-y-2">
          <StatCard
            label="Unsettled Carry-Forward"
            paise={stats.carryForward}
            direction="out"
            subtitle="All open obligations remain active in the next period"
          />
        </div>
      ),
    },
    {
      id: 'me-4',
      title: '4. Statements Snapshot',
      content: (
        <p className="text-sm text-text-muted">
          Member monthly statements can be snapshotted in Admin Reports and viewed in Statements.
        </p>
      ),
    },
    {
      id: 'me-5',
      title: '5. Seal Period',
      content: (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-md border border-border bg-surface-2 px-3 py-2 text-sm text-text"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Closing notes (optional)"
              className="flex-1 rounded-md border border-border bg-surface-2 px-3 py-2 text-sm text-text"
            />
          </div>
          <Button variant="accent" onClick={handleClosePeriod}>
            <Lock className="h-4 w-4" />
            Close &amp; Seal Period ({month})
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminNav />
      <div className="relative space-y-6">
        <PondRipple active={sealedRipple} color="var(--success)" />

        <BookFlip pages={wizardPages} label="Month-End Settlement Wizard" />

        <Surface padding="md" className="space-y-3">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-text">
            <BookCheck className="h-4 w-4 text-accent" />
            Closed &amp; Reopened Periods
          </h3>
          {periods.length === 0 ? (
            <p className="text-xs text-text-muted">No settlement periods closed yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {periods.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div>
                    <span className="font-semibold text-text">{p.name}</span>
                    <span className="ml-2 text-xs text-text-muted">
                      {p.period_start} → {p.period_end}
                    </span>
                    {p.closed_at && (
                      <p className="text-[11px] text-text-muted">
                        Closed {formatDate(p.closed_at)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={p.status === 'closed' ? 'settled' : 'pending'}
                      label={p.status}
                    />
                    {p.status === 'closed' && (
                      <Button variant="secondary" size="sm" onClick={() => handleReopen(p.id)}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Surface>
      </div>
    </div>
  );
}
