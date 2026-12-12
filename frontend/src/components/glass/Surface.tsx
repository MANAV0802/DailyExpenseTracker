import React from 'react';
import { cn } from '@/utils/cn';

export interface SurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'subtle' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const VARIANT_MAP = {
  default: 'bg-surface border border-border shadow-elev-1',
  subtle: 'bg-surface-2 border border-border',
  elevated: 'bg-surface-elevated border border-border shadow-elev-2',
} as const;

const PADDING_MAP = {
  none: 'p-0',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
} as const;

/**
 * Solid surface for tables, forms, and long-form content (per Design System Rule 4.1.2).
 */
export const Surface = React.forwardRef<HTMLDivElement, SurfaceProps>(
  ({ className, variant = 'default', padding = 'md', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('rounded-lg', VARIANT_MAP[variant], PADDING_MAP[padding], className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

Surface.displayName = 'Surface';
