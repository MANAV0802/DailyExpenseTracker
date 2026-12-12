import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { EffectsLevel } from '@/lib/effects/effects.config';

interface EffectsContextValue {
  level: EffectsLevel;
  effectiveLevel: EffectsLevel;
  prefersReducedMotion: boolean;
  setLevel: (level: EffectsLevel) => void;
}

const STORAGE_KEY = 'lg-effects-level';
const EffectsContext = createContext<EffectsContextValue | null>(null);

interface NavigatorWithDeviceInfo extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
  };
}

export function detectDefaultEffectsLevel(): EffectsLevel {
  if (typeof window === 'undefined') return 'full';

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'off';
  }

  const nav = navigator as NavigatorWithDeviceInfo;
  const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
  const saveData = Boolean(nav.connection?.saveData);

  if (lowCores || lowMemory || saveData) {
    return 'lite';
  }

  return 'full';
}

function getInitialLevel(): EffectsLevel {
  if (typeof window === 'undefined') return 'full';
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'full' || stored === 'lite' || stored === 'off') {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return detectDefaultEffectsLevel();
}

export function EffectsProvider({ children }: { children: React.ReactNode }) {
  const [level, setLevelState] = useState<EffectsLevel>(getInitialLevel);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false,
  );

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const setLevel = useCallback((next: EffectsLevel) => {
    setLevelState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Reduced-motion always enforces 'off' at runtime for accessibility safety
  const effectiveLevel: EffectsLevel = prefersReducedMotion ? 'off' : level;

  return (
    <EffectsContext.Provider value={{ level, effectiveLevel, prefersReducedMotion, setLevel }}>
      {children}
    </EffectsContext.Provider>
  );
}

export function useEffectsContext() {
  const ctx = useContext(EffectsContext);
  if (!ctx) {
    throw new Error('useEffectsLevel must be used within an EffectsProvider');
  }
  return ctx;
}
