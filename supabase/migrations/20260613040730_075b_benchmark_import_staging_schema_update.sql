-- Add missing columns to benchmark_import_staging to match requested schema
ALTER TABLE benchmark_import_staging
  ADD COLUMN IF NOT EXISTS source_id uuid REFERENCES benchmark_sources(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS metric_description text,
  ADD COLUMN IF NOT EXISTS extracted_value text,
  ADD COLUMN IF NOT EXISTS industry_segment text,
  ADD COLUMN IF NOT EXISTS geography text,
  ADD COLUMN IF NOT EXISTS reporting_period text,
  ADD COLUMN IF NOT EXISTS page_number integer,
  ADD COLUMN IF NOT EXISTS table_number integer,
  ADD COLUMN IF NOT EXISTS review_status text DEFAULT 'pending'
    CHECK (review_status IN ('pending', 'approved', 'rejected', 'needs_review')),
  ADD COLUMN IF NOT EXISTS approved_by text,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- Back-fill new columns from existing equivalents
UPDATE benchmark_import_staging SET
  extracted_value  = COALESCE(value_raw, value_numeric::text),
  reporting_period = period_label,
  review_status    = CASE staging_status
                       WHEN 'approved' THEN 'approved'
                       WHEN 'rejected' THEN 'rejected'
                       ELSE 'pending'
                     END,
  approved_by      = reviewed_by,
  approved_at      = reviewed_at
WHERE TRUE;

-- Indexes for new columns
CREATE INDEX IF NOT EXISTS idx_staging_source_id      ON benchmark_import_staging(source_id);
CREATE INDEX IF NOT EXISTS idx_staging_review_status  ON benchmark_import_staging(review_status);
CREATE INDEX IF NOT EXISTS idx_staging_industry       ON benchmark_import_staging(industry_segment);
CREATE INDEX IF NOT EXISTS idx_staging_geography      ON benchmark_import_staging(geography);
