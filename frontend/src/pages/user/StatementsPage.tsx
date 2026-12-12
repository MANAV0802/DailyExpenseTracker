import { useEffect, useMemo, useState } from 'react';
import { FileText } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTeamMembers } from '@/hooks/useTeamData';
import { downloadPdfStatement, type LedgerExportDataset } from '@/utils/exporters';
import { BookFlip, type BookPage } from '@/components/effects';
import { StatCard } from '@/components/common/StatCard';
import { AmountText } from '@/components/common/AmountText';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';

export function StatementsPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: members = [] } = useTeamMembers(teamId);

  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [dataset, setDataset] = useState<LedgerExportDataset | null>(null);

  const memberNames = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.full_name])),
    [members],
  );

  useEffect(() => {
    if (!supabase || !teamId || !user) return;
    const start = `${month}-01`;
    const d = new Date(`${month}-01T00:00:00Z`);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);

    supabase
      .rpc('get_ledger_export_dataset', {
        p_team_id: teamId,
        p_user_id: user.id,
        p_start_date: start,
        p_end_date: end,
      })
      .then(({ data }) => {
        if (data) setDataset(data as LedgerExportDataset);
      });
  }, [teamId, user?.id, month]);

  const pages: BookPage[] = dataset
    ? [
        {
          id: 'st-summary',
          title: `${month} · Summary`,
          content: (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <StatCard label="Paid" paise={dataset.summary.total_paid_paise} />
              <StatCard label="Payable" paise={dataset.summary.payable_paise} direction="out" />
              <StatCard label="Net" paise={dataset.summary.net_balance_paise} direction="auto" />
            </div>
          ),
        },
        {
          id: 'st-expenses',
          title: `${month} · Expenses`,
          content: (
            <ul className="divide-y divide-border text-sm">
              {dataset.expenses.length === 0 ? (
                <li className="py-4 text-text-muted">No expenses in {month}.</li>
              ) : (
                dataset.expenses.map((e) => (
                  <li key={e.id} className="flex justify-between py-2">
                    <span>{e.title}</span>
                    <AmountText paise={e.amount_paise} size="sm" />
                  </li>
                ))
              )}
            </ul>
          ),
        },
        {
          id: 'st-payments',
          title: `${month} · Payments`,
          content: (
            <ul className="divide-y divide-border text-sm">
              {dataset.payments.length === 0 ? (
                <li className="py-4 text-text-muted">No payments in {month}.</li>
              ) : (
                dataset.payments.map((p) => (
                  <li key={p.id} className="flex justify-between py-2">
                    <span>
                      {memberNames.get(p.payer_id) ?? 'Member'} → {memberNames.get(p.payee_id) ?? 'Member'} ({p.status})
                    </span>
                    <AmountText paise={p.amount_paise} size="sm" />
                  </li>
                ))
              )}
            </ul>
          ),
        },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
        />
        {dataset && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              downloadPdfStatement(
                dataset,
                memberNames,
                membership?.team_name ?? 'Team',
                `statement-${month}.pdf`,
              )
            }
          >
            <FileText className="h-4 w-4" />
            Download PDF
          </Button>
        )}
      </div>

      {pages.length > 0 ? (
        <BookFlip pages={pages} label={`Monthly statement for ${month}`} />
      ) : (
        <EmptyState title="Loading statement" description="Fetching ledger pages..." />
      )}
    </div>
  );
}
