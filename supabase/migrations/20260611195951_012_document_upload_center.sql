-- ── Add metadata columns to documents ────────────────────────────────────────
ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS category        TEXT NOT NULL DEFAULT 'other'
    CHECK (category IN ('financial','operations','fleet','safety','compliance','workforce','technology','customer','other')),
  ADD COLUMN IF NOT EXISTS review_status   TEXT NOT NULL DEFAULT 'pending'
    CHECK (review_status IN ('pending','under_review','approved','rejected')),
  ADD COLUMN IF NOT EXISTS ai_status       TEXT NOT NULL DEFAULT 'pending'
    CHECK (ai_status IN ('pending','processing','complete','failed')),
  ADD COLUMN IF NOT EXISTS version_number  INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS parent_document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tags            TEXT[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_documents_category     ON documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_review       ON documents(review_status);
CREATE INDEX IF NOT EXISTS idx_documents_ai_status    ON documents(ai_status);
CREATE INDEX IF NOT EXISTS idx_documents_org_category ON documents(organization_id, category);

-- ── document_versions table ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS document_versions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id     UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_number  INTEGER NOT NULL,
  file_name       TEXT NOT NULL,
  file_path       TEXT NOT NULL,
  file_size       BIGINT,
  mime_type       TEXT,
  uploaded_by     UUID NOT NULL REFERENCES profiles(id),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_doc_versions_document ON document_versions(document_id);

ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "docver_select" ON document_versions FOR SELECT
  TO authenticated USING (
    document_id IN (
      SELECT d.id FROM documents d
      WHERE d.organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid()
      )
    )
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "docver_insert" ON document_versions FOR INSERT
  TO authenticated WITH CHECK (
    document_id IN (
      SELECT d.id FROM documents d
      WHERE d.organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "docver_update" ON document_versions FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "docver_delete" ON document_versions FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

-- ── Supabase Storage bucket (idempotent) ───────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('documents', 'documents', false, 52428800)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies (idempotent via DO block)
DO $$
BEGIN
  -- SELECT
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'doc_storage_select') THEN
    EXECUTE $pol$
      CREATE POLICY "doc_storage_select" ON storage.objects FOR SELECT
        TO authenticated USING (
          bucket_id = 'documents'
          AND (
            (storage.foldername(name))[1] IN (
              SELECT organization_id::text FROM profiles WHERE user_id = auth.uid()
            )
            OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
          )
        )
    $pol$;
  END IF;

  -- INSERT
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'doc_storage_insert') THEN
    EXECUTE $pol$
      CREATE POLICY "doc_storage_insert" ON storage.objects FOR INSERT
        TO authenticated WITH CHECK (
          bucket_id = 'documents'
          AND (storage.foldername(name))[1] IN (
            SELECT organization_id::text FROM profiles WHERE user_id = auth.uid()
          )
        )
    $pol$;
  END IF;

  -- DELETE
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage' AND policyname = 'doc_storage_delete') THEN
    EXECUTE $pol$
      CREATE POLICY "doc_storage_delete" ON storage.objects FOR DELETE
        TO authenticated USING (
          bucket_id = 'documents'
          AND EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
        )
    $pol$;
  END IF;
END;
$$;
