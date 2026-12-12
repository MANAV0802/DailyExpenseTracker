# MASTER IMPLEMENTATION PROMPT v3
## Team Expense & Debt Management System: Phased Build, Liquid-Glass Design, Dark Mode

---

## 0. HOW TO USE THIS PROMPT

This project is built in **11 gated phases (Phase 0 to Phase 10)**.

Execution protocol (mandatory):
1. Before writing code, read the whole prompt, then confirm the **Phase 0 checklist** with the user (Section 3). Do not start Phase 1 until the required values exist.
2. Work on **one phase at a time**. At the end of each phase: run typecheck, lint, tests, and the build; verify on mobile (375px), tablet (768px), and desktop (1440px) in **both light and dark themes**; then post a **Phase Report** (what was built, how it was verified, open issues, what is needed next from the user).
3. **Stop after each Phase Report and wait for the user to say "continue"**. Never skip ahead.
4. If a phase needs credentials or manual action from the user, say exactly what and why, with numbered steps, before starting it.
5. Never ask the user to paste secret keys into chat. Secrets go into `.env.local` or Supabase/Vercel secret stores (see Section 3).
6. If a requirement is ambiguous, choose a sensible configurable default, document the assumption, and continue.

---

## 1. ROLE & OBJECTIVE

Act as a Principal Full-Stack Architect, Senior Product Designer (UI/UX + motion), Creative Frontend Engineer (CSS/SVG/Canvas effects), Database Engineer, Financial Systems Developer, and Application Security Engineer.

Build a complete, production-ready **Team Expense & Debt Management System**: shared expenses, person-to-person debts, repayments, settlements, reports, statements, and automated reminders. It must be a real, working application (real backend, database, auth), not a prototype.

Do not use SharePoint, SPFx, Power Apps, Power Automate, Microsoft Lists, or Microsoft 365. This is an independent web app.

---

## 2. TECHNOLOGY STACK (UNCHANGED)

**Frontend:** React + TypeScript (strict), Vite, Tailwind CSS, shadcn/ui, Lucide React, React Router, Recharts, React Hook Form, Zod, TanStack Query.

**UX additions allowed (and only these):** `framer-motion`, `sonner`, `cmdk`, `vaul`, `vite-plugin-pwa`, `qrcode`. All visual effects in Section 5 must be built with CSS, SVG filters, Canvas 2D, and framer-motion. **No WebGL/Three.js and no other heavy effect libraries.**

**Backend:** Supabase (PostgreSQL, Auth, private Storage, RLS, Edge Functions, Realtime, Cron).
**Email:** Resend (or configurable provider), server-side only.
**Exports:** SheetJS (xlsx), native CSV, jsPDF.
**Deployment:** Vercel + Supabase. All secrets through environment variables.

Money is stored as **integer paise** (one convention everywhere). Default currency INR (₹), currency-configurable. Default timezone Asia/Kolkata. Multi-team/workspace ready.

---

## 3. PRE-EXECUTION REQUIREMENTS (PHASE 0, DONE BY THE USER)

The detailed step-by-step is in the companion file **`Setup-Guide-What-I-Need-From-You.md`**. Before Phase 1, confirm the user has:

| # | Item | Secret? | Who holds it |
|---|---|---|---|
| 1 | Node.js 20+, npm, Git installed | No | User's computer |
| 2 | GitHub account + empty repository | No | User |
| 3 | Supabase project (region: Mumbai `ap-south-1` if available) | No | User |
| 4 | `VITE_SUPABASE_URL` | No (public) | May be pasted in chat |
| 5 | `VITE_SUPABASE_ANON_KEY` | No (public, protected by RLS) | May be pasted in chat |
| 6 | Supabase **project ref** (for CLI link) | No | May be pasted in chat |
| 7 | `SUPABASE_SERVICE_ROLE_KEY` | **YES** | Only in Supabase secrets / local `.env`, never in chat or frontend |
| 8 | Supabase **database password** | **YES** | User keeps it; used only by the CLI |
| 9 | Supabase CLI installed and logged in | No | User's computer |
| 10 | Resend account + API key `RESEND_API_KEY` | **YES** | Supabase Edge Function secret only |
| 11 | `EMAIL_FROM` (sender, ideally on a verified domain) | No | Edge Function secret |
| 12 | `APP_URL` (local: `http://localhost:5173`; later the Vercel URL) | No | User |
| 13 | Vercel account connected to GitHub | No | User |
| 14 | First admin's name + email + team name | No | May be pasted in chat |

