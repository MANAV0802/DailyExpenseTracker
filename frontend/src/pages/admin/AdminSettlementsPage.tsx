import { useMemo } from 'react';
import { ArrowRight, GitCompare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useMemberBalances } from '@/hooks/useFinancial';
import { computeMinimumTransfers } from '@/lib/money/splits';
import { AdminNav } from '@/components/layout/AdminNav';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from '@/components/common/AmountText';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';

export function AdminSettlementsPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: balances = [] } = useMemberBalances(teamId);

  const memberNames = useMemo(
    () => new Map(balances.map((b) => [b.user_id, b.full_name])),
    [balances],
  );

  const suggestions = useMemo(
    () =>
      computeMinimumTransfers(
        balances.map((b) => ({ userId: b.user_id, netPaise: b.net_balance_paise })),
      ),
    [balances],
  );

  return (
    <div>
      <AdminNav />
      <div className="space-y-4">
        <Surface padding="md">
          <h2 className="font-display text-base font-bold text-text">
            Minimum-Transfers Settlement Suggestions
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">
            Display-only optimal netting plan. Payments are never auto-recorded; members record and confirm transfers manually.
          </p>
        </Surface>

        {suggestions.length === 0 ? (
          <EmptyState
            icon={<GitCompare className="h-6 w-6" />}
            title="All balances settled"
            description="No transfers are needed to square up the team."
          />
        ) : (
          <div className="space-y-2.5">
            {suggestions.map((s, idx) => (
              <Surface key={idx} padding="md" className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-text">
                  <span>{memberNames.get(s.fromUserId) ?? 'Member'}</span>
                  <ArrowRight className="h-4 w-4 text-accent" />
                  <span>{memberNames.get(s.toUserId) ?? 'Member'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <AmountText paise={s.amountPaise} size="md" />
                  <Link to={`/app/settle/${s.toUserId}`}>
                    <Button variant="secondary" size="sm">
                      Open Settle Flow
                    </Button>
                  </Link>
                </div>
              </Surface>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
