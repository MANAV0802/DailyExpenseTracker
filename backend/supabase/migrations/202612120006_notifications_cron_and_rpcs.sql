-- Phase 7 Migration 6: Notification Nudge Rate-Limiting & Admin Retry RPCs

CREATE OR REPLACE FUNCTION public.enqueue_nudge_notification(p_obligation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ob public.obligations%ROWTYPE;
  v_idem_key text;
BEGIN
  SELECT * INTO v_ob FROM public.obligations WHERE id = p_obligation_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Obligation not found';
  END IF;

  IF v_uid IS NULL OR (v_uid <> v_ob.creditor_id AND NOT public.is_team_admin(v_ob.team_id)) THEN
    RAISE EXCEPTION 'Only creditor or admin can send a nudge';
  END IF;

  IF v_ob.status NOT IN ('open', 'partially_paid') THEN
    RAISE EXCEPTION 'Cannot nudge settled, disputed, or declined obligations';
  END IF;

  -- Rate limit: at most 1 manual nudge per obligation per UTC day
  v_idem_key := 'nudge:' || p_obligation_id::text || ':' || to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD');

  IF EXISTS (SELECT 1 FROM public.notification_queue WHERE idempotency_key = v_idem_key) THEN
    RAISE EXCEPTION 'Rate limit: a nudge was already sent for this obligation today';
  END IF;

  INSERT INTO public.notification_queue (team_id, user_id, channel, template, idempotency_key, payload)
  VALUES (
    v_ob.team_id, v_ob.debtor_id, 'email', 'payment_reminder', v_idem_key,
    jsonb_build_object(
      'detailsText', 'A teammate sent a friendly reminder regarding an open obligation.',
      'ctaLabel', 'View Payables',
      'ctaPath', '/app/payables'
    )
  );

  INSERT INTO public.notifications (team_id, user_id, type, title, body, metadata)
  VALUES (
    v_ob.team_id, v_ob.debtor_id, 'manual_nudge',
    'Friendly payment reminder',
    COALESCE(v_ob.note, 'Please review your open payable.'),
    jsonb_build_object('obligation_id', p_obligation_id)
  );

  RETURN jsonb_build_object('ok', true, 'idempotency_key', v_idem_key);
END;
$$;

CREATE OR REPLACE FUNCTION public.retry_dead_letter_notification(p_queue_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_q public.notification_queue%ROWTYPE;
BEGIN
  SELECT * INTO v_q FROM public.notification_queue WHERE id = p_queue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Queue item not found';
  END IF;

  IF auth.uid() IS NULL OR NOT public.is_team_admin(v_q.team_id) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  UPDATE public.notification_queue
  SET status = 'queued',
      attempts = 0,
      next_retry_at = now(),
      last_error = NULL
  WHERE id = p_queue_id;

  RETURN jsonb_build_object('ok', true, 'queue_id', p_queue_id);
END;
$$;
