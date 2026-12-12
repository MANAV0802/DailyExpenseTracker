-- Phase 9 Migration 8: Month-End Close & Audited Reopen RPCs

CREATE OR REPLACE FUNCTION public.close_settlement_period(
  p_team_id uuid,
  p_name text,
  p_period_start date,
  p_period_end date,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_period_id uuid;
  v_outstanding bigint;
BEGIN
  IF v_uid IS NULL OR NOT public.is_team_admin(p_team_id) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  IF p_period_end < p_period_start THEN
    RAISE EXCEPTION 'Period end must be on or after period start';
  END IF;

  INSERT INTO public.settlement_periods (
    team_id, name, period_start, period_end, status, closed_by, closed_at, notes
  ) VALUES (
    p_team_id, trim(p_name), p_period_start, p_period_end, 'closed', v_uid, now(), p_notes
  )
  ON CONFLICT (team_id, period_start, period_end) DO UPDATE
  SET status = 'closed',
      closed_by = v_uid,
      closed_at = now(),
      notes = COALESCE(EXCLUDED.notes, public.settlement_periods.notes)
  RETURNING id INTO v_period_id;

  -- Preserve all outstanding balances (carry-forward) and log snapshot total
  SELECT COALESCE(SUM(original_paise - confirmed_paid_paise), 0) INTO v_outstanding
  FROM public.obligations
  WHERE team_id = p_team_id AND status IN ('open', 'partially_paid', 'disputed');

  INSERT INTO public.audit_logs (team_id, actor_id, action, entity_type, entity_id, after_data)
  VALUES (
    p_team_id, v_uid, 'CLOSE_PERIOD', 'settlement_periods', v_period_id,
    jsonb_build_object('name', trim(p_name), 'carry_forward_paise', v_outstanding)
  );

  INSERT INTO public.ledger_events (team_id, event_type, actor_id, entity_type, entity_id, amount_paise)
  VALUES (p_team_id, 'period_closed', v_uid, 'settlement_period', v_period_id, v_outstanding);

  RETURN jsonb_build_object('period_id', v_period_id, 'status', 'closed', 'carry_forward_paise', v_outstanding);
END;
$$;

CREATE OR REPLACE FUNCTION public.reopen_settlement_period(
  p_period_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_period public.settlement_periods%ROWTYPE;
BEGIN
  SELECT * INTO v_period FROM public.settlement_periods WHERE id = p_period_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Settlement period not found';
  END IF;

  IF v_uid IS NULL OR NOT public.is_team_admin(v_period.team_id) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  IF char_length(trim(COALESCE(p_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'A reason is required to reopen a closed period';
  END IF;

  UPDATE public.settlement_periods
  SET status = 'reopened',
      reopened_by = v_uid,
      reopened_at = now()
  WHERE id = p_period_id;

  INSERT INTO public.audit_logs (team_id, actor_id, action, entity_type, entity_id, before_data, after_data)
  VALUES (
    v_period.team_id, v_uid, 'REOPEN_PERIOD', 'settlement_periods', p_period_id,
    jsonb_build_object('status', v_period.status),
    jsonb_build_object('status', 'reopened', 'reason', trim(p_reason))
  );

  RETURN jsonb_build_object('period_id', p_period_id, 'status', 'reopened');
END;
$$;
