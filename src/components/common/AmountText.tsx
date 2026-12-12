import { cn } from '@/utils/cn';
import { formatCurrency, type Paise } from '@/lib/money';

export interface AmountTextProps {
  paise: Paise;
  currency?: string;
  compact?: boolean;
  showSign?: boolean;
  /** Semantic direction: 'in' (receivable/positive), 'out' (payable/negative), 'neutral', 'auto' */
  direction?: 'in' | 'out' | 'neutral' | 'auto';
  size?: 'sm' | 'md' | 'lg' | 'hero';
  className?: string;
}

const SIZE_MAP = {
  sm: 'text-sm font-medium',
  md: 'text-base font-semibold',
  lg: 'text-xl font-bold font-display',
  hero: 'text-3xl sm:text-4xl font-extrabold font-display tracking-tight',
} as const;

export function AmountText({
  paise,
  currency = 'INR',
  compact = false,
  showSign = false,
  direction = 'neutral',
  size = 'md',
  className,
}: AmountTextProps) {
  const resolvedDirection =
    direction === 'auto'
      ? paise > 0
        ? 'in'
        : paise < 0
          ? 'out'
          : 'neutral'
      : direction;

  const colorClass =
    resolvedDirection === 'in'
      ? 'text-success'
      : resolvedDirection === 'out'
        ? 'text-danger'
        : 'text-text';

  return (
    <span className={cn('tabular-nums', SIZE_MAP[size], colorClass, className)}>
      {formatCurrency(paise, { currency, compact, showSign })}
    </span>
  );
}
