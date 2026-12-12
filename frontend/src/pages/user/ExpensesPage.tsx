import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Drawer } from 'vaul';
import { MessageSquare, Plus, Receipt, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import {
  useAddExpenseComment,
  useExpenseComments,
  useExpenses,
  useTeamMembers,
} from '@/hooks/useTeamData';
import type { ExpenseRecord } from '@/services/teamDataService';
import { getReceiptSignedUrl } from '@/utils/receiptImage';
import { formatDate } from '@/lib/format';
import { DataTable, type DataColumn } from '@/components/common/DataTable';
import { AmountText } from '@/components/common/AmountText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';
import { LiquidGlass } from '@/components/glass/LiquidGlass';
import { BookFlip, type BookPage } from '@/components/effects';

function ExpenseDetailContent({
  expense,
  teamId,
  userId,
  memberMap,
  onClose,
}: {
  expense: ExpenseRecord;
  teamId: string;
  userId: string;
  memberMap: Map<string, string>;
  onClose: () => void;
}) {
  const { data: comments = [] } = useExpenseComments(expense.id);
  const addComment = useAddExpenseComment(expense.id);
  const [commentBody, setCommentBody] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (expense.receipt_path) {
      getReceiptSignedUrl(expense.receipt_path)
        .then((url) => {
          if (active) setReceiptUrl(url);
        })
        .catch(() => {
          if (active) setReceiptUrl(null);
        });
    } else {
      setReceiptUrl(null);
    }
    return () => {
      active = false;
    };
  }, [expense.receipt_path]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      await addComment.mutateAsync({
        teamId,
        expenseId: expense.id,
        userId,
        body: commentBody,
      });
      setCommentBody('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to post comment');
    }
  };

  const receiptPages: BookPage[] = receiptUrl
    ? [
        {
          id: 'receipt-1',
          title: 'Receipt Proof',
          content: expense.receipt_path?.endsWith('.pdf') ? (
            <a
              href={receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-accent underline"
            >
              Open PDF Receipt
            </a>
          ) : (
            <img
              src={receiptUrl}
              alt={`Receipt for ${expense.title}`}
              className="max-h-72 w-full rounded-md object-contain"
            />
          ),
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-text">{expense.title}</h3>
          <p className="text-xs text-text-muted">
            Paid by {memberMap.get(expense.paid_by) ?? 'Member'} · {formatDate(expense.expense_date)}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close detail"
          onClick={onClose}
          className="rounded-sm p-1 text-text-muted hover:bg-surface-2 hover:text-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5">
        <span className="text-xs font-medium text-text-muted">Total Amount</span>
        <AmountText paise={expense.amount_paise} size="lg" />
      </div>

      {/* Splits Breakdown */}
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
          Split Breakdown ({expense.split_mode})
        </h4>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface px-3">
          {(expense.splits ?? []).map((s) => (
            <li key={`${s.user_id}-${s.item_label ?? ''}`} className="flex items-center justify-between py-2 text-sm">
              <span className="text-text">
                {memberMap.get(s.user_id) ?? 'Member'}
                {s.item_label ? ` (${s.item_label})` : ''}
              </span>
              <AmountText paise={s.share_paise} size="sm" />
            </li>
          ))}
        </ul>
      </div>

      {/* Receipt BookFlip Gallery */}
      {receiptPages.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
            Receipt Gallery
          </h4>
          <BookFlip pages={receiptPages} label="Expense receipts" />
        </div>
      )}

      {/* Comments */}
      <div>
        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
          <MessageSquare className="h-3.5 w-3.5" />
          Comments ({comments.length})
        </h4>
        <div className="space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="rounded-md border border-border bg-surface p-2.5 text-xs">
              <div className="flex justify-between text-text-muted">
                <span className="font-semibold text-text">{memberMap.get(c.user_id) ?? 'Member'}</span>
                <span>{formatDate(c.created_at, { relative: true })}</span>
              </div>
              <p className="mt-1 text-text">{c.body}</p>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddComment} className="mt-2 flex gap-2">
          <input
            type="text"
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm text-text"
          />
          <Button type="submit" size="sm" disabled={addComment.isPending}>
            Post
          </Button>
        </form>
      </div>
    </div>
  );
}

export function ExpensesPage() {
  const { user, membership } = useAuth();
  const teamId = membership?.team_id;
  const { data: expenses = [], isLoading } = useExpenses(teamId);
  const { data: members = [] } = useTeamMembers(teamId);
  const [selected, setSelected] = useState<ExpenseRecord | null>(null);

  const memberMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const mem of members) m.set(mem.user_id, mem.full_name);
    return m;
  }, [members]);

  const columns: DataColumn<ExpenseRecord>[] = [
    {
      key: 'title',
      header: 'Expense',
      cell: (row) => (
        <div>
          <p className="font-medium text-text">{row.title}</p>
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-text-muted">Click any expense to inspect splits, receipts, and comments.</p>
        <Link to="/app/expenses/new">
          <Button variant="accent" size="sm">
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="skeleton-shimmer h-48 rounded-lg" />
      ) : (
        <DataTable
          data={expenses}
          columns={columns}
          keyExtractor={(r) => r.id}
          onRowClick={setSelected}
          emptyState={
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="No expenses yet"
              description="Record your first shared team expense to start tracking splits."
              action={
                <Link to="/app/expenses/new">
                  <Button variant="accent" size="sm">Add Expense</Button>
                </Link>
              }
            />
          }
        />
      )}

      {/* Detail Drawer */}
      <Drawer.Root open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto outline-none md:inset-y-0 md:left-auto md:right-0 md:w-[460px] md:max-h-none">
            <LiquidGlass strong className="min-h-full rounded-t-xl p-5 pb-safe md:rounded-none md:rounded-l-xl">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border md:hidden" />
              {selected && teamId && user && (
                <ExpenseDetailContent
                  expense={selected}
                  teamId={teamId}
                  userId={user.id}
                  memberMap={memberMap}
                  onClose={() => setSelected(null)}
                />
              )}
            </LiquidGlass>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
