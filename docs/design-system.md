# Liquid Glass Design System

- **Themes:** Light (`#F3F6FB` / `#FFFFFF`) and Dark (`#070D1A` / `#0E1729`) with no-flash inline initialization in `frontend/index.html` and `250ms` smooth transitions.
- **Surface Discipline:** `<LiquidGlass>` / `<GlassCard>` for floating layers, navigation, and hero cards; solid `<Surface>` for tables, forms, and long-form text.
- **Signature Effects Engine (`frontend/src/lib/effects/`):**
  1. **Liquid Glass:** Backdrop blur/saturation, optional Chromium SVG refraction (`#liquid-refract`), pointer-reactive specular sheen.
  2. **Pond Ripple:** `<RippleLayer>` & `<PondRipple>` for touch feedback, realtime updates, and payment confirmations.
  3. **Glass Shatter:** `<ShatterOnDismiss>` for destructive/rejecting actions (delete draft, reject payment, decline debt, deactivate member/category).
  4. **Book Flip:** `<BookFlip>` for monthly statements, receipt galleries, onboarding tour, and the month-end wizard (with accessible List View toggle).
- **Governance:** `Full | Lite | Off` levels auto-detected from `prefers-reduced-motion` and device hardware, wrapped in `<EffectBoundary>`.
