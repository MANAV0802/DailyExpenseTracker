import React from 'react';
import { LiquidGlass, type LiquidGlassProps } from './LiquidGlass';
import { cn } from '@/utils/cn';

export interface GlassCardProps extends LiquidGlassProps {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: 'p-0',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
} as const;

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, padding = 'md', children, ...props }, ref) => {
    return (
      <LiquidGlass
        ref={ref}
        className={cn('rounded-xl', PADDING_MAP[padding], className)}
        {...props}
      >
        {children}
      </LiquidGlass>
    );
  },
);

GlassCard.displayName = 'GlassCard';