Phases 1 to 3 need only items 1 to 3 (and 4 to 9 by the end of Phase 2). Email (10, 11) is needed only at Phase 7, and Vercel (13) only at Phase 10. State this clearly so the user is never blocked early.

---

## 4. DESIGN SYSTEM: "LIQUID GLASS" (LIGHT + DARK)

### 4.1 Principles
1. **Minimal first:** whitespace, few borders, one primary action per screen.
2. **Glass for floating layers only:** header, sidebar, bottom nav, sheets, dialogs, dropdowns, hero cards. **Tables, forms, and long text sit on solid surfaces.**
3. **Money is the hero:** large tabular numerals, semantic color for direction.
4. **Motion explains state:** effects are tied to meaningful moments, never constant decoration.
5. **Mobile first.**

### 4.2 Color tokens (CSS variables; both themes fully implemented)

| Token | Light | Dark |
|---|---|---|
| `--bg` | #F3F6FB | #070D1A |
| `--bg-aurora-1` | rgba(15,157,154,0.10) | rgba(45,212,191,0.12) |
| `--bg-aurora-2` | rgba(20,43,74,0.08) | rgba(79,140,255,0.14) |
| `--surface` | #FFFFFF | #0E1729 |
| `--surface-2` | #EDF1F8 | #131F36 |
| `--surface-elevated` | #FFFFFF | #1A2A47 |
| `--glass` | rgba(255,255,255,0.62) | rgba(255,255,255,0.055) |
| `--glass-strong` | rgba(255,255,255,0.80) | rgba(255,255,255,0.09) |
| `--glass-border` | rgba(255,255,255,0.75) | rgba(255,255,255,0.12) |
| `--glass-highlight` (inner top edge) | rgba(255,255,255,0.9) | rgba(255,255,255,0.18) |
| `--border` | #E2E8F0 | rgba(148,163,184,0.16) |
| `--primary` | #142B4A | #5B93FF |
| `--primary-fg` | #FFFFFF | #07122A |
| `--navy-900` (brand) | #0B1F3A | #0B1F3A |
| `--accent` (teal) | #0F9D9A | #2DD4BF |
| `--success` / money in | #16A36A | #34D399 |
| `--warning` / pending | #F59E0B | #FBBF24 |
| `--danger` / overdue | #DC5353 | #FB7185 |
| `--dispute` | #7C6AF2 | #A78BFA |
| `--text` | #172B4D | #E8EEF8 |
| `--text-muted` | #64748B | #9AA9C2 |
| `--text-faint` | #94A3B8 | #6B7A96 |
| `--ring` (focus) | #0F9D9A | #5EEAD4 |

