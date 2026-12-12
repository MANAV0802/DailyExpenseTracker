import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { adminService, type DisputeRow } from '@/services/adminService';
import { formatDate } from '@/lib/format';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { PondRipple } from '@/components/effects';

export function AdminDisputesPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const [disputes, setDisputes] = useState<DisputeRow[]>([]);
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  const load = async () => {
    if (!teamId) return;
    const rows = await adminService.getDisputes(teamId);
    setDisputes(rows);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [teamId]);

  const handleResolve = async (id: string, status: 'resolved' | 'dismissed') => {
    if (!user) return;
    try {
      setResolvedId(id);
      await adminService.resolveDispute(id, status, `Marked ${status} by Admin`, user.id);
      toast.success(`Dispute ${status}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update dispute');
    } finally {
      window.setTimeout(() => setResolvedId(null), 800);
    }
  };

  return (
    <div>
      <AdminNav />
      {disputes.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6" />}
          title="No disputes"
          description="Payment and obligation disputes raised by members will appear here."
        />
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => (
            <Surface key={d.id} padding="md" className="relative overflow-hidden">
              <PondRipple active={resolvedId === d.id} color="var(--success)" />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={d.status === 'resolved' ? 'settled' : d.status === 'dismissed' ? 'draft' : 'disputed'}
                      label={d.status}
                    />
                    <span className="text-xs text-text-muted">{formatDate(d.created_at)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-text">{d.reason}</p>
                  {d.resolution_note && (
                    <p className="mt-0.5 text-xs text-text-muted">Resolution: {d.resolution_note}</p>
                  )}
                </div>

                {(d.status === 'open' || d.status === 'under_review') && (
                  <div className="flex gap-2">
                    <Button variant="accent" size="sm" onClick={() => handleResolve(d.id, 'resolved')}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => handleResolve(d.id, 'dismissed')}>
                      Dismiss
                    </Button>
                  </div>
                )}
              </div>
            </Surface>
          ))}
        </div>
      )}
    </div>
  );
}
