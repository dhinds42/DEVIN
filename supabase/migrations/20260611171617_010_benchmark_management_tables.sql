-- ============================================================
-- Migration 010: Benchmark Management Tables
-- ============================================================

-- ── benchmark_sources: add source_type, license_type, update_frequency, active ──

ALTER TABLE benchmark_sources
  ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'api'
    CHECK (source_type IN ('api', 'research_report', 'manual_entry', 'client_data')),
  ADD COLUMN IF NOT EXISTS license_type TEXT NOT NULL DEFAULT 'public'
    CHECK (license_type IN ('public', 'commercial', 'restricted', 'proprietary', 'open_source')),
  ADD COLUMN IF NOT EXISTS update_frequency TEXT NOT NULL DEFAULT 'monthly'
    CHECK (update_frequency IN ('realtime', 'daily', 'weekly', 'monthly', 'quarterly', 'annual', 'on_demand')),
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS contact_name TEXT,
  ADD COLUMN IF NOT EXISTS contact_email TEXT,
  ADD COLUMN IF NOT EXISTS website_url TEXT,
  ADD COLUMN IF NOT EXISTS data_format TEXT DEFAULT 'json'
    CHECK (data_format IN ('json', 'csv', 'xml', 'pdf', 'excel', 'api_response')),
  ADD COLUMN IF NOT EXISTS notes TEXT;

-- Keep `active` in sync with `status`
CREATE OR REPLACE FUNCTION sync_benchmark_source_active()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'active' THEN
    NEW.active := true;
  ELSE
    NEW.active := false;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_benchmark_source_active ON benchmark_sources;
CREATE TRIGGER trg_benchmark_source_active
  BEFORE INSERT OR UPDATE ON benchmark_sources
  FOR EACH ROW EXECUTE FUNCTION sync_benchmark_source_active();

CREATE INDEX IF NOT EXISTS idx_bsrc_source_type ON benchmark_sources(source_type);
CREATE INDEX IF NOT EXISTS idx_bsrc_active ON benchmark_sources(active);

-- Back-fill active column from existing status
UPDATE benchmark_sources SET active = (status = 'active');

-- ── benchmark_categories: add category_name, category_description, display extras ──

ALTER TABLE benchmark_categories
  ADD COLUMN IF NOT EXISTS category_name TEXT,
  ADD COLUMN IF NOT EXISTS category_description TEXT,
  ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS icon_key TEXT,
  ADD COLUMN IF NOT EXISTS color_hex TEXT,
  ADD COLUMN IF NOT EXISTS is_core BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS parent_category_id UUID REFERENCES benchmark_categories(id) ON DELETE SET NULL;

-- Back-fill from existing columns
UPDATE benchmark_categories
SET category_name        = COALESCE(category_name, name),
    category_description = COALESCE(category_description, description)
WHERE category_name IS NULL OR category_description IS NULL;

ALTER TABLE benchmark_categories
  ALTER COLUMN category_name SET DEFAULT '',
  ALTER COLUMN category_name SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bcat_category_name ON benchmark_categories(category_name);
CREATE INDEX IF NOT EXISTS idx_bcat_parent        ON benchmark_categories(parent_category_id);

-- ── benchmark_metrics: add all requested columns ──

ALTER TABLE benchmark_metrics
  ADD COLUMN IF NOT EXISTS source_id UUID REFERENCES benchmark_sources(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES benchmark_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS metric_description TEXT,
  ADD COLUMN IF NOT EXISTS transportation_mode TEXT
    CHECK (transportation_mode IS NULL OR transportation_mode IN (
      'trucking','logistics','freight_brokerage','warehousing','nemt',
      'last_mile_delivery','transit','school_transportation','rail','maritime','aviation','all'
    )),
  ADD COLUMN IF NOT EXISTS industry_segment TEXT,
  ADD COLUMN IF NOT EXISTS benchmark_value NUMERIC,
  ADD COLUMN IF NOT EXISTS healthy_range JSONB,
  ADD COLUMN IF NOT EXISTS watch_range JSONB,
  ADD COLUMN IF NOT EXISTS high_risk_range JSONB,
  ADD COLUMN IF NOT EXISTS reporting_year INTEGER,
  ADD COLUMN IF NOT EXISTS source_reference TEXT,
  ADD COLUMN IF NOT EXISTS confidence_score NUMERIC
    CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 100)),
  ADD COLUMN IF NOT EXISTS formula TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- Back-fill source_id and category_id from benchmark_category_id join
UPDATE benchmark_metrics bm
SET source_id   = bc.source_id,
    category_id = bc.id
FROM benchmark_categories bc
WHERE bm.benchmark_category_id = bc.id
  AND (bm.source_id IS NULL OR bm.category_id IS NULL);

