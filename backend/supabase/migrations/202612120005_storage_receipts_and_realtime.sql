-- Phase 4 Migration 5: Private Storage Bucket (receipts) + RLS + Realtime Publication

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  10485760, -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Path convention enforced: team_id/user_id/record_id/filename
DROP POLICY IF EXISTS receipts_select ON storage.objects;
CREATE POLICY receipts_select ON storage.objects
FOR SELECT USING (
  bucket_id = 'receipts'
  AND public.is_team_member((storage.foldername(name))[1]::uuid)
);

DROP POLICY IF EXISTS receipts_insert ON storage.objects;
CREATE POLICY receipts_insert ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'receipts'
  AND public.is_team_member((storage.foldername(name))[1]::uuid)
  AND (storage.foldername(name))[2] = auth.uid()::text
);

DROP POLICY IF EXISTS receipts_delete ON storage.objects;
CREATE POLICY receipts_delete ON storage.objects
FOR DELETE USING (
  bucket_id = 'receipts'
  AND (
    (storage.foldername(name))[2] = auth.uid()::text
    OR public.is_team_admin((storage.foldername(name))[1]::uuid)
  )
);

-- Enable Realtime on core ledger & notification tables
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.obligations;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
