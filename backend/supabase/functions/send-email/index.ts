import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildEmailContent } from '../_shared/emailTemplates.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const resendKey = Deno.env.get('RESEND_API_KEY');
  const emailFrom = Deno.env.get('EMAIL_FROM');
  const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173';
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!resendKey || !emailFrom) {
    return new Response(
      JSON.stringify({
        ok: false,
        status: 'not_active',
        error: 'Email integration not active: missing RESEND_API_KEY or EMAIL_FROM secret.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const body = await req.json();
  const { to, type, recipientName, teamName, detailsText, ctaLabel, ctaPath, teamId, userId, queueId } = body;

  const { subject, html } = buildEmailContent({
    type: type ?? 'payment_reminder',
    recipientName: recipientName ?? 'Team Member',
    teamName: teamName ?? 'Team',
    appUrl,
    detailsText: detailsText ?? 'You have a pending update in LedgerGlass.',
    ctaLabel: ctaLabel ?? 'Open LedgerGlass',
    ctaPath: ctaPath ?? '/app/dashboard',
  });

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [to],
      subject,
      html,
    }),
  });

  const resJson = await resendRes.json();

  if (supabaseUrl && serviceRoleKey && teamId && userId) {
    const sb = createClient(supabaseUrl, serviceRoleKey);
    await sb.from('notification_logs').insert({
      queue_id: queueId ?? null,
      team_id: teamId,
      user_id: userId,
      provider: 'resend',
      provider_message_id: resJson?.id ?? null,
      status: resendRes.ok ? 'sent' : 'failed',
      response_payload: resJson,
    });
  }

  return new Response(JSON.stringify({ ok: resendRes.ok, resend: resJson }), {
    status: resendRes.ok ? 200 : 502,
    headers: { 'Content-Type': 'application/json' },
  });
});
