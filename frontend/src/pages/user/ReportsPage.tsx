import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTeamMembers } from '@/hooks/useTeamData';
import {
  downloadCsvExport,
  downloadExcelExport,
  downloadPdfStatement,
  type LedgerExportDataset,
} from '@/utils/exporters';
import { Surface } from '@/components/glass/Surface';
import { StatCard } from '@/components/common/StatCard';
import { Button } from '@/components/ui/Button';
import { BookFlip, PondRipple, type BookPage } from '@/components/effects';
import { AmountText } from '@/components/common/AmountText';

type RangePreset = 'this_month' | 'last_month' | 'last_3m' | 'this_year' | 'all_time' | 'custom';

function computeDates(preset: RangePreset, customStart: string, customEnd: string) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  if (preset === 'this_month') return { start: iso(new Date(y, m, 1)), end: iso(now) };
  if (preset === 'last_month') {
    return { start: iso(new Date(y, m - 1, 1)), end: iso(new Date(y, m, 0)) };
  }
  if (preset === 'last_3m') return { start: iso(new Date(y, m - 2, 1)), end: iso(now) };
  if (preset === 'this_year') return { start: `${y}-01-01`, end: iso(now) };
  if (preset === 'custom') return { start: customStart || '2020-01-01', end: customEnd || iso(now) };
  return { start: '2020-01-01', end: iso(now) };
}

export function ReportsPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: members = [] } = useTeamMembers(teamId);

  const [preset, setPreset] = useState<RangePreset>('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [dataset, setDataset] = useState<LedgerExportDataset | null>(null);
  const [loading, setLoading] = useState(false);
  const [exportRipple, setExportRipple] = useState(false);

  const memberNames = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.full_name])),
    [members],
  );

  const fetchReport = async () => {
    if (!supabase || !teamId || !user) return;
    setLoading(true);
    const { start, end } = computeDates(preset, customStart, customEnd);
    const { data, error } = await supabase.rpc('get_ledger_export_dataset', {
      p_team_id: teamId,
      p_user_id: user.id,
      p_start_date: start,
      p_end_date: end,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setDataset(data as LedgerExportDataset);
    setExportRipple(true);
    window.setTimeout(() => setExportRipple(false), 750);
  };

  const previewPages: BookPage[] = dataset
    ? [
        {
          id: 'summary',
          title: 'Statement Summary',
          content: (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <StatCard label="Total Paid" paise={dataset.summary.total_paid_paise} />
              <StatCard label="Payable" paise={dataset.summary.payable_paise} direction="out" />
              <StatCard label="Receivable" paise={dataset.summary.receivable_paise} direction="in" />
            </div>
          ),
        },
        {
          id: 'expenses',
          title: `Expenses (${dataset.expenses.length})`,
          content: (
            <ul className="divide-y divide-border text-sm">
              {dataset.expenses.slice(0, 10).map((e) => (
                <li key={e.id} className="flex justify-between py-2">
                  <span>{e.title}</span>
                  <AmountText paise={e.amount_paise} size="sm" />
                </li>
              ))}
            </ul>
          ),
        },
        {
          id: 'payments',
          title: `Payments (${dataset.payments.length})`,
          content: (
            <ul className="divide-y divide-border text-sm">
              {dataset.payments.slice(0, 10).map((p) => (
                <li key={p.id} className="flex justify-between py-2">
                  <span>
                    {memberNames.get(p.payer_id) ?? 'Member'} → {memberNames.get(p.payee_id) ?? 'Member'}
                  </span>
                  <AmountText paise={p.amount_paise} size="sm" />
                </li>
              ))}
            </ul>
          ),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <Surface padding="lg" className="relative overflow-hidden space-y-4">
        <PondRipple active={exportRipple} color="var(--success)" />
        <h2 className="font-display text-base font-bold text-text">Generate Authoritative Report</h2>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['this_month', 'This Month'],
              ['last_month', 'Last Month'],
              ['last_3m', 'Last 3 Months'],
              ['this_year', 'This Year'],
              ['all_time', 'All Time'],
              ['custom', 'Custom'],
            ] as Array<[RangePreset, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPreset(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                preset === id
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface-2 text-text-muted hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-md border border-border bg-surface-2 px-3 py-1.5 text-sm text-text"
            />
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-md border border-border bg-surface-2 px-3 py-1.5 text-sm text-text"
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="accent" onClick={fetchReport} disabled={loading}>
            {loading ? 'Loading Ledger...' : 'Preview Report'}
          </Button>
          {dataset && (
            <>
              <Button
                variant="secondary"
                onClick={() => downloadExcelExport(dataset, memberNames, user?.id)}
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel (.xlsx)
              </Button>
              <Button
                variant="secondary"
                onClick={() => downloadCsvExport(dataset, memberNames)}
              >
                <Download className="h-4 w-4" />
                CSV
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  downloadPdfStatement(dataset, memberNames, membership?.team_name ?? 'Team')
                }
              >
                <FileText className="h-4 w-4" />
                PDF
              </Button>
            </>
          )}
        </div>
      </Surface>

      {dataset && <BookFlip pages={previewPages} label="Statement preview" />}
    </div>
  );
}
