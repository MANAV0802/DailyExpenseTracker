-- Phase 3 SQL Verification: Financial Core Invariant & RPC Smoke Checks
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'create_expense') THEN
    RAISE EXCEPTION 'Missing create_expense RPC';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'confirm_payment') THEN
    RAISE EXCEPTION 'Missing confirm_payment RPC';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'run_ledger_invariant_check') THEN
    RAISE EXCEPTION 'Missing run_ledger_invariant_check RPC';
  END IF;
END $$;

ROLLBACK;
