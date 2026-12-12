# Deployment Guide (Vercel + Supabase)

## 1. Backend (Supabase)
1. Link project: `npx supabase link --project-ref YOUR_REF --workdir backend`
2. Push all 8 migrations: `npx supabase db push --remote --workdir backend`
3. Set Edge Function secrets:
   `npx supabase secrets set RESEND_API_KEY=... EMAIL_FROM=... APP_URL=https://your-app.vercel.app --workdir backend`
4. Deploy Edge Functions:
   `npx supabase functions deploy send-email process-notification-queue schedule-reminders resend-webhook --workdir backend`
5. Bootstrap first admin: `npm run bootstrap:admin`

## 2. Frontend (Vercel)
1. Connect GitHub repository in Vercel.
2. Set **Root Directory** to `frontend` (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_URL`.
4. Add your Vercel URL (`https://your-app.vercel.app/**`) to **Supabase → Authentication → URL Configuration → Redirect URLs**.
