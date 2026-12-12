/**
 * Flags potential duplicate active expenses sharing the same amount, date, and payer.
 */
export function findDuplicateExpenseIds(
  expenses: Array<{
    id: string;
    amount_paise: number;
    expense_date: string;
    paid_by: string;
    status: string;
  }>,
): Set<string> {
  const groups = new Map<string, string[]>();
  for (const e of expenses) {
    if (e.status !== 'active') continue;
    const key = `${e.paid_by}|${e.expense_date}|${e.amount_paise}`;
    const list = groups.get(key) ?? [];
    list.push(e.id);
    groups.set(key, list);
  }

  const duplicates = new Set<string>();
  for (const ids of groups.values()) {
    if (ids.length > 1) {
      for (const id of ids) duplicates.add(id);
    }
  }
  return duplicates;
}
