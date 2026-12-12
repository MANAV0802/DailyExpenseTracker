import { describe, it, expect } from 'vitest';
import { buildCsvString, type LedgerExportDataset } from '@/utils/exporters';

describe('Exports & Ledger Reconciliation (Phase 8)', () => {
  it('builds CSV rows matching exact paise-to-INR conversion and escapes quotes', () => {
    const dataset: LedgerExportDataset = {
      start_date: '2026-12-01',
      end_date: '2026-12-31',
      summary: {
        total_paid_paise: 100000,
        total_share_paise: 50000,
        payable_paise: 0,
        receivable_paise: 30000,
        net_balance_paise: 30000,
      },
      expenses: [
        {
          id: 'e1',
          title: 'Team "Lunch"',
          amount_paise: 100000,
          paid_by: 'u1',
          split_mode: 'equal',
          expense_date: '2026-12-10',
          status: 'active',
        },
      ],
      obligations: [],
      payments: [
        {
          id: 'p1',
          payer_id: 'u2',
          payee_id: 'u1',
          amount_paise: 20000,
          method: 'upi',
          reference_no: 'UTR123',
          status: 'confirmed',
          created_at: '2026-12-11T10:00:00Z',
        },
      ],
    };

    const names = new Map([
      ['u1', 'Alice'],
      ['u2', 'Bob'],
    ]);

    const csv = buildCsvString(dataset, names);
    expect(csv).toContain('"Expense","2026-12-10","Team ""Lunch"" (Paid by Alice)","active","1000.00"');
    expect(csv).toContain('"Payment","2026-12-11","Bob -> Alice","confirmed","200.00"');
  });
});
