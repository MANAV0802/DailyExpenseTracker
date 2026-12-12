import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, QrCode, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useFinancialMutations, useObligations } from '@/hooks/useFinancial';
import { useTeamMembers } from '@/hooks/useTeamData';
import { toPaise } from '@/lib/money';
import { suggestOldestFirstAllocations } from '@/lib/money/splits';
import { formatDate } from '@/lib/format';
import { Surface } from '@/components/glass/Surface';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { PondRipple } from '@/components/effects';
import { UpiQrSheet } from '@/components/payments/UpiQrSheet';

export function PayablesPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: obligations = [], isLoading } = useObligations(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const { recordPayment } = useFinancialMutations(teamId);

  const [qrTarget, setQrTarget] = useState<{
    payeeId: string;
    payeeName: string;
    upiId: string | null;
    amountPaise: number;
  } | null>(null);

  const [paySheetPayeeId, setPaySheetPayeeId] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState<'upi' | 'cash' | 'bank' | 'other'>('upi');
  const [referenceNo, setReferenceNo] = useState('');
  const [note, setNote] = useState('');
  const [submittedRipple, setSubmittedRipple] = useState(false);

  const memberMap = useMemo(() => {
    const m = new Map<string, { name: string; upiId: string | null }>();
    for (const mem of members) {
      m.set(mem.user_id, { name: mem.full_name, upiId: mem.upi_id });
    }
    return m;
  }, [members]);

  const myPayables = useMemo(
    () =>
      obligations.filter(
        (o) =>
          o.debtor_id === user?.id &&
          ['open', 'partially_paid', 'disputed'].includes(o.status) &&
          o.original_paise - o.confirmed_paid_paise > 0,
      ),
    [obligations, user?.id],
  );

  // Group by creditor for quick summary
  const groupedByPayee = useMemo(() => {
    const map = new Map<string, { totalPaise: number; count: number }>();
    for (const ob of myPayables) {
      const rem = ob.original_paise - ob.confirmed_paid_paise;
      const cur = map.get(ob.creditor_id) ?? { totalPaise: 0, count: 0 };
      map.set(ob.creditor_id, { totalPaise: cur.totalPaise + rem, count: cur.count + 1 });
    }
    return Array.from(map.entries()).map(([payeeId, info]) => ({
      payeeId,
      name: memberMap.get(payeeId)?.name ?? 'Member',
      upiId: memberMap.get(payeeId)?.upiId ?? null,
      ...info,
    }));
  }, [myPayables, memberMap]);

  const payeeObligations = useMemo(() => {
    if (!paySheetPayeeId) return [];
    return myPayables
      .filter((o) => o.creditor_id === paySheetPayeeId)
      .map((o) => ({
        id: o.id,
        remainingPaise: o.original_paise - o.confirmed_paid_paise,
        createdAt: o.created_at,
        note: o.note,
      }));
  }, [myPayables, paySheetPayeeId]);

  const suggestedAllocations = useMemo(() => {
    const parsed = Number.parseFloat(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return [];
    return suggestOldestFirstAllocations(toPaise(parsed), payeeObligations);
  }, [amountInput, payeeObligations]);

  const openPaySheet = (payeeId: string, defaultPaise: number) => {
    setPaySheetPayeeId(payeeId);
    setAmountInput((defaultPaise / 100).toFixed(2));
    setReferenceNo('');
    setNote('');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !user || !paySheetPayeeId) return;
    const parsed = Number.parseFloat(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error('Enter a valid amount');
      return;
    }

    try {
      await recordPayment.mutateAsync({
        teamId,
        payerId: user.id,
        payeeId: paySheetPayeeId,
        amountPaise: toPaise(parsed),
        method,
        referenceNo: referenceNo.trim() || undefined,
        note: note.trim() || undefined,
        allocations: suggestedAllocations.map((a) => ({
          obligation_id: a.obligationId,
          allocated_paise: a.allocatedPaise,
        })),
      });
      setSubmittedRipple(true);
      toast.success('Payment recorded · awaiting receiver confirmation');
      window.setTimeout(() => {
        setSubmittedRipple(false);
        setPaySheetPayeeId(null);
      }, 420);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record payment');
    }
  };

  return (
    <div className="space-y-6">
      {/* Grouped Summary Cards */}
      {isLoading ? (
        <div className="skeleton-shimmer h-36 rounded-lg" />
      ) : groupedByPayee.length === 0 ? (
        <EmptyState
          icon={<ArrowUpRight className="h-6 w-6" />}
          title="No payables"
          description="You have no open obligations to pay."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {groupedByPayee.map((g) => (
            <Surface key={g.payeeId} padding="md" className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-text">{g.name}</p>
                <AmountText paise={g.totalPaise} direction="out" size="lg" />
                <p className="text-xs text-text-muted">{g.count} open obligation(s)</p>
              </div>
              <div className="flex flex-col gap-1.5 sm:flex-row">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setQrTarget({
                      payeeId: g.payeeId,
                      payeeName: g.name,
                      upiId: g.upiId,
                      amountPaise: g.totalPaise,
                    })
                  }
                >
                  <QrCode className="h-3.5 w-3.5" />
                  UPI QR
                </Button>
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => openPaySheet(g.payeeId, g.totalPaise)}
                >
                  Mark Paid
                </Button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* Individual Open Obligations */}
      {myPayables.length > 0 && (
        <Surface padding="md" className="space-y-3">
          <h3 className="font-display text-sm font-bold text-text">Open Obligations</h3>
          <ul className="divide-y divide-border">
            {myPayables.map((ob) => {
              const rem = ob.original_paise - ob.confirmed_paid_paise;
              return (
                <li key={ob.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-text">
                      To {memberMap.get(ob.creditor_id)?.name ?? 'Member'} · {ob.note || ob.source_type}
                    </p>
                    <p className="text-xs text-text-muted">
                      {formatDate(ob.created_at)} · Original{' '}
                      <AmountText paise={ob.original_paise} size="sm" />
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={ob.status === 'disputed' ? 'disputed' : 'pending'}
                      label={ob.status.replace('_', ' ')}
                    />
                    <AmountText paise={rem} direction="out" size="sm" />
                  </div>
                </li>
              );
            })}
          </ul>
        </Surface>
      )}

      {/* UPI QR Sheet */}
      <UpiQrSheet
        open={Boolean(qrTarget)}
        onClose={() => setQrTarget(null)}
        payeeName={qrTarget?.payeeName ?? ''}
        payeeUpiId={qrTarget?.upiId ?? null}
        amountPaise={qrTarget?.amountPaise ?? 0}
        onMarkPaid={() => {
          if (qrTarget) openPaySheet(qrTarget.payeeId, qrTarget.amountPaise);
        }}
      />

      {/* Record Payment Sheet */}
      {paySheetPayeeId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record Payment"
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => setPaySheetPayeeId(null)}
          />
          <LiquidGlass
            strong
            className="relative z-10 w-full max-w-md overflow-hidden rounded-b-none rounded-t-xl p-6 pb-safe sm:rounded-xl"
          >
            <PondRipple active={submittedRipple} color="var(--accent)" />
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-text">
                Record Payment to {memberMap.get(paySheetPayeeId)?.name ?? 'Member'}
              </h3>
              <button
                type="button"
                onClick={() => setPaySheetPayeeId(null)}
                className="rounded-sm p-1 text-text-muted hover:bg-surface-2"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">Amount (₹)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 font-display text-lg font-bold tabular-nums text-text"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-muted">Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as 'upi' | 'cash' | 'bank' | 'other')}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
                  >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-muted">
                    Reference No.
                  </label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="UTR / Ref"
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-text-muted">
                  Oldest-First Allocation Preview ({suggestedAllocations.length} obligations)
                </label>
                <div className="max-h-28 space-y-1 overflow-y-auto rounded-md border border-border bg-surface p-2 text-xs">
                  {suggestedAllocations.map((a) => (
                    <div key={a.obligationId} className="flex justify-between">
                      <span className="truncate text-text-muted">#{a.obligationId.slice(0, 8)}</span>
                      <AmountText paise={a.allocatedPaise} size="sm" />
                    </div>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
              />

              <Button
                type="submit"
                variant="accent"
                disabled={recordPayment.isPending}
                className="w-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                {recordPayment.isPending ? 'Submitting...' : 'Submit Payment Record'}
              </Button>
            </form>
          </LiquidGlass>
        </div>
      )}
    </div>
  );
}
