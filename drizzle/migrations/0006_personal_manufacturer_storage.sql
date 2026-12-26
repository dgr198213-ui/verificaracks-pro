-- Private technical-document storage for each authenticated owner.
-- Metadata remains in workspace_records, protected by its existing owner + membership RLS.
INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'manufacturer-documents',
  'manufacturer-documents',
  false,
  52428800,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/tiff',
    'application/zip',
    'application/x-zip-compressed',
    'application/acad',
    'application/x-acad',
    'application/autocad_dwg',
    'application/dwg',
    'application/x-dwg',
    'image/vnd.dwg',
    'application/dxf',
    'image/vnd.dxf',
    'application/octet-stream'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS personal_manufacturer_files_read ON storage.objects;
CREATE POLICY personal_manufacturer_files_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'manufacturer-documents'
  AND owner_id = (SELECT auth.uid()::text)
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS (
    SELECT 1
    FROM public.organization_members AS member
    WHERE member.organization_id::text = (storage.foldername(name))[2]
      AND member.user_id = (SELECT auth.uid())
      AND member.status = 'active'
  )
);

DROP POLICY IF EXISTS personal_manufacturer_files_insert ON storage.objects;
CREATE POLICY personal_manufacturer_files_insert
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'manufacturer-documents'
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS (
    SELECT 1
    FROM public.organization_members AS member
    WHERE member.organization_id::text = (storage.foldername(name))[2]
      AND member.user_id = (SELECT auth.uid())
      AND member.status = 'active'
  )
);

DROP POLICY IF EXISTS personal_manufacturer_files_update ON storage.objects;
CREATE POLICY personal_manufacturer_files_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'manufacturer-documents'
  AND owner_id = (SELECT auth.uid()::text)
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS (
    SELECT 1
    FROM public.organization_members AS member
    WHERE member.organization_id::text = (storage.foldername(name))[2]
      AND member.user_id = (SELECT auth.uid())
      AND member.status = 'active'
  )
)
WITH CHECK (
  bucket_id = 'manufacturer-documents'
  AND owner_id = (SELECT auth.uid()::text)
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS (
    SELECT 1
    FROM public.organization_members AS member
    WHERE member.organization_id::text = (storage.foldername(name))[2]
      AND member.user_id = (SELECT auth.uid())
      AND member.status = 'active'
  )
);

DROP POLICY IF EXISTS personal_manufacturer_files_delete ON storage.objects;
CREATE POLICY personal_manufacturer_files_delete
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'manufacturer-documents'
  AND owner_id = (SELECT auth.uid()::text)
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND EXISTS (
    SELECT 1
    FROM public.organization_members AS member
    WHERE member.organization_id::text = (storage.foldername(name))[2]
      AND member.user_id = (SELECT auth.uid())
      AND member.status = 'active'
  )
);

COMMENT ON POLICY personal_manufacturer_files_read ON storage.objects IS
  'Each authenticated owner can read only files in their own active organization folders.';
