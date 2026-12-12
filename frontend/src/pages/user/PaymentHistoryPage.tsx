import { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePayments } from '@/hooks/useFinancial';
import { useTeamMembers } from '@/hooks/useTeamData';
import type { PaymentRow } from '@/services/financialService';
import { formatDate } from '@/lib/format';
import { DataTable, type DataColumn } from '@/components/common/DataTable';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge, type StatusKind } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';

type FilterStatus = 'all' | 'pending_verification' | 'confirmed' | 'rejected' | 'disputed';

export function PaymentHistoryPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: payments = [], isLoading } = usePayments(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');

  const memberMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const mem of members) m.set(mem.user_id, mem.full_name);
    return m;
  }, [members]);

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? payments
        : payments.filter((p) => p.status === statusFilter),
    [payments, statusFilter],
  );

  const columns: DataColumn<PaymentRow>[] = [
    {
      key: 'parties',
      header: 'Payment',
      cell: (row) => (
        <div>
          <p className="font-medium text-text">
            {memberMap.get(row.payer_id) ?? 'Member'} → {memberMap.get(row.payee_id) ?? 'Member'}
          </p>
          <p className="text-xs text-text-muted">
            {row.method.toUpperCase()}
            {row.reference_no ? ` · ${row.reference_no}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      cell: (row) => <span className="text-xs text-text-muted">{formatDate(row.created_at)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => {
        const badge: StatusKind =
          row.status === 'confirmed'
            ? 'confirmed'
            : row.status === 'rejected'
              ? 'rejected'
              : row.status === 'disputed'
                ? 'disputed'
                : 'pending';
        return <StatusBadge status={badge} label={row.status.replace('_', ' ')} />;
      },
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cell: (row) => (
        <AmountText
          paise={row.amount_paise}
          direction={row.payee_id === user?.id ? 'in' : 'out'}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'pending_verification', 'confirmed', 'rejected', 'disputed'] as FilterStatus[]).map(
          (f) => (
            <button
              key={f}
              type="button"
              onClick={() => setStatusFilter(f)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                statusFilter === f
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface text-text-muted hover:text-text'
              }`}
            >
              {f.replace('_', ' ')}
            </button>
          ),
        )}
      </div>

      {isLoading ? (
        <div className="skeleton-shimmer h-48 rounded-lg" />
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(r) => r.id}
          emptyState={
            <EmptyState
              icon={<History className="h-6 w-6" />}
              title="No payment records"
              description="Recorded payments and their verification status will appear here."
            />
          }
        />
      )}
    </div>
  );
}
