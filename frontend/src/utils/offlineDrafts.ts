import type { CreateExpenseInput } from '@/schemas/financial';

const DRAFTS_KEY = 'lg-offline-expense-drafts';

export interface OfflineExpenseDraft {
  id: string;
  createdAt: string;
  payload: CreateExpenseInput;
}

export function getOfflineDrafts(): OfflineExpenseDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineDraft(payload: CreateExpenseInput): OfflineExpenseDraft {
  const draft: OfflineExpenseDraft = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    payload,
  };
  const next = [...getOfflineDrafts(), draft];
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
  return draft;
}

export function removeOfflineDraft(id: string) {
  const next = getOfflineDrafts().filter((d) => d.id !== id);
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
}
