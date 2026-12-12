import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';
import { RippleLayer, useRipple } from '@/components/effects';

const buttonVariants = cva(
  'relative overflow-hidden inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-transform active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:opacity-95 shadow-elev-1',
        accent: 'bg-accent text-white hover:opacity-95 shadow-elev-1',
        secondary: 'bg-surface-2 text-text border border-border hover:bg-surface-elevated',
        ghost: 'text-text hover:bg-surface-2',
        danger: 'bg-danger text-white hover:opacity-95 shadow-elev-1',
        glass: 'liquid-glass text-text hover:bg-glass-strong',
      },
      size: {
        sm: 'h-9 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  disableRipple?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, disableRipple = false, onClick, children, ...props }, ref) => {
    const { ripples, trigger } = useRipple();

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!disableRipple) {
        trigger(e);
      }
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        onClick={handleClick}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        <RippleLayer
          ripples={ripples}
          color={variant === 'primary' || variant === 'accent' ? 'rgba(255,255,255,0.55)' : 'var(--accent)'}
        />
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
