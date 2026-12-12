import React, { useCallback, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { EFFECTS_CONFIG, useEffectsLevel } from '@/lib/effects';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

export interface RippleProps {
  color?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Imperative hook to trigger touch/confirmation ripples inside a relative container.
 */
export function useRipple() {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const nextId = useRef(0);
  const { effectiveLevel } = useEffectsLevel();

  const trigger = useCallback(
    (
      eventOrCoords?: React.MouseEvent<HTMLElement> | { x: number; y: number },
      containerEl?: HTMLElement | null,
    ) => {
      if (effectiveLevel === 'off') return;

      let x = 50;
      let y = 50;
      let size = 120;

      if (eventOrCoords && 'currentTarget' in eventOrCoords) {
        const rect = eventOrCoords.currentTarget.getBoundingClientRect();
        x = eventOrCoords.clientX - rect.left;
        y = eventOrCoords.clientY - rect.top;
        size = Math.max(rect.width, rect.height) * 0.9;
      } else if (containerEl) {
        const rect = containerEl.getBoundingClientRect();
        x = eventOrCoords ? eventOrCoords.x : rect.width / 2;
        y = eventOrCoords ? eventOrCoords.y : rect.height / 2;
        size = Math.max(rect.width, rect.height) * 0.95;
      }

      const id = ++nextId.current;
      setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);

      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, EFFECTS_CONFIG.durations.pondRippleMs + 80);
    },
    [effectiveLevel],
  );

  return { ripples, trigger };
}

export function RippleLayer({
  ripples,
  color = 'var(--accent)',
  durationMs = EFFECTS_CONFIG.durations.touchRippleMs,
}: {
  ripples: RippleItem[];
  color?: string;
  durationMs?: number;
}) {
  const { effectiveLevel } = useEffectsLevel();
  if (effectiveLevel === 'off' || ripples.length === 0) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="pond-ripple-ring"
          style={
            {
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
              borderColor: color,
              '--ripple-duration': `${durationMs}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}

export interface PondRippleProps {
  active: boolean;
  origin?: { xPercent?: number; yPercent?: number };
  color?: string;
  className?: string;
  onComplete?: () => void;
}

/**
 * 3-ring concentric pond ripple for major confirmations (payment settled, realtime update).
 */
export function PondRipple({
  active,
  origin = { xPercent: 50, yPercent: 50 },
  color = 'var(--success)',
  className,
  onComplete,
}: PondRippleProps) {
  const { effectiveLevel } = useEffectsLevel();

  React.useEffect(() => {
    if (!active) return;
    const ms = effectiveLevel === 'full' ? EFFECTS_CONFIG.durations.pondRippleMs : 250;
    const timer = window.setTimeout(() => {
      onComplete?.();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [active, effectiveLevel, onComplete]);

  if (!active || effectiveLevel === 'off') return null;

  const rings = effectiveLevel === 'full' ? [0, 120, 240] : [0];

  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]',
        className,
      )}
    >
      {rings.map((delay, idx) => (
        <span
          key={idx}
          className="pond-ripple-ring"
          style={
            {
              left: `${origin.xPercent ?? 50}%`,
              top: `${origin.yPercent ?? 50}%`,
              width: '180px',
              height: '180px',
              borderColor: color,
              borderWidth: idx === 0 ? '2.5px' : '1.5px',
              animationDelay: `${delay}ms`,
              '--ripple-duration': `${EFFECTS_CONFIG.durations.rippleMs}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}
