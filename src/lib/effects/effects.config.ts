export type EffectsLevel = 'full' | 'lite' | 'off';

export const EFFECTS_CONFIG = {
  durations: {
    touchRippleMs: 400,
    rippleMs: 650,
    pondRippleMs: 800,
    crackFlashMs: 120,
    shatterMs: 750,
    bookFlipMs: 620,
    glassMorphMs: 260,
    pageTransitionMs: 220,
  },
  easing: {
    standard: [0.22, 1, 0.36, 1] as const,
    ripple: 'cubic-bezier(0.16, 1, 0.3, 1)',
    spring: { type: 'spring', stiffness: 360, damping: 28, mass: 0.9 } as const,
  },
  refraction: {
    displacementScale: 6, // kept 4-8 so text stays crisp
    baseFrequency: '0.015 0.025',
  },
} as const;
