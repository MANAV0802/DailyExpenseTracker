import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { formatCurrency, fromPaise } from '@/lib/money';

export interface LedgerExportDataset {
  start_date: string;
  end_date: string;
  summary: {
    total_paid_paise: number;
    total_share_paise: number;
    payable_paise: number;
    receivable_paise: number;
    net_balance_paise: number;
  };
  expenses: Array<{
    id: string;
    title: string;
    amount_paise: number;
    paid_by: string;
    split_mode: string;
    expense_date: string;
    status: string;
  }>;
  obligations: Array<{
    id: string;
    source_type: string;
    debtor_id: string;
    creditor_id: string;
    original_paise: number;
    confirmed_paid_paise: number;
    outstanding_paise: number;
    status: string;
    note: string | null;
    created_at: string;
  }>;
  payments: Array<{
    id: string;
    payer_id: string;
    payee_id: string;
    amount_paise: number;
    method: string;
    reference_no: string | null;
    status: string;
    created_at: string;
  }>;
}

export function buildCsvString(dataset: LedgerExportDataset, memberNames: Map<string, string>): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines: string[] = ['Section,Date,Title/Parties,Status,Amount (INR)'];

  for (const e of dataset.expenses) {
    lines.push(
      [
        'Expense',
        e.expense_date,
        `${e.title} (Paid by ${memberNames.get(e.paid_by) ?? e.paid_by})`,
        e.status,
        fromPaise(e.amount_paise).toFixed(2),
      ]
        .map(esc)
        .join(','),
    );
  }

  for (const p of dataset.payments) {
    lines.push(
      [
        'Payment',
        p.created_at.slice(0, 10),
        `${memberNames.get(p.payer_id) ?? p.payer_id} -> ${memberNames.get(p.payee_id) ?? p.payee_id}`,
        p.status,
        fromPaise(p.amount_paise).toFixed(2),
      ]
        .map(esc)
        .join(','),
    );
  }

  return lines.join('\n');
}

export function downloadCsvExport(
  dataset: LedgerExportDataset,
  memberNames: Map<string, string>,
  filename = 'ledgerglass-report.csv',
) {
  const csv = buildCsvString(dataset, memberNames);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadExcelExport(
  dataset: LedgerExportDataset,
  memberNames: Map<string, string>,
  userId?: string,
  filename = 'ledgerglass-statement.xlsx',
) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['LedgerGlass Financial Statement', `${dataset.start_date} to ${dataset.end_date}`],
    ['Total Paid (INR)', fromPaise(dataset.summary.total_paid_paise)],
    ['Total Share (INR)', fromPaise(dataset.summary.total_share_paise)],
    ['Amount Payable (INR)', fromPaise(dataset.summary.payable_paise)],
    ['Amount Receivable (INR)', fromPaise(dataset.summary.receivable_paise)],
    ['Net Balance (INR)', fromPaise(dataset.summary.net_balance_paise)],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 28 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  const expRows = dataset.expenses.map((e) => ({
    Date: e.expense_date,
    Title: e.title,
    PaidBy: memberNames.get(e.paid_by) ?? e.paid_by,
    SplitMode: e.split_mode,
    AmountINR: fromPaise(e.amount_paise),
    Status: e.status,
  }));
  const wsExp = XLSX.utils.json_to_sheet(expRows);
  wsExp['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 22 }, { wch: 12 }, { wch: 14 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsExp, 'Expenses');

  const payableRows = dataset.obligations
    .filter((o) => !userId || o.debtor_id === userId)
    .map((o) => ({
      Note: o.note ?? o.source_type,
      Creditor: memberNames.get(o.creditor_id) ?? o.creditor_id,
      OriginalINR: fromPaise(o.original_paise),
      PaidINR: fromPaise(o.confirmed_paid_paise),
      OutstandingINR: fromPaise(o.outstanding_paise),
      Status: o.status,
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(payableRows), 'Amount Payable');

  const receivableRows = dataset.obligations
    .filter((o) => !userId || o.creditor_id === userId)
    .map((o) => ({
      Note: o.note ?? o.source_type,
      Debtor: memberNames.get(o.debtor_id) ?? o.debtor_id,
      OriginalINR: fromPaise(o.original_paise),
      PaidINR: fromPaise(o.confirmed_paid_paise),
      OutstandingINR: fromPaise(o.outstanding_paise),
      Status: o.status,
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(receivableRows), 'Amount Receivable');

  const payRows = dataset.payments.map((p) => ({
    Date: p.created_at.slice(0, 10),
    Payer: memberNames.get(p.payer_id) ?? p.payer_id,
    Payee: memberNames.get(p.payee_id) ?? p.payee_id,
    Method: p.method.toUpperCase(),
    Ref: p.reference_no ?? '',
    AmountINR: fromPaise(p.amount_paise),
    Status: p.status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(payRows), 'Payments');

  const outstandingRows = dataset.obligations
    .filter((o) => o.outstanding_paise > 0)
    .map((o) => ({
      Debtor: memberNames.get(o.debtor_id) ?? o.debtor_id,
      Creditor: memberNames.get(o.creditor_id) ?? o.creditor_id,
      OutstandingINR: fromPaise(o.outstanding_paise),
      Status: o.status,
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(outstandingRows), 'Outstanding');

  XLSX.writeFile(wb, filename);
}

export function downloadPdfStatement(
  dataset: LedgerExportDataset,
  memberNames: Map<string, string>,
  teamName: string,
  filename = 'ledgerglass-statement.pdf',
) {
  const doc = new jsPDF();
  let y = 18;

  doc.setFontSize(16);
  doc.text(`LedgerGlass · ${teamName}`, 14, y);
  y += 7;
  doc.setFontSize(10);
  doc.text(`Statement Period: ${dataset.start_date} to ${dataset.end_date}`, 14, y);
  y += 10;

  doc.setFontSize(11);
  doc.text(`Total Paid: ${formatCurrency(dataset.summary.total_paid_paise)}`, 14, y);
  y += 6;
  doc.text(`Payable: ${formatCurrency(dataset.summary.payable_paise)}  |  Receivable: ${formatCurrency(dataset.summary.receivable_paise)}`, 14, y);
  y += 6;
  doc.text(`Net Balance: ${formatCurrency(dataset.summary.net_balance_paise, { showSign: true })}`, 14, y);
  y += 10;

  doc.setFontSize(12);
  doc.text(`Expenses (${dataset.expenses.length})`, 14, y);
  y += 6;
  doc.setFontSize(9);

  for (const e of dataset.expenses.slice(0, 35)) {
    if (y > 275) {
      doc.addPage();
      y = 18;
    }
    const line = `${e.expense_date} · ${e.title.slice(0, 36)} · ${memberNames.get(e.paid_by) ?? 'Member'} · ${formatCurrency(e.amount_paise)}`;
    doc.text(line, 14, y);
    y += 5;
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(`Page ${i} of ${totalPages}`, 180, 290);
  }

  doc.save(filename);
}
