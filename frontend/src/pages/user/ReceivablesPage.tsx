import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, Bell, CheckCircle2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useFinancialMutations, useObligations, usePayments } from '@/hooks/useFinancial';
import { useTeamMembers } from '@/hooks/useTeamData';
import { formatDate } from '@/lib/format';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { PondRipple, ShatterOnDismiss } from '@/components/effects';

export function ReceivablesPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: payments = [], isLoading: loadingPayments } = usePayments(teamId);
  const { data: obligations = [] } = useObligations(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const { confirmPayment, rejectPayment, disputePayment } = useFinancialMutations(teamId);

  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [shatteringId, setShatteringId] = useState<string | null>(null);

  const memberMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const mem of members) m.set(mem.user_id, mem.full_name);
    return m;
  }, [members]);

  const pendingToConfirm = useMemo(
    () =>
      payments.filter(
        (p) => p.payee_id === user?.id && p.status === 'pending_verification',
      ),
    [payments, user?.id],
  );

  const openReceivables = useMemo(
    () =>
      obligations.filter(
        (o) =>
          o.creditor_id === user?.id &&
          ['open', 'partially_paid', 'disputed'].includes(o.status) &&
          o.original_paise - o.confirmed_paid_paise > 0,
      ),
    [obligations, user?.id],
  );

  const handleConfirm = async (id: string, version: number) => {
    try {
      setConfirmedId(id);
      await confirmPayment.mutateAsync({ id, version });
      toast.success('Payment confirmed! Balances updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to confirm payment');
    } finally {
      window.setTimeout(() => setConfirmedId(null), 900);
    }
  };

  const handleReject = async (id: string, version: number) => {
    setShatteringId(id);
    try {
      await rejectPayment.mutateAsync({ id, reason: 'Not received / incorrect amount', version });
      toast.info('Payment rejected');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject');
      setShatteringId(null);
    }
  };

  const handleDispute = async (id: string, version: number) => {
    setShatteringId(id);
    try {
      await disputePayment.mutateAsync({ id, reason: 'Disputed by receiver', version });
      toast.warning('Payment marked as disputed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to dispute');
      setShatteringId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pending Confirmations */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-text">
          Payments Awaiting Your Confirmation ({pendingToConfirm.length})
        </h2>

        {loadingPayments ? (
          <div className="skeleton-shimmer h-32 rounded-lg" />
        ) : pendingToConfirm.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6" />}
            title="No pending confirmations"
            description="When a teammate marks a payment to you, confirm or dispute it here."
          />
        ) : (
          <div className="space-y-3">
            {pendingToConfirm.map((p) => (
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
                          From {memberMap.get(p.payer_id) ?? 'Member'}
                        </span>
                        <StatusBadge status="pending" label={p.method.toUpperCase()} />
                      </div>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {formatDate(p.created_at)}
                        {p.reference_no ? ` · Ref: ${p.reference_no}` : ''}
                        {p.note ? ` · ${p.note}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <AmountText paise={p.amount_paise} direction="in" size="lg" className="mr-2" />
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => handleConfirm(p.id, p.version)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleReject(p.id, p.version)}
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDispute(p.id, p.version)}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Dispute
                      </Button>
                    </div>
                  </div>
                </Surface>
              </ShatterOnDismiss>
            ))}
          </div>
        )}
      </section>

      {/* Open Receivables */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">Open Receivables</h3>
        {openReceivables.length === 0 ? (
          <EmptyState
            icon={<ArrowDownLeft className="h-6 w-6" />}
            title="All settled"
            description="No teammates currently owe you."
          />
        ) : (
          <Surface padding="md">
            <ul className="divide-y divide-border">
              {openReceivables.map((ob) => {
                const debtorName = memberMap.get(ob.debtor_id) ?? 'Member';
                const rem = ob.original_paise - ob.confirmed_paid_paise;
                return (
                  <li key={ob.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-text">
                        {debtorName} · {ob.note || ob.source_type}
                      </p>
                      <p className="text-xs text-text-muted">{formatDate(ob.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <AmountText paise={rem} direction="in" size="sm" />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toast.success(`Nudge sent to ${debtorName}`)}
                      >
                        <Bell className="h-3.5 w-3.5" />
                        Nudge
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Surface>
        )}
      </section>
    </div>
  );
}
