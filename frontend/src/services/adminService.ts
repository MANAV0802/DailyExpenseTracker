import { supabase } from '@/lib/supabase/client';

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string;
}

export interface DisputeRow {
  id: string;
  team_id: string;
  obligation_id: string | null;
  payment_id: string | null;
  raised_by: string;
  reason: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  resolution_note: string | null;
  created_at: string;
}

export interface BudgetRow {
  id: string;
  team_id: string;
  category_id: string;
  period_month: string;
  limit_paise: number;
  categories?: { name: string; color: string } | null;
}

export const adminService = {
  async getAllMembers(teamId: string) {
    const client = requireClient();
    const { data, error } = await client
      .from('team_members')
      .select('id, user_id, role, status, joined_at, profiles(full_name, email)')
      .eq('team_id', teamId)
      .order('joined_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => {
      const row = r as unknown as {
        id: string;
        user_id: string;
        role: 'admin' | 'member';
        status: 'active' | 'inactive';
        joined_at: string;
        profiles: { full_name: string; email: string } | null;
      };
      return {
        id: row.id,
        user_id: row.user_id,
        role: row.role,
        status: row.status,
        joined_at: row.joined_at,
        full_name: row.profiles?.full_name ?? 'Member',
        email: row.profiles?.email ?? '',
      };
    });
  },

  async createInvitation(params: {
    teamId: string;
    email: string;
    fullName?: string;
    role: 'admin' | 'member';
    invitedBy: string;
  }): Promise<{ rawToken: string }> {
    const client = requireClient();
    const rawToken = crypto.randomUUID() + '-' + crypto.randomUUID().slice(0, 8);
    const tokenHash = await sha256Hex(rawToken);

    const { error } = await client.from('invitations').insert({
      team_id: params.teamId,
      email: params.email.trim().toLowerCase(),
      full_name: params.fullName?.trim() || null,
      role: params.role,
      token_hash: tokenHash,
      invited_by: params.invitedBy,
    });
    if (error) throw error;
    return { rawToken };
  },

  async updateMemberRole(memberRowId: string, role: 'admin' | 'member') {
    const client = requireClient();
    const { error } = await client.from('team_members').update({ role }).eq('id', memberRowId);
    if (error) throw error;
  },

  async updateMemberStatus(memberRowId: string, status: 'active' | 'inactive') {
    const client = requireClient();
    const { error } = await client.from('team_members').update({ status }).eq('id', memberRowId);
    if (error) throw error;
  },

  async getDisputes(teamId: string): Promise<DisputeRow[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('disputes')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as DisputeRow[];
  },

  async resolveDispute(
    disputeId: string,
    status: 'resolved' | 'dismissed',
    resolutionNote: string,
    resolvedBy: string,
  ) {
    const client = requireClient();
    const { error } = await client
      .from('disputes')
      .update({
        status,
        resolution_note: resolutionNote,
        resolved_by: resolvedBy,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', disputeId);
    if (error) throw error;
  },

  async addCategory(teamId: string, name: string, color: string) {
    const client = requireClient();
    const { error } = await client.from('categories').insert({ team_id: teamId, name, color });
    if (error) throw error;
  },

  async deleteCategory(categoryId: string) {
    const client = requireClient();
    const { error } = await client
      .from('categories')
      .update({ is_active: false })
      .eq('id', categoryId);
    if (error) throw error;
  },

  async getBudgets(teamId: string): Promise<BudgetRow[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('budgets')
      .select('*, categories(name, color)')
      .eq('team_id', teamId)
      .order('period_month', { ascending: false });
    if (error) throw error;
    return (data ?? []) as BudgetRow[];
  },

  async upsertBudget(teamId: string, categoryId: string, periodMonth: string, limitPaise: number) {
    const client = requireClient();
    const { error } = await client.from('budgets').upsert(
      { team_id: teamId, category_id: categoryId, period_month: periodMonth, limit_paise: limitPaise },
      { onConflict: 'team_id,category_id,period_month' },
    );
    if (error) throw error;
  },

  async getAuditLogs(teamId: string): Promise<AuditLogRow[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('audit_logs')
      .select('*')
      .eq('team_id', teamId)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data ?? []) as AuditLogRow[];
  },

  async updateTeamSettings(
    teamId: string,
    updates: {
      name: string;
      currency: string;
      timezone: string;
      rounding_policy: string;
      approval_threshold_paise: number;
    },
  ) {
    const client = requireClient();
    const { error } = await client.from('teams').update(updates).eq('id', teamId);
    if (error) throw error;
  },
};
