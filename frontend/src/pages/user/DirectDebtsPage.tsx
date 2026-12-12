import React, { useMemo, useState } from 'react';
import { Check, Handshake, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useFinancialMutations, useObligations } from '@/hooks/useFinancial';
import { useTeamMembers } from '@/hooks/useTeamData';
import { toPaise } from '@/lib/money';
import { formatDate } from '@/lib/format';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { PondRipple, ShatterOnDismiss } from '@/components/effects';

export function DirectDebtsPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: obligations = [], isLoading } = useObligations(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const { createDirectDebt, respondDirectDebt } = useFinancialMutations(teamId);

  const [counterpartyId, setCounterpartyId] = useState('');
  const [direction, setDirection] = useState<'i_owe' | 'they_owe'>('they_owe');
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState('');

  const [acceptedId, setAcceptedId] = useState<string | null>(null);
  const [decliningId, setDecliningId] = useState<string | null>(null);

  const otherMembers = useMemo(
    () => members.filter((m) => m.user_id !== user?.id),
    [members, user?.id],
  );

  const memberMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const mem of members) m.set(mem.user_id, mem.full_name);
    return m;
  }, [members]);

  const directDebts = useMemo(
    () => obligations.filter((o) => o.source_type === 'direct_debt'),
    [obligations],
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !user) return;
    const target = counterpartyId || otherMembers[0]?.user_id;
    if (!target) {
      toast.error('Select a teammate');
      return;
    }
    const amt = Number.parseFloat(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error('Enter a valid amount');
      return;
    }

    try {
      await createDirectDebt.mutateAsync({
        teamId,
        debtorId: direction === 'i_owe' ? user.id : target,
        creditorId: direction === 'i_owe' ? target : user.id,
        amountPaise: toPaise(amt),
        note: note.trim() || undefined,
        dueDate: dueDate || undefined,
      });
      toast.success('Direct debt sent for counterparty acknowledgment');
      setAmountInput('');
      setNote('');
      setDueDate('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create direct debt');
    }
  };

  const handleAccept = async (id: string) => {
    try {
      setAcceptedId(id);
      await respondDirectDebt.mutateAsync({ id, accept: true });
      toast.success('Direct debt acknowledged');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to accept');
    } finally {
      window.setTimeout(() => setAcceptedId(null), 800);
    }
  };

  const handleDecline = async (id: string) => {
    setDecliningId(id);
    try {
      await respondDirectDebt.mutateAsync({ id, accept: false });
      toast.info('Direct debt declined');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to decline');
      setDecliningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create Direct Debt Form */}
      <Surface padding="lg">
        <h2 className="font-display text-base font-bold text-text">Record Direct Debt</h2>
        <p className="mt-0.5 text-xs text-text-muted">
          Counterparty acknowledgment is required before a direct debt counts toward balances.
        </p>

        <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as 'i_owe' | 'they_owe')}
            className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
          >
            <option value="they_owe">They owe me</option>
            <option value="i_owe">I owe them</option>
          </select>

          <select
            value={counterpartyId || otherMembers[0]?.user_id || ''}
            onChange={(e) => setCounterpartyId(e.target.value)}
            className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
          >
            {otherMembers.length === 0 && <option value="">No other teammates yet</option>}
            {otherMembers.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.full_name}
              </option>
            ))}
          </select>

          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            required
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="Amount (₹)"
            className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm tabular-nums text-text"
          />

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason / note"
            className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
          />

          <Button type="submit" variant="accent" disabled={createDirectDebt.isPending || otherMembers.length === 0}>
            Record Debt
          </Button>
        </form>
      </Surface>

      {/* Direct Debts List */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-text">Direct Debts</h3>
        {isLoading ? (
          <div className="skeleton-shimmer h-36 rounded-lg" />
        ) : directDebts.length === 0 ? (
          <EmptyState
            icon={<Handshake className="h-6 w-6" />}
            title="No direct debts"
            description="Person-to-person loans and acknowledgments will appear here."
          />
        ) : (
          <div className="space-y-3">
            {directDebts.map((ob) => {
              const isPendingAck = ob.status === 'pending_ack';
              const rem = ob.original_paise - ob.confirmed_paid_paise;
              const badgeStatus =
                ob.status === 'settled'
                  ? 'settled'
                  : ob.status === 'declined'
                    ? 'rejected'
                    : ob.status === 'pending_ack'
                      ? 'pending'
                      : 'confirmed';

              return (
                <ShatterOnDismiss
                  key={ob.id}
                  shattered={decliningId === ob.id}
                  onShatterComplete={() => setDecliningId(null)}
                >
                  <Surface padding="md" className="relative overflow-hidden">
                    <PondRipple active={acceptedId === ob.id} color="var(--success)" />
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-text">
                            {memberMap.get(ob.debtor_id) ?? 'Member'} →{' '}
                            {memberMap.get(ob.creditor_id) ?? 'Member'}
                          </span>
                          <StatusBadge status={badgeStatus} label={ob.status.replace('_', ' ')} />
                        </div>
                        <p className="mt-0.5 text-xs text-text-muted">
                          {ob.note || 'Direct loan'} · {formatDate(ob.created_at)}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <AmountText
                          paise={rem}
                          direction={ob.creditor_id === user?.id ? 'in' : 'out'}
                          size="md"
                        />
                        {isPendingAck && (
                          <div className="flex gap-1.5">
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() => handleAccept(ob.id)}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDecline(ob.id)}
                            >
                              <X className="h-3.5 w-3.5" />
                              Decline
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Surface>
                </ShatterOnDismiss>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
