
-- Storage RLS: benchmark-source-files (admin upload, consultant+admin read)
DO $$ BEGIN
  CREATE POLICY "admin_upload_benchmark_source_files"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'benchmark-source-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant'))
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "admin_read_benchmark_source_files"
    ON storage.objects FOR SELECT TO authenticated
    USING (
      bucket_id = 'benchmark-source-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant'))
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "admin_delete_benchmark_source_files"
    ON storage.objects FOR DELETE TO authenticated
    USING (
      bucket_id = 'benchmark-source-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin')
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Storage RLS: client-uploaded-files
DO $$ BEGIN
  CREATE POLICY "consultant_upload_client_files"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'client-uploaded-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant'))
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_client_files"
    ON storage.objects FOR SELECT TO authenticated
    USING (
      bucket_id = 'client-uploaded-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant'))
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Storage RLS: extracted-benchmark-data
DO $$ BEGIN
  CREATE POLICY "admin_manage_extracted_data"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'extracted-benchmark-data' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant'))
    )
    WITH CHECK (
      bucket_id = 'extracted-benchmark-data' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant'))
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Storage RLS: rejected-imports (admin only)
DO $$ BEGIN
  CREATE POLICY "admin_manage_rejected_imports"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'rejected-imports' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin')
    )
    WITH CHECK (
      bucket_id = 'rejected-imports' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin')
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Storage RLS: archived-source-files (admin only)
DO $$ BEGIN
  CREATE POLICY "admin_manage_archived_files"
    ON storage.objects FOR ALL TO authenticated
    USING (
      bucket_id = 'archived-source-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin')
    )
    WITH CHECK (
      bucket_id = 'archived-source-files' AND
      EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin')
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
