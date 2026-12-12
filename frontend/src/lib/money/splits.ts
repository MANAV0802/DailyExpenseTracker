import type { Paise } from './index';

export type SplitMode = 'equal' | 'exact' | 'percentage' | 'ratio' | 'by_item';
export type RoundingPolicy = 'largest_remainder' | 'payer_absorbs' | 'first_participant';

export interface SplitParticipantInput {
  userId: string;
  /** Used when mode === 'exact' */
  exactPaise?: Paise;
  /** Used when mode === 'percentage' (e.g. 33.3333) */
  percent?: number;
  /** Used when mode === 'ratio' (e.g. 2 for 2:1) */
  ratio?: number;
  /** Used when mode === 'by_item' */
  items?: Array<{ label: string; amountPaise: Paise }>;
}

export interface ComputedSplit {
  userId: string;
  sharePaise: Paise;
}

export interface SettlementSuggestion {
  fromUserId: string;
  toUserId: string;
  amountPaise: Paise;
}

/**
 * Deterministic split calculator in integer paise.
 * Guarantees sum(sharePaise) === totalPaise.
 */
export function computeSplits(
  totalPaise: Paise,
  mode: SplitMode,
  participants: SplitParticipantInput[],
  options: { payerId?: string; roundingPolicy?: RoundingPolicy } = {},
): ComputedSplit[] {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    throw new Error('Total amount must be a positive integer in paise');
  }
  if (participants.length === 0) {
    throw new Error('At least one participant is required');
  }

  const roundingPolicy = options.roundingPolicy ?? 'largest_remainder';

  if (mode === 'exact') {
    const splits = participants.map((p) => {
      const val = p.exactPaise ?? 0;
      if (!Number.isInteger(val) || val < 0) {
        throw new Error(`Invalid exact share for ${p.userId}`);
      }
      return { userId: p.userId, sharePaise: val };
    });
    const sum = splits.reduce((acc, s) => acc + s.sharePaise, 0);
    if (sum !== totalPaise) {
      throw new Error(`Exact splits (${sum}) must equal total (${totalPaise})`);
    }
    return splits;
  }

  if (mode === 'by_item') {
    const splits = participants.map((p) => {
      const itemSum = (p.items ?? []).reduce((acc, item) => {
        if (!Number.isInteger(item.amountPaise) || item.amountPaise < 0) {
          throw new Error(`Invalid item amount for ${p.userId}`);
        }
        return acc + item.amountPaise;
      }, 0);
      return { userId: p.userId, sharePaise: itemSum };
    });
    const sum = splits.reduce((acc, s) => acc + s.sharePaise, 0);
    if (sum !== totalPaise) {
      throw new Error(`Itemized splits (${sum}) must equal total (${totalPaise})`);
    }
    return splits;
  }

  // Weighted modes: equal, percentage, ratio
  let weights: number[];
  if (mode === 'equal') {
    weights = participants.map(() => 1);
  } else if (mode === 'percentage') {
    weights = participants.map((p) => p.percent ?? 0);
    const pctSum = weights.reduce((a, b) => a + b, 0);
    if (Math.abs(pctSum - 100) > 0.01) {
      throw new Error(`Percentages must sum to 100 (got ${pctSum})`);
    }
  } else {
    weights = participants.map((p) => p.ratio ?? 0);
  }

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) {
    throw new Error('Total split weight must be greater than zero');
  }

  const rawShares = weights.map((w) => (totalPaise * w) / totalWeight);
  const floored = rawShares.map((r) => Math.floor(r));
  let remainder = totalPaise - floored.reduce((a, b) => a + b, 0);

  if (remainder > 0) {
    if (roundingPolicy === 'payer_absorbs' && options.payerId) {
      const payerIdx = participants.findIndex((p) => p.userId === options.payerId);
      const targetIdx = payerIdx >= 0 ? payerIdx : 0;
      floored[targetIdx] = (floored[targetIdx] ?? 0) + remainder;
    } else if (roundingPolicy === 'first_participant') {
      floored[0] = (floored[0] ?? 0) + remainder;
    } else {
      // largest_remainder (tie-broken by participant order for determinism)
      const order = rawShares
        .map((r, idx) => ({ idx, frac: r - (floored[idx] ?? 0) }))
        .sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : a.idx - b.idx));

      let cursor = 0;
      while (remainder > 0 && order.length > 0) {
        const target = order[cursor % order.length]!;
        floored[target.idx] = (floored[target.idx] ?? 0) + 1;
        remainder -= 1;
        cursor += 1;
      }
    }
  }

  return participants.map((p, idx) => ({
    userId: p.userId,
    sharePaise: floored[idx] ?? 0,
  }));
}

/**
 * Oldest-first greedy allocation of a payment across open obligations.
 */
export function suggestOldestFirstAllocations(
  paymentAmountPaise: Paise,
  obligations: Array<{ id: string; remainingPaise: Paise; createdAt: string }>,
): Array<{ obligationId: string; allocatedPaise: Paise }> {
  let remainingPayment = paymentAmountPaise;
  const sorted = [...obligations]
    .filter((o) => o.remainingPaise > 0)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const allocations: Array<{ obligationId: string; allocatedPaise: Paise }> = [];
  for (const ob of sorted) {
    if (remainingPayment <= 0) break;
    const alloc = Math.min(remainingPayment, ob.remainingPaise);
    if (alloc > 0) {
      allocations.push({ obligationId: ob.id, allocatedPaise: alloc });
      remainingPayment -= alloc;
    }
  }
  return allocations;
}

/**
 * Minimum-transfers settlement suggestion algorithm (display-only, never auto-recorded).
 */
export function computeMinimumTransfers(
  netBalances: Array<{ userId: string; netPaise: Paise }>,
): SettlementSuggestion[] {
  const debtors = netBalances
    .filter((b) => b.netPaise < 0)
    .map((b) => ({ userId: b.userId, amount: Math.abs(b.netPaise) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = netBalances
    .filter((b) => b.netPaise > 0)
    .map((b) => ({ userId: b.userId, amount: b.netPaise }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SettlementSuggestion[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i]!;
    const c = creditors[j]!;
    const transfer = Math.min(d.amount, c.amount);

    if (transfer > 0) {
      transfers.push({
        fromUserId: d.userId,
        toUserId: c.userId,
        amountPaise: transfer,
      });
      d.amount -= transfer;
      c.amount -= transfer;
    }

    if (d.amount === 0) i += 1;
    if (c.amount === 0) j += 1;
  }

  return transfers;
}
