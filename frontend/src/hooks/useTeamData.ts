import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { teamDataService } from '@/services/teamDataService';
import { financialKeys } from '@/hooks/useFinancial';

export const teamDataKeys = {
  members: (teamId: string) => ['team-members', teamId] as const,
  categories: (teamId: string) => ['categories', teamId] as const,
  expenses: (teamId: string) => ['expenses', teamId] as const,
  comments: (expenseId: string) => ['expense-comments', expenseId] as const,
};

export function useTeamMembers(teamId: string | undefined) {
  return useQuery({
    queryKey: teamDataKeys.members(teamId ?? 'none'),
    queryFn: () => teamDataService.getTeamMembers(teamId!),
    enabled: Boolean(teamId),
  });
}

export function useCategories(teamId: string | undefined) {
  return useQuery({
    queryKey: teamDataKeys.categories(teamId ?? 'none'),
    queryFn: () => teamDataService.getCategories(teamId!),
    enabled: Boolean(teamId),
  });
}

export function useExpenses(teamId: string | undefined) {
  return useQuery({
    queryKey: teamDataKeys.expenses(teamId ?? 'none'),
    queryFn: () => teamDataService.getExpenses(teamId!),
    enabled: Boolean(teamId),
  });
}

export function useExpenseComments(expenseId: string | undefined) {
  return useQuery({
    queryKey: teamDataKeys.comments(expenseId ?? 'none'),
    queryFn: () => teamDataService.getExpenseComments(expenseId!),
    enabled: Boolean(expenseId),
  });
}

export function useAddExpenseComment(expenseId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { teamId: string; expenseId: string; userId: string; body: string }) =>
      teamDataService.addExpenseComment(vars.teamId, vars.expenseId, vars.userId, vars.body),
    onSuccess: () => {
      if (expenseId) qc.invalidateQueries({ queryKey: teamDataKeys.comments(expenseId) });
    },
  });
}

/**
 * Subscribes to Supabase Realtime changes on obligations, payments, and expenses
 * and triggers an optional callback (e.g., hero PondRipple) on balance updates.
 */
export function useRealtimeLedger(teamId: string | undefined, onLedgerUpdate?: () => void) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!supabase || !teamId) return;

    const channel = supabase
      .channel(`ledger-${teamId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'obligations', filter: `team_id=eq.${teamId}` },
        () => {
          qc.invalidateQueries({ queryKey: financialKeys.balances(teamId) });
          qc.invalidateQueries({ queryKey: financialKeys.obligations(teamId) });
          onLedgerUpdate?.();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payments', filter: `team_id=eq.${teamId}` },
        () => {
          qc.invalidateQueries({ queryKey: financialKeys.balances(teamId) });
          qc.invalidateQueries({ queryKey: financialKeys.payments(teamId) });
          onLedgerUpdate?.();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses', filter: `team_id=eq.${teamId}` },
        () => {
          qc.invalidateQueries({ queryKey: teamDataKeys.expenses(teamId) });
          qc.invalidateQueries({ queryKey: financialKeys.balances(teamId) });
        },
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [teamId, qc, onLedgerUpdate]);
}
