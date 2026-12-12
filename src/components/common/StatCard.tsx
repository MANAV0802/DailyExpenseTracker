import React from 'react';
import { GlassCard } from '@/components/glass/GlassCard';
import { Surface } from '@/components/glass/Surface';
import { AmountText } from './AmountText';
import { cn } from '@/utils/cn';
import type { Paise } from '@/lib/money';

export interface StatCardProps {
  label: string;
  paise?: Paise;
  valueText?: string;
  direction?: 'in' | 'out' | 'neutral' | 'auto';
  subtitle?: string;
  icon?: React.ReactNode;
  variant?: 'glass' | 'solid';
  className?: string;
}

export function StatCard({
  label,
  paise,
  valueText,
  direction = 'neutral',
  subtitle,
  icon,
  variant = 'solid',
  className,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-text-muted">{label}</p>
        {typeof paise === 'number' ? (
          <AmountText paise={paise} direction={direction} size="lg" className="block truncate" />
        ) : (
          <p className="font-display text-xl font-bold tabular-nums text-text">{valueText}</p>
        )}
        {subtitle && <p className="text-xs text-text-muted">{subtitle}</p>}
      </div>
      {icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-2 text-accent">
          {icon}
        </div>
      )}
    </div>
  );

  if (variant === 'glass') {
    return (
      <GlassCard padding="md" className={cn(className)}>
        {content}
      </GlassCard>
    );
  }

  return (
    <Surface padding="md" className={cn(className)}>
      {content}
    </Surface>
  );
}
