import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DEFAULT_REMINDER_DAYS = [0, 3, 7, 15];

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const sb = createClient(supabaseUrl, serviceRoleKey);

  // Never send reminders for settled, disputed, declined, reversed, or pending_ack obligations
  const { data: obligations, error } = await sb
    .from('obligations')
    .select('id, team_id, debtor_id, note, created_at, status')
    .in('status', ['open', 'partially_paid']);

  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 500 });
  }

  let enqueued = 0;
  const nowMs = Date.now();

  for (const ob of obligations ?? []) {
    const ageDays = Math.floor((nowMs - new Date(ob.created_at).getTime()) / 86_400_000);
    if (!DEFAULT_REMINDER_DAYS.includes(ageDays)) continue;

    const idempotencyKey = `reminder:${ob.id}:day_${ageDays}`;
    const { error: insertErr } = await sb.from('notification_queue').upsert(
      {
        team_id: ob.team_id,
        user_id: ob.debtor_id,
        channel: 'email',
        template: 'payment_reminder',
        idempotency_key: idempotencyKey,
        payload: {
          detailsText: `You have an open obligation (${ob.note ?? 'Shared expense'}) pending for ${ageDays} day(s).`,
          ctaLabel: 'Review Payables',
          ctaPath: '/app/payables',
        },
      },
      { onConflict: 'idempotency_key', ignoreDuplicates: true },
    );

    if (!insertErr) enqueued += 1;
  }

  return new Response(JSON.stringify({ ok: true, enqueued }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
