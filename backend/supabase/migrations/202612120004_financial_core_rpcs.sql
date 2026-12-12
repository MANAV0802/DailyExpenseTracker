-- Phase 3 Migration 4: Authoritative Financial Core RPCs, Views & Invariant Checks

-- 1. Create Expense (with splits, obligations, idempotency, audit & ledger event)
CREATE OR REPLACE FUNCTION public.create_expense(
  p_team_id uuid,
  p_title text,
  p_amount_paise bigint,
  p_paid_by uuid,
  p_split_mode public.split_mode,
  p_splits jsonb, -- [{"user_id": uuid, "share_paise": bigint, "share_ratio": num?, "share_percent": num?, "item_label": text?}]
  p_category_id uuid DEFAULT NULL,
  p_group_id uuid DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_expense_date date DEFAULT CURRENT_DATE,
  p_receipt_path text DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_cached jsonb;
  v_expense_id uuid;
  v_sum_shares bigint := 0;
  v_item jsonb;
  v_participant_id uuid;
  v_share bigint;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.is_team_member(p_team_id) THEN
    RAISE EXCEPTION 'Unauthorized: active team membership required';
  END IF;

  IF p_amount_paise <= 0 THEN
    RAISE EXCEPTION 'Expense amount must be positive';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT response_json INTO v_cached
    FROM public.idempotency_keys
    WHERE team_id = p_team_id AND user_id = v_uid AND scope = 'create_expense' AND key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_cached;
    END IF;
  END IF;

  -- Validate sum of splits equals p_amount_paise
  SELECT COALESCE(SUM((elem->>'share_paise')::bigint), 0) INTO v_sum_shares
  FROM jsonb_array_elements(p_splits) AS elem;

  IF v_sum_shares <> p_amount_paise THEN
    RAISE EXCEPTION 'Sum of split shares (%) does not equal expense amount (%)', v_sum_shares, p_amount_paise;
  END IF;

  INSERT INTO public.expenses (
    team_id, group_id, category_id, paid_by, created_by,
    title, description, amount_paise, split_mode, expense_date,
    receipt_path, status, idempotency_key
  ) VALUES (
    p_team_id, p_group_id, p_category_id, p_paid_by, v_uid,
    trim(p_title), p_description, p_amount_paise, p_split_mode, COALESCE(p_expense_date, CURRENT_DATE),
    p_receipt_path, 'active', p_idempotency_key
  )
  RETURNING id INTO v_expense_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_splits)
  LOOP
    v_participant_id := (v_item->>'user_id')::uuid;
    v_share := (v_item->>'share_paise')::bigint;

    IF v_share < 0 THEN
      RAISE EXCEPTION 'Split share cannot be negative';
    END IF;

    INSERT INTO public.expense_splits (
      expense_id, team_id, user_id, share_paise, share_ratio, share_percent, item_label
    ) VALUES (
      v_expense_id,
      p_team_id,
      v_participant_id,
      v_share,
      NULLIF(v_item->>'share_ratio', '')::numeric,
      NULLIF(v_item->>'share_percent', '')::numeric,
      NULLIF(v_item->>'item_label', '')
    );

    IF v_participant_id <> p_paid_by AND v_share > 0 THEN
      INSERT INTO public.obligations (
        team_id, source_type, source_id, debtor_id, creditor_id,
        original_paise, confirmed_paid_paise, status, note
      ) VALUES (
        p_team_id, 'expense', v_expense_id, v_participant_id, p_paid_by,
        v_share, 0, 'open', trim(p_title)
      );
    END IF;
  END LOOP;

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise, payload)
  VALUES (p_team_id, 'expense_created', v_uid, 'expense', v_expense_id, p_amount_paise, jsonb_build_object('title', trim(p_title), 'paid_by', p_paid_by));

  INSERT INTO public.audit_logs (team_id, actor_id, action, entity_type, entity_id, after_data)
  VALUES (p_team_id, v_uid, 'INSERT', 'expenses', v_expense_id, jsonb_build_object('amount_paise', p_amount_paise, 'paid_by', p_paid_by, 'splits', p_splits));

  v_result := jsonb_build_object('expense_id', v_expense_id, 'status', 'active');

  IF p_idempotency_key IS NOT NULL THEN
    INSERT INTO public.idempotency_keys (key, team_id, user_id, scope, response_json)
    VALUES (p_idempotency_key, p_team_id, v_uid, 'create_expense', v_result);
  END IF;

  RETURN v_result;
