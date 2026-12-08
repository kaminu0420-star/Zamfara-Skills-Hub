-- Zamfara Skills Hub: Supabase Storage Buckets & Owner-Scoped Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'profile-pictures',
    'profile-pictures',
    true,
    2097152,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'course-thumbnails',
    'course-thumbnails',
    true,
    5242880,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'learning-materials',
    'learning-materials',
    false,
    10485760,
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'certificates',
    'certificates',
    false,
    5242880,
    ARRAY['application/pdf', 'image/png']
  )
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1. Profile Pictures: public read, strictly owner-folder write/update/delete
DROP POLICY IF EXISTS "Public read profile pictures" ON storage.objects;
CREATE POLICY "Public read profile pictures"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'profile-pictures');

DROP POLICY IF EXISTS "Users upload own profile picture" ON storage.objects;
CREATE POLICY "Users upload own profile picture"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own profile picture" ON storage.objects;
CREATE POLICY "Users update own profile picture"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own profile picture" ON storage.objects;
CREATE POLICY "Users delete own profile picture"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 2. Course Thumbnails: public read, admin-only write
DROP POLICY IF EXISTS "Public read course thumbnails" ON storage.objects;
CREATE POLICY "Public read course thumbnails"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "Admins manage course thumbnails" ON storage.objects;
CREATE POLICY "Admins manage course thumbnails"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'course-thumbnails' AND public.is_admin())
  WITH CHECK (bucket_id = 'course-thumbnails' AND public.is_admin());

-- 3. Learning Materials: authenticated learner read, admin-only write
DROP POLICY IF EXISTS "Authenticated read learning materials" ON storage.objects;
CREATE POLICY "Authenticated read learning materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'learning-materials');

DROP POLICY IF EXISTS "Admins manage learning materials" ON storage.objects;
CREATE POLICY "Admins manage learning materials"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'learning-materials' AND public.is_admin())
  WITH CHECK (bucket_id = 'learning-materials' AND public.is_admin());

-- 4. Certificates: strictly private owner-folder read, admin/service write
DROP POLICY IF EXISTS "Learners read own certificate files" ON storage.objects;
CREATE POLICY "Learners read own certificate files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'certificates'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "Admins manage certificate files" ON storage.objects;
CREATE POLICY "Admins manage certificate files"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'certificates' AND public.is_admin())
  WITH CHECK (bucket_id = 'certificates' AND public.is_admin());