-- Back-fill metric_description from description (existing col is named description)
UPDATE benchmark_metrics
SET metric_description = description
WHERE metric_description IS NULL AND description IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bmet_source_id        ON benchmark_metrics(source_id);
CREATE INDEX IF NOT EXISTS idx_bmet_category_id      ON benchmark_metrics(category_id);
CREATE INDEX IF NOT EXISTS idx_bmet_transport_mode   ON benchmark_metrics(transportation_mode);
CREATE INDEX IF NOT EXISTS idx_bmet_industry_segment ON benchmark_metrics(industry_segment);
CREATE INDEX IF NOT EXISTS idx_bmet_reporting_year   ON benchmark_metrics(reporting_year);
CREATE INDEX IF NOT EXISTS idx_bmet_is_published     ON benchmark_metrics(is_published);

-- ── benchmark_history: add versioning / audit columns ──

ALTER TABLE benchmark_history
  ADD COLUMN IF NOT EXISTS import_job_id UUID,
  ADD COLUMN IF NOT EXISTS version_number INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS is_current BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS change_reason TEXT,
  ADD COLUMN IF NOT EXISTS previous_values JSONB,
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS superseded_by UUID REFERENCES benchmark_history(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS confidence_score NUMERIC
    CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 100));

CREATE INDEX IF NOT EXISTS idx_bhist_import_job  ON benchmark_history(import_job_id);
CREATE INDEX IF NOT EXISTS idx_bhist_is_current  ON benchmark_history(is_current);
CREATE INDEX IF NOT EXISTS idx_bhist_version     ON benchmark_history(metric_id, version_number);
CREATE INDEX IF NOT EXISTS idx_bhist_changed_by  ON benchmark_history(changed_by);

-- ── benchmark_import_jobs: new table ──

CREATE TABLE IF NOT EXISTS benchmark_import_jobs (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  source_id             UUID NOT NULL REFERENCES benchmark_sources(id) ON DELETE RESTRICT,
  initiated_by          UUID REFERENCES profiles(id) ON DELETE SET NULL,
  organization_id       UUID REFERENCES organizations(id) ON DELETE SET NULL,

  import_type           TEXT NOT NULL DEFAULT 'manual'
    CHECK (import_type IN ('api_pull','file_upload','manual_entry','scheduled','webhook')),
  source_type           TEXT NOT NULL DEFAULT 'api'
    CHECK (source_type IN ('api','research_report','manual_entry','client_data')),

  file_name             TEXT,
  file_path             TEXT,
  file_size_bytes       BIGINT,
  mime_type             TEXT,
  original_url          TEXT,
  request_payload       JSONB,

  records_attempted     INTEGER NOT NULL DEFAULT 0,
  records_imported      INTEGER NOT NULL DEFAULT 0,
  records_skipped       INTEGER NOT NULL DEFAULT 0,
  records_failed        INTEGER NOT NULL DEFAULT 0,
  records_pending       INTEGER NOT NULL DEFAULT 0,
  processing_time_ms    INTEGER,

  ai_model_used         TEXT,
  ai_prompt_tokens      INTEGER,
  ai_completion_tokens  INTEGER,
  ai_extracted_data     JSONB,
  ai_confidence_avg     NUMERIC
    CHECK (ai_confidence_avg IS NULL OR (ai_confidence_avg >= 0 AND ai_confidence_avg <= 100)),

  scheduled_at          TIMESTAMPTZ,
  started_at            TIMESTAMPTZ,
  completed_at          TIMESTAMPTZ,
  next_run_at           TIMESTAMPTZ,
  cron_expression       TEXT,

  error_message         TEXT,
  error_details         JSONB,
  warning_messages      TEXT[],
  log_output            TEXT,
  checksum              TEXT,

  requires_approval     BOOLEAN NOT NULL DEFAULT true,
  approved_by           UUID REFERENCES profiles(id) ON DELETE SET NULL,
  approved_at           TIMESTAMPTZ,
  approval_notes        TEXT,

  status                TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','running','completed','partial','failed','cancelled','awaiting_approval')),

  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Wire FK on benchmark_history
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_bhist_import_job'
      AND table_name = 'benchmark_history'
  ) THEN
    ALTER TABLE benchmark_history
      ADD CONSTRAINT fk_bhist_import_job
      FOREIGN KEY (import_job_id) REFERENCES benchmark_import_jobs(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Indexes on import_jobs
CREATE INDEX IF NOT EXISTS idx_bimport_source_id     ON benchmark_import_jobs(source_id);
CREATE INDEX IF NOT EXISTS idx_bimport_status        ON benchmark_import_jobs(status);
CREATE INDEX IF NOT EXISTS idx_bimport_initiated_by  ON benchmark_import_jobs(initiated_by);
CREATE INDEX IF NOT EXISTS idx_bimport_org           ON benchmark_import_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_bimport_type          ON benchmark_import_jobs(import_type);
CREATE INDEX IF NOT EXISTS idx_bimport_created_at    ON benchmark_import_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bimport_scheduled     ON benchmark_import_jobs(scheduled_at)
  WHERE scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bimport_status_pending ON benchmark_import_jobs(status)
  WHERE status IN ('pending','running','awaiting_approval');

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_bimport_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_bimport_updated_at ON benchmark_import_jobs;
CREATE TRIGGER trg_bimport_updated_at
  BEFORE UPDATE ON benchmark_import_jobs
  FOR EACH ROW EXECUTE FUNCTION set_bimport_updated_at();

-- RLS
ALTER TABLE benchmark_import_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_import_jobs" ON benchmark_import_jobs FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')
    )
    OR (
      organization_id IS NOT NULL
      AND organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "insert_import_jobs" ON benchmark_import_jobs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')
    )
  );