Dark-mode rules (this is what makes it look premium, not just inverted):
* **Never pure black (#000) or pure white text.** Backgrounds are deep navy-ink; text is a soft off-white.
* Depth comes from **lighter surfaces plus a 1px translucent border and an inner top highlight**, not heavy drop shadows.
* Semantic colors are **brighter and slightly desaturated** in dark mode (tokens above) so they glow softly without vibrating on dark backgrounds.
* Charts use a dedicated dark palette (teal, blue, violet, amber, rose, emerald) with 8 to 12% grid lines and no harsh white axes.
* Glass in dark mode uses a very low-alpha white fill + `blur(20px) saturate(160%)`; always include a solid fallback (`@supports not (backdrop-filter: blur(1px))`).
* Reduce aurora intensity at night; avoid large bright areas (white cards) in dark mode.
* **Theme switching:** Light / Dark / System. Toggle in the header (animated sun/moon morph) and in Settings. Persist per user; apply before first paint (inline script) to prevent flash. Smooth 250ms color transition on toggle (disabled under reduced-motion).
* All text/background pairs pass **WCAG AA** in both themes, including over glass.

Typography: Inter UI font, tabular numbers for money, optional Manrope/Plus Jakarta Sans for large KPI figures. One `formatCurrency()` (en-IN grouping, compact ₹1.2L / ₹3.4Cr) and one `formatDate()` (team timezone, relative labels).

Spacing/shape: 4px grid; radii 8/12/16/24; 3 elevation levels only.

---

## 5. SIGNATURE EFFECTS ENGINE

Create a shared `src/lib/effects/` module and reusable components so effects are consistent, optional, and fast. All four effects must be implemented as described, each tied to specific pages and moments.

### 5.0 Effects governance (mandatory)
* **Effects level setting:** `Full | Lite | Off`, in Settings and auto-selected on first load: `Off` if `prefers-reduced-motion`, `Lite` on low-end devices (`navigator.hardwareConcurrency <= 4`, `deviceMemory <= 4`, or Save-Data), otherwise `Full`. Stored per user.
* `Lite` replaces effects with simple fades/scale; `Off` removes motion entirely.
* Animate only `transform`, `opacity`, `filter` on small elements; hold 60fps on mid-range Android.
* Effects are **lazy-loaded** (dynamic import) and **never run on data tables, forms in progress, or text-heavy views**.
* Every effect has a **non-effect fallback** and works without JS animation errors.
* Effects never block interaction: shatter/ripple/flip are cancellable and complete in ≤ 900ms (flip ≤ 700ms).
* Provide `useEffectsLevel()`, `<EffectBoundary>` and a single `effects.config.ts` for durations and easing.

### 5.1 Liquid Glass (the base material)
**What:** refractive, "liquid" glass, with a soft light-bending edge and a specular highlight that reacts to the pointer or device tilt.
**How:**
* `<LiquidGlass>` component: `backdrop-filter: blur() saturate()` + 1px gradient border + inner top highlight + subtle noise texture (tiny inline SVG).
* Refraction layer: an SVG `feTurbulence` + `feDisplacementMap` filter applied through `backdrop-filter: url(#liquid)` **where supported (Chromium)**, falling back to plain blur elsewhere. Keep displacement scale small (4 to 8) so text stays crisp.
* Specular sheen: a radial-gradient highlight that follows pointer (desktop) or `deviceorientation` (mobile, with permission fallback to static).
* Edge "liquid" morph: on hover/press, the border radius and highlight shift slightly (spring, 200 to 320ms).
**Where:**
* App shell: sidebar, top bar, mobile bottom tab bar (the active-tab pill "flows" between tabs with a gooey/liquid morph).
* Dashboard: **hero net-balance card** with a slow, subtle internal liquid wave (SVG path animation, paused when off-screen).
* Bottom sheets, dialogs, dropdowns, command palette.
* Login page: full-screen liquid-glass auth card over an animated aurora/blob background.
**Never:** on dense tables, forms with many fields, or charts' plotting area.

### 5.2 Pond Ripple
**What:** concentric rings that expand from a point, like a drop on water. Used for **positive confirmation and touch feedback**.
**How:** `<Ripple>` (CSS/SVG, expanding rings with decreasing opacity, 600 to 800ms) from the pointer position; a larger `<PondRipple>` using 3 staggered rings plus an optional subtle `feTurbulence` water distortion of the hero surface.
**Where:**
* **Touch ripple** on all primary buttons, FAB, bottom-nav items, list rows (tiny, 400ms).
* **Payment confirmed / obligation settled:** big pond ripple from the confirm button across the card, then the "Settled" ring fills (emerald).
* **Payment submitted:** small teal ripple on the Submit button, then the sheet closes.
* **Dashboard hero card:** a ripple when the balance value updates in realtime (a new payment arrives).
* **Login success:** ripple expands from the sign-in button, then page transition.
* **Notification bell:** ripple when a new notification arrives.

### 5.3 Glass Shatter
**What:** a pane of glass cracks and breaks into shards that fall away. Used for **destructive or rejecting actions** only, where the metaphor ("something broken or removed") is meaningful.
**How:** `<ShatterOnDismiss>`: precompute 12 to 24 triangle/polygon shards (Voronoi-like layout) via `clip-path: polygon()` over a clone of the element; on trigger, a quick crack-line flash (SVG strokes, 120ms) then shards translate/rotate/fade with slight gravity and stagger (≤ 800ms). Use Canvas 2D snapshot only if needed; otherwise DOM clones with `will-change: transform`. Element unmounts after animation; the underlying delete/reject action runs **after** user confirmation, never from the animation itself.
**Where:**
* **Confirm-delete dialogs** (delete draft, remove category, revoke invitation, archive expense): the confirm button triggers the shatter on the item card.
* **Reject payment / decline debt acknowledgment:** the pending card shatters, then the rejected state appears in the history.
* **Clear all notifications / dismiss alerts:** shards fall away.
* **Failed critical action** (e.g., payment submission rejected by the server): small crack overlay on the form card (no full shatter).
* **Deactivate member:** the member card cracks and fades to the greyed state.
**Never:** on financial records that must remain visible (history is preserved; the shatter is a visual dismissal from the active list only). Under `Lite`, use a quick scale-and-fade; under `Off`, instant removal.

### 5.4 Book Flip (page-turn)
**What:** a 3D page-turn, like turning pages of a ledger book. Used for **sequential, document-like content**.
**How:** `<BookFlip>`: pages as stacked layers using `perspective` + `rotateY` with `transform-origin: left center`, `backface-visibility: hidden`, soft moving shadow and a subtle paper-curl gradient on the turning page; 500 to 700ms ease. Controls: swipe/drag (touch), arrow keys, side buttons, page dots. Keyboard and screen-reader accessible: each page is a labelled region, and a "list view" toggle exists for assistive technology.
**Where:**
* **Monthly Statements viewer** (user + admin): each statement page (summary → expenses → payments → person-wise) is a ledger page; flip between months like pages of a book (month navigation).
* **Reports page:** "Personal Statement" preview flips through pages before download.
* **Month-End Settlement wizard (admin):** each step (expenses → repayments → outstanding → statements → close) is a page you flip forward; **final close = the book cover closes** (period sealed animation).
* **Onboarding tour** (first login): 4 flip pages.
* **Receipt gallery** on an expense: flip through multiple receipt images.
* **Desktop wide screens:** two-page spread; **mobile:** single page with swipe flip.
**Never:** on data entry forms or tables; the flip is for reading and reviewing.

### 5.5 Page-by-page effects map

| Page | Liquid Glass | Ripple | Shatter | Book Flip |
|---|---|---|---|---|
| Login / Forgot / Reset / Invite | Full-screen auth card, aurora blobs | Sign-in success | Failed-login crack on card | Invite accept intro (2 pages) |
| App shell (all pages) | Sidebar, header, bottom nav (gooey active pill) | Touch ripples | n/a | n/a |
| User Dashboard | Hero net-balance card + liquid wave | Realtime balance update | n/a | n/a |
| Add Expense | Sheet/summary bar only | Save button | Discard-draft confirm | n/a |
| My Expenses / Detail | Detail drawer | n/a | Archive/delete item | **Receipt gallery** |
| Payables | Pay sheet | Payment submitted | n/a | n/a |
| Receivables | Confirm sheet | **Payment confirmed (big pond)** | **Reject / dispute card** | n/a |
| Direct Debts | Acknowledge sheet | Debt accepted | **Declined debt shatters** | n/a |
| Payment History | Filter sheet | n/a | n/a | n/a |
| Reports | Export sheet | Export ready | n/a | **Statement preview pages** |
| Statements | Header | Statement ready | n/a | **Month-by-month book** |
| Notifications | Panel | New-notification | **Clear all** | n/a |
| Settings | Dialogs only | Save | **Delete account data confirm** | n/a |
| Admin Dashboard | Hero KPI + sheets | Pending-verification resolved | n/a | n/a |
| Members | Invite sheet | Invite sent | **Deactivate member** | n/a |
| Settlements / Disputes | Resolution sheet | Dispute resolved | Reject payment | n/a |
| Categories / Budgets | Dialogs | Budget saved | Delete category | n/a |
| **Month-End** | Stepper header | Period closed | n/a | **Wizard pages + book closes** |
| Audit Logs | Filter sheet | n/a | n/a | n/a |

### 5.6 Other motion & interaction polish (supporting)
Page transitions (fade + 8px slide), KPI count-up, staggered card entrance, skeleton shimmer matching final layout, optimistic UI with animated rollback, animated progress rings/bars, hover lift (hover devices only), `active:scale-[0.98]` press, animated sun/moon theme toggle, chart entrance animation once, layout animations for accordions/lists. Everything respects `prefers-reduced-motion`.

### 5.7 Mobile specifics
Glass bottom tab bar with a center ➕ FAB opening a quick-action bottom sheet (Add Expense, Record Debt, Record Payment, Upload Receipt); every dialog is a draggable bottom sheet (`vaul`); table rows become cards with swipe actions; pull-to-refresh; sticky bottom action bars; `inputmode="decimal"` large amount entry; inputs ≥ 16px; `100dvh` and safe-area insets; light haptics via `navigator.vibrate` where supported; no horizontal overflow at 320px; charts simplify on small screens.

---

## 6. PRODUCT ARCHITECTURE & FEATURES

Two portals: **Admin Portal** and **User Portal**, in one app with role-protected routing. Roles: **Admin** and **Member**. Never trust a role from the client; no self-promotion; role changes are audited; never allow removal of the last active Admin.

### 6.1 Database (PostgreSQL, UUID PKs, FKs, CHECKs, indexes, RLS on every table)
**Core tables:** `profiles`, `teams`, `team_members`, `categories`, `expenses`, `expense_splits`, `obligations`, `payments`, `payment_allocations`, `settlement_periods`, `notifications`, `notification_queue`, `notification_logs`, `audit_logs`, `notification_preferences` (fields per the original specification).

**Added tables:** `expense_comments`, `disputes`, `dispute_evidence`, `recurring_expenses`, `budgets`, `invitations`, `adjustments`, `statements`, `saved_filters`, `ledger_events`, `idempotency_keys`, `app_settings`, `upi_profiles`, `expense_groups`.

Rules: integer paise; deterministic **rounding policy** (leftover paise distributed by a documented rule so shares always sum exactly); soft-delete/reversal for financial rows (never hard delete); optimistic concurrency (`version`); row locking during allocation; no duplicate payments/allocations; allocation ≤ payment and ≤ remaining obligation; no invalid self-debts; all multi-row financial operations as **PostgreSQL RPC functions in one transaction**; nightly **ledger invariant check** via Cron that alerts Admins on violations.

### 6.2 Financial engine (the most important part)
* `Outstanding = Original − Σ confirmed allocations`. Pending, rejected, or disputed payments never reduce confirmed outstanding. Repayments are never expenses. No duplicate obligations when an expense is edited (reversal + regenerate, history preserved).
* Must reproduce exactly: (1) ₹1,000 shared expense → two obligations of ₹500; (2) ₹200 partial repayment → ₹300 outstanding; (3) ₹600 payment across ₹300 + ₹200 + ₹500 obligations → ₹400 left; (4) ₹2,000 direct loan with partial/full repayment.
* Per-member: paid, shares, payments sent/received (confirmed), payable, receivable, net balance.
* Pairwise netting is a display layer only. **Settlement suggestions** use a minimum-transfers algorithm and are never auto-recorded.
* A single shared TypeScript money module (integer paise) must match the SQL functions; add parity tests.
* The browser can never write calculated balances.
* The app **records** externally completed payments (UPI/cash/bank/other). It never claims to move money. UPI deep link + QR are provided only to help the payer open their own UPI app.

### 6.3 User Portal pages
Dashboard (hero liquid-glass net balance, KPIs, people I owe / who owe me with one-tap Pay/Remind, pending confirmations, overdue, upcoming, trend chart, quick actions) · Add Expense (equal / exact / percentage / ratio / by-item splits, payer included or excluded, live preview, receipt upload with camera capture, templates, recurring option) · My Expenses (+ detail drawer with comments and timeline) · Money I Need to Pay · Money I Need to Receive (confirm / dispute / nudge) · Direct Debts (counterparty acknowledgment required before it counts) · Payment recording (partial, multi-obligation allocation, oldest-first suggestion, over-payment handling, statuses: Pending Verification, Confirmed, Rejected, Disputed) · Payment History · Reports · Statements · Notifications (realtime) · Settings (profile, UPI ID, theme, effects level, notification preferences, quiet hours, data export) · Command palette (⌘/Ctrl+K), keyboard shortcuts, installable PWA with offline expense drafts.

### 6.4 Admin Portal pages
Dashboard (KPIs, charts, "Needs attention" panel) · Members (invite by email link, bulk CSV invite, role change, activate/deactivate, statements) · Global Expenses (search, duplicate detection, audited corrections) · Settlements & Disputes (resolution workspace) · Payments review · Categories · Budgets (utilization 80% / 100% thresholds) · Month-End (flip-book wizard; carry-forward; controlled corrections; audited re-open) · Reports/Exports · Notifications settings (reminder schedule, quiet hours) · Audit Logs (before/after diff, export) · Settings (branding, approval thresholds, rounding policy).

### 6.5 Notifications & email
Supabase Cron → Edge Function → Resend. Default schedule: immediate, +3, +7, +15 days, monthly digest (Admin-configurable; user-controllable for non-essential). No reminders for settled or disputed obligations. Queue + idempotency keys + exponential-backoff retries + delivery logs + dead-letter + admin retry view + bounce webhooks. Responsive, branded, **dark-mode-friendly** HTML templates; no sensitive amounts in subject lines; unsubscribe/preferences link on non-essential mail; daily/weekly digest option; quiet hours; rate-limited manual nudges.

### 6.6 Reports & exports
User ranges: This Month, Last Month, Last 3 Months, Last 6 Months, This Year, Custom, All Time. Types: Complete Statement, Expenses Paid, Expenses Shared, Payable, Receivable, Payment History, Outstanding. Formats: Excel (sheets: Summary, Expenses, Amount Payable, Amount Receivable, Payments, Outstanding, Monthly Summary; styled headers, widths, filters, frozen header, totals), CSV, PDF (branded, opening/closing balance, person-wise summary, page numbers). Admin: Team Financial Report, Member Statements (bulk ZIP), Monthly Expense, Category-wise, Receivables/Payables, Reconciliation, Settlement, Audit Activity. Exports are generated **server-side from the authoritative ledger** for the full authorized dataset (never just the visible page) and delivered via signed URL.

### 6.7 Files & documents
Private buckets, signed URLs with short expiry, type and size validation (≤ 10 MB), client-side compression + EXIF stripping, camera capture, zoomable preview, authorized replace/delete (soft-delete kept for audit), path convention `team_id/user_id/record_id/file` enforced by storage RLS.

### 6.8 Security
RLS on every table with tests; team-membership checks everywhere; RBAC in DB and Edge Functions; `SECURITY DEFINER` only where needed, with `search_path` fixed and internal authorization checks; no service-role key in browser; no secrets in Git; append-only audit log; rate limiting (auth, invites, nudges, exports); input validation (Zod + server-side); strict CSP and security headers in `vercel.json`; idempotency keys on payment and expense creation; safe error messages; `npm audit` + secret scanning in CI.

### 6.9 Routes
Public: `/login`, `/register` (if enabled), `/forgot-password`, `/reset-password`, `/invite/accept`.
User: `/app/dashboard`, `/app/expenses`, `/app/expenses/new`, `/app/expenses/:id`, `/app/payables`, `/app/receivables`, `/app/debts`, `/app/payments`, `/app/payment-history`, `/app/settle/:memberId`, `/app/reports`, `/app/statements`, `/app/notifications`, `/app/settings`.
Admin: `/admin/dashboard`, `/admin/members`, `/admin/members/:id`, `/admin/expenses`, `/admin/settlements`, `/admin/payments`, `/admin/disputes`, `/admin/categories`, `/admin/budgets`, `/admin/reports`, `/admin/month-end`, `/admin/notifications`, `/admin/audit-logs`, `/admin/settings`.
Lazy-loaded routes; real authorization on server (hiding menus is not security).

### 6.9b Project structure
```
team-expense-manager/
├── public/ (icons, manifest, offline page)
├── src/
│   ├── components/{ui,glass,effects,layout,dashboard,expenses,payments,reports,common}/
│   ├── pages/{auth,user,admin}/
│   ├── services/  hooks/  contexts/  schemas/  types/  utils/  routes/
│   ├── lib/{money,format,motion,effects,supabase}/
│   ├── styles/ (tokens.css, glass.css, motion.css)
│   └── App.tsx
├── supabase/{migrations,functions,seed.sql,tests}/
├── tests/{unit,integration,e2e}/
├── docs/
├── .env.example  vercel.json  package.json  README.md
```

---

## 7. PHASED EXECUTION PLAN

Each phase ends with a Phase Report and a **STOP** for user approval.

### PHASE 0: Environment & Accounts *(user-led; Claude guides)*
* Claude provides the setup guide, validates the user's checklist (Section 3), and explains where each value goes.
* **Needs from user:** items 1 to 3 (and 14). Others are collected in their phases.
* **Exit gate:** user confirms Node/Git/GitHub/Supabase project exist.

### PHASE 1: Foundation, Design System & Effects Engine
**Scope:** Vite + React + TS + Tailwind + shadcn setup; folder structure; design tokens (light + dark with no-flash theme init); typography; `<LiquidGlass>`, `<GlassCard>`, `<Surface>`, `<StatCard>`, `<AmountText>`, `<StatusBadge>`, `<EmptyState>`, `<ConfirmDialog>`, `<DataTable>` (responsive: cards on mobile); responsive shell (sidebar, header, drawer, glass bottom tab bar with gooey active pill, FAB sheet); `effects/` module with governance (Full/Lite/Off), `<Ripple>`, `<PondRipple>`, `<ShatterOnDismiss>`, `<BookFlip>`; a protected **`/design-lab`** route (dev only) showcasing every component and effect in both themes and all levels.
**Effects delivered:** all four, as components with fallbacks.
**Needs from user:** nothing beyond Phase 0.
**Exit gate:** `/design-lab` works at 375/768/1440 in light + dark; reduced-motion and Lite/Off verified; Lighthouse mobile performance ≥ 90 on the lab page; typecheck/lint/build pass.

### PHASE 2: Database, Authentication, Roles & RLS
**Scope:** Supabase client; migrations for all tables, enums, indexes, constraints; RLS policies on every table; helper functions (`is_team_member`, `is_team_admin`); profile auto-creation trigger; auth flows (login, forgot/reset password, logout, session persistence, optional magic link); invitation system (admin invites, `/invite/accept`); protected routes (user/admin) with server-side authorization; first-Admin bootstrap script; onboarding tour (book flip); audit-log trigger infrastructure; seed data (demo only).
**Effects delivered:** liquid-glass auth screens, login ripple, failed-login crack, invite-accept flip intro.
**Needs from user:** items 3 to 9 and 14 (Supabase URL, anon key, project ref; CLI login; DB password used only locally; first-admin details).
**Exit gate:** RLS tests pass (cross-member and cross-team access denied, no self-promotion, last-admin protection); admin can invite, member can accept and log in.

### PHASE 3: Financial Core (database functions + service layer + tests)
**Scope:** shared money module; RPCs for `create_expense` (all split modes), `create_direct_debt` (+ acknowledgment), `record_payment`, `confirm_payment`, `reject_payment`, `dispute_payment`, `allocate_payment`, `adjust_obligation`, balance views, pairwise net view, settlement-suggestion function; idempotency; concurrency locks; rounding policy; audit + ledger events; nightly invariant check; TypeScript service layer with TanStack Query hooks.
**Effects:** none (backend-heavy).
**Needs from user:** nothing new.
**Exit gate:** automated tests for all four ledger examples, partial/multi-allocation, rejected/pending, duplicates, edit-reprocessing, concurrent allocation, TS-vs-SQL parity, RLS on financial tables. All green with printed results.

### PHASE 4: User Portal A: Dashboard, Expenses, Debts
**Scope:** User Dashboard (hero liquid-glass card with liquid wave, KPIs, people lists, charts, quick actions); Add Expense (all split modes, live preview, receipt upload, templates); My Expenses and detail drawer (comments, timeline, **receipt flip gallery**); Direct Debts with acknowledgment; storage buckets + RLS; realtime balance refresh.
**Effects delivered:** liquid hero, count-up, realtime ripple, save ripple, receipt book flip, discard shatter, declined-debt shatter.
**Needs from user:** nothing new.
**Exit gate:** manual walkthrough on mobile and desktop in both themes; calculations match the ledger examples; no console errors.

### PHASE 5: User Portal B: Payments, Payables/Receivables, History, Notifications, Settings
**Scope:** Money I Need to Pay (UPI link/QR sheet, "mark as paid"), Money I Need to Receive (confirm/dispute/nudge), payment recording with allocation UI, Payment History, in-app Notifications (Realtime), Settings (profile, avatar, UPI ID, **theme + effects level**, preferences, quiet hours, data export), "Settle with X" flow, command palette, keyboard shortcuts.
**Effects delivered:** payment-submitted ripple, **big pond ripple on confirmation**, reject/dispute shatter, notification ripple, clear-all shatter, theme-toggle morph.
**Needs from user:** nothing new (email not yet required).
**Exit gate:** end-to-end: record payment → receiver confirms → balances update → history correct; rejected/disputed payments do not reduce outstanding.

### PHASE 6: Admin Portal
**Scope:** Admin Dashboard (KPIs, charts, Needs-attention); Members (invite, bulk CSV, roles, activate/deactivate, member detail); Global Expenses (duplicate detection, audited corrections); Settlements and Payments review; Disputes workspace; Categories; Budgets; Audit Logs with diff view; Admin Settings.
**Effects delivered:** liquid admin hero, member-deactivate shatter, dispute-resolved ripple, budget-saved ripple, category-delete shatter.
**Needs from user:** nothing new.
**Exit gate:** admin-vs-member permission matrix verified by tests; every admin financial correction creates an audit entry; mobile admin views usable.

### PHASE 7: Notifications & Email
**Scope:** Edge Functions (`process-notification-queue`, `schedule-reminders`, `send-email`); Cron jobs; templates (light/dark friendly); queue, idempotency, retries, logs, dead-letter, bounce webhook; preferences, digests, quiet hours; admin schedule configuration; failed-delivery admin view.
**Needs from user:** items 10 to 11 (Resend API key set as a **Supabase secret**, sender address, optional domain verification) and `APP_URL`.
**Exit gate:** test emails delivered; reminders not sent for settled/disputed obligations; retry/duplicate prevention verified; if credentials are missing, the integration is clearly marked "not active" (no fake success).

### PHASE 8: Reports, Exports & Statements
**Scope:** server-side report generation (Edge Function/RPC); Excel (multi-sheet), CSV, PDF; user and admin report builders; monthly statement generation (Cron) + storage + history; optional statement email; **statement book viewer** and report preview.
**Effects delivered:** book-flip statements (two-page spread on desktop, swipe on mobile), export-ready ripple.
**Needs from user:** nothing new.
**Exit gate:** exports reconcile exactly with the ledger (spot-checked against manual calculations); full-dataset (not just visible page) verified; PDFs readable on print and mobile.

### PHASE 9: Advanced Features & Month-End
**Scope:** recurring expenses; dispute lifecycle polish; settlement-suggestion graph; expense groups/events; comments/mentions; CSV import; insight cards; activity timeline; **month-end wizard** (flip-book steps, carry-forward, controlled corrections, audited re-open); PWA (install, offline shell, offline drafts); full i18n structure (English now, Hindi-ready).
**Effects delivered:** month-end book flip + book-close seal, settlement graph ripple on suggestion applied (recorded only after confirmation).
**Needs from user:** nothing new.
**Exit gate:** closing a period preserves outstanding debts; corrections after close are visible as adjustments; PWA installable; offline draft syncs.

### PHASE 10: QA, Performance, Security & Deployment
**Scope:** Playwright E2E (invite → expense → payment → confirm → statement) at 375/768/1440, light + dark; axe accessibility pass; Lighthouse (Mobile ≥ 90 for Performance/Accessibility/Best Practices) with effects at Full and Lite; low-end device profile check; security review (RLS, secrets scan, `npm audit`, CSP); `vercel.json`; production deployment; complete documentation.
**Needs from user:** items 12 to 13 (Vercel connected to GitHub; production `APP_URL`; set env vars in Vercel; add the Vercel URL to Supabase Auth redirect URLs).
**Exit gate:** acceptance criteria (Section 9) all met; Final Report delivered.

---

## 8. EXECUTION RULES

1. Inspect the project directory first; initialize if empty; inspect before modifying if not.
2. One phase at a time; complete and test it; Phase Report; wait for approval.
3. No frontend-only prototype; no mock data standing in for database logic (seed data only for testing).
4. No dead buttons; no fake payment confirmations or fake "email sent" messages.
5. No hardcoded users, balances, categories, or calculations; no business logic duplicated in components.
6. Never bypass RLS; never expose secrets; never put secrets in chat.
7. Never silently modify financial records; preserve history and audit trails.
8. Always provide loading, success, validation, error, and empty states.
9. Effects obey Section 5.0 governance (levels, reduced-motion, fallbacks, performance). Effects are never allowed to hide data, delay actions, or break accessibility.
10. Dark mode must be verified for every screen built in every phase (not retrofitted later).
11. Mobile first; verify at 320/375/768/1440.
12. If an integration needs credentials that are missing, build it correctly, document setup, flag it clearly, and do not pretend it is active.
13. Prioritize financial correctness and security over visual effects; then deliver the polish too.
14. Do not remove a required feature because it is difficult.

---

## 9. FINAL ACCEPTANCE CRITERIA

**Functional:** admin invites/manages members; secure login; separate portals; custom splits (equal/exact/percentage/ratio/by-item); direct debts with acknowledgment; correct person-to-person obligations; partial and multi-obligation payments; receiver confirmation; accurate outstanding balances; no double-counting; settlement suggestions; disputes; recurring expenses; month-end close preserving balances; audit logs; configurable email reminders and in-app notifications; Excel/CSV/PDF exports and monthly statements from the authoritative ledger; private receipts and proofs.

**Experience:** consistent minimalist liquid-glass design in **light and dark** with AA contrast; all four signature effects (liquid glass, pond ripple, glass shatter, book flip) implemented where mapped in Section 5.5, with Full/Lite/Off levels and reduced-motion support; smooth hover/press states; skeletons and helpful empty states; excellent mobile UX (bottom tab bar, bottom sheets, swipe actions, pull-to-refresh, no overflow at 320px); installable PWA with offline drafts; command palette and shortcuts.

**Quality:** RLS verified by tests; invariant checks pass; unit, integration, and E2E tests pass on mobile/tablet/desktop in both themes; Lighthouse and accessibility targets met; documentation (README, setup, schema, ledger, security, design system, testing) complete.

---

## FINAL INSTRUCTION

Begin by reading this prompt fully, then run **Phase 0**: present the setup checklist, wait for the user's confirmation, and proceed phase by phase under the protocol in Section 0. After each phase, provide the Phase Report and stop.

At the very end, deliver: completed feature checklist, folder structure, schema and migrations, required environment variables, setup and deployment instructions, test results (including financial-parity and RLS tests), and any integrations still needing credentials.
