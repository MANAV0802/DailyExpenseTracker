import { describe, it, expect } from 'vitest';
import { toPaise } from '@/lib/money';
import {
  computeMinimumTransfers,
  computeSplits,
  suggestOldestFirstAllocations,
} from '@/lib/money/splits';
import { createDirectDebtSchema, recordPaymentSchema } from '@/schemas/financial';

describe('Financial Core (Section 6.2 Ledger Examples & Parity)', () => {
  it('Example 1: ₹1,000 shared expense creates exact ₹500 splits/obligations', () => {
    const total = toPaise(1000); // 100000 paise
    const splits = computeSplits(total, 'equal', [{ userId: 'alice' }, { userId: 'bob' }]);
    expect(splits).toEqual([
      { userId: 'alice', sharePaise: 50000 },
      { userId: 'bob', sharePaise: 50000 },
    ]);
  });

  it('Example 2: ₹200 partial repayment on ₹500 obligation leaves ₹300 outstanding', () => {
    const original = toPaise(500);
    const allocs = suggestOldestFirstAllocations(toPaise(200), [
      { id: 'ob-1', remainingPaise: original, createdAt: '2026-12-01T10:00:00Z' },
    ]);
    expect(allocs).toEqual([{ obligationId: 'ob-1', allocatedPaise: 20000 }]);
    const outstandingAfterConfirm = original - allocs[0]!.allocatedPaise;
    expect(outstandingAfterConfirm).toBe(toPaise(300));
  });

  it('Example 3: ₹600 payment across ₹300 + ₹200 + ₹500 obligations leaves ₹400 on the 3rd', () => {
    const obligations = [
      { id: 'ob-1', remainingPaise: toPaise(300), createdAt: '2026-12-01T10:00:00Z' },
      { id: 'ob-2', remainingPaise: toPaise(200), createdAt: '2026-12-02T10:00:00Z' },
      { id: 'ob-3', remainingPaise: toPaise(500), createdAt: '2026-12-03T10:00:00Z' },
    ];
    const allocs = suggestOldestFirstAllocations(toPaise(600), obligations);
    expect(allocs).toEqual([
      { obligationId: 'ob-1', allocatedPaise: toPaise(300) },
      { obligationId: 'ob-2', allocatedPaise: toPaise(200) },
      { obligationId: 'ob-3', allocatedPaise: toPaise(100) },
    ]);
    const ob3Remaining = obligations[2]!.remainingPaise - allocs[2]!.allocatedPaise;
    expect(ob3Remaining).toBe(toPaise(400));
  });

  it('Example 4: ₹2,000 direct loan with partial + full repayment', () => {
    let remaining = toPaise(2000);
    const firstPay = suggestOldestFirstAllocations(toPaise(750), [
      { id: 'loan-1', remainingPaise: remaining, createdAt: '2026-12-01T00:00:00Z' },
    ]);
    remaining -= firstPay[0]!.allocatedPaise;
    expect(remaining).toBe(toPaise(1250));

    const secondPay = suggestOldestFirstAllocations(toPaise(1250), [
      { id: 'loan-1', remainingPaise: remaining, createdAt: '2026-12-01T00:00:00Z' },
    ]);
    remaining -= secondPay[0]!.allocatedPaise;
    expect(remaining).toBe(0);
  });

  it('supports all 5 split modes and deterministic rounding summing exactly to totalPaise', () => {
    // Odd paise split: 100 paise / 3 = 34, 33, 33
    const eq3 = computeSplits(100, 'equal', [
      { userId: 'u1' },
      { userId: 'u2' },
      { userId: 'u3' },
    ]);
    expect(eq3.reduce((s, x) => s + x.sharePaise, 0)).toBe(100);
    expect(eq3.map((x) => x.sharePaise)).toEqual([34, 33, 33]);

    // Payer absorbs rounding remainder
    const payerAbsorbs = computeSplits(
      100,
      'equal',
      [{ userId: 'u1' }, { userId: 'u2' }, { userId: 'u3' }],
      { payerId: 'u2', roundingPolicy: 'payer_absorbs' },
    );
    expect(payerAbsorbs.map((x) => x.sharePaise)).toEqual([33, 34, 33]);

    // Exact
    const exact = computeSplits(5000, 'exact', [
      { userId: 'u1', exactPaise: 3000 },
      { userId: 'u2', exactPaise: 2000 },
    ]);
    expect(exact[0]!.sharePaise).toBe(3000);

    // Percentage
    const pct = computeSplits(10000, 'percentage', [
      { userId: 'u1', percent: 70 },
      { userId: 'u2', percent: 30 },
    ]);
    expect(pct.map((x) => x.sharePaise)).toEqual([7000, 3000]);

    // Ratio (2:1)
    const ratio = computeSplits(3000, 'ratio', [
      { userId: 'u1', ratio: 2 },
      { userId: 'u2', ratio: 1 },
    ]);
    expect(ratio.map((x) => x.sharePaise)).toEqual([2000, 1000]);

    // By item
    const byItem = computeSplits(4500, 'by_item', [
      { userId: 'u1', items: [{ label: 'Coffee', amountPaise: 1500 }] },
      { userId: 'u2', items: [{ label: 'Meal', amountPaise: 3000 }] },
    ]);
    expect(byItem.map((x) => x.sharePaise)).toEqual([1500, 3000]);
  });

  it('computes minimum-transfers settlement suggestions conserving net zero-sum', () => {
    const suggestions = computeMinimumTransfers([
      { userId: 'alice', netPaise: 150000 },
      { userId: 'bob', netPaise: -100000 },
      { userId: 'charlie', netPaise: -50000 },
    ]);
    expect(suggestions).toEqual([
      { fromUserId: 'bob', toUserId: 'alice', amountPaise: 100000 },
      { fromUserId: 'charlie', toUserId: 'alice', amountPaise: 50000 },
    ]);
  });

  it('rejects self-debts and self-payments at schema validation', () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const debt = createDirectDebtSchema.safeParse({
      teamId: id,
      debtorId: id,
      creditorId: id,
      amountPaise: 1000,
    });
    expect(debt.success).toBe(false);

    const payment = recordPaymentSchema.safeParse({
      teamId: id,
      payerId: id,
      payeeId: id,
      amountPaise: 1000,
      method: 'upi',
    });
    expect(payment.success).toBe(false);
  });
});
