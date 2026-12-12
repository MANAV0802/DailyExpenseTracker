import { supabase } from '@/lib/supabase/client';

export interface TeamMemberOption {
  user_id: string;
  role: 'admin' | 'member';
  status: 'active' | 'inactive';
  full_name: string;
  email: string;
  upi_id: string | null;
}

export interface CategoryOption {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface ExpenseRecord {
  id: string;
  team_id: string;
  title: string;
  description: string | null;
  amount_paise: number;
  paid_by: string;
  created_by: string;
  split_mode: string;
  expense_date: string;
  receipt_path: string | null;
  status: 'active' | 'reversed' | 'draft';
  category_id: string | null;
  created_at: string;
  splits?: Array<{ user_id: string; share_paise: number; item_label: string | null }>;
}

export interface ExpenseComment {
  id: string;
  expense_id: string;
  user_id: string;
  body: string;
  created_at: string;
}

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

export const teamDataService = {
  async getTeamMembers(teamId: string): Promise<TeamMemberOption[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('team_members')
      .select('user_id, role, status, profiles(full_name, email, upi_id)')
      .eq('team_id', teamId)
      .eq('status', 'active');
    if (error) throw error;

    return (data ?? []).map((row) => {
      const r = row as unknown as {
        user_id: string;
        role: 'admin' | 'member';
        status: 'active' | 'inactive';
        profiles: { full_name: string; email: string; upi_id: string | null } | null;
      };
      return {
        user_id: r.user_id,
        role: r.role,
        status: r.status,
        full_name: r.profiles?.full_name ?? 'Member',
        email: r.profiles?.email ?? '',
        upi_id: r.profiles?.upi_id ?? null,
      };
    });
  },

  async getCategories(teamId: string): Promise<CategoryOption[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('categories')
      .select('id, name, icon, color')
      .eq('team_id', teamId)
      .eq('is_active', true)
      .order('name');
    if (error) throw error;
    return (data ?? []) as CategoryOption[];
  },

  async getExpenses(teamId: string): Promise<ExpenseRecord[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('expenses')
      .select('*, splits:expense_splits(user_id, share_paise, item_label)')
      .eq('team_id', teamId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as ExpenseRecord[];
  },

  async getExpenseComments(expenseId: string): Promise<ExpenseComment[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('expense_comments')
      .select('id, expense_id, user_id, body, created_at')
      .eq('expense_id', expenseId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []) as ExpenseComment[];
  },

  async addExpenseComment(teamId: string, expenseId: string, userId: string, body: string) {
    const client = requireClient();
    const { error } = await client.from('expense_comments').insert({
      team_id: teamId,
      expense_id: expenseId,
      user_id: userId,
      body: body.trim(),
    });
    if (error) throw error;
  },
};
