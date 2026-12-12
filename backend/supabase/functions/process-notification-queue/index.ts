import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildEmailContent } from '../_shared/emailTemplates.ts';

Deno.serve(async () => {
  const resendKey = Deno.env.get('RESEND_API_KEY');
  const emailFrom = Deno.env.get('EMAIL_FROM');
  const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173';
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  if (!resendKey || !emailFrom) {
    return new Response(
      JSON.stringify({ ok: false, status: 'not_active', error: 'RESEND_API_KEY or EMAIL_FROM not set' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const sb = createClient(supabaseUrl, serviceRoleKey);

  const { data: items, error } = await sb
    .from('notification_queue')
    .select('*, profiles(email, full_name), teams(name)')
    .in('status', ['queued', 'failed'])
    .lte('next_retry_at', new Date().toISOString())
    .order('created_at', { ascending: true })
    .limit(25);

  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 500 });
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const item of items ?? []) {
    const profile = item.profiles as { email: string; full_name: string } | null;
    const team = item.teams as { name: string } | null;
    if (!profile?.email) continue;

    // Check user email preference
    const { data: pref } = await sb
      .from('notification_preferences')
      .select('email_enabled')
      .eq('team_id', item.team_id)
      .eq('user_id', item.user_id)
      .maybeSingle();

    if (pref && pref.email_enabled === false) {
      await sb.from('notification_queue').update({ status: 'sent', last_error: 'Skipped: user disabled email' }).eq('id', item.id);
      continue;
    }

    const payload = (item.payload ?? {}) as Record<string, string>;
    const { subject, html } = buildEmailContent({
      type: (item.template as 'payment_reminder') ?? 'payment_reminder',
      recipientName: profile.full_name,
      teamName: team?.name ?? 'Team',
      appUrl,
      detailsText: payload.detailsText ?? 'You have an open obligation reminder.',
      ctaLabel: payload.ctaLabel ?? 'View in LedgerGlass',
      ctaPath: payload.ctaPath ?? '/app/payables',
    });

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': item.idempotency_key,
      },
      body: JSON.stringify({ from: emailFrom, to: [profile.email], subject, html }),
    });

    const resJson = await res.json();

    if (res.ok) {
      sentCount += 1;
      await sb.from('notification_queue').update({ status: 'sent' }).eq('id', item.id);
      await sb.from('notification_logs').insert({
        queue_id: item.id,
        team_id: item.team_id,
        user_id: item.user_id,
        provider: 'resend',
        provider_message_id: resJson?.id ?? null,
        status: 'sent',
        response_payload: resJson,
      });
    } else {
      failedCount += 1;
      const nextAttempts = (item.attempts ?? 0) + 1;
      const isDead = nextAttempts >= 5;
      const backoffMinutes = Math.pow(2, nextAttempts) * 5;
      const nextRetry = new Date(Date.now() + backoffMinutes * 60_000).toISOString();

      await sb
        .from('notification_queue')
        .update({
          status: isDead ? 'dead_letter' : 'failed',
          attempts: nextAttempts,
          next_retry_at: nextRetry,
          last_error: JSON.stringify(resJson),
        })
        .eq('id', item.id);
    }
  }

  return new Response(
    JSON.stringify({ ok: true, processed: (items ?? []).length, sentCount, failedCount }),
    { headers: { 'Content-Type': 'application/json' } },
  );
});
