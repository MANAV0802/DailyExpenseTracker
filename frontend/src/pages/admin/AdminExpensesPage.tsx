import { useMemo, useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useExpenses, useTeamMembers } from '@/hooks/useTeamData';
import type { ExpenseRecord } from '@/services/teamDataService';
import { findDuplicateExpenseIds } from '@/utils/duplicateExpenses';
import { formatDate } from '@/lib/format';
import { AdminNav } from '@/components/layout/AdminNav';
import { DataTable, type DataColumn } from '@/components/common/DataTable';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';

export function AdminExpensesPage() {
  const { membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: expenses = [], isLoading } = useExpenses(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const [query, setQuery] = useState('');

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.full_name])),
    [members],
  );

  const duplicateIds = useMemo(() => findDuplicateExpenseIds(expenses), [expenses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (memberMap.get(e.paid_by) ?? '').toLowerCase().includes(q),
    );
  }, [expenses, query, memberMap]);

  const columns: DataColumn<ExpenseRecord>[] = [
    {
      key: 'title',
      header: 'Expense',
      cell: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-text">{row.title}</span>
            {duplicateIds.has(row.id) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning">
                <AlertTriangle className="h-3 w-3" />
                Possible Duplicate
              </span>
            )}
          </div>
          <p className="text-xs text-text-muted">Paid by {memberMap.get(row.paid_by) ?? 'Member'}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      cell: (row) => <span className="text-xs text-text-muted">{formatDate(row.expense_date)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge status={row.status === 'active' ? 'confirmed' : 'draft'} label={row.status} />
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cell: (row) => <AmountText paise={row.amount_paise} />,
    },
  ];

  return (
    <div>
      <AdminNav />
      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search global expenses..."
            className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-text"
          />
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
                title="No matching expenses"
                description="Team expenses will appear here."
              />
            }
          />
        )}
      </div>
    </div>
  );
}
