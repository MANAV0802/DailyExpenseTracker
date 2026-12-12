# Security Architecture

- **Row-Level Security (RLS):** Enabled on all 29 `public` tables and `storage.objects`. Verified by `backend/supabase/tests/rls_tests.sql`.
- **Role Protection:** `team_members` writes are restricted to `is_team_admin(team_id)` — members cannot self-promote. `prevent_last_admin_removal` blocks removing/demoting the last active admin.
- **SECURITY DEFINER:** All financial and auth RPCs set `SEARCH_PATH = public` and validate `auth.uid()` and team membership internally.
- **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` and `RESEND_API_KEY` are never prefixed with `VITE_`, never committed to Git, and never exposed to the browser.
- **Storage:** `receipts` bucket is private; access requires short-lived signed URLs and `team_id/user_id/record_id/file` path ownership. Client-side Canvas 2D re-encoding strips EXIF metadata before upload.
- **HTTP Headers:** `frontend/vercel.json` enforces strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy`.
