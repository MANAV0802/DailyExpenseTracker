import { supabase } from '@/lib/supabase/client';
import type {
  CreateDirectDebtInput,
  CreateExpenseInput,
  RecordPaymentInput,
} from '@/schemas/financial';

export interface MemberBalanceRow {
  team_id: string;
  user_id: string;
  full_name: string;
  email: string;
  total_paid_paise: number;
  total_share_paise: number;
  confirmed_sent_paise: number;
  confirmed_received_paise: number;
  payable_paise: number;
  receivable_paise: number;
  net_balance_paise: number;
}

export interface ObligationRow {
  id: string;
  team_id: string;
  source_type: 'expense' | 'direct_debt' | 'adjustment';
  source_id: string;
  debtor_id: string;
  creditor_id: string;
  original_paise: number;
  confirmed_paid_paise: number;
  status: string;
  due_date: string | null;
  note: string | null;
  version: number;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  team_id: string;
  payer_id: string;
  payee_id: string;
  amount_paise: number;
  method: 'upi' | 'cash' | 'bank' | 'other';
  reference_no: string | null;
  proof_path: string | null;
  note: string | null;
  status: 'pending_verification' | 'confirmed' | 'rejected' | 'disputed';
  rejection_reason: string | null;
  version: number;
  created_at: string;
}

function requireClient() {
  if (!supabase) throw new Error('Supabase client is not configured');
  return supabase;
}

export const financialService = {
  async getMemberBalances(teamId: string): Promise<MemberBalanceRow[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('v_member_balances')
      .select('*')
      .eq('team_id', teamId);
    if (error) throw error;
    return (data ?? []) as MemberBalanceRow[];
  },

  async getObligations(teamId: string): Promise<ObligationRow[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('obligations')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as ObligationRow[];
  },

  async getPayments(teamId: string): Promise<PaymentRow[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('payments')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as PaymentRow[];
  },

  async createExpense(input: CreateExpenseInput) {
    const client = requireClient();
    const { data, error } = await client.rpc('create_expense', {
      p_team_id: input.teamId,
      p_title: input.title,
      p_amount_paise: input.amountPaise,
      p_paid_by: input.paidBy,
      p_split_mode: input.splitMode,
      p_splits: input.splits,
      p_category_id: input.categoryId ?? null,
      p_group_id: input.groupId ?? null,
      p_description: input.description ?? null,
      p_expense_date: input.expenseDate ?? null,
      p_receipt_path: input.receiptPath ?? null,
      p_idempotency_key: input.idempotencyKey ?? crypto.randomUUID(),
    });
    if (error) throw error;
    return data as { expense_id: string; status: string };
  },

  async createDirectDebt(input: CreateDirectDebtInput) {
    const client = requireClient();
    const { data, error } = await client.rpc('create_direct_debt', {
      p_team_id: input.teamId,
      p_debtor_id: input.debtorId,
      p_creditor_id: input.creditorId,
      p_amount_paise: input.amountPaise,
      p_note: input.note ?? null,
      p_due_date: input.dueDate ?? null,
      p_idempotency_key: input.idempotencyKey ?? crypto.randomUUID(),
    });
    if (error) throw error;
    return data as { obligation_id: string; status: string };
  },

  async respondDirectDebt(obligationId: string, accept: boolean) {
    const client = requireClient();
    const { data, error } = await client.rpc('respond_direct_debt', {
      p_obligation_id: obligationId,
      p_accept: accept,
    });
    if (error) throw error;
    return data as { obligation_id: string; status: string };
  },

  async recordPayment(input: RecordPaymentInput) {
    const client = requireClient();
    const { data, error } = await client.rpc('record_payment', {
      p_team_id: input.teamId,
      p_payer_id: input.payerId,
      p_payee_id: input.payeeId,
      p_amount_paise: input.amountPaise,
      p_method: input.method,
      p_reference_no: input.referenceNo ?? null,
      p_proof_path: input.proofPath ?? null,
      p_note: input.note ?? null,
      p_allocations: input.allocations ?? null,
      p_idempotency_key: input.idempotencyKey ?? crypto.randomUUID(),
    });
    if (error) throw error;
    return data as { payment_id: string; status: string };
  },

  async confirmPayment(paymentId: string, version?: number) {
    const client = requireClient();
    const { data, error } = await client.rpc('confirm_payment', {
      p_payment_id: paymentId,
      p_version: version ?? null,
    });
    if (error) throw error;
    return data as { payment_id: string; status: string };
  },

  async rejectPayment(paymentId: string, reason?: string, version?: number) {
    const client = requireClient();
    const { data, error } = await client.rpc('reject_payment', {
      p_payment_id: paymentId,
      p_reason: reason ?? null,
      p_version: version ?? null,
    });
    if (error) throw error;
    return data as { payment_id: string; status: string };
  },

  async disputePayment(paymentId: string, reason: string, version?: number) {
    const client = requireClient();
    const { data, error } = await client.rpc('dispute_payment', {
      p_payment_id: paymentId,
      p_reason: reason,
      p_version: version ?? null,
    });
    if (error) throw error;
    return data as { payment_id: string; dispute_id: string; status: string };
  },
};
