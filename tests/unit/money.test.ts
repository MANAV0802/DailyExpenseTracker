import { describe, it, expect } from 'vitest';
import { formatCurrency, fromPaise, toPaise } from '@/lib/money';

describe('money module (integer paise)', () => {
  it('converts rupees to integer paise without floating-point drift', () => {
    expect(toPaise(1000)).toBe(100000);
    expect(toPaise('19.99')).toBe(1999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
    expect(fromPaise(1999)).toBe(19.99);
  });

  it('formats INR with en-IN grouping and compact notation', () => {
    expect(formatCurrency(100000)).toBe('₹1,000');
    expect(formatCurrency(12345675)).toBe('₹1,23,456.75');
    expect(formatCurrency(12000000, { compact: true })).toBe('₹1.2L');
    expect(formatCurrency(3400000000, { compact: true })).toBe('₹3.4Cr');
    expect(formatCurrency(-50000, { showSign: true })).toBe('-₹500');
    expect(formatCurrency(50000, { showSign: true })).toBe('+₹500');
  });
});
