import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Bell, Clock, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useMemberBalances, useObligations, usePayments } from '@/hooks/useFinancial';
import { useExpenses, useRealtimeLedger, useTeamMembers } from '@/hooks/useTeamData';
import { supabase } from '@/lib/supabase/client';
import { LiquidWaveHero } from '@/components/dashboard/LiquidWaveHero';
import { ExpenseTrendChart } from '@/components/dashboard/ExpenseTrendChart';
import { StatCard } from '@/components/common/StatCard';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { OnboardingTour } from '@/components/common/OnboardingTour';

export function DashboardPage() {
  const { user, profile, membership, refreshProfile } = useAuth();
  const teamId = membership?.team_id;

  const { data: balances = [], isLoading: loadingBalances } = useMemberBalances(teamId);
  const { data: obligations = [] } = useObligations(teamId);
  const { data: payments = [] } = usePayments(teamId);
  const { data: expenses = [] } = useExpenses(teamId);
  const { data: members = [] } = useTeamMembers(teamId);

  const [rippleActive, setRippleActive] = useState(false);
  const handleRealtimeUpdate = useCallback(() => setRippleActive(true), []);
  useRealtimeLedger(teamId, handleRealtimeUpdate);

  const myBalance = balances.find((b) => b.user_id === user?.id);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members) map.set(m.user_id, m.full_name);
    return map;
  }, [members]);

  // People I owe & People who owe me (from live open/partially_paid obligations)
  const { iOweList, oweMeList, overdueCount } = useMemo(() => {
    const iOwe = new Map<string, number>();
    const oweMe = new Map<string, number>();
    let overdue = 0;
    const today = new Date().toISOString().slice(0, 10);

    for (const ob of obligations) {
      if (!['open', 'partially_paid', 'disputed'].includes(ob.status)) continue;
      const rem = ob.original_paise - ob.confirmed_paid_paise;
      if (rem <= 0) continue;

      if (ob.debtor_id === user?.id) {
        iOwe.set(ob.creditor_id, (iOwe.get(ob.creditor_id) ?? 0) + rem);
        if (ob.due_date && ob.due_date < today) overdue += 1;
      } else if (ob.creditor_id === user?.id) {
        oweMe.set(ob.debtor_id, (oweMe.get(ob.debtor_id) ?? 0) + rem);
      }
    }

    return {
      iOweList: Array.from(iOwe.entries()).map(([userId, amountPaise]) => ({
        userId,
        name: memberNameMap.get(userId) ?? 'Member',
        amountPaise,
      })),
      oweMeList: Array.from(oweMe.entries()).map(([userId, amountPaise]) => ({
        userId,
        name: memberNameMap.get(userId) ?? 'Member',
        amountPaise,
      })),
      overdueCount: overdue,
    };
  }, [obligations, user?.id, memberNameMap]);

  const pendingConfirmations = useMemo(
    () =>
      payments.filter(
        (p) => p.payee_id === user?.id && p.status === 'pending_verification',
      ).length,
    [payments, user?.id],
  );

  // Build 6-month trend from real active expenses
  const trendData = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const exp of expenses) {
      if (exp.status !== 'active') continue;
      const ym = exp.expense_date.slice(0, 7);
      buckets.set(ym, (buckets.get(ym) ?? 0) + exp.amount_paise);
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([ym, paidPaise]) => ({ label: ym, paidPaise }));
  }, [expenses]);

  const completeOnboarding = async () => {
    if (!supabase || !user) return;
    await supabase.from('profiles').update({ onboarding_completed: true }).eq('id', user.id);
    await refreshProfile();
  };

  if (loadingBalances) {
    return (
      <div className="space-y-4">
        <div className="skeleton-shimmer h-36 rounded-xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="skeleton-shimmer h-24 rounded-lg" />
          <div className="skeleton-shimmer h-24 rounded-lg" />
          <div className="skeleton-shimmer h-24 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {profile && !profile.onboarding_completed && (
        <OnboardingTour onComplete={completeOnboarding} />
      )}

      <LiquidWaveHero
        netPaise={myBalance?.net_balance_paise ?? 0}
        receivablePaise={myBalance?.receivable_paise ?? 0}
        payablePaise={myBalance?.payable_paise ?? 0}
        teamName={membership?.team_name ?? 'Team'}
        rippleActive={rippleActive}
        onRippleDone={() => setRippleActive(false)}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Paid by You"
          paise={myBalance?.total_paid_paise ?? 0}
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="To Receive"
          paise={myBalance?.receivable_paise ?? 0}
          direction="in"
          icon={<ArrowDownLeft className="h-4 w-4" />}
        />
        <StatCard
          label="To Pay"
          paise={myBalance?.payable_paise ?? 0}
          direction="out"
          icon={<ArrowUpRight className="h-4 w-4" />}
        />
        <StatCard
          label="Attention Needed"
          valueText={`${pendingConfirmations} confirm · ${overdueCount} overdue`}
          icon={<Clock className="h-4 w-4" />}
        />
      </div>

      {/* People I Owe & People Who Owe Me */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Surface padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-text">People I Owe</h3>
            <Link to="/app/payables" className="text-xs font-medium text-accent hover:underline">
              View all
            </Link>
          </div>
          {iOweList.length === 0 ? (
            <EmptyState
              title="All clear"
              description="You do not owe anyone right now."
              className="py-6"
            />
          ) : (
            <ul className="divide-y divide-border">
              {iOweList.map((item) => (
                <li key={item.userId} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-medium text-text">{item.name}</p>
                    <AmountText paise={item.amountPaise} direction="out" size="sm" />
                  </div>
                  <Link to="/app/payables">
                    <Button variant="secondary" size="sm">
                      Pay
                    </Button>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Surface>

        <Surface padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-text">People Who Owe Me</h3>
            <Link to="/app/receivables" className="text-xs font-medium text-accent hover:underline">
              View all
            </Link>
          </div>
          {oweMeList.length === 0 ? (
            <EmptyState
              title="Nothing pending"
              description="No teammates currently owe you."
              className="py-6"
            />
          ) : (
            <ul className="divide-y divide-border">
              {oweMeList.map((item) => (
                <li key={item.userId} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-medium text-text">{item.name}</p>
                    <AmountText paise={item.amountPaise} direction="in" size="sm" />
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toast.info(`Reminder queued for ${item.name} (notifications active in Phase 5/7)`)}
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Remind
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Surface>
      </div>

      {/* Spending Trend Chart */}
      <ExpenseTrendChart data={trendData} />
    </div>
  );
}
