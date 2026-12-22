DROP POLICY IF EXISTS "Superadmin lista biblioteca de imagens" ON storage.objects;
DROP POLICY IF EXISTS "Superadmin exclui imagens nao utilizadas" ON storage.objects;
DROP POLICY IF EXISTS "Somente superadmin exclui imagens do site" ON storage.objects;

CREATE POLICY "Superadmin lista biblioteca de imagens"
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('ieep-imagens', 'ieep-videos')
    AND public.is_ieep_super_admin()
  );

CREATE POLICY "Superadmin exclui imagens nao utilizadas"
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    public.is_ieep_super_admin()
    AND (
      bucket_id = 'ieep-imagens'
      OR (
        bucket_id = 'ieep-videos'
        AND (
          COALESCE(metadata->>'mimetype', '') LIKE 'image/%'
          OR name ~* '[.](avif|bmp|gif|jpe?g|png|svg|webp|tiff?)$'
        )
      )
    )
  );

CREATE POLICY "Somente superadmin exclui imagens do site"
  ON storage.objects
  AS RESTRICTIVE
  FOR DELETE TO public
  USING (
    NOT (
      bucket_id = 'ieep-imagens'
      OR (
        bucket_id = 'ieep-videos'
        AND (
          COALESCE(metadata->>'mimetype', '') LIKE 'image/%'
          OR name ~* '[.](avif|bmp|gif|jpe?g|png|svg|webp|tiff?)$'
        )
      )
    )
    OR public.is_ieep_super_admin()
  );
