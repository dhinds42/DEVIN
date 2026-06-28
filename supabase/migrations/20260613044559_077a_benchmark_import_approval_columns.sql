-- Add assignment columns to benchmark_import_staging
ALTER TABLE benchmark_import_staging
  ADD COLUMN IF NOT EXISTS category_id   uuid REFERENCES benchmark_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS indicator_id  uuid REFERENCES indicator_dictionary(id)  ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS peer_group_id uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS promoted_metric_id  uuid REFERENCES benchmark_metrics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS promoted_history_id uuid REFERENCES benchmark_history(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS send_back_reason text,
  ADD COLUMN IF NOT EXISTS promoted_at timestamptz;

-- Expand staging_status to include sent_back
ALTER TABLE benchmark_import_staging
  DROP CONSTRAINT IF EXISTS benchmark_import_staging_staging_status_check;

ALTER TABLE benchmark_import_staging
  ADD CONSTRAINT benchmark_import_staging_staging_status_check
  CHECK (staging_status IN ('pending','approved','rejected','imported','skipped','sent_back'));

-- Indexes for assignment columns
CREATE INDEX IF NOT EXISTS idx_staging_category_id   ON benchmark_import_staging(category_id);
CREATE INDEX IF NOT EXISTS idx_staging_indicator_id  ON benchmark_import_staging(indicator_id);
CREATE INDEX IF NOT EXISTS idx_staging_peer_group_id ON benchmark_import_staging(peer_group_id);
CREATE INDEX IF NOT EXISTS idx_staging_promoted_at   ON benchmark_import_staging(promoted_at);
