import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { adminService, type AuditLogRow } from '@/services/adminService';
import { formatDate } from '@/lib/format';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/common/EmptyState';

export function AdminAuditLogsPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const [logs, setLogs] = useState<AuditLogRow[]>([]);

  useEffect(() => {
    if (!teamId) return;
    adminService.getAuditLogs(teamId).then(setLogs).catch(() => {});
  }, [teamId]);

  const exportCsv = () => {
    const header = 'timestamp,action,entity_type,entity_id,actor_id\n';
    const rows = logs
      .map((l) => `${l.created_at},${l.action},${l.entity_type},${l.entity_id ?? ''},${l.actor_id ?? ''}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <AdminNav />
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-muted">Append-only audit trail with before/after diffs.</p>
          <Button variant="secondary" size="sm" onClick={exportCsv} disabled={logs.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>

        {logs.length === 0 ? (
          <EmptyState title="No audit entries yet" description="Admin and financial mutations are logged here." />
        ) : (
          <div className="space-y-2.5">
            {logs.map((l) => (
              <Surface key={l.id} padding="md" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-text">
                    {l.action} · {l.entity_type}
                  </span>
                  <span className="text-text-muted">{formatDate(l.created_at, { includeTime: true })}</span>
                </div>
                {(l.before_data || l.after_data) && (
                  <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
                    {l.before_data && (
                      <pre className="overflow-x-auto rounded bg-surface-2 p-2 text-text-muted">
                        Before: {JSON.stringify(l.before_data, null, 2)}
                      </pre>
                    )}
                    {l.after_data && (
                      <pre className="overflow-x-auto rounded bg-surface-2 p-2 text-text">
                        After: {JSON.stringify(l.after_data, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </Surface>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
