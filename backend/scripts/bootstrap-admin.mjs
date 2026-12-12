/**
 * First-Admin Bootstrap Script (Server-side only, reads .env.local).
 * Usage: npm run bootstrap:admin
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '../frontend/node_modules/@supabase/supabase-js/dist/module/index.js';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env.local not found in project root');
  }
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const ADMIN_NAME = process.env.BOOTSTRAP_ADMIN_NAME || 'Patel Manav Kalpesh';
const ADMIN_EMAIL = process.env.BOOTSTRAP_ADMIN_EMAIL || 'manavkpatel82@gmail.com';
const TEAM_NAME = process.env.BOOTSTRAP_TEAM_NAME || "Manav's Space";
const TEAM_SLUG = TEAM_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const adminClient = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: usersData, error: listErr } = await adminClient.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = usersData.users.find((u) => u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  if (!user) {
    const tempPassword = `Init-${Math.random().toString(36).slice(2, 10)}!A1`;
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: ADMIN_NAME },
    });
    if (createErr) throw createErr;
    user = created.user;
    console.log(`Created auth user ${ADMIN_EMAIL}. Use "Forgot password" on /login to set your password.`);
  } else {
    console.log(`Found existing auth user ${ADMIN_EMAIL}`);
  }

  const { data: existingTeam } = await adminClient
    .from('teams')
    .select('id')
    .eq('slug', TEAM_SLUG)
    .maybeSingle();

  let teamId = existingTeam?.id;
  if (!teamId) {
    const { data: team, error: teamErr } = await adminClient
      .from('teams')
      .insert({ name: TEAM_NAME, slug: TEAM_SLUG, created_by: user.id })
      .select('id')
      .single();
    if (teamErr) throw teamErr;
    teamId = team.id;
    console.log(`Created team "${TEAM_NAME}" (${teamId})`);
  }

  const { error: memberErr } = await adminClient
    .from('team_members')
    .upsert({ team_id: teamId, user_id: user.id, role: 'admin', status: 'active' }, { onConflict: 'team_id,user_id' });
  if (memberErr) throw memberErr;

  const defaultCategories = [
    { name: 'Food & Dining', icon: 'utensils', color: '#0F9D9A' },
    { name: 'Travel & Commute', icon: 'car', color: '#5B93FF' },
    { name: 'Office & Supplies', icon: 'briefcase', color: '#7C6AF2' },
    { name: 'Utilities & Software', icon: 'zap', color: '#F59E0B' },
    { name: 'Team Events', icon: 'users', color: '#16A36A' },
    { name: 'Miscellaneous', icon: 'receipt', color: '#64748B' },
  ];

  for (const cat of defaultCategories) {
    await adminClient
      .from('categories')
      .upsert({ team_id: teamId, ...cat }, { onConflict: 'team_id,name' });
  }

  console.log(`Bootstrap complete for ${ADMIN_NAME} (${ADMIN_EMAIL}) in "${TEAM_NAME}".`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