END;
$$;

-- 2. Edit Expense (Reversal + Regenerate, preserving history)
CREATE OR REPLACE FUNCTION public.edit_expense(
  p_expense_id uuid,
  p_version integer,
  p_title text,
  p_amount_paise bigint,
  p_paid_by uuid,
  p_split_mode public.split_mode,
  p_splits jsonb,
  p_category_id uuid DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_expense_date date DEFAULT CURRENT_DATE
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_old public.expenses%ROWTYPE;
  v_has_payments boolean;
  v_new_result jsonb;
  v_new_id uuid;
BEGIN
  SELECT * INTO v_old FROM public.expenses WHERE id = p_expense_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Expense not found';
  END IF;

  IF v_uid IS NULL OR (v_old.created_by <> v_uid AND NOT public.is_team_admin(v_old.team_id)) THEN
    RAISE EXCEPTION 'Unauthorized to edit this expense';
  END IF;

  IF v_old.status <> 'active' THEN
    RAISE EXCEPTION 'Only active expenses can be edited';
  END IF;

  IF v_old.version <> p_version THEN
    RAISE EXCEPTION 'Conflict: expense was modified by someone else';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.obligations o
    WHERE o.source_type = 'expense' AND o.source_id = p_expense_id
      AND (o.confirmed_paid_paise > 0 OR EXISTS (
        SELECT 1 FROM public.payment_allocations pa
        JOIN public.payments p ON p.id = pa.payment_id
        WHERE pa.obligation_id = o.id AND p.status = 'pending_verification'
      ))
  ) INTO v_has_payments;

  IF v_has_payments THEN
    RAISE EXCEPTION 'Cannot reverse expense with existing payments; use admin adjustment instead';
  END IF;

  UPDATE public.expenses
  SET status = 'reversed', version = version + 1, updated_at = now()
  WHERE id = p_expense_id;

  UPDATE public.obligations
  SET status = 'reversed', version = version + 1, updated_at = now()
  WHERE source_type = 'expense' AND source_id = p_expense_id;

  v_new_result := public.create_expense(
    v_old.team_id, p_title, p_amount_paise, p_paid_by, p_split_mode, p_splits,
    p_category_id, v_old.group_id, p_description, p_expense_date, v_old.receipt_path, NULL
  );

  v_new_id := (v_new_result->>'expense_id')::uuid;
  UPDATE public.expenses SET reversed_from_id = p_expense_id WHERE id = v_new_id;

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise, payload)
  VALUES (v_old.team_id, 'expense_reversed', v_uid, 'expense', p_expense_id, v_old.amount_paise, jsonb_build_object('replaced_by', v_new_id));

  RETURN jsonb_build_object('reversed_expense_id', p_expense_id, 'new_expense_id', v_new_id);
END;
$$;