CREATE POLICY "update_import_jobs" ON benchmark_import_jobs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')
    )
  );

CREATE POLICY "delete_import_jobs" ON benchmark_import_jobs FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

GRANT SELECT, INSERT, UPDATE ON benchmark_import_jobs TO authenticated;

-- ── Views ──

CREATE OR REPLACE VIEW vw_import_job_summary AS
SELECT
  j.id,
  j.status,
  j.import_type,
  j.source_type,
  j.file_name,
  j.records_attempted,
  j.records_imported,
  j.records_skipped,
  j.records_failed,
  j.records_pending,
  j.processing_time_ms,
  j.ai_confidence_avg,
  j.requires_approval,
  j.approved_at,
  j.scheduled_at,
  j.started_at,
  j.completed_at,
  j.error_message,
  j.created_at,
  j.updated_at,
  s.name        AS source_name,
  s.code        AS source_code,
  s.source_type AS source_category,
  p.first_name || ' ' || p.last_name  AS initiated_by_name,
  ap.first_name || ' ' || ap.last_name AS approved_by_name,
  o.name        AS organization_name,
  CASE
    WHEN j.records_attempted = 0 THEN NULL
    ELSE ROUND((j.records_imported::NUMERIC / j.records_attempted) * 100, 1)
  END AS success_rate_pct,
  CASE
    WHEN j.completed_at IS NOT NULL AND j.started_at IS NOT NULL
    THEN EXTRACT(EPOCH FROM (j.completed_at - j.started_at))::INTEGER
    ELSE NULL
  END AS duration_seconds
FROM benchmark_import_jobs j
JOIN  benchmark_sources  s  ON s.id = j.source_id
LEFT JOIN profiles       p  ON p.id = j.initiated_by
LEFT JOIN profiles       ap ON ap.id = j.approved_by
LEFT JOIN organizations  o  ON o.id = j.organization_id;

GRANT SELECT ON vw_import_job_summary TO authenticated;

CREATE OR REPLACE VIEW vw_benchmark_metric_full AS
SELECT
  m.id                  AS metric_id,
  m.metric_key,
  m.metric_name,
  m.metric_description,
  m.description,
  m.unit,
  m.data_type,
  m.higher_is_better,
  m.transportation_mode,
  m.industry_segment,
  m.benchmark_value,
  m.healthy_range,
  m.watch_range,
  m.high_risk_range,
  m.reporting_year,
  m.source_reference,
  m.confidence_score,
  m.is_published,
  m.status              AS metric_status,
  m.created_at          AS metric_created_at,
  c.id                  AS category_id,
  c.category            AS category_key,
  c.category_name,
  c.category_description,
  c.weight              AS category_weight,
  c.status              AS category_status,
  s.id                  AS source_id,
  s.name                AS source_name,
  s.code                AS source_code,
  s.source_type,
  s.license_type,
  s.update_frequency,
  s.active              AS source_active,
  s.status              AS source_status,
  lh.period_year        AS latest_year,
  lh.period_quarter     AS latest_quarter,
  lh.percentile_25      AS latest_p25,
  lh.percentile_50      AS latest_p50,
  lh.percentile_75      AS latest_p75,
  lh.percentile_90      AS latest_p90,
  lh.sample_size        AS latest_sample_size,
  lh.version_number     AS latest_version
FROM benchmark_metrics m
LEFT JOIN benchmark_categories c
       ON c.id = COALESCE(m.category_id, m.benchmark_category_id)
LEFT JOIN benchmark_sources s
       ON s.id = COALESCE(m.source_id, c.source_id)
LEFT JOIN LATERAL (
  SELECT h.*
  FROM benchmark_history h
  WHERE h.metric_id = m.id
    AND h.status = 'active'
    AND h.is_current = true
  ORDER BY h.period_year DESC, h.period_quarter DESC
  LIMIT 1
) lh ON true;

GRANT SELECT ON vw_benchmark_metric_full TO authenticated;
