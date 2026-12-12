# Testing Guide

## Unit & Financial Parity Tests (Vitest)
```powershell
npm run test
```
Covers:
- `money.test.ts` — paise conversion & `en-IN` / compact formatting
- `financial-core.test.ts` — all 4 ledger examples, 5 split modes, rounding policies, minimum-transfer netting, self-debt/payment validation
- `effects.test.tsx` — `BookFlip` & `ShatterOnDismiss`
- `auth-route.test.tsx` & `admin-portal.test.tsx` — RBAC route protection & duplicate expense detection
- `notifications.test.ts` — dark-mode email templates & reminder eligibility
- `exports.test.ts` — CSV escaping & paise-to-INR reconciliation
- `phase9.test.ts` — offline drafts & i18n

## SQL RLS & Invariant Checks
- `backend/supabase/tests/rls_tests.sql`
- `backend/supabase/tests/financial_core_tests.sql`

## Playwright E2E (375 / 768 / 1440, Light & Dark)
```powershell
npx --prefix frontend playwright test
```
