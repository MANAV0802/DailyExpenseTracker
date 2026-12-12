/**
 * Single authoritative money module (integer paise everywhere).
 * Default currency: INR (₹).
 */

export type Paise = number;

export interface FormatCurrencyOptions {
  currency?: string;
  locale?: string;
  compact?: boolean;
  showSign?: boolean;
}

/**
 * Convert rupees (or decimal string/number) to integer paise safely.
 */
export function toPaise(amount: number | string): Paise {
  const numeric = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid monetary amount: ${String(amount)}`);
  }
  return Math.round(numeric * 100);
}

/**
 * Convert integer paise to decimal rupees.
 */
export function fromPaise(paise: Paise): number {
  return paise / 100;
}

/**
 * Format integer paise using en-IN grouping (e.g., ₹1,23,456.00) or compact Indian notation (₹1.2L, ₹3.4Cr).
 */
export function formatCurrency(paise: Paise, options: FormatCurrencyOptions = {}): string {
  const { currency = 'INR', locale = 'en-IN', compact = false, showSign = false } = options;
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;

  let formatted: string;
  const symbol = currency === 'INR' ? '₹' : `${currency} `;

  if (compact) {
    if (rupees >= 1_00_00_000) {
      formatted = `${symbol}${(rupees / 1_00_00_000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
    } else if (rupees >= 1_00_000) {
      formatted = `${symbol}${(rupees / 1_00_000).toFixed(2).replace(/\.?0+$/, '')}L`;
    } else if (rupees >= 1_000) {
      formatted = `${symbol}${(rupees / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
    } else {
      formatted = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: absPaise % 100 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(rupees);
    }
  } else {
    formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: absPaise % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(rupees);
  }

  if (isNegative) return `-${formatted}`;
  if (showSign && absPaise > 0) return `+${formatted}`;
  return formatted;
}
