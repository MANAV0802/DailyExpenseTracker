# Phase 7 Setup Guide: Resend Email Credentials

## 1. Get `RESEND_API_KEY` (Secret)
1. Go to [resend.com](https://resend.com/) and create a free account (or sign in).
2. In the left sidebar, open **API Keys** → click **Create API Key**.
3. Enter a name (e.g., `LedgerGlass`), choose **Sending access**, and click **Add**.
4. Copy the generated key (`re_...`). Keep it secret — never paste it into chat or `VITE_*` env vars.

## 2. Choose `EMAIL_FROM`
- **For testing without a custom domain:** Use `onboarding@resend.dev` (Resend delivers test emails to your own Resend account email).
- **For sending to all team members:** In Resend → **Domains** → **Add Domain**, add the DNS records (SPF/DKIM) at your domain provider, wait for **Verified**, and use e.g. `LedgerGlass <expenses@yourdomain.com>`.

## 3. Set `APP_URL`
- Local development: `http://localhost:5173`
- Production (Phase 10): your Vercel deployment URL.

## 4. Save as Supabase Edge Function Secrets
Run from the project root (`c:\Users\Manav\DailyExpenseTracker`):
```powershell
npx supabase secrets set RESEND_API_KEY=re_your_key EMAIL_FROM=onboarding@resend.dev APP_URL=http://localhost:5173 --workdir backend
```
Verify:
```powershell
npx supabase secrets list --workdir backend
```
