import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Shield, Users, Wallet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { usePayments } from '@/hooks/useFinancial';
import { useCategories, useExpenses, useTeamMembers } from '@/hooks/useTeamData';
import { adminService, type DisputeRow } from '@/services/adminService';
import { formatCurrency, fromPaise } from '@/lib/money';
import { AdminNav } from '@/components/layout/AdminNav';
import { GlassCard } from '@/components/glass/GlassCard';
import { Surface } from '@/components/glass/Surface';
import { StatCard } from '@/components/common/StatCard';
import { AmountText } from '@/components/common/AmountText';

export function AdminDashboardPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const { data: expenses = [] } = useExpenses(teamId);
  const { data: payments = [] } = usePayments(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const { data: categories = [] } = useCategories(teamId);
  const [disputes, setDisputes] = useState<DisputeRow[]>([]);

  useEffect(() => {
    if (!teamId) return;
    adminService.getDisputes(teamId).then(setDisputes).catch(() => {});
  }, [teamId]);

  const totalVolumePaise = useMemo(
    () => expenses.filter((e) => e.status === 'active').reduce((s, e) => s + e.amount_paise, 0),
    [expenses],
  );

  const pendingPayments = useMemo(
    () => payments.filter((p) => p.status === 'pending_verification').length,
    [payments],
  );

  const openDisputes = useMemo(
    () => disputes.filter((d) => d.status === 'open' || d.status === 'under_review').length,
    [disputes],
  );

  const categoryChartData = useMemo(() => {
    const catName = new Map(categories.map((c) => [c.id, c.name]));
    const totals = new Map<string, number>();
    for (const e of expenses) {
      if (e.status !== 'active') continue;
      const label = (e.category_id && catName.get(e.category_id)) || 'Uncategorized';
      totals.set(label, (totals.get(label) ?? 0) + e.amount_paise);
    }
    return Array.from(totals.entries()).map(([name, paise]) => ({
      name,
      rupees: fromPaise(paise),
    }));
  }, [expenses, categories]);

  return (
    <div>
      <AdminNav />

      <div className="space-y-6">
        <GlassCard strong refract padding="lg">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">
                <Shield className="h-3.5 w-3.5" />
                Admin Portal
              </span>
              <h2 className="mt-2 font-display text-xl font-bold text-text">
                {membership?.team_name} · Team Overview
              </h2>
              <p className="text-xs text-text-muted">Total active team spend</p>
              <AmountText paise={totalVolumePaise} size="hero" className="mt-1 block" />
            </div>
          </div>
        </GlassCard>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Active Members" valueText={String(members.length)} icon={<Users className="h-4 w-4" />} />
          <StatCard label="Active Expenses" valueText={String(expenses.filter((e) => e.status === 'active').length)} icon={<Wallet className="h-4 w-4" />} />
          <StatCard label="Pending Payments" valueText={String(pendingPayments)} icon={<CheckCircle2 className="h-4 w-4" />} />
          <StatCard label="Open Disputes" valueText={String(openDisputes)} icon={<AlertTriangle className="h-4 w-4" />} />
        </div>

        {/* Needs Attention */}
        <Surface padding="md" className="space-y-2">
          <h3 className="font-display text-sm font-bold text-text">Needs Attention</h3>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link to="/admin/payments" className="rounded-md border border-border bg-surface-2 px-3 py-2 hover:bg-surface">
              {pendingPayments} payment(s) awaiting verification →
            </Link>
            <Link to="/admin/disputes" className="rounded-md border border-border bg-surface-2 px-3 py-2 hover:bg-surface">
              {openDisputes} open dispute(s) →
            </Link>
          </div>
        </Surface>

        {/* Category Breakdown Chart */}
        <Surface padding="md">
          <h3 className="mb-3 font-display text-sm font-bold text-text">Spend by Category</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid
                  stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.22)'}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis dataKey="name" tick={{ fill: isDark ? '#9AA9C2' : '#5A6B82', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: isDark ? '#9AA9C2' : '#5A6B82', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0E1729' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(148,163,184,0.2)' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [formatCurrency(Math.round(Number(v ?? 0) * 100)), 'Spend']}
                />
                <Bar dataKey="rupees" fill={isDark ? '#5B93FF' : '#142B4A'} radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>
      </div>
    </div>
  );
}
