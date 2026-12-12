# Database Schema & Migrations

All schema migrations live in `backend/supabase/migrations/`:

1. `202612120001_enums_and_core_tables.sql` — Enums (`team_role`, `member_status`, `split_mode`, `expense_status`, `obligation_source`, `obligation_status`, `payment_method`, `payment_status`, `period_status`, `invitation_status`, `dispute_status`) and core tables: `profiles`, `teams`, `team_members`, `categories`, `expense_groups`, `expenses`, `expense_splits`, `obligations`, `payments`, `payment_allocations`, `settlement_periods`.
2. `202612120002_extended_tables.sql` — `notifications`, `notification_queue`, `notification_logs`, `notification_preferences`, `audit_logs`, `expense_comments`, `disputes`, `dispute_evidence`, `recurring_expenses`, `budgets`, `invitations`, `adjustments`, `statements`, `saved_filters`, `ledger_events`, `idempotency_keys`, `app_settings`, `upi_profiles`, and indexes.
3. `202612120003_rls_and_auth_triggers.sql` — `is_team_member()`, `is_team_admin()`, `handle_new_user()`, `prevent_last_admin_removal()`, `record_audit_log()`, `accept_invitation()`, and RLS policies on all 29 tables.
4. `202612120004_financial_core_rpcs.sql` — Atomic RPCs (`create_expense`, `edit_expense`, `create_direct_debt`, `respond_direct_debt`, `record_payment`, `confirm_payment`, `reject_payment`, `dispute_payment`, `adjust_obligation`), `v_member_balances` view, and `run_ledger_invariant_check()`.
5. `202612120005_storage_receipts_and_realtime.sql` — Private `receipts` bucket (10 MB, team/user path RLS) and Realtime publication.
6. `202612120006_notifications_cron_and_rpcs.sql` — `enqueue_nudge_notification()` (1/day rate limit) and `retry_dead_letter_notification()`.
7. `202612120007_reports_and_statements_rpc.sql` — `get_ledger_export_dataset()` and `generate_monthly_statements()`.
8. `202612120008_month_end_and_recurring_rpcs.sql` — `close_settlement_period()` and `reopen_settlement_period()`.
