-- MODULE 4: File Ingestion Center — storage buckets and table updates

-- Ensure benchmark_file_uploads has all MODULE 4 fields
ALTER TABLE benchmark_file_uploads
  ADD COLUMN IF NOT EXISTS file_size bigint,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS archived_by text,
  ADD COLUMN IF NOT EXISTS audit_flag boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS audit_note text;

-- Update file_type enum to include xls as a valid alias (stored as xlsx)
-- The check constraint (if any) — add xls mapping note: we normalize xls→xlsx in the app

-- Ensure storage_bucket accepts all 5 MODULE 4 bucket names
-- (No enum constraint on storage_bucket — it's text, so all 5 buckets are already valid)

-- Create storage buckets via insert into storage.buckets
-- (buckets created through Supabase storage UI/API, but we record them here for RLS reference)

-- benchmark-archives bucket RLS policy (mirrors benchmark-source-files pattern)
-- These policies cover the storage.objects table for each bucket

-- Allow authenticated users to read objects from benchmark-source-files
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_read_benchmark_source_files'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_read_benchmark_source_files"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (bucket_id = 'benchmark-source-files');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_benchmark_source_files'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_insert_benchmark_source_files"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'benchmark-source-files');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_delete_benchmark_source_files'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_delete_benchmark_source_files"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'benchmark-source-files');
    $policy$;
  END IF;
END $$;

-- benchmark-archives
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_read_benchmark_archives'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_read_benchmark_archives"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (bucket_id = 'benchmark-archives');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_benchmark_archives'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_insert_benchmark_archives"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'benchmark-archives');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_delete_benchmark_archives'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_delete_benchmark_archives"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'benchmark-archives');
    $policy$;
  END IF;
END $$;

-- source-audit-files
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_read_source_audit_files'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_read_source_audit_files"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (bucket_id = 'source-audit-files');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_source_audit_files'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_insert_source_audit_files"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'source-audit-files');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_delete_source_audit_files'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_delete_source_audit_files"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'source-audit-files');
    $policy$;
  END IF;
END $$;

-- rejected-imports
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_read_rejected_imports'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_read_rejected_imports"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (bucket_id = 'rejected-imports');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_rejected_imports'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_insert_rejected_imports"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'rejected-imports');
    $policy$;
  END IF;
END $$;

-- extracted-benchmark-data
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_read_extracted_benchmark_data'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_read_extracted_benchmark_data"
      ON storage.objects FOR SELECT
      TO authenticated
      USING (bucket_id = 'extracted-benchmark-data');
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_extracted_benchmark_data'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "authenticated_insert_extracted_benchmark_data"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'extracted-benchmark-data');
    $policy$;
  END IF;
END $$;
