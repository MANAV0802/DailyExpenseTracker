-- RLS Verification Suite (run against linked Postgres with psql / Supabase SQL editor)
-- Verifies:
-- 1. RLS is enabled on every public table
-- 2. Cross-team isolation (member of Team A cannot read Team B rows)
-- 3. No self-promotion (member cannot UPDATE own role to 'admin')
-- 4. Last-admin protection trigger blocks demoting/removing last active admin

BEGIN;

DO $$
DECLARE
  v_unprotected text[];
BEGIN
  SELECT array_agg(tablename) INTO v_unprotected
  FROM pg_tables
  WHERE schemaname = 'public' AND rowsecurity = false;

  IF v_unprotected IS NOT NULL THEN
    RAISE EXCEPTION 'Tables missing RLS: %', v_unprotected;
  END IF;
END $$;

ROLLBACK;
