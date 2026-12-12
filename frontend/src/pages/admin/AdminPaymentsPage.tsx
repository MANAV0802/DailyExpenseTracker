import { useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useFinancialMutations, usePayments } from '@/hooks/useFinancial';
import { useTeamMembers } from '@/hooks/useTeamData';
import { formatDate } from '@/lib/format';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { PondRipple, ShatterOnDismiss } from '@/components/effects';

export function AdminPaymentsPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: payments = [], isLoading } = usePayments(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const { confirmPayment, rejectPayment } = useFinancialMutations(teamId);

  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [shatteringId, setShatteringId] = useState<string | null>(null);

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.full_name])),
    [members],
  );

  const handleConfirm = async (id: string, version: number) => {
    setConfirmedId(id);
    try {
      await confirmPayment.mutateAsync({ id, version });
      toast.success('Payment verified by Admin');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to confirm');
    } finally {
      window.setTimeout(() => setConfirmedId(null), 800);
    }
  };

  const handleReject = async (id: string, version: number) => {
    setShatteringId(id);
    try {
      await rejectPayment.mutateAsync({ id, reason: 'Rejected by Admin review', version });
      toast.info('Payment rejected');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject');
      setShatteringId(null);
    }
  };

  return (
    <div>
      <AdminNav />
      {isLoading ? (
        <div className="skeleton-shimmer h-40 rounded-lg" />
      ) : payments.length === 0 ? (
        <EmptyState title="No payments" description="Team payment records will appear here." />
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <ShatterOnDismiss
              key={p.id}
              shattered={shatteringId === p.id}
              onShatterComplete={() => setShatteringId(null)}
            >
              <Surface padding="md" className="relative overflow-hidden">
                <PondRipple active={confirmedId === p.id} color="var(--success)" />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-text">
                        {memberMap.get(p.payer_id) ?? 'Member'} → {memberMap.get(p.payee_id) ?? 'Member'}
                      </span>
                      <StatusBadge
                        status={
                          p.status === 'confirmed'
                            ? 'confirmed'
                            : p.status === 'rejected'
                              ? 'rejected'
                              : p.status === 'disputed'
                                ? 'disputed'
                                : 'pending'
                        }
                        label={p.status.replace('_', ' ')}
                      />
                    </div>
                    <p className="text-xs text-text-muted">
                      {formatDate(p.created_at)} · {p.method.toUpperCase()}
                      {p.reference_no ? ` · ${p.reference_no}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <AmountText paise={p.amount_paise} size="md" className="mr-2" />
                    {p.status === 'pending_verification' && (
                      <>
                        <Button variant="accent" size="sm" onClick={() => handleConfirm(p.id, p.version)}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verify
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleReject(p.id, p.version)}>
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Surface>
            </ShatterOnDismiss>
          ))}
        </div>
      )}
    </div>
  );
}
