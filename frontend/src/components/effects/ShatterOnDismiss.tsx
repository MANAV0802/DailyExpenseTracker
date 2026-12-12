import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import { EFFECTS_CONFIG, useEffectsLevel } from '@/lib/effects';

// 14 precomputed Voronoi-like polygon shards covering 0-100% x 0-100%
const SHARDS: Array<{
  clip: string;
  dx: number;
  dy: number;
  rot: number;
  delay: number;
}> = [
  { clip: 'polygon(0% 0%, 36% 0%, 24% 32%, 0% 28%)', dx: -48, dy: 64, rot: -18, delay: 0 },
  { clip: 'polygon(36% 0%, 68% 0%, 52% 28%, 24% 32%)', dx: -12, dy: 52, rot: 12, delay: 0.02 },
  { clip: 'polygon(68% 0%, 100% 0%, 100% 34%, 52% 28%)', dx: 46, dy: 68, rot: 22, delay: 0.01 },
  { clip: 'polygon(0% 28%, 24% 32%, 18% 66%, 0% 62%)', dx: -56, dy: 82, rot: -26, delay: 0.03 },
  { clip: 'polygon(24% 32%, 52% 28%, 48% 60%, 18% 66%)', dx: -16, dy: 96, rot: -9, delay: 0.04 },
  { clip: 'polygon(52% 28%, 78% 31%, 74% 64%, 48% 60%)', dx: 22, dy: 92, rot: 14, delay: 0.03 },
  { clip: 'polygon(78% 31%, 100% 34%, 100% 68%, 74% 64%)', dx: 58, dy: 78, rot: 28, delay: 0.02 },
  { clip: 'polygon(0% 62%, 18% 66%, 28% 100%, 0% 100%)', dx: -42, dy: 112, rot: -20, delay: 0.05 },
  { clip: 'polygon(18% 66%, 48% 60%, 54% 100%, 28% 100%)', dx: -8, dy: 124, rot: 10, delay: 0.06 },
  { clip: 'polygon(48% 60%, 74% 64%, 78% 100%, 54% 100%)', dx: 18, dy: 118, rot: -14, delay: 0.05 },
  { clip: 'polygon(74% 64%, 100% 68%, 100% 100%, 78% 100%)', dx: 48, dy: 110, rot: 24, delay: 0.04 },
  { clip: 'polygon(52% 28%, 100% 34%, 78% 31%)', dx: 34, dy: 72, rot: 18, delay: 0.02 },
];

export interface ShatterOnDismissProps {
  shattered: boolean;
  onShatterComplete?: () => void;
  children: React.ReactNode;
  className?: string;
}

/**
 * Breaks a card/panel into polygon shards for destructive or rejecting actions.
 * Under 'lite': quick scale+fade. Under 'off': instant removal.
 */
export function ShatterOnDismiss({
  shattered,
  onShatterComplete,
  children,
  className,
}: ShatterOnDismissProps) {
  const { effectiveLevel } = useEffectsLevel();
  const [phase, setPhase] = useState<'idle' | 'crack' | 'fall' | 'gone'>('idle');

  const prefersReduced = useMemo(() => effectiveLevel === 'off', [effectiveLevel]);

  useEffect(() => {
    if (!shattered) {
      setPhase('idle');
      return;
    }

    if (prefersReduced) {
      setPhase('gone');
      onShatterComplete?.();
      return;
    }

    if (effectiveLevel === 'lite') {
      setPhase('fall');
      const timer = window.setTimeout(() => {
        setPhase('gone');
        onShatterComplete?.();
      }, 240);
      return () => window.clearTimeout(timer);
    }

    setPhase('crack');
    const crackTimer = window.setTimeout(() => {
      setPhase('fall');
    }, EFFECTS_CONFIG.durations.crackFlashMs);

    const endTimer = window.setTimeout(() => {
      setPhase('gone');
      onShatterComplete?.();
    }, EFFECTS_CONFIG.durations.shatterMs);

    return () => {
      window.clearTimeout(crackTimer);
      window.clearTimeout(endTimer);
    };
  }, [shattered, effectiveLevel, prefersReduced, onShatterComplete]);

  if (phase === 'gone') {
    return null;
  }

  if (effectiveLevel === 'lite' && phase === 'fall') {
    return (
      <motion.div
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.22 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      {/* Base content hidden once shards start falling */}
      <div className={cn(phase === 'fall' && 'opacity-0')}>{children}</div>

      {/* Crack flash overlay */}
      {phase === 'crack' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          <path
            d="M36 0 L24 32 L52 28 L78 31 M24 32 L18 66 L48 60 L74 64 M48 60 L54 100 M18 66 L0 62"
            fill="none"
            stroke="var(--danger)"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      )}

      {/* Shards falling */}
      {phase === 'fall' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-visible">
          {SHARDS.map((shard, index) => (
            <motion.div
              key={index}
              className="absolute inset-0 will-change-transform"
              style={{ clipPath: shard.clip }}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: shard.dx, y: shard.dy, rotate: shard.rot, opacity: 0 }}
              transition={{
                duration: 0.58,
                delay: shard.delay,
                ease: [0.32, 0, 0.67, 0],
              }}
            >
              {children}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
