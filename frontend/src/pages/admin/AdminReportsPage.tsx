import { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTeamMembers } from '@/hooks/useTeamData';
import {
  downloadExcelExport,
  downloadPdfStatement,
  type LedgerExportDataset,
} from '@/utils/exporters';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { Button } from '@/components/ui/Button';

export function AdminReportsPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: members = [] } = useTeamMembers(teamId);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [busy, setBusy] = useState(false);

  const memberNames = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.full_name])),
    [members],
  );

  const exportTeam = async (format: 'xlsx' | 'pdf') => {
    if (!supabase || !teamId) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('get_ledger_export_dataset', {
      p_team_id: teamId,
      p_user_id: null,
      p_start_date: '2020-01-01',
      p_end_date: new Date().toISOString().slice(0, 10),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    const dataset = data as LedgerExportDataset;
    if (format === 'xlsx') {
      downloadExcelExport(dataset, memberNames, undefined, 'team-financial-report.xlsx');
    } else {
      downloadPdfStatement(dataset, memberNames, membership?.team_name ?? 'Team', 'team-financial-report.pdf');
    }
    toast.success('Team report exported');
  };

  const generateStatements = async () => {
    if (!supabase || !teamId) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('generate_monthly_statements', {
      p_team_id: teamId,
      p_period_month: `${month}-01`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Generated ${data?.generated_count ?? 0} member statement(s) for ${month}`);
  };

  return (
    <div>
      <AdminNav />
      <div className="space-y-6">
        <Surface padding="lg" className="space-y-4">
          <h2 className="font-display text-base font-bold text-text">Team Financial Exports</h2>
          <p className="text-xs text-text-muted">
            Generated from the authoritative ledger for the full team dataset.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="accent" disabled={busy} onClick={() => exportTeam('xlsx')}>
              <FileSpreadsheet className="h-4 w-4" />
              Export Team Excel (.xlsx)
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => exportTeam('pdf')}>
              <FileText className="h-4 w-4" />
              Export Team PDF
            </Button>
          </div>
        </Surface>

        <Surface padding="lg" className="space-y-3">
          <h3 className="font-display text-base font-bold text-text">Generate Monthly Statements</h3>
          <div className="flex flex-wrap gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-md border border-border bg-surface-2 px-3 py-2 text-sm text-text"
            />
            <Button variant="primary" disabled={busy} onClick={generateStatements}>
              <Sparkles className="h-4 w-4" />
              Snapshot All Member Statements
            </Button>
          </div>
        </Surface>
      </div>
    </div>
  );
}
