# Financial Ledger Specification

## Core Rules
- **Integer Paise:** All monetary amounts are stored as `bigint` paise in PostgreSQL and integer `number` paise in TypeScript (`frontend/src/lib/money/`).
- **Rounding Policy:** `largest_remainder` (default), `payer_absorbs`, or `first_participant` ensures `SUM(share_paise) === amount_paise` deterministically.
- **Confirmed Outstanding:** `Outstanding = original_paise - confirmed_paid_paise`. Pending, rejected, or disputed payments never reduce confirmed outstanding.
- **Direct Debts:** Require counterparty acknowledgment (`respond_direct_debt`) before counting toward balances.
- **Reversal & Audit:** Expenses are never silently overwritten; edits reverse the old record and create a linked replacement.
- **Concurrency & Idempotency:** Multi-row allocations lock obligations `FOR UPDATE` in deterministic UUID order and honor `idempotency_keys`.
- **Invariant Check:** `run_ledger_invariant_check(team_id)` verifies split sums, confirmed allocation sums, and zero-sum team net balances.
