import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { financialService } from '@/services/financialService';

export const financialKeys = {
  balances: (teamId: string) => ['balances', teamId] as const,
  obligations: (teamId: string) => ['obligations', teamId] as const,
  payments: (teamId: string) => ['payments', teamId] as const,
};

export function useMemberBalances(teamId: string | undefined) {
  return useQuery({
    queryKey: financialKeys.balances(teamId ?? 'none'),
    queryFn: () => financialService.getMemberBalances(teamId!),
    enabled: Boolean(teamId),
  });
}

export function useObligations(teamId: string | undefined) {
  return useQuery({
    queryKey: financialKeys.obligations(teamId ?? 'none'),
    queryFn: () => financialService.getObligations(teamId!),
    enabled: Boolean(teamId),
  });
}

export function usePayments(teamId: string | undefined) {
  return useQuery({
    queryKey: financialKeys.payments(teamId ?? 'none'),
    queryFn: () => financialService.getPayments(teamId!),
    enabled: Boolean(teamId),
  });
}

export function useFinancialMutations(teamId: string | undefined) {
  const qc = useQueryClient();
  const invalidateAll = () => {
    if (!teamId) return;
    qc.invalidateQueries({ queryKey: financialKeys.balances(teamId) });
    qc.invalidateQueries({ queryKey: financialKeys.obligations(teamId) });
    qc.invalidateQueries({ queryKey: financialKeys.payments(teamId) });
  };

  return {
    createExpense: useMutation({
      mutationFn: financialService.createExpense,
      onSuccess: invalidateAll,
    }),
    createDirectDebt: useMutation({
      mutationFn: financialService.createDirectDebt,
      onSuccess: invalidateAll,
    }),
    respondDirectDebt: useMutation({
      mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
        financialService.respondDirectDebt(id, accept),
      onSuccess: invalidateAll,
    }),
    recordPayment: useMutation({
      mutationFn: financialService.recordPayment,
      onSuccess: invalidateAll,
    }),
    confirmPayment: useMutation({
      mutationFn: ({ id, version }: { id: string; version?: number }) =>
        financialService.confirmPayment(id, version),
      onSuccess: invalidateAll,
    }),
    rejectPayment: useMutation({
      mutationFn: ({ id, reason, version }: { id: string; reason?: string; version?: number }) =>
        financialService.rejectPayment(id, reason, version),
      onSuccess: invalidateAll,
    }),
    disputePayment: useMutation({
      mutationFn: ({ id, reason, version }: { id: string; reason: string; version?: number }) =>
        financialService.disputePayment(id, reason, version),
      onSuccess: invalidateAll,
    }),
  };
}
