import React, { useCallback, useRef } from 'react';
import { cn } from '@/utils/cn';
import { useEffectsLevel } from '@/lib/effects';

export interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  strong?: boolean;
  refract?: boolean;
  interactive?: boolean;
  sheen?: boolean;
}

/**
 * Refractive Liquid Glass surface with specular pointer sheen and noise texture.
 * Never use on dense data tables, multi-field forms, or chart plotting areas.
 */
export const LiquidGlass = React.forwardRef<HTMLDivElement, LiquidGlassProps>(
  (
    {
      className,
      children,
      strong = false,
      refract = false,
      interactive = false,
      sheen = true,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    forwardedRef,
  ) => {
    const innerRef = useRef<HTMLDivElement | null>(null);
    const { effectiveLevel } = useEffectsLevel();
    const isFull = effectiveLevel === 'full';

    const setRef = useCallback(
      (node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    const handlePointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        onPointerMove?.(e);
        if (!isFull || !sheen || !innerRef.current) return;
        const rect = innerRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        innerRef.current.style.setProperty('--sheen-x', `${x.toFixed(1)}%`);
        innerRef.current.style.setProperty('--sheen-y', `${y.toFixed(1)}%`);
        innerRef.current.style.setProperty('--sheen-opacity', '1');
      },
      [isFull, sheen, onPointerMove],
    );

    const handlePointerLeave = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(e);
        if (!innerRef.current) return;
        innerRef.current.style.setProperty('--sheen-opacity', '0');
      },
      [onPointerLeave],
    );

    return (
      <div
        ref={setRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          'liquid-glass rounded-lg',
          strong && 'liquid-glass--strong',
          isFull && refract && 'liquid-glass--refract',
          interactive && isFull && 'hover:rounded-[20px] active:scale-[0.985]',
          className,
        )}
        {...props}
      >
        {isFull && <span aria-hidden="true" className="liquid-glass__noise" />}
        {isFull && sheen && <span aria-hidden="true" className="liquid-glass__sheen" />}
        <div className="relative z-10">{children}</div>
      </div>
    );
  },
);

LiquidGlass.displayName = 'LiquidGlass';
