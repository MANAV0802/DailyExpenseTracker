import React, { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCategories, useExpenses } from '@/hooks/useTeamData';
import { adminService, type BudgetRow } from '@/services/adminService';
import { toPaise } from '@/lib/money';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { Button } from '@/components/ui/Button';
import { PondRipple } from '@/components/effects';

export function AdminBudgetsPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: categories = [] } = useCategories(teamId);
  const { data: expenses = [] } = useExpenses(teamId);
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);

  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
  const [categoryId, setCategoryId] = useState('');
  const [limitInput, setLimitInput] = useState('');
  const [savedRipple, setSavedRipple] = useState(false);

  const load = async () => {
    if (!teamId) return;
    const rows = await adminService.getBudgets(teamId);
    setBudgets(rows);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [teamId]);

  const spentByCat = useMemo(() => {
    const ym = currentMonth.slice(0, 7);
    const map = new Map<string, number>();
    for (const e of expenses) {
      if (e.status !== 'active' || !e.category_id) continue;
      if (e.expense_date.startsWith(ym)) {
        map.set(e.category_id, (map.get(e.category_id) ?? 0) + e.amount_paise);
      }
    }
    return map;
  }, [expenses, currentMonth]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId) return;
    const cid = categoryId || categories[0]?.id;
    const val = Number.parseFloat(limitInput);
    if (!cid || !Number.isFinite(val) || val <= 0) return;

    try {
      await adminService.upsertBudget(teamId, cid, currentMonth, toPaise(val));
      setSavedRipple(true);
      window.setTimeout(() => setSavedRipple(false), 700);
      setLimitInput('');
      toast.success('Budget saved');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save budget');
    }
  };

  return (
    <div>
      <AdminNav />
      <div className="space-y-6">
        <Surface padding="lg" className="relative overflow-hidden">
          <PondRipple active={savedRipple} color="var(--success)" />
          <h2 className="font-display text-base font-bold text-text">Set Monthly Category Budget</h2>
          <form onSubmit={handleSave} className="mt-3 flex flex-wrap gap-3">
            <select
              value={categoryId || categories[0]?.id || ''}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm text-text"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="1"
              required
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              placeholder="Monthly limit (₹)"
              className="rounded-md border border-border bg-surface-2/50 px-3 py-2 text-sm tabular-nums text-text"
            />
            <Button type="submit" variant="accent">
              <Save className="h-4 w-4" />
              Save Budget
            </Button>
          </form>
        </Surface>

        <div className="space-y-3">
          {budgets.map((b) => {
            const spent = spentByCat.get(b.category_id) ?? 0;
            const pct = Math.min(100, Math.round((spent / b.limit_paise) * 100));
            const barColor =
              pct >= 100 ? 'bg-danger' : pct >= 80 ? 'bg-warning' : 'bg-accent';

            return (
              <Surface key={b.id} padding="md" className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-text">
                    {b.categories?.name ?? 'Category'} ({b.period_month.slice(0, 7)})
                  </span>
                  <span className="text-xs text-text-muted">
                    <AmountText paise={spent} size="sm" /> / <AmountText paise={b.limit_paise} size="sm" /> ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                  <div className={`h-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                </div>
              </Surface>
            );
          })}
        </div>
      </div>
    </div>
  );
}
