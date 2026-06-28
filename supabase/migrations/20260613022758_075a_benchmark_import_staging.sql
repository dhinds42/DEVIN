
-- benchmark_import_staging: extracted metric rows awaiting review
CREATE TABLE IF NOT EXISTS benchmark_import_staging (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id           uuid REFERENCES benchmark_file_uploads(id) ON DELETE CASCADE,
  source_name         text NOT NULL,
  report_name         text NOT NULL,
  report_year         integer,
  transportation_mode text,
  metric_name         text NOT NULL,
  metric_category     text,
  value_raw           text,
  value_numeric       numeric,
  unit                text,
  percentile_label    text,
  period_label        text,
  confidence_score    numeric(5,2),
  extraction_method   text CHECK (extraction_method IN ('csv_parse','json_parse','xml_parse','pdf_estimate','xlsx_estimate','manual')),
  data_quality_score  numeric(5,2),
  quality_issues      jsonb,
  staging_status      text NOT NULL DEFAULT 'pending'
    CHECK (staging_status IN ('pending','approved','rejected','imported','skipped')),
  rejection_reason    text,
  review_notes        text,
  reviewed_by         text,
  reviewed_at         timestamptz,
  benchmark_history_id uuid,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE benchmark_import_staging ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_benchmark_import_staging" ON benchmark_import_staging
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_benchmark_import_staging" ON benchmark_import_staging
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- rejected_imports: permanent log of rejected staging records
CREATE TABLE IF NOT EXISTS rejected_imports (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id           uuid REFERENCES benchmark_file_uploads(id) ON DELETE SET NULL,
  staging_id          uuid,
  source_name         text NOT NULL,
  report_name         text,
  metric_name         text,
  value_raw           text,
  rejection_reason    text NOT NULL,
  rejected_by         text,
  quality_issues      jsonb,
  original_data       jsonb,
  created_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE rejected_imports ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_rejected_imports" ON rejected_imports
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_rejected_imports" ON rejected_imports
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- pipeline_run_log: audit trail for every workflow execution
CREATE TABLE IF NOT EXISTS pipeline_run_log (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id       uuid REFERENCES benchmark_file_uploads(id) ON DELETE CASCADE,
  step_number     integer NOT NULL,
  step_name       text NOT NULL,
  step_status     text NOT NULL CHECK (step_status IN ('pending','running','completed','failed','skipped')),
  started_at      timestamptz,
  completed_at    timestamptz,
  duration_ms     integer,
  records_in      integer,
  records_out     integer,
  error_message   text,
  metadata        jsonb,
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE pipeline_run_log ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_pipeline_run_log" ON pipeline_run_log
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_pipeline_run_log" ON pipeline_run_log
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('admin','consultant')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
