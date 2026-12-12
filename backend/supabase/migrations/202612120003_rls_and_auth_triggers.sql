-- Phase 2 Migration 3: Security Helpers, Triggers, Audit Infrastructure & RLS Policies

-- 1. Helper Functions (SECURITY DEFINER with fixed search_path)
CREATE OR REPLACE FUNCTION public.is_team_member(p_team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members tm
    WHERE tm.team_id = p_team_id
      AND tm.user_id = auth.uid()
      AND tm.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_team_admin(p_team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members tm
    WHERE tm.team_id = p_team_id
      AND tm.user_id = auth.uid()
      AND tm.role = 'admin'
      AND tm.status = 'active'
  );
$$;

-- 2. Auto-create profile when auth.users row is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Last-Admin Protection Trigger
CREATE OR REPLACE FUNCTION public.prevent_last_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining_admins integer;
BEGIN
  IF (TG_OP = 'DELETE' AND OLD.role = 'admin' AND OLD.status = 'active') OR
     (TG_OP = 'UPDATE' AND OLD.role = 'admin' AND OLD.status = 'active' AND (NEW.role <> 'admin' OR NEW.status <> 'active')) THEN
    SELECT count(*) INTO v_remaining_admins
    FROM public.team_members
    WHERE team_id = OLD.team_id
      AND role = 'admin'
      AND status = 'active'
      AND id <> OLD.id;

    IF v_remaining_admins = 0 THEN
      RAISE EXCEPTION 'Cannot remove, demote, or deactivate the last active admin of the team';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_last_admin_removal ON public.team_members;
CREATE TRIGGER trg_prevent_last_admin_removal
  BEFORE UPDATE OR DELETE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.prevent_last_admin_removal();

-- 4. Append-Only Audit Trigger Infrastructure
CREATE OR REPLACE FUNCTION public.record_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_team_id uuid;
  v_entity_id uuid;
  v_before jsonb := NULL;
  v_after jsonb := NULL;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    v_before := to_jsonb(OLD);
    v_entity_id := OLD.id;
    IF TG_TABLE_NAME = 'teams' THEN
      v_team_id := OLD.id;
    ELSE
      v_team_id := (v_before->>'team_id')::uuid;
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    v_after := to_jsonb(NEW);
    v_entity_id := NEW.id;
    IF TG_TABLE_NAME = 'teams' THEN
      v_team_id := NEW.id;
    ELSE
      v_team_id := (v_after->>'team_id')::uuid;
    END IF;
  END IF;

  INSERT INTO public.audit_logs (team_id, actor_id, action, entity_type, entity_id, before_data, after_data)
  VALUES (v_team_id, auth.uid(), TG_OP, TG_TABLE_NAME, v_entity_id, v_before, v_after);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_team_members ON public.team_members;
CREATE TRIGGER audit_team_members
  AFTER INSERT OR UPDATE OR DELETE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS audit_invitations ON public.invitations;
CREATE TRIGGER audit_invitations
  AFTER INSERT OR UPDATE OR DELETE ON public.invitations
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS audit_categories ON public.categories;
CREATE TRIGGER audit_categories
  AFTER INSERT OR UPDATE OR DELETE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

DROP TRIGGER IF EXISTS audit_app_settings ON public.app_settings;
CREATE TRIGGER audit_app_settings
  AFTER INSERT OR UPDATE OR DELETE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

-- 5. Invitation Acceptance RPC (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.accept_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user_email text;
  v_token_hash text;
  v_inv public.invitations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT email INTO v_user_email FROM public.profiles WHERE id = v_uid;
  IF v_user_email IS NULL THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  v_token_hash := encode(digest(p_token, 'sha256'), 'hex');

  SELECT * INTO v_inv
  FROM public.invitations
  WHERE token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invitation token';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer active (status: %)', v_inv.status;
  END IF;

  IF v_inv.expires_at < now() THEN
    UPDATE public.invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'Invitation has expired';
  END IF;

  IF lower(v_inv.email) <> lower(v_user_email) THEN
    RAISE EXCEPTION 'Invitation email does not match your signed-in account';
  END IF;

  INSERT INTO public.team_members (team_id, user_id, role, status)
  VALUES (v_inv.team_id, v_uid, v_inv.role, 'active')
  ON CONFLICT (team_id, user_id) DO UPDATE
  SET status = 'active', role = EXCLUDED.role, updated_at = now();

  UPDATE public.invitations
  SET status = 'accepted', accepted_at = now()
  WHERE id = v_inv.id;

  RETURN jsonb_build_object('team_id', v_inv.team_id, 'role', v_inv.role);
END;
$$;

-- 6. Enable RLS on EVERY table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.obligations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispute_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upi_profiles ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies
-- profiles: user can view own profile or co-members in shared teams; update only own profile
CREATE POLICY profiles_select ON public.profiles FOR SELECT USING (
  id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.team_members tm1
    JOIN public.team_members tm2 ON tm1.team_id = tm2.team_id
    WHERE tm1.user_id = auth.uid() AND tm1.status = 'active'
      AND tm2.user_id = profiles.id AND tm2.status = 'active'
  )
);
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- teams: active members can view; admins can update
CREATE POLICY teams_select ON public.teams FOR SELECT USING (public.is_team_member(id));
CREATE POLICY teams_update_admin ON public.teams FOR UPDATE USING (public.is_team_admin(id)) WITH CHECK (public.is_team_admin(id));

-- team_members: members can view teammates; ONLY admins can insert/update/delete (prevents self-promotion)
CREATE POLICY team_members_select ON public.team_members FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY team_members_insert_admin ON public.team_members FOR INSERT WITH CHECK (public.is_team_admin(team_id));
CREATE POLICY team_members_update_admin ON public.team_members FOR UPDATE USING (public.is_team_admin(team_id)) WITH CHECK (public.is_team_admin(team_id));
CREATE POLICY team_members_delete_admin ON public.team_members FOR DELETE USING (public.is_team_admin(team_id));

-- categories & expense_groups
CREATE POLICY categories_select ON public.categories FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY categories_admin_write ON public.categories FOR ALL USING (public.is_team_admin(team_id)) WITH CHECK (public.is_team_admin(team_id));

CREATE POLICY expense_groups_select ON public.expense_groups FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY expense_groups_insert ON public.expense_groups FOR INSERT WITH CHECK (public.is_team_member(team_id) AND created_by = auth.uid());

-- expenses & expense_splits (team members can view; writes primarily via Phase 3 RPCs, draft/own restricted)
CREATE POLICY expenses_select ON public.expenses FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY expense_splits_select ON public.expense_splits FOR SELECT USING (public.is_team_member(team_id));

-- obligations, payments, payment_allocations (team members can view their team's ledger; mutations via Phase 3 RPCs)
CREATE POLICY obligations_select ON public.obligations FOR SELECT USING (
  public.is_team_admin(team_id) OR (public.is_team_member(team_id) AND (debtor_id = auth.uid() OR creditor_id = auth.uid()))
);
CREATE POLICY payments_select ON public.payments FOR SELECT USING (
  public.is_team_admin(team_id) OR (public.is_team_member(team_id) AND (payer_id = auth.uid() OR payee_id = auth.uid()))
);
CREATE POLICY payment_allocations_select ON public.payment_allocations FOR SELECT USING (
  public.is_team_admin(team_id) OR EXISTS (
    SELECT 1 FROM public.payments p
    WHERE p.id = payment_allocations.payment_id AND (p.payer_id = auth.uid() OR p.payee_id = auth.uid())
  )
);

-- settlement_periods & adjustments
CREATE POLICY settlement_periods_select ON public.settlement_periods FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY settlement_periods_admin ON public.settlement_periods FOR ALL USING (public.is_team_admin(team_id)) WITH CHECK (public.is_team_admin(team_id));
CREATE POLICY adjustments_select ON public.adjustments FOR SELECT USING (public.is_team_member(team_id));

-- notifications & preferences
CREATE POLICY notifications_own ON public.notifications FOR SELECT USING (user_id = auth.uid() AND public.is_team_member(team_id));
CREATE POLICY notifications_update_own ON public.notifications FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY notification_queue_admin ON public.notification_queue FOR SELECT USING (public.is_team_admin(team_id));
CREATE POLICY notification_logs_admin ON public.notification_logs FOR SELECT USING (public.is_team_admin(team_id));
CREATE POLICY notification_prefs_own ON public.notification_preferences FOR ALL USING (user_id = auth.uid() AND public.is_team_member(team_id)) WITH CHECK (user_id = auth.uid() AND public.is_team_member(team_id));

-- audit_logs & ledger_events: append-only (SELECT for admins/members, no client INSERT/UPDATE/DELETE)
CREATE POLICY audit_logs_select_admin ON public.audit_logs FOR SELECT USING (public.is_team_admin(team_id));
CREATE POLICY ledger_events_select ON public.ledger_events FOR SELECT USING (public.is_team_member(team_id));

-- comments, disputes, evidence
CREATE POLICY expense_comments_select ON public.expense_comments FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY expense_comments_insert ON public.expense_comments FOR INSERT WITH CHECK (public.is_team_member(team_id) AND user_id = auth.uid());
CREATE POLICY disputes_select ON public.disputes FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY dispute_evidence_select ON public.dispute_evidence FOR SELECT USING (public.is_team_member(team_id));

-- recurring_expenses, budgets, invitations, statements, saved_filters, idempotency_keys, app_settings, upi_profiles
CREATE POLICY recurring_expenses_select ON public.recurring_expenses FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY budgets_select ON public.budgets FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY budgets_admin ON public.budgets FOR ALL USING (public.is_team_admin(team_id)) WITH CHECK (public.is_team_admin(team_id));
CREATE POLICY invitations_admin ON public.invitations FOR ALL USING (public.is_team_admin(team_id)) WITH CHECK (public.is_team_admin(team_id));
CREATE POLICY statements_select ON public.statements FOR SELECT USING (public.is_team_admin(team_id) OR (public.is_team_member(team_id) AND user_id = auth.uid()));
CREATE POLICY saved_filters_own ON public.saved_filters FOR ALL USING (user_id = auth.uid() AND public.is_team_member(team_id)) WITH CHECK (user_id = auth.uid() AND public.is_team_member(team_id));
CREATE POLICY idempotency_keys_own ON public.idempotency_keys FOR SELECT USING (user_id = auth.uid());
CREATE POLICY app_settings_select ON public.app_settings FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY app_settings_admin ON public.app_settings FOR ALL USING (public.is_team_admin(team_id)) WITH CHECK (public.is_team_admin(team_id));
CREATE POLICY upi_profiles_select ON public.upi_profiles FOR SELECT USING (public.is_team_member(team_id));
CREATE POLICY upi_profiles_own ON public.upi_profiles FOR ALL USING (user_id = auth.uid() AND public.is_team_member(team_id)) WITH CHECK (user_id = auth.uid() AND public.is_team_member(team_id));
