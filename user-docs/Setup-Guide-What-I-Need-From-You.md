# Setup Guide: What I Need From You (Phase 0)

Follow the steps in order. Each step says **why** it's needed and **when** it's needed, so you are never blocked early.

**Golden rule:** Public values (project URL, anon key, project ref) can be shared in chat. **Secret values (service-role key, DB password, Resend API key) must never be pasted in chat.** They go only into your local `.env.local` file or into Supabase's secret store.

---

## Quick summary: what I need, and when

| Needed by | Item | Share in chat? |
|---|---|---|
| Phase 1 | Node.js 20+, Git, GitHub repo | Just confirm |
| Phase 2 | Supabase project URL | Yes |
| Phase 2 | Supabase anon (public) key | Yes |
| Phase 2 | Supabase project ref | Yes |
| Phase 2 | Service-role key | **No**, local `.env.local` only |
| Phase 2 | Database password | **No**, you keep it; CLI asks you |
| Phase 2 | First admin name, email, team name | Yes |
| Phase 7 | Resend API key | **No**, Supabase secret |
| Phase 7 | Sender email (`EMAIL_FROM`) | Yes |
| Phase 10 | Vercel account + production URL | Yes (URL only) |

---

## STEP 1: Install the tools on your computer (Phase 1)

1. **Node.js 20 or newer:** download the LTS version from nodejs.org and install it. Check in a terminal: `node -v` (should show v20 or higher) and `npm -v`.
2. **Git:** install from git-scm.com. Check: `git --version`.
3. **A code editor** (VS Code recommended).
4. **Claude Code** (or whichever coding agent you will run this prompt in) installed and working in your project folder.

> Why: the code is built and tested on your machine. Claude writes and runs it there, so these tools must exist.

---

## STEP 2: Create a GitHub repository (Phase 1)

1. Sign in at github.com → **New repository**.
2. Name it `team-expense-manager`, set it to **Private**, and don't add a README.
3. Copy the repository URL.

> Why: Vercel deploys from GitHub in Phase 10, and it protects your work with version history.

---

## STEP 3: Create your Supabase project (needed by Phase 2)

1. Go to **supabase.com** → sign up or log in → **New project**.
2. Choose an organization, name the project `team-expense-manager`.
3. **Database password:** click *Generate a password*, then **save it in a password manager** (you will need it for the CLI). Never share it in chat.
4. **Region:** choose **Mumbai (ap-south-1)** if available, otherwise the closest region (lower latency for India).
5. Click **Create new project** and wait 1 to 2 minutes.

---

## STEP 4: Collect the Supabase values (Phase 2)

Open your project → **Project Settings** (gear icon).

**A. API keys and URL**
1. Go to **Project Settings → API** (called "API Keys" / "Data API" in newer dashboards).
2. Copy **Project URL**, for example `https://abcdxyz.supabase.co` → this is `VITE_SUPABASE_URL`. ✅ safe to share in chat.
3. Copy the **anon / public key** (`anon`, sometimes labelled "publishable") → this is `VITE_SUPABASE_ANON_KEY`. ✅ safe to share (RLS protects the data).
4. Copy the **service_role key** (sometimes labelled "secret") → `SUPABASE_SERVICE_ROLE_KEY`. 🔒 **Do not paste in chat.** Reveal it, copy it, and paste it directly into your local `.env.local` (Step 6).

**B. Project reference**
1. **Project Settings → General** → copy the **Reference ID** (a short string such as `abcdxyzabcdxyz`). ✅ safe to share. This is what the CLI uses to link.

---

## STEP 5: Install and log in to the Supabase CLI (Phase 2)

In a terminal:
```
npm install -g supabase        # or: npx supabase --version (no global install)
supabase login                 # opens the browser, approve access
```
Then, inside your project folder (after Phase 1 creates it):
```
supabase link --project-ref YOUR_PROJECT_REF
```
It asks for your **database password** (from Step 3). Type it in the terminal yourself. Claude never needs it.

