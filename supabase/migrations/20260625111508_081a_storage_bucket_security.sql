-- Sprint 3: Harden storage bucket RLS policies
-- Replace broad "any authenticated user" policies with:
--   - documents bucket: org-scoped (path starts with org_id/)
--   - benchmark buckets: staff-only writes, authenticated reads restricted to own orgs where applicable
--   - audit/archive/rejected buckets: staff-only (service role managed via edge functions)

-- ─── documents bucket ──────────────────────────────────────────────────────
-- Drop the existing overly-broad policies if they exist, replace with org-scoped ones.

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'org_scoped_read_documents'
  ) THEN
    EXECUTE 'DROP POLICY "org_scoped_read_documents" ON storage.objects';
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'org_scoped_insert_documents'
  ) THEN
    EXECUTE 'DROP POLICY "org_scoped_insert_documents" ON storage.objects';
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'org_scoped_delete_documents'
  ) THEN
    EXECUTE 'DROP POLICY "org_scoped_delete_documents" ON storage.objects';
  END IF;
END $$;

-- Allow users to read documents only within their own organization's path prefix
CREATE POLICY "org_scoped_read_documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents'
  AND (
    -- Path starts with the user's organization_id
    (storage.foldername(name))[1] = (
      SELECT organization_id::text
      FROM profiles
      WHERE user_id = auth.uid()
      LIMIT 1
    )
    -- Service role bypass handled at the application layer
  )
);

-- Allow users to insert documents only under their own organization's path prefix
CREATE POLICY "org_scoped_insert_documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = (
    SELECT organization_id::text
    FROM profiles
    WHERE user_id = auth.uid()
    LIMIT 1
  )
);

-- Allow users to delete documents only within their own organization's path prefix
CREATE POLICY "org_scoped_delete_documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = (
    SELECT organization_id::text
    FROM profiles
    WHERE user_id = auth.uid()
    LIMIT 1
  )
);

-- ─── benchmark-source-files bucket: staff-only writes ──────────────────────
-- Drop old broad policies
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_benchmark_source_files'
  ) THEN EXECUTE 'DROP POLICY "authenticated_insert_benchmark_source_files" ON storage.objects'; END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_delete_benchmark_source_files'
  ) THEN EXECUTE 'DROP POLICY "authenticated_delete_benchmark_source_files" ON storage.objects'; END IF;
END $$;

-- Staff-only insert for benchmark source files
CREATE POLICY "staff_insert_benchmark_source_files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'benchmark-source-files'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

-- Staff-only delete for benchmark source files
CREATE POLICY "staff_delete_benchmark_source_files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'benchmark-source-files'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

-- ─── benchmark-archives: staff-only writes ─────────────────────────────────
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_benchmark_archives'
  ) THEN EXECUTE 'DROP POLICY "authenticated_insert_benchmark_archives" ON storage.objects'; END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_delete_benchmark_archives'
  ) THEN EXECUTE 'DROP POLICY "authenticated_delete_benchmark_archives" ON storage.objects'; END IF;
END $$;

CREATE POLICY "staff_insert_benchmark_archives"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'benchmark-archives'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

CREATE POLICY "staff_delete_benchmark_archives"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'benchmark-archives'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

-- ─── source-audit-files: staff-only writes ─────────────────────────────────
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_source_audit_files'
  ) THEN EXECUTE 'DROP POLICY "authenticated_insert_source_audit_files" ON storage.objects'; END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_delete_source_audit_files'
  ) THEN EXECUTE 'DROP POLICY "authenticated_delete_source_audit_files" ON storage.objects'; END IF;
END $$;

CREATE POLICY "staff_insert_source_audit_files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'source-audit-files'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

CREATE POLICY "staff_delete_source_audit_files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'source-audit-files'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

-- ─── rejected-imports: staff-only writes ───────────────────────────────────
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_rejected_imports'
  ) THEN EXECUTE 'DROP POLICY "authenticated_insert_rejected_imports" ON storage.objects'; END IF;
END $$;

CREATE POLICY "staff_insert_rejected_imports"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'rejected-imports'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);

-- ─── extracted-benchmark-data: staff-only writes ───────────────────────────
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'authenticated_insert_extracted_benchmark_data'
  ) THEN EXECUTE 'DROP POLICY "authenticated_insert_extracted_benchmark_data" ON storage.objects'; END IF;
END $$;

CREATE POLICY "staff_insert_extracted_benchmark_data"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'extracted-benchmark-data'
  AND EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'staff', 'consultant')
  )
);
