# Phase 2 Setup Guide (Where to Paste Your Values)

1. Open `.env.local` in the project root (it is gitignored).
2. Paste your values from **Supabase Dashboard → Project Settings → API / General**:
   - `VITE_SUPABASE_URL` = Project URL (e.g., `https://abcdefgh.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` = `anon` `public` key
   - `SUPABASE_PROJECT_REF` = Project Reference ID (20-char ID)
   - `SUPABASE_SERVICE_ROLE_KEY` = `service_role` secret key (used only by local admin/seed scripts, never exposed to the browser)
3. Install & log in to Supabase CLI locally (PowerShell):
   ```powershell
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```
   (It will prompt for your Supabase **database password** locally.)
4. Once `.env.local` is filled and CLI is linked, reply **"continue"** to start **Phase 2**.
