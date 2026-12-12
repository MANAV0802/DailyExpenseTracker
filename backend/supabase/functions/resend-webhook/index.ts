import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const sb = createClient(supabaseUrl, serviceRoleKey);

  const event = await req.json();
  const messageId = event?.data?.email_id ?? null;
  const eventType = event?.type ?? 'unknown';

  if (messageId) {
    const { data: logRow } = await sb
      .from('notification_logs')
      .select('team_id, user_id, queue_id')
      .eq('provider_message_id', messageId)
      .maybeSingle();

    if (logRow) {
      await sb.from('notification_logs').insert({
        queue_id: logRow.queue_id,
        team_id: logRow.team_id,
        user_id: logRow.user_id,
        provider: 'resend_webhook',
        provider_message_id: messageId,
        status: eventType,
        response_payload: event,
      });
    }
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
