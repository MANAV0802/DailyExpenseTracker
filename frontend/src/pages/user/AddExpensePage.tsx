import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCategories, useTeamMembers } from '@/hooks/useTeamData';
import { useFinancialMutations } from '@/hooks/useFinancial';
import { toPaise } from '@/lib/money';
import { computeSplits, type SplitMode, type SplitParticipantInput } from '@/lib/money/splits';
import { uploadReceipt } from '@/utils/receiptImage';
import { Surface } from '@/components/glass/Surface';
import { GlassCard } from '@/components/glass/GlassCard';
import { AmountText } from '@/components/common/AmountText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PondRipple, ShatterOnDismiss } from '@/components/effects';

const TEMPLATES = [
  { label: 'Team Lunch', title: 'Team Lunch', splitMode: 'equal' as SplitMode },
  { label: 'Cab / Travel', title: 'Team Cab Ride', splitMode: 'equal' as SplitMode },
  { label: 'Office Supplies', title: 'Office Supplies', splitMode: 'equal' as SplitMode },
];

export function AddExpensePage() {
  const navigate = useNavigate();
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;

  const { data: members = [] } = useTeamMembers(teamId);
  const { data: categories = [] } = useCategories(teamId);
  const { createExpense } = useFinancialMutations(teamId);

  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidBy, setPaidBy] = useState(user?.id ?? '');
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [includePayer, setIncludePayer] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [itemLabels, setItemLabels] = useState<Record<string, string>>({});
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  const [saveRipple, setSaveRipple] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [shattered, setShattered] = useState(false);

  const effectivePaidBy = paidBy || user?.id || members[0]?.user_id || '';

  // Default selected participants to all active members until user toggles
  const activeParticipantIds = useMemo(() => {
    const base = selectedIds.length > 0 ? selectedIds : members.map((m) => m.user_id);
    if (!includePayer) {
      return base.filter((id) => id !== effectivePaidBy);
    }
    return base;
  }, [selectedIds, members, includePayer, effectivePaidBy]);

  const totalPaise = useMemo(() => {
    const parsed = Number.parseFloat(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return toPaise(parsed);
  }, [amountInput]);

  const splitPreview = useMemo(() => {
    if (totalPaise <= 0 || activeParticipantIds.length === 0) {
      return { splits: [], error: null as string | null };
    }
    try {
      const inputs: SplitParticipantInput[] = activeParticipantIds.map((uid) => {
        const raw = customValues[uid] ?? '';
        const num = Number.parseFloat(raw) || 0;
        if (splitMode === 'exact') {
          return { userId: uid, exactPaise: toPaise(num) };
        }
        if (splitMode === 'percentage') {
          return { userId: uid, percent: num };
        }
        if (splitMode === 'ratio') {
          return { userId: uid, ratio: num > 0 ? num : 1 };
        }
        if (splitMode === 'by_item') {
          return {
            userId: uid,
            items: [{ label: itemLabels[uid] || 'Item', amountPaise: toPaise(num) }],
          };
        }
        return { userId: uid };
      });

      const computed = computeSplits(totalPaise, splitMode, inputs, {
        payerId: effectivePaidBy,
      });
      return { splits: computed, error: null as string | null };
    } catch (err) {
      return { splits: [], error: err instanceof Error ? err.message : 'Invalid split' };
    }
  }, [totalPaise, activeParticipantIds, customValues, itemLabels, splitMode, effectivePaidBy]);

  const toggleMember = (uid: string) => {
    const current = selectedIds.length > 0 ? selectedIds : members.map((m) => m.user_id);
    if (current.includes(uid)) {
      setSelectedIds(current.filter((id) => id !== uid));
    } else {
      setSelectedIds([...current, uid]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !user) return;
    if (!title.trim()) {
      toast.error('Please enter an expense title');
      return;
    }
    if (totalPaise <= 0) {
      toast.error('Enter a valid amount greater than ₹0');
      return;
    }
    if (splitPreview.error || splitPreview.splits.length === 0) {
      toast.error(splitPreview.error ?? 'Select at least one participant');
      return;
    }

    try {
      let receiptPath: string | null = null;
      if (receiptFile) {
        receiptPath = await uploadReceipt({
          teamId,
          userId: user.id,
          recordId: crypto.randomUUID(),
          file: receiptFile,
        });
      }

      await createExpense.mutateAsync({
        teamId,
        title: title.trim(),
        description: description.trim() || undefined,
        amountPaise: totalPaise,
        paidBy: effectivePaidBy,
        splitMode,
        categoryId: categoryId || null,
        expenseDate,
        receiptPath,
        splits: splitPreview.splits.map((s) => ({
          user_id: s.userId,
          share_paise: s.sharePaise,
          item_label: splitMode === 'by_item' ? itemLabels[s.userId] || 'Item' : undefined,
        })),
      });

      setSaveRipple(true);
      toast.success('Expense recorded');
      window.setTimeout(() => navigate('/app/expenses'), 420);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create expense');
    }
  };

  return (
    <div className="space-y-6">
      {/* Templates Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-text-muted">Quick templates:</span>
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.label}
            type="button"
            onClick={() => {
              setTitle(tpl.title);
              setSplitMode(tpl.splitMode);
            }}
            className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text hover:bg-surface-2"
          >
            {tpl.label}
          </button>
        ))}
      </div>

      <ShatterOnDismiss
        shattered={shattered}
        onShatterComplete={() => navigate('/app/expenses')}
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Solid Surface Form */}
          <Surface padding="lg" className="space-y-4 lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="exp-title" className="mb-1 block text-xs font-medium text-text-muted">
                  Title
                </label>
                <input
                  id="exp-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Team Lunch — Koramangala"
                  className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2.5 text-base text-text sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="exp-amount" className="mb-1 block text-xs font-medium text-text-muted">
                  Amount (₹)
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="1000.00"
                  className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2.5 font-display text-lg font-bold tabular-nums text-text"
                />
              </div>

              <div>
                <label htmlFor="exp-date" className="mb-1 block text-xs font-medium text-text-muted">
                  Date
                </label>
                <input
                  id="exp-date"
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2.5 text-base text-text sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="exp-paidby" className="mb-1 block text-xs font-medium text-text-muted">
                  Paid By
                </label>
                <select
                  id="exp-paidby"
                  value={effectivePaidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2.5 text-base text-text sm:text-sm"
                >
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="exp-cat" className="mb-1 block text-xs font-medium text-text-muted">
                  Category
                </label>
                <select
                  id="exp-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2.5 text-base text-text sm:text-sm"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Split Mode Selector */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Split Mode
                </span>
                <label className="inline-flex items-center gap-2 text-xs text-text">
                  <input
                    type="checkbox"
                    checked={includePayer}
                    onChange={(e) => setIncludePayer(e.target.checked)}
                    className="rounded border-border"
                  />
                  Include payer in split
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['equal', 'exact', 'percentage', 'ratio', 'by_item'] as SplitMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSplitMode(m)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      splitMode === m
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-surface-2 text-text-muted hover:text-text'
                    }`}
                  >
                    {m.replace('_', ' ')}
                  </button>
                ))}
              </div>

              {/* Participants */}
              <div className="space-y-2">
                {members.map((m) => {
                  const isIncluded = activeParticipantIds.includes(m.user_id);
                  const isPayerExcluded = !includePayer && m.user_id === effectivePaidBy;
                  return (
                    <div
                      key={m.user_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-2/40 px-3 py-2"
                    >
                      <label className="inline-flex items-center gap-2 text-sm text-text">
                        <input
                          type="checkbox"
                          disabled={isPayerExcluded}
                          checked={isIncluded}
                          onChange={() => toggleMember(m.user_id)}
                        />
                        <span>{m.full_name}</span>
                        {m.user_id === effectivePaidBy && (
                          <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                            Payer
                          </span>
                        )}
                      </label>

                      {isIncluded && splitMode !== 'equal' && (
                        <div className="flex items-center gap-2">
                          {splitMode === 'by_item' && (
                            <input
                              type="text"
                              placeholder="Item name"
                              value={itemLabels[m.user_id] ?? ''}
                              onChange={(e) =>
                                setItemLabels((prev) => ({ ...prev, [m.user_id]: e.target.value }))
                              }
                              className="w-28 rounded border border-border bg-surface px-2 py-1 text-xs text-text"
                            />
                          )}
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            placeholder={
                              splitMode === 'percentage'
                                ? '%'
                                : splitMode === 'ratio'
                                  ? '1'
                                  : '₹0'
                            }
                            value={customValues[m.user_id] ?? ''}
                            onChange={(e) =>
                              setCustomValues((prev) => ({ ...prev, [m.user_id]: e.target.value }))
                            }
                            className="w-24 rounded border border-border bg-surface px-2 py-1 text-right text-xs tabular-nums text-text"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Receipt Upload + Camera Capture */}
            <div className="space-y-2 border-t border-border pt-4">
              <span className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Receipt (Optional · Max 10MB · EXIF auto-stripped)
              </span>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs font-medium text-text hover:bg-surface">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{receiptFile ? receiptFile.name : 'Choose File'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="sr-only"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs font-medium text-text hover:bg-surface">
                  <Camera className="h-3.5 w-3.5" />
                  <span>Camera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="exp-desc" className="mb-1 block text-xs font-medium text-text-muted">
                Notes (Optional)
              </label>
              <textarea
                id="exp-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-border bg-surface-2/50 px-3 py-2 text-base text-text sm:text-sm"
              />
            </div>
          </Surface>

          {/* Liquid Glass Live Split Preview & Actions */}
          <div className="space-y-4">
            <GlassCard strong className="relative overflow-hidden p-5">
              <PondRipple active={saveRipple} color="var(--success)" />
              <h3 className="font-display text-sm font-bold text-text">Live Split Preview</h3>
              <p className="mt-0.5 text-xs text-text-muted">
                Total: <AmountText paise={totalPaise} size="sm" />
              </p>

              {splitPreview.error ? (
                <p className="mt-3 rounded-md border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger">
                  {splitPreview.error}
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {splitPreview.splits.map((s) => {
                    const m = members.find((mem) => mem.user_id === s.userId);
                    return (
                      <li key={s.userId} className="flex items-center justify-between py-2 text-sm">
                        <span className="truncate text-text">{m?.full_name ?? 'Member'}</span>
                        <AmountText paise={s.sharePaise} size="sm" />
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-5 flex flex-col gap-2">
                <Button
                  type="submit"
                  variant="accent"
                  disabled={createExpense.isPending}
                  className="w-full"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {createExpense.isPending ? 'Saving...' : 'Save Expense'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDiscardOpen(true)}
                  className="w-full text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                  Discard Draft
                </Button>
              </div>
            </GlassCard>
          </div>
        </form>
      </ShatterOnDismiss>

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard expense draft?"
        description="Your unsaved entries will be cleared."
        confirmLabel="Discard"
        destructive
        onConfirm={() => {
          setDiscardOpen(false);
          setShattered(true);
        }}
      />
    </div>
  );
}
