import { EFFECTS_CONFIG } from '@/lib/effects';

/**
 * Mounts once in the app root to provide the #liquid-refract SVG filter for Chromium.
 */
export function LiquidGlassFilter() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      width="0"
      height="0"
    >
      <defs>
        <filter id="liquid-refract" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency={EFFECTS_CONFIG.refraction.baseFrequency}
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={EFFECTS_CONFIG.refraction.displacementScale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