-- 3. Create Direct Debt (requires counterparty acknowledgment)
CREATE OR REPLACE FUNCTION public.create_direct_debt(
  p_team_id uuid,
  p_debtor_id uuid,
  p_creditor_id uuid,
  p_amount_paise bigint,
  p_note text DEFAULT NULL,
  p_due_date date DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_cached jsonb;
  v_ob_id uuid;
  v_counterparty uuid;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.is_team_member(p_team_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_debtor_id = p_creditor_id THEN
    RAISE EXCEPTION 'Debtor and creditor must be different members';
  END IF;

  IF v_uid <> p_debtor_id AND v_uid <> p_creditor_id AND NOT public.is_team_admin(p_team_id) THEN
    RAISE EXCEPTION 'Caller must be debtor, creditor, or admin';
  END IF;

  IF p_amount_paise <= 0 THEN
    RAISE EXCEPTION 'Direct debt amount must be positive';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT response_json INTO v_cached
    FROM public.idempotency_keys
    WHERE team_id = p_team_id AND user_id = v_uid AND scope = 'create_direct_debt' AND key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_cached;
    END IF;
  END IF;

  v_ob_id := gen_random_uuid();
  INSERT INTO public.obligations (
    id, team_id, source_type, source_id, debtor_id, creditor_id,
    original_paise, confirmed_paid_paise, status, due_date, note
  ) VALUES (
    v_ob_id, p_team_id, 'direct_debt', v_ob_id, p_debtor_id, p_creditor_id,
    p_amount_paise, 0, 'pending_ack', p_due_date, p_note
  );

  v_counterparty := CASE WHEN v_uid = p_debtor_id THEN p_creditor_id ELSE p_debtor_id END;
  INSERT INTO public.notifications (team_id, user_id, type, title, body, metadata)
  VALUES (
    p_team_id, v_counterparty, 'direct_debt_ack',
    'Direct debt acknowledgment requested',
    COALESCE(p_note, 'Please review and acknowledge this direct debt.'),
    jsonb_build_object('obligation_id', v_ob_id, 'amount_paise', p_amount_paise)
  );

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (p_team_id, 'direct_debt_created', v_uid, 'obligation', v_ob_id, p_amount_paise);

  v_result := jsonb_build_object('obligation_id', v_ob_id, 'status', 'pending_ack');

  IF p_idempotency_key IS NOT NULL THEN
    INSERT INTO public.idempotency_keys (key, team_id, user_id, scope, response_json)
    VALUES (p_idempotency_key, p_team_id, v_uid, 'create_direct_debt', v_result);
  END IF;

  RETURN v_result;
END;
$$;

-- 4. Respond to Direct Debt (Accept or Decline)
CREATE OR REPLACE FUNCTION public.respond_direct_debt(
  p_obligation_id uuid,
  p_accept boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ob public.obligations%ROWTYPE;
  v_next_status public.obligation_status;
BEGIN
  SELECT * INTO v_ob FROM public.obligations WHERE id = p_obligation_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Obligation not found';
  END IF;

  IF v_uid IS NULL OR (v_uid <> v_ob.debtor_id AND v_uid <> v_ob.creditor_id AND NOT public.is_team_admin(v_ob.team_id)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_ob.source_type <> 'direct_debt' OR v_ob.status <> 'pending_ack' THEN
    RAISE EXCEPTION 'Only pending direct debts can be acknowledged or declined';
  END IF;

  v_next_status := CASE WHEN p_accept THEN 'open' ELSE 'declined' END;

  UPDATE public.obligations
  SET status = v_next_status,
      acknowledged_at = CASE WHEN p_accept THEN now() ELSE NULL END,
      version = version + 1,
      updated_at = now()
  WHERE id = p_obligation_id;

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (
    v_ob.team_id,
    CASE WHEN p_accept THEN 'direct_debt_accepted' ELSE 'direct_debt_declined' END,
    v_uid, 'obligation', p_obligation_id, v_ob.original_paise
  );

  RETURN jsonb_build_object('obligation_id', p_obligation_id, 'status', v_next_status);
END;
$$;

-- 5. Record Payment (with explicit or oldest-first allocations + row locking)
CREATE OR REPLACE FUNCTION public.record_payment(
  p_team_id uuid,
  p_payer_id uuid,
  p_payee_id uuid,
  p_amount_paise bigint,
  p_method public.payment_method DEFAULT 'upi',
  p_reference_no text DEFAULT NULL,
  p_proof_path text DEFAULT NULL,
  p_note text DEFAULT NULL,
  p_allocations jsonb DEFAULT NULL, -- [{"obligation_id": uuid, "allocated_paise": bigint}]
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_cached jsonb;
  v_payment_id uuid;
  v_item jsonb;
  v_ob public.obligations%ROWTYPE;
  v_alloc_paise bigint;
  v_total_alloc bigint := 0;
  v_remaining_payment bigint := p_amount_paise;
  v_rem_ob bigint;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.is_team_member(p_team_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_uid <> p_payer_id AND NOT public.is_team_admin(p_team_id) THEN
    RAISE EXCEPTION 'Only payer or admin can record this payment';
  END IF;

  IF p_payer_id = p_payee_id OR p_amount_paise <= 0 THEN
    RAISE EXCEPTION 'Invalid payer/payee or non-positive amount';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT response_json INTO v_cached
    FROM public.idempotency_keys
    WHERE team_id = p_team_id AND user_id = v_uid AND scope = 'record_payment' AND key = p_idempotency_key;
    IF FOUND THEN
      RETURN v_cached;
    END IF;
  END IF;

  INSERT INTO public.payments (
    team_id, payer_id, payee_id, amount_paise, method, reference_no, proof_path, note, status, idempotency_key
  ) VALUES (
    p_team_id, p_payer_id, p_payee_id, p_amount_paise, p_method, p_reference_no, p_proof_path, p_note, 'pending_verification', p_idempotency_key
  )
  RETURNING id INTO v_payment_id;

  IF p_allocations IS NOT NULL AND jsonb_array_length(p_allocations) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_allocations)
    LOOP
      v_alloc_paise := (v_item->>'allocated_paise')::bigint;
      IF v_alloc_paise <= 0 THEN
        RAISE EXCEPTION 'Allocated amount must be positive';
      END IF;

      SELECT * INTO v_ob
      FROM public.obligations
      WHERE id = (v_item->>'obligation_id')::uuid
      FOR UPDATE;

      IF NOT FOUND OR v_ob.team_id <> p_team_id OR v_ob.debtor_id <> p_payer_id OR v_ob.creditor_id <> p_payee_id THEN
        RAISE EXCEPTION 'Invalid obligation for this payment';
      END IF;

      IF v_ob.status NOT IN ('open', 'partially_paid') THEN
        RAISE EXCEPTION 'Obligation % is not open for allocation (status: %)', v_ob.id, v_ob.status;
      END IF;

      v_rem_ob := v_ob.original_paise - v_ob.confirmed_paid_paise;
      IF v_alloc_paise > v_rem_ob THEN
        RAISE EXCEPTION 'Allocation (%) exceeds remaining obligation (%)', v_alloc_paise, v_rem_ob;
      END IF;

      v_total_alloc := v_total_alloc + v_alloc_paise;
      IF v_total_alloc > p_amount_paise THEN
        RAISE EXCEPTION 'Total allocations (%) exceed payment amount (%)', v_total_alloc, p_amount_paise;
      END IF;

      INSERT INTO public.payment_allocations (team_id, payment_id, obligation_id, allocated_paise)
      VALUES (p_team_id, v_payment_id, v_ob.id, v_alloc_paise);
    END LOOP;
  ELSE
    -- Oldest-first auto-allocation
    FOR v_ob IN
      SELECT * FROM public.obligations
      WHERE team_id = p_team_id AND debtor_id = p_payer_id AND creditor_id = p_payee_id
        AND status IN ('open', 'partially_paid')
      ORDER BY created_at ASC, id ASC
      FOR UPDATE
    LOOP
      EXIT WHEN v_remaining_payment <= 0;
      v_rem_ob := v_ob.original_paise - v_ob.confirmed_paid_paise;
      v_alloc_paise := LEAST(v_remaining_payment, v_rem_ob);
      IF v_alloc_paise > 0 THEN
        INSERT INTO public.payment_allocations (team_id, payment_id, obligation_id, allocated_paise)
        VALUES (p_team_id, v_payment_id, v_ob.id, v_alloc_paise);
        v_remaining_payment := v_remaining_payment - v_alloc_paise;
      END IF;
    END LOOP;
  END IF;

  INSERT INTO public.notifications (team_id, user_id, type, title, body, metadata)
  VALUES (
    p_team_id, p_payee_id, 'payment_pending',
    'Payment awaiting your confirmation',
    COALESCE(p_note, 'A team member recorded a payment to you.'),
    jsonb_build_object('payment_id', v_payment_id, 'amount_paise', p_amount_paise)
  );

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (p_team_id, 'payment_recorded', v_uid, 'payment', v_payment_id, p_amount_paise);

  v_result := jsonb_build_object('payment_id', v_payment_id, 'status', 'pending_verification');

  IF p_idempotency_key IS NOT NULL THEN
    INSERT INTO public.idempotency_keys (key, team_id, user_id, scope, response_json)
    VALUES (p_idempotency_key, p_team_id, v_uid, 'record_payment', v_result);
  END IF;

  RETURN v_result;
END;
$$;

-- 6. Confirm Payment (applies allocations to obligations atomically)
CREATE OR REPLACE FUNCTION public.confirm_payment(
  p_payment_id uuid,
  p_version integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pay public.payments%ROWTYPE;
  v_alloc RECORD;
  v_ob public.obligations%ROWTYPE;
  v_new_paid bigint;
  v_new_status public.obligation_status;
BEGIN
  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF v_uid IS NULL OR (v_uid <> v_pay.payee_id AND NOT public.is_team_admin(v_pay.team_id)) THEN
    RAISE EXCEPTION 'Only receiver or admin can confirm this payment';
  END IF;

  IF v_pay.status <> 'pending_verification' THEN
    RAISE EXCEPTION 'Payment is not pending verification (status: %)', v_pay.status;
  END IF;

  IF p_version IS NOT NULL AND v_pay.version <> p_version THEN
    RAISE EXCEPTION 'Conflict: payment version mismatch';
  END IF;

  -- Lock obligations in deterministic UUID order
  FOR v_alloc IN
    SELECT pa.obligation_id, pa.allocated_paise
    FROM public.payment_allocations pa
    WHERE pa.payment_id = p_payment_id
    ORDER BY pa.obligation_id ASC
  LOOP
    SELECT * INTO v_ob FROM public.obligations WHERE id = v_alloc.obligation_id FOR UPDATE;

    v_new_paid := v_ob.confirmed_paid_paise + v_alloc.allocated_paise;
    IF v_new_paid > v_ob.original_paise THEN
      RAISE EXCEPTION 'Confirmed allocation exceeds obligation % remaining balance', v_ob.id;
    END IF;

    v_new_status := CASE
      WHEN v_new_paid >= v_ob.original_paise THEN 'settled'::public.obligation_status
      ELSE 'partially_paid'::public.obligation_status
    END;

    UPDATE public.obligations
    SET confirmed_paid_paise = v_new_paid,
        status = v_new_status,
        version = version + 1,
        updated_at = now()
    WHERE id = v_ob.id;
  END LOOP;

  UPDATE public.payments
  SET status = 'confirmed',
      verified_by = v_uid,
      verified_at = now(),
      version = version + 1,
      updated_at = now()
  WHERE id = p_payment_id;

  INSERT INTO public.notifications (team_id, user_id, type, title, body, metadata)
  VALUES (
    v_pay.team_id, v_pay.payer_id, 'payment_confirmed',
    'Payment confirmed',
    'Your payment has been confirmed by the receiver.',
    jsonb_build_object('payment_id', p_payment_id, 'amount_paise', v_pay.amount_paise)
  );

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (v_pay.team_id, 'payment_confirmed', v_uid, 'payment', p_payment_id, v_pay.amount_paise);

  INSERT INTO public.audit_logs (team_id, actor_id, action, entity_type, entity_id, after_data)
  VALUES (v_pay.team_id, v_uid, 'CONFIRM', 'payments', p_payment_id, jsonb_build_object('status', 'confirmed'));

  RETURN jsonb_build_object('payment_id', p_payment_id, 'status', 'confirmed');
END;
$$;

-- 7. Reject Payment (does NOT reduce confirmed_paid_paise)
CREATE OR REPLACE FUNCTION public.reject_payment(
  p_payment_id uuid,
  p_reason text DEFAULT NULL,
  p_version integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pay public.payments%ROWTYPE;
BEGIN
  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF v_uid IS NULL OR (v_uid <> v_pay.payee_id AND NOT public.is_team_admin(v_pay.team_id)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_pay.status <> 'pending_verification' THEN
    RAISE EXCEPTION 'Only pending payments can be rejected';
  END IF;

  IF p_version IS NOT NULL AND v_pay.version <> p_version THEN
    RAISE EXCEPTION 'Conflict: payment version mismatch';
  END IF;

  UPDATE public.payments
  SET status = 'rejected',
      rejection_reason = p_reason,
      verified_by = v_uid,
      verified_at = now(),
      version = version + 1,
      updated_at = now()
  WHERE id = p_payment_id;

  INSERT INTO public.notifications (team_id, user_id, type, title, body, metadata)
  VALUES (
    v_pay.team_id, v_pay.payer_id, 'payment_rejected',
    'Payment rejected',
    COALESCE(p_reason, 'The receiver rejected this payment record.'),
    jsonb_build_object('payment_id', p_payment_id)
  );

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (v_pay.team_id, 'payment_rejected', v_uid, 'payment', p_payment_id, v_pay.amount_paise);

  RETURN jsonb_build_object('payment_id', p_payment_id, 'status', 'rejected');
END;
$$;

-- 8. Dispute Payment
CREATE OR REPLACE FUNCTION public.dispute_payment(
  p_payment_id uuid,
  p_reason text,
  p_version integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pay public.payments%ROWTYPE;
  v_dispute_id uuid;
BEGIN
  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF v_uid IS NULL OR (v_uid <> v_pay.payee_id AND v_uid <> v_pay.payer_id AND NOT public.is_team_admin(v_pay.team_id)) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_version IS NOT NULL AND v_pay.version <> p_version THEN
    RAISE EXCEPTION 'Conflict: payment version mismatch';
  END IF;

  UPDATE public.payments
  SET status = 'disputed',
      version = version + 1,
      updated_at = now()
  WHERE id = p_payment_id;

  INSERT INTO public.disputes (team_id, payment_id, raised_by, reason, status)
  VALUES (v_pay.team_id, p_payment_id, v_uid, trim(p_reason), 'open')
  RETURNING id INTO v_dispute_id;

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (v_pay.team_id, 'payment_disputed', v_uid, 'payment', p_payment_id, v_pay.amount_paise);

  RETURN jsonb_build_object('payment_id', p_payment_id, 'dispute_id', v_dispute_id, 'status', 'disputed');
END;
$$;

-- 9. Admin Obligation Adjustment
CREATE OR REPLACE FUNCTION public.adjust_obligation(
  p_obligation_id uuid,
  p_delta_paise bigint,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ob public.obligations%ROWTYPE;
  v_new_orig bigint;
  v_adj_id uuid;
BEGIN
  SELECT * INTO v_ob FROM public.obligations WHERE id = p_obligation_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Obligation not found';
  END IF;

  IF v_uid IS NULL OR NOT public.is_team_admin(v_ob.team_id) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  v_new_orig := v_ob.original_paise + p_delta_paise;
  IF v_new_orig <= 0 OR v_new_orig < v_ob.confirmed_paid_paise THEN
    RAISE EXCEPTION 'Invalid adjustment: resulting original (%) cannot be <= 0 or < confirmed paid (%)', v_new_orig, v_ob.confirmed_paid_paise;
  END IF;

  INSERT INTO public.adjustments (team_id, obligation_id, created_by, amount_delta_paise, reason)
  VALUES (v_ob.team_id, p_obligation_id, v_uid, p_delta_paise, trim(p_reason))
  RETURNING id INTO v_adj_id;

  UPDATE public.obligations
  SET original_paise = v_new_orig,
      status = CASE
        WHEN v_ob.confirmed_paid_paise >= v_new_orig THEN 'settled'::public.obligation_status
        WHEN v_ob.confirmed_paid_paise > 0 THEN 'partially_paid'::public.obligation_status
        ELSE 'open'::public.obligation_status
      END,
      version = version + 1,
      updated_at = now()
  WHERE id = p_obligation_id;

  INSERT INTO public.audit_logs (team_id, actor_id, action, entity_type, entity_id, before_data, after_data)
  VALUES (v_ob.team_id, v_uid, 'ADJUST', 'obligations', p_obligation_id, jsonb_build_object('original_paise', v_ob.original_paise), jsonb_build_object('original_paise', v_new_orig, 'reason', trim(p_reason)));

  RETURN jsonb_build_object('adjustment_id', v_adj_id, 'new_original_paise', v_new_orig);
END;
$$;

-- 10. Authoritative Member Balances View
CREATE OR REPLACE VIEW public.v_member_balances AS
SELECT
  tm.team_id,
  tm.user_id,
  p.full_name,
  p.email,
  COALESCE((
    SELECT SUM(e.amount_paise) FROM public.expenses e
    WHERE e.team_id = tm.team_id AND e.paid_by = tm.user_id AND e.status = 'active'
  ), 0)::bigint AS total_paid_paise,
  COALESCE((
    SELECT SUM(es.share_paise) FROM public.expense_splits es
    JOIN public.expenses e ON e.id = es.expense_id
    WHERE es.team_id = tm.team_id AND es.user_id = tm.user_id AND e.status = 'active'
  ), 0)::bigint AS total_share_paise,
  COALESCE((
    SELECT SUM(pay.amount_paise) FROM public.payments pay
    WHERE pay.team_id = tm.team_id AND pay.payer_id = tm.user_id AND pay.status = 'confirmed'
  ), 0)::bigint AS confirmed_sent_paise,
  COALESCE((
    SELECT SUM(pay.amount_paise) FROM public.payments pay
    WHERE pay.team_id = tm.team_id AND pay.payee_id = tm.user_id AND pay.status = 'confirmed'
  ), 0)::bigint AS confirmed_received_paise,
  COALESCE((
    SELECT SUM(o.original_paise - o.confirmed_paid_paise) FROM public.obligations o
    WHERE o.team_id = tm.team_id AND o.debtor_id = tm.user_id
      AND o.status IN ('open', 'partially_paid', 'disputed')
  ), 0)::bigint AS payable_paise,
  COALESCE((
    SELECT SUM(o.original_paise - o.confirmed_paid_paise) FROM public.obligations o
    WHERE o.team_id = tm.team_id AND o.creditor_id = tm.user_id
      AND o.status IN ('open', 'partially_paid', 'disputed')
  ), 0)::bigint AS receivable_paise,
  (
    COALESCE((
      SELECT SUM(o.original_paise - o.confirmed_paid_paise) FROM public.obligations o
      WHERE o.team_id = tm.team_id AND o.creditor_id = tm.user_id
        AND o.status IN ('open', 'partially_paid', 'disputed')
    ), 0)
    -
    COALESCE((
      SELECT SUM(o.original_paise - o.confirmed_paid_paise) FROM public.obligations o
      WHERE o.team_id = tm.team_id AND o.debtor_id = tm.user_id
        AND o.status IN ('open', 'partially_paid', 'disputed')
    ), 0)
  )::bigint AS net_balance_paise
FROM public.team_members tm
JOIN public.profiles p ON p.id = tm.user_id
WHERE tm.status = 'active';

-- 11. Ledger Invariant Check (for nightly Cron & tests)
CREATE OR REPLACE FUNCTION public.run_ledger_invariant_check(p_team_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bad_expenses integer;
  v_bad_obligations integer;
  v_net_sum bigint;
  v_ok boolean;
  v_admin record;
BEGIN
  SELECT count(*) INTO v_bad_expenses
  FROM public.expenses e
  WHERE e.team_id = p_team_id AND e.status = 'active'
    AND e.amount_paise <> COALESCE((
      SELECT SUM(es.share_paise) FROM public.expense_splits es WHERE es.expense_id = e.id
    ), 0);

  SELECT count(*) INTO v_bad_obligations
  FROM public.obligations o
  WHERE o.team_id = p_team_id
    AND o.confirmed_paid_paise <> COALESCE((
      SELECT SUM(pa.allocated_paise)
      FROM public.payment_allocations pa
      JOIN public.payments p ON p.id = pa.payment_id
      WHERE pa.obligation_id = o.id AND p.status = 'confirmed'
    ), 0);

  SELECT COALESCE(SUM(net_balance_paise), 0) INTO v_net_sum
  FROM public.v_member_balances
  WHERE team_id = p_team_id;

  v_ok := (v_bad_expenses = 0 AND v_bad_obligations = 0 AND v_net_sum = 0);

  IF NOT v_ok THEN
    FOR v_admin IN
      SELECT user_id FROM public.team_members
      WHERE team_id = p_team_id AND role = 'admin' AND status = 'active'
    LOOP
      INSERT INTO public.notifications (team_id, user_id, type, title, body, metadata)
      VALUES (
        p_team_id, v_admin.user_id, 'ledger_invariant_alert',
        'Ledger invariant violation detected',
        'Nightly ledger check found an inconsistency.',
        jsonb_build_object('bad_expenses', v_bad_expenses, 'bad_obligations', v_bad_obligations, 'net_sum', v_net_sum)
      );
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'ok', v_ok,
    'bad_expenses', v_bad_expenses,
    'bad_obligations', v_bad_obligations,
    'net_sum', v_net_sum
  );
END;
$$;
