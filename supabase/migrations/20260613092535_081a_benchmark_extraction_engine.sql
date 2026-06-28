-- MODULE 5: Benchmark Extraction Engine
-- Add table_reference text column to benchmark_import_staging
ALTER TABLE benchmark_import_staging
  ADD COLUMN IF NOT EXISTS table_reference text,
  ADD COLUMN IF NOT EXISTS source_type text,
  ADD COLUMN IF NOT EXISTS detected_mode text;

-- Populate table_reference from existing table_number where present
UPDATE benchmark_import_staging
  SET table_reference = 'Table ' || table_number::text
  WHERE table_number IS NOT NULL AND table_reference IS NULL;

-- Extraction jobs summary view for the UI
CREATE OR REPLACE VIEW benchmark_extraction_summary AS
SELECT
  bfu.id                                                         AS upload_id,
  bfu.source_name,
  bfu.report_name,
  bfu.report_year,
  bfu.transportation_mode,
  bfu.file_type,
  bfu.file_size_bytes,
  bfu.storage_bucket,
  bfu.upload_status,
  bfu.extraction_status,
  bfu.review_status                                              AS file_review_status,
  bfu.extracted_records,
  bfu.uploaded_at,
  bfu.updated_at,
  COUNT(s.id)                                                    AS total_staged,
  COUNT(s.id) FILTER (WHERE s.staging_status = 'approved')      AS approved_count,
  COUNT(s.id) FILTER (WHERE s.staging_status = 'rejected')      AS rejected_count,
  COUNT(s.id) FILTER (WHERE s.staging_status = 'pending')       AS pending_count,
  COUNT(s.id) FILTER (WHERE s.review_status = 'needs_review')   AS needs_review_count,
  ROUND(AVG(s.confidence_score)::numeric, 3)                    AS avg_confidence,
  ROUND(AVG(s.data_quality_score)::numeric, 1)                  AS avg_quality_score
FROM benchmark_file_uploads bfu
LEFT JOIN benchmark_import_staging s ON s.upload_id = bfu.id
GROUP BY bfu.id;

-- RLS for the view is inherited from benchmark_import_staging (SELECT policy)
-- Grant select on the view to authenticated users
GRANT SELECT ON benchmark_extraction_summary TO authenticated;

-- Ensure benchmark_import_staging RLS allows reads by authenticated users
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'benchmark_import_staging'
    AND policyname = 'select_staging_authenticated'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "select_staging_authenticated"
      ON benchmark_import_staging FOR SELECT
      TO authenticated USING (true);
    $policy$;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'benchmark_import_staging'
    AND policyname = 'update_staging_authenticated'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY "update_staging_authenticated"
      ON benchmark_import_staging FOR UPDATE
      TO authenticated USING (true) WITH CHECK (true);
    $policy$;
  END IF;
END $$;