> Why: the CLI applies the database migrations (tables, RLS, functions) and deploys Edge Functions.

---

## STEP 6: Create your local `.env.local` (Phase 2)

In the project root (Claude creates `.env.example`; you copy it):
```
cp .env.example .env.local
```
Open `.env.local` in your editor and fill:
```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_APP_URL=http://localhost:5173
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # local scripts only (admin bootstrap, tests)
```
Rules:
* `.env.local` is already in `.gitignore`. **Never commit it.**
* Only variables starting with `VITE_` reach the browser. The service-role key must never start with `VITE_`.

---

## STEP 7: Tell me your first-admin details (Phase 2)

Send in chat:
* Team name (e.g., "Farmito Core Team")
* Admin full name
* Admin email
* Other members' names and emails (optional; they can be invited later)

> Why: Claude writes a bootstrap script that creates the first team and Admin safely.

---

## STEP 8: Set up email with Resend (needed by Phase 7)

1. Sign up at **resend.com**.
2. **Quick start (testing):** you can send from `onboarding@resend.dev`, but only to your own account email.
3. **Production:** go to **Domains → Add Domain**, enter your domain (e.g., `farmito.in`), and add the DNS records Resend shows (SPF, DKIM) at your domain registrar. Wait until it shows **Verified**.
4. **API Keys → Create API Key** (permission: *Sending access*). Copy it. 🔒 **Do not paste in chat.**
5. Store it as a Supabase secret (Claude gives you the exact command in Phase 7):
```
supabase secrets set RESEND_API_KEY=re_xxxxxxxx EMAIL_FROM="Team Expenses <noreply@yourdomain.com>" APP_URL=https://your-app-url
```
6. Tell me in chat only the **sender address** (e.g., `noreply@yourdomain.com`), never the key.

> If you don't have an email setup yet, we continue anyway. Email will be marked "not active", with no fake success.

---

## STEP 9: Vercel (needed by Phase 10)

1. Sign up at **vercel.com** using **Continue with GitHub**.
2. Later (Phase 10): **Add New → Project → import** your GitHub repo.
3. Add these under **Settings → Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_URL` (your Vercel URL).
4. After the first deploy, copy the Vercel URL and, in Supabase, go to **Authentication → URL Configuration**. Set **Site URL** to the Vercel URL and add it to **Redirect URLs** (also keep `http://localhost:5173`).
5. Share the final URL in chat so documentation and emails use it.

---

## STEP 10: Supabase Auth settings I'll ask you to check (Phase 2)

In **Authentication → Providers → Email**: keep Email enabled. For admin-invite-only registration, turn **off** "Allow new users to sign up" (Claude will confirm the exact setting for the current dashboard). Under **URL Configuration**, add `http://localhost:5173` as a Redirect URL.

---

## HOW TO GIVE ME THINGS (SAFE METHOD)

**Share in chat (public/non-secret):**
```
Project URL: https://xxxx.supabase.co
Anon key: eyJ...
Project ref: xxxx
Team name: ...
Admin name/email: ...
Sender email: noreply@...
```

**Never share in chat (set yourself):**
* Service-role key → `.env.local`
* Database password → typed in terminal when `supabase link` asks
* Resend API key → `supabase secrets set ...`

If a secret was pasted somewhere by mistake, rotate it: Supabase → Project Settings → API → regenerate; Resend → delete and create a new key.

---

## PHASE CHECKLIST (tick as you go)

- [ ] Phase 0/1: Node 20+, Git, GitHub repo, coding agent ready
- [ ] Phase 2: Supabase project, URL + anon key + project ref shared, service-role key in `.env.local`, CLI logged in and linked, admin details shared
- [ ] Phase 7: Resend account, API key stored as a Supabase secret, sender email shared
- [ ] Phase 10: Vercel connected to GitHub, env vars added, Supabase redirect URLs updated

You only need to complete a step when its phase arrives. I will remind you at the start of each phase and tell you exactly what to do.
