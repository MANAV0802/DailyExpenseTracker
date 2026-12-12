-- Phase 2 Migration 1: Enums and Core Tables (integer paise everywhere)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
  CREATE TYPE public.team_role AS ENUM ('admin', 'member');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.member_status AS ENUM ('active', 'inactive');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.split_mode AS ENUM ('equal', 'exact', 'percentage', 'ratio', 'by_item');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.expense_status AS ENUM ('active', 'reversed', 'draft');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.obligation_source AS ENUM ('expense', 'direct_debt', 'adjustment');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.obligation_status AS ENUM (
    'pending_ack', 'open', 'partially_paid', 'settled', 'disputed', 'declined', 'reversed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('upi', 'cash', 'bank', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'pending_verification', 'confirmed', 'rejected', 'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.period_status AS ENUM ('open', 'closed', 'reopened');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.invitation_status AS ENUM ('pending', 'accepted', 'revoked', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.dispute_status AS ENUM ('open', 'under_review', 'resolved', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. profiles (mirrors auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 1),
  email text NOT NULL UNIQUE,
  avatar_url text,
  upi_id text,
  theme_mode text NOT NULL DEFAULT 'system' CHECK (theme_mode IN ('light', 'dark', 'system')),
  effects_level text NOT NULL DEFAULT 'full' CHECK (effects_level IN ('full', 'lite', 'off')),
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. teams
CREATE TABLE IF NOT EXISTS public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  slug text NOT NULL UNIQUE,
  currency text NOT NULL DEFAULT 'INR',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  rounding_policy text NOT NULL DEFAULT 'largest_remainder' CHECK (rounding_policy IN ('largest_remainder', 'payer_absorbs', 'first_participant')),
  approval_threshold_paise bigint NOT NULL DEFAULT 0 CHECK (approval_threshold_paise >= 0),
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. team_members
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.team_role NOT NULL DEFAULT 'member',
  status public.member_status NOT NULL DEFAULT 'active',
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);

-- 4. categories
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  icon text NOT NULL DEFAULT 'receipt',
  color text NOT NULL DEFAULT '#0F9D9A',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, name)
);

-- 5. expense_groups
CREATE TABLE IF NOT EXISTS public.expense_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 1),
  description text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. expenses
CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  group_id uuid REFERENCES public.expense_groups(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  paid_by uuid NOT NULL REFERENCES public.profiles(id),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL CHECK (char_length(trim(title)) >= 1),
  description text,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  split_mode public.split_mode NOT NULL DEFAULT 'equal',
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  receipt_path text,
  status public.expense_status NOT NULL DEFAULT 'active',
  reversed_from_id uuid REFERENCES public.expenses(id),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, created_by, idempotency_key)
);

-- 7. expense_splits
CREATE TABLE IF NOT EXISTS public.expense_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id uuid NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  share_paise bigint NOT NULL CHECK (share_paise >= 0),
  share_ratio numeric(12, 4),
  share_percent numeric(7, 4),
  item_label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (expense_id, user_id, item_label)
);

-- 8. obligations (person-to-person ledger)
CREATE TABLE IF NOT EXISTS public.obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  source_type public.obligation_source NOT NULL,
  source_id uuid NOT NULL,
  debtor_id uuid NOT NULL REFERENCES public.profiles(id),
  creditor_id uuid NOT NULL REFERENCES public.profiles(id),
  original_paise bigint NOT NULL CHECK (original_paise > 0),
  confirmed_paid_paise bigint NOT NULL DEFAULT 0 CHECK (confirmed_paid_paise >= 0 AND confirmed_paid_paise <= original_paise),
  status public.obligation_status NOT NULL DEFAULT 'open',
  due_date date,
  note text,
  acknowledged_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (debtor_id <> creditor_id)
);

-- 9. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  payer_id uuid NOT NULL REFERENCES public.profiles(id),
  payee_id uuid NOT NULL REFERENCES public.profiles(id),
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  method public.payment_method NOT NULL DEFAULT 'upi',
  reference_no text,
  proof_path text,
  note text,
  status public.payment_status NOT NULL DEFAULT 'pending_verification',
  idempotency_key text,
  verified_by uuid REFERENCES public.profiles(id),
  verified_at timestamptz,
  rejection_reason text,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (payer_id <> payee_id),
  UNIQUE (team_id, payer_id, idempotency_key)
);

-- 10. payment_allocations
CREATE TABLE IF NOT EXISTS public.payment_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  obligation_id uuid NOT NULL REFERENCES public.obligations(id) ON DELETE RESTRICT,
  allocated_paise bigint NOT NULL CHECK (allocated_paise > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (payment_id, obligation_id)
);

-- 11. settlement_periods
CREATE TABLE IF NOT EXISTS public.settlement_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  name text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  status public.period_status NOT NULL DEFAULT 'open',
  closed_by uuid REFERENCES public.profiles(id),
  closed_at timestamptz,
  reopened_by uuid REFERENCES public.profiles(id),
  reopened_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, period_start, period_end)
);
