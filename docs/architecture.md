# Frontend & Backend Architecture Structure

This project separates **Frontend (`src/`)**, **Backend (`supabase/`)**, **Tests (`tests/`)**, **Technical Docs (`docs/`)**, and **User Reference Docs (`user-docs/`)**.

## Frontend (`src/`)
- `src/components/ui/` — Base interactive controls (buttons, inputs)
- `src/components/glass/` — Liquid Glass material, `GlassCard`, solid `Surface`
- `src/components/effects/` — Signature effects (`PondRipple`, `ShatterOnDismiss`, `BookFlip`)
- `src/components/layout/` — App shell, sidebar, header, theme toggle, mobile bottom nav
- `src/components/common/` — Shared domain-agnostic UI (`AmountText`, `StatusBadge`, `StatCard`, `DataTable`, `ConfirmDialog`, `EmptyState`)
- `src/components/{dashboard,expenses,payments,reports}/` — Feature components (Phases 4–8)
- `src/pages/{auth,user,admin}/` — Route pages for Auth, User Portal, and Admin Portal
- `src/services/` — Typed Supabase RPC & query service layer
- `src/hooks/` — Reusable React & TanStack Query hooks
- `src/contexts/` — `ThemeContext`, `EffectsContext`, `AuthContext` (Phase 2)
- `src/schemas/` — Zod validation schemas
- `src/types/` — Shared TypeScript & generated Supabase database types
- `src/routes/` — Protected route guards (Member vs Admin)
- `src/lib/{money,format,motion,effects,supabase}/` — Core utilities, paise math, effects governance, Supabase client
- `src/styles/` — `tokens.css`, `glass.css`, `motion.css`

## Backend (`supabase/`)
- `supabase/migrations/` — Ordered PostgreSQL schema, constraints, indexes, RLS policies, and financial RPCs
- `supabase/functions/` — Deno Edge Functions (email delivery, reminders, server-side exports)
- `supabase/tests/` — pgTAP / SQL RLS & ledger invariant tests
- `supabase/seed.sql` — Demo/development seed data (never production secrets)

## Tests (`tests/`)
- `tests/unit/` — Vitest unit tests (money, effects, financial parity)
- `tests/integration/` — Service + RLS integration tests
- `tests/e2e/` — Playwright end-to-end tests (375 / 768 / 1440, light + dark)
