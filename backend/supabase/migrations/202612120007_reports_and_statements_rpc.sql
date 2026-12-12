-- Phase 8 Migration 7: Authoritative Server-Side Ledger Export & Monthly Statements RPCs

CREATE OR REPLACE FUNCTION public.get_ledger_export_dataset(
  p_team_id uuid,
  p_user_id uuid DEFAULT NULL,
  p_start_date date DEFAULT NULL,
  p_end_date date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean;
  v_target_user uuid;
  v_start date := COALESCE(p_start_date, date '2000-01-01');
  v_end date := COALESCE(p_end_date, current_date);
  v_expenses jsonb;
  v_obligations jsonb;
  v_payments jsonb;
  v_summary jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.is_team_member(p_team_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  v_is_admin := public.is_team_admin(p_team_id);

  -- Non-admins can only export their own authorized dataset
  IF NOT v_is_admin THEN
    v_target_user := v_uid;
  ELSE
    v_target_user := p_user_id; -- NULL means full team dataset for admins
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', e.id,
    'title', e.title,
    'amount_paise', e.amount_paise,
    'paid_by', e.paid_by,
    'split_mode', e.split_mode,
    'expense_date', e.expense_date,
    'status', e.status
  ) ORDER BY e.expense_date DESC), '[]'::jsonb)
  INTO v_expenses
  FROM public.expenses e
  WHERE e.team_id = p_team_id
    AND e.status = 'active'
    AND e.expense_date BETWEEN v_start AND v_end
    AND (
      v_target_user IS NULL
      OR e.paid_by = v_target_user
      OR EXISTS (SELECT 1 FROM public.expense_splits es WHERE es.expense_id = e.id AND es.user_id = v_target_user)
    );

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'source_type', o.source_type,
    'debtor_id', o.debtor_id,
    'creditor_id', o.creditor_id,
    'original_paise', o.original_paise,
    'confirmed_paid_paise', o.confirmed_paid_paise,
    'outstanding_paise', (o.original_paise - o.confirmed_paid_paise),
    'status', o.status,
    'note', o.note,
    'created_at', o.created_at
  ) ORDER BY o.created_at DESC), '[]'::jsonb)
  INTO v_obligations
  FROM public.obligations o
  WHERE o.team_id = p_team_id
    AND o.status NOT IN ('declined', 'reversed', 'pending_ack')
    AND o.created_at::date BETWEEN v_start AND v_end
    AND (v_target_user IS NULL OR o.debtor_id = v_target_user OR o.creditor_id = v_target_user);

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'payer_id', p.payer_id,
    'payee_id', p.payee_id,
    'amount_paise', p.amount_paise,
    'method', p.method,
    'reference_no', p.reference_no,
    'status', p.status,
    'created_at', p.created_at
  ) ORDER BY p.created_at DESC), '[]'::jsonb)
  INTO v_payments
  FROM public.payments p
  WHERE p.team_id = p_team_id
    AND p.created_at::date BETWEEN v_start AND v_end
    AND (v_target_user IS NULL OR p.payer_id = v_target_user OR p.payee_id = v_target_user);

  SELECT jsonb_build_object(
    'total_paid_paise', COALESCE((SELECT SUM(total_paid_paise) FROM public.v_member_balances WHERE team_id = p_team_id AND (v_target_user IS NULL OR user_id = v_target_user)), 0),
    'total_share_paise', COALESCE((SELECT SUM(total_share_paise) FROM public.v_member_balances WHERE team_id = p_team_id AND (v_target_user IS NULL OR user_id = v_target_user)), 0),
    'payable_paise', COALESCE((SELECT SUM(payable_paise) FROM public.v_member_balances WHERE team_id = p_team_id AND (v_target_user IS NULL OR user_id = v_target_user)), 0),
    'receivable_paise', COALESCE((SELECT SUM(receivable_paise) FROM public.v_member_balances WHERE team_id = p_team_id AND (v_target_user IS NULL OR user_id = v_target_user)), 0),
    'net_balance_paise', COALESCE((SELECT SUM(net_balance_paise) FROM public.v_member_balances WHERE team_id = p_team_id AND (v_target_user IS NULL OR user_id = v_target_user)), 0)
  ) INTO v_summary;

  RETURN jsonb_build_object(
    'start_date', v_start,
    'end_date', v_end,
    'summary', v_summary,
    'expenses', v_expenses,
    'obligations', v_obligations,
    'payments', v_payments
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_monthly_statements(
  p_team_id uuid,
  p_period_month date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month_start date := date_trunc('month', p_period_month)::date;
  v_month_end date := (date_trunc('month', p_period_month) + interval '1 month - 1 day')::date;
  v_member RECORD;
  v_dataset jsonb;
  v_count integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_team_admin(p_team_id) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  FOR v_member IN
    SELECT user_id FROM public.team_members WHERE team_id = p_team_id AND status = 'active'
  LOOP
    v_dataset := public.get_ledger_export_dataset(p_team_id, v_member.user_id, v_month_start, v_month_end);
    INSERT INTO public.statements (team_id, user_id, period_month, summary_json)
    VALUES (p_team_id, v_member.user_id, v_month_start, v_dataset)
    ON CONFLICT (team_id, user_id, period_month) DO UPDATE
    SET summary_json = EXCLUDED.summary_json,
        generated_at = now();
    v_count := v_count + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'generated_count', v_count, 'period_month', v_month_start);
END;
$$;
