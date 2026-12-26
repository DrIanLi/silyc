-- BusinessOS 1.17.6: store cloud snapshot objects in private Supabase Storage.
-- Object paths are organization_id/business_id/filename.json. Only workspace Owners
-- and Administrators may list, read, upload, replace, or remove snapshot objects.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('businessos-files', 'businessos-files', false, 52428800, ARRAY['application/json'])
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

ALTER TABLE public.businessos_cloud_backups
  ADD COLUMN IF NOT EXISTS storage_path text;

CREATE UNIQUE INDEX IF NOT EXISTS businessos_cloud_backups_storage_path_uidx
  ON public.businessos_cloud_backups (storage_path)
  WHERE storage_path IS NOT NULL;

COMMENT ON COLUMN public.businessos_cloud_backups.storage_path IS
  'Private Storage object path for the snapshot JSON. NULL for legacy database-only snapshots.';

DROP POLICY IF EXISTS "BusinessOS admins can read snapshot files" ON storage.objects;
CREATE POLICY "BusinessOS admins can read snapshot files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'businessos-files'
    AND EXISTS (
      SELECT 1
      FROM public.businesses AS b
      WHERE b.organization_id::text = (storage.foldername(name))[1]
        AND b.id::text = (storage.foldername(name))[2]
        AND private.businessos_has_org_role(
          b.organization_id,
          ARRAY['Owner', 'Administrator']
        )
    )
  );

DROP POLICY IF EXISTS "BusinessOS admins can upload snapshot files" ON storage.objects;
CREATE POLICY "BusinessOS admins can upload snapshot files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'businessos-files'
    AND EXISTS (
      SELECT 1
      FROM public.businesses AS b
      WHERE b.organization_id::text = (storage.foldername(name))[1]
        AND b.id::text = (storage.foldername(name))[2]
        AND private.businessos_has_org_role(
          b.organization_id,
          ARRAY['Owner', 'Administrator']
        )
    )
  );

DROP POLICY IF EXISTS "BusinessOS admins can update snapshot files" ON storage.objects;
CREATE POLICY "BusinessOS admins can update snapshot files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'businessos-files'
    AND EXISTS (
      SELECT 1
      FROM public.businesses AS b
      WHERE b.organization_id::text = (storage.foldername(name))[1]
        AND b.id::text = (storage.foldername(name))[2]
        AND private.businessos_has_org_role(
          b.organization_id,
          ARRAY['Owner', 'Administrator']
        )
    )
  )
  WITH CHECK (
    bucket_id = 'businessos-files'
    AND EXISTS (
      SELECT 1
      FROM public.businesses AS b
      WHERE b.organization_id::text = (storage.foldername(name))[1]
        AND b.id::text = (storage.foldername(name))[2]
        AND private.businessos_has_org_role(
          b.organization_id,
          ARRAY['Owner', 'Administrator']
        )
    )
  );

DROP POLICY IF EXISTS "BusinessOS admins can delete snapshot files" ON storage.objects;
CREATE POLICY "BusinessOS admins can delete snapshot files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'businessos-files'
    AND EXISTS (
      SELECT 1
      FROM public.businesses AS b
      WHERE b.organization_id::text = (storage.foldername(name))[1]
        AND b.id::text = (storage.foldername(name))[2]
        AND private.businessos_has_org_role(
          b.organization_id,
          ARRAY['Owner', 'Administrator']
        )
    )
  );
