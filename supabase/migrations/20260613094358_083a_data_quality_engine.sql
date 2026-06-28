
-- MODULE 7: DATA QUALITY ENGINE
-- Tables: benchmark_quality_runs, benchmark_quality_issues
-- SQL functions for 7 check types + 4 scoring functions

-- ─── benchmark_quality_runs ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS benchmark_quality_runs (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  run_name            text,
  scope               text        NOT NULL DEFAULT 'all',  -- 'all' | 'source' | 'upload'
  scope_value         text,
  status              text        NOT NULL DEFAULT 'running'
                        CHECK (status IN ('running','completed','failed')),
  records_checked     integer     NOT NULL DEFAULT 0,
  issues_found        integer     NOT NULL DEFAULT 0,
  approved_count      integer     NOT NULL DEFAULT 0,
  needs_review_count  integer     NOT NULL DEFAULT 0,
  rejected_count      integer     NOT NULL DEFAULT 0,
  avg_confidence      numeric(5,2),
  avg_quality         numeric(5,2),
  avg_completeness    numeric(5,2),
  avg_reliability     numeric(5,2),
  run_by              text,
  started_at          timestamptz NOT NULL DEFAULT now(),
  completed_at        timestamptz,
  error_message       text
);

ALTER TABLE benchmark_quality_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_quality_runs" ON benchmark_quality_runs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_quality_runs" ON benchmark_quality_runs
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_quality_runs" ON benchmark_quality_runs
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_quality_runs" ON benchmark_quality_runs
  FOR DELETE TO authenticated USING (true);

-- ─── benchmark_quality_issues ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS benchmark_quality_issues (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id              uuid        REFERENCES benchmark_quality_runs(id) ON DELETE CASCADE,
  staging_id          uuid        REFERENCES benchmark_import_staging(id) ON DELETE CASCADE,
  check_type          text        NOT NULL
                        CHECK (check_type IN (
                          'duplicate_record','missing_values','invalid_unit',
                          'outlier','stale_benchmark','invalid_date_range',
                          'missing_source_reference'
                        )),
  severity            text        NOT NULL DEFAULT 'warning'
                        CHECK (severity IN ('critical','warning','info')),
  field_name          text,
  issue_description   text        NOT NULL,
  suggested_action    text,
  auto_correctable    boolean     NOT NULL DEFAULT false,
  duplicate_of_id     uuid,
  confidence_score    numeric(5,2),
  quality_score       numeric(5,2),
  completeness_score  numeric(5,2),
  reliability_score   numeric(5,2),
  output_decision     text        NOT NULL DEFAULT 'needs_review'
                        CHECK (output_decision IN ('approved','needs_review','rejected')),
  resolved            boolean     NOT NULL DEFAULT false,
  resolved_by         text,
  resolved_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE benchmark_quality_issues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_quality_issues" ON benchmark_quality_issues
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_quality_issues" ON benchmark_quality_issues
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_quality_issues" ON benchmark_quality_issues
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_quality_issues" ON benchmark_quality_issues
  FOR DELETE TO authenticated USING (true);

-- ─── benchmark_quality_scores ─────────────────────────────────────────────────
-- Stores per-record computed scores so the UI can display them independently
CREATE TABLE IF NOT EXISTS benchmark_quality_scores (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id              uuid        REFERENCES benchmark_quality_runs(id) ON DELETE CASCADE,
  staging_id          uuid        REFERENCES benchmark_import_staging(id) ON DELETE CASCADE,
  confidence_score    numeric(5,2) NOT NULL DEFAULT 0,
  quality_score       numeric(5,2) NOT NULL DEFAULT 0,
  completeness_score  numeric(5,2) NOT NULL DEFAULT 0,
  reliability_score   numeric(5,2) NOT NULL DEFAULT 0,
  issue_count         integer      NOT NULL DEFAULT 0,
  critical_count      integer      NOT NULL DEFAULT 0,
  output_decision     text         NOT NULL DEFAULT 'needs_review'
                        CHECK (output_decision IN ('approved','needs_review','rejected')),
  created_at          timestamptz  NOT NULL DEFAULT now(),
  UNIQUE (run_id, staging_id)
);

ALTER TABLE benchmark_quality_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_quality_scores" ON benchmark_quality_scores
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_quality_scores" ON benchmark_quality_scores
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_quality_scores" ON benchmark_quality_scores
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_quality_scores" ON benchmark_quality_scores
  FOR DELETE TO authenticated USING (true);

-- ─── INDEXES ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_quality_issues_run_id     ON benchmark_quality_issues(run_id);
CREATE INDEX IF NOT EXISTS idx_quality_issues_staging_id ON benchmark_quality_issues(staging_id);
CREATE INDEX IF NOT EXISTS idx_quality_issues_check_type ON benchmark_quality_issues(check_type);
CREATE INDEX IF NOT EXISTS idx_quality_issues_severity   ON benchmark_quality_issues(severity);
CREATE INDEX IF NOT EXISTS idx_quality_scores_run_id     ON benchmark_quality_scores(run_id);
CREATE INDEX IF NOT EXISTS idx_quality_scores_staging_id ON benchmark_quality_scores(staging_id);

-- ─── CHECK 1: DUPLICATE RECORDS ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_duplicate_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
BEGIN
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, duplicate_of_id, output_decision)
  SELECT
    p_run_id,
    s.id,
    'duplicate_record',
    'critical',
    'metric_name, source_name, report_year',
    format('Duplicate record detected: same metric "%s" from "%s" (%s)', s.metric_name, s.source_name, s.report_year),
    'Review and remove duplicate — keep the record with higher confidence score',
    (SELECT id FROM benchmark_import_staging s2
     WHERE s2.metric_name = s.metric_name
       AND s2.source_name = s.source_name
       AND s2.report_year = s.report_year
       AND s2.id < s.id
       AND (p_scope = 'all' OR (p_scope = 'source' AND s2.source_name = p_scope_value))
     LIMIT 1),
    'rejected'
  FROM benchmark_import_staging s
  WHERE (p_scope = 'all'
         OR (p_scope = 'source' AND s.source_name = p_scope_value)
         OR (p_scope = 'upload' AND s.upload_id::text = p_scope_value))
    AND EXISTS (
      SELECT 1 FROM benchmark_import_staging s2
      WHERE s2.metric_name = s.metric_name
        AND s2.source_name = s.source_name
        AND s2.report_year = s.report_year
        AND s2.id < s.id
        AND (p_scope = 'all' OR (p_scope = 'source' AND s2.source_name = p_scope_value))
    );
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ─── CHECK 2: MISSING VALUES ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_missing_values_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  v_inserted integer;
BEGIN
  -- metric_name missing (critical)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_values', 'critical', 'metric_name',
    'Required field metric_name is empty or null',
    'Provide a descriptive metric name before approving', 'rejected'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND (s.metric_name IS NULL OR trim(s.metric_name) = '');
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- extracted_value/benchmark_value missing (warning)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_values', 'warning', 'benchmark_value',
    'Benchmark value is empty — metric has no extractable numeric or text value',
    'Manually enter benchmark value or re-extract from source document', 'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND (s.extracted_value IS NULL OR trim(s.extracted_value) = '')
    AND (s.value_numeric IS NULL);
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- source_name missing (critical)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_values', 'critical', 'source_name',
    'Source name is missing — cannot validate provenance',
    'Link record to a benchmark source or provide source_name', 'rejected'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND (s.source_name IS NULL OR trim(s.source_name) = '');
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- unit missing (warning)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_values', 'warning', 'unit',
    'Unit of measurement is missing',
    'Add unit (e.g., cents/mile, %, $/hr) for proper benchmark comparison', 'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND (s.unit IS NULL OR trim(s.unit) = '');
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- transportation_mode missing (info)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_values', 'info', 'transportation_mode',
    'Transportation mode not specified — affects segmentation accuracy',
    'Set transportation_mode to TL, LTL, Rail, Air, or Ocean', 'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND (s.transportation_mode IS NULL OR trim(s.transportation_mode) = '');
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  RETURN v_count;
END;
$$;

-- ─── CHECK 3: INVALID UNITS ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_invalid_unit_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
BEGIN
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, auto_correctable, output_decision)
  SELECT
    p_run_id, s.id, 'invalid_unit', 'warning', 'unit',
    format('Non-standard unit "%s" — may not be comparable across sources', s.unit),
    'Normalize to standard unit: %, $/mile, cents/mile, $/hr, index, ratio, days, lbs, miles',
    true,
    'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.unit IS NOT NULL
    AND trim(lower(s.unit)) NOT IN (
      '%','percent','ratio','index','score',
      '$/mile','cents/mile','$/ton-mile','$/cwt',
      '$/hr','$/hour','$/day',
      'days','hours','minutes',
      'lbs','tons','miles','km',
      'mpg','mpge',
      'n/a','—','-'
    );
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ─── CHECK 4: OUTLIERS ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_outlier_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
BEGIN
  -- Flag records whose value_numeric is > 3 std deviations from mean within same metric_name group
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT
    p_run_id, s.id, 'outlier', 'warning', 'value_numeric',
    format('Value %.4f is an outlier for metric "%s" (mean=%.4f, stddev=%.4f)',
      s.value_numeric, s.metric_name, stats.mean_val, stats.std_val),
    'Verify source document — value may be extracted incorrectly or use different units',
    'needs_review'
  FROM benchmark_import_staging s
  JOIN (
    SELECT
      metric_name,
      AVG(value_numeric)    AS mean_val,
      STDDEV(value_numeric) AS std_val
    FROM benchmark_import_staging
    WHERE value_numeric IS NOT NULL
    GROUP BY metric_name
    HAVING STDDEV(value_numeric) > 0 AND COUNT(*) >= 3
  ) stats ON stats.metric_name = s.metric_name
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.value_numeric IS NOT NULL
    AND ABS(s.value_numeric - stats.mean_val) > 3 * stats.std_val;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ─── CHECK 5: STALE BENCHMARKS ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_stale_benchmark_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count    integer := 0;
  v_inserted integer;
  v_cur_year integer := EXTRACT(YEAR FROM now())::integer;
BEGIN
  -- Critical: older than 5 years
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'stale_benchmark', 'critical', 'report_year',
    format('Benchmark is %s years old (report_year=%s) — may not reflect current industry conditions',
      v_cur_year - s.report_year, s.report_year),
    'Source a more recent benchmark report for this metric (within 3 years preferred)',
    'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.report_year IS NOT NULL
    AND (v_cur_year - s.report_year) > 5;
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- Warning: 3-5 years old
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'stale_benchmark', 'warning', 'report_year',
    format('Benchmark is %s years old (report_year=%s) — consider sourcing a newer report',
      v_cur_year - s.report_year, s.report_year),
    'Verify if a more recent edition of this benchmark report is available',
    'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.report_year IS NOT NULL
    AND (v_cur_year - s.report_year) BETWEEN 3 AND 5;
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  RETURN v_count;
END;
$$;

-- ─── CHECK 6: INVALID DATE RANGES ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_date_range_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count    integer := 0;
  v_inserted integer;
  v_cur_year integer := EXTRACT(YEAR FROM now())::integer;
BEGIN
  -- Future year (impossible)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'invalid_date_range', 'critical', 'report_year',
    format('Report year %s is in the future — extraction error', s.report_year),
    'Correct report_year to match the actual publication date of the source document',
    'rejected'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.report_year IS NOT NULL
    AND s.report_year > v_cur_year;
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- Very old year (before 1980)
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'invalid_date_range', 'warning', 'report_year',
    format('Report year %s is before 1980 — likely an extraction error', s.report_year),
    'Verify report year from source document cover page or publication metadata',
    'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.report_year IS NOT NULL
    AND s.report_year < 1980;
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- report_year is null but reporting_period exists
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'invalid_date_range', 'info', 'report_year',
    'Report year is missing — reporting_period present but year not extracted',
    'Parse year from reporting_period field or re-extract from document',
    'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.report_year IS NULL
    AND s.reporting_period IS NOT NULL;
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  RETURN v_count;
END;
$$;

-- ─── CHECK 7: MISSING SOURCE REFERENCES ───────────────────────────────────────
CREATE OR REPLACE FUNCTION run_missing_source_check(p_run_id uuid, p_scope text DEFAULT 'all', p_scope_value text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count    integer := 0;
  v_inserted integer;
BEGIN
  -- No source_id linked to benchmark_sources
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_source_reference', 'warning', 'source_id',
    format('No benchmark source record linked — source_name="%s" is unverified', s.source_name),
    'Link to an existing benchmark source in the Sources table or create a new source entry',
    'needs_review'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.source_id IS NULL;
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  -- source_id exists but doesn't resolve
  INSERT INTO benchmark_quality_issues
    (run_id, staging_id, check_type, severity, field_name, issue_description, suggested_action, output_decision)
  SELECT p_run_id, s.id, 'missing_source_reference', 'critical', 'source_id',
    format('source_id "%s" does not exist in benchmark_sources — broken reference', s.source_id),
    'Remove or correct the source_id to point to a valid benchmark source record',
    'rejected'
  FROM benchmark_import_staging s
  WHERE (p_scope='all' OR (p_scope='source' AND s.source_name=p_scope_value) OR (p_scope='upload' AND s.upload_id::text=p_scope_value))
    AND s.source_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM benchmark_sources WHERE id = s.source_id);
  GET DIAGNOSTICS v_inserted = ROW_COUNT; v_count := v_count + v_inserted;

  RETURN v_count;
END;
$$;

-- ─── SCORE COMPUTATION ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION compute_quality_scores(p_run_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO benchmark_quality_scores
    (run_id, staging_id, confidence_score, quality_score, completeness_score, reliability_score,
     issue_count, critical_count, output_decision)
  SELECT
    p_run_id,
    s.id,
    -- Confidence Score: direct from extraction (0–100)
    LEAST(100, GREATEST(0, COALESCE(s.confidence_score * 100, 50)))::numeric(5,2),

    -- Quality Score: penalise for each issue found (start 100, -20 critical, -10 warning, -3 info)
    GREATEST(0,
      100.0
      - COALESCE(issue_counts.critical_cnt, 0) * 20
      - COALESCE(issue_counts.warning_cnt,  0) * 10
      - COALESCE(issue_counts.info_cnt,     0) *  3
    )::numeric(5,2),

    -- Completeness Score: % of key fields present
    (
      (CASE WHEN s.metric_name        IS NOT NULL AND trim(s.metric_name)    <> '' THEN 1 ELSE 0 END +
       CASE WHEN s.metric_description IS NOT NULL AND trim(s.metric_description) <> '' THEN 1 ELSE 0 END +
       CASE WHEN (s.extracted_value   IS NOT NULL OR s.value_numeric IS NOT NULL)     THEN 1 ELSE 0 END +
       CASE WHEN s.unit               IS NOT NULL AND trim(s.unit)         <> '' THEN 1 ELSE 0 END +
       CASE WHEN s.source_name        IS NOT NULL AND trim(s.source_name)  <> '' THEN 1 ELSE 0 END +
       CASE WHEN s.report_year        IS NOT NULL                               THEN 1 ELSE 0 END +
       CASE WHEN s.transportation_mode IS NOT NULL                              THEN 1 ELSE 0 END +
       CASE WHEN s.reporting_period   IS NOT NULL                               THEN 1 ELSE 0 END)::numeric / 8.0 * 100.0
    )::numeric(5,2),

    -- Reliability Score: based on source linkage + confidence + age
    LEAST(100, GREATEST(0,
      (CASE WHEN s.source_id IS NOT NULL THEN 30 ELSE 0 END) +
      (CASE WHEN s.confidence_score >= 0.85 THEN 30
            WHEN s.confidence_score >= 0.70 THEN 20
            WHEN s.confidence_score >= 0.50 THEN 10
            ELSE 5 END) +
      (CASE WHEN s.report_year IS NOT NULL AND (EXTRACT(YEAR FROM now())::integer - s.report_year) <= 2 THEN 25
            WHEN s.report_year IS NOT NULL AND (EXTRACT(YEAR FROM now())::integer - s.report_year) <= 5 THEN 15
            WHEN s.report_year IS NOT NULL THEN 5
            ELSE 0 END) +
      (CASE WHEN s.source_name IS NOT NULL AND trim(s.source_name) <> '' THEN 15 ELSE 0 END)
    ))::numeric(5,2),

    COALESCE(issue_counts.total_cnt, 0),
    COALESCE(issue_counts.critical_cnt, 0),

    -- Output Decision
    CASE
      WHEN COALESCE(issue_counts.critical_cnt, 0) > 0 THEN 'rejected'
      WHEN COALESCE(issue_counts.warning_cnt, 0) > 0  THEN 'needs_review'
      ELSE 'approved'
    END

  FROM benchmark_import_staging s
  JOIN benchmark_quality_runs r ON r.id = p_run_id
  LEFT JOIN (
    SELECT
      qi.staging_id,
      COUNT(*)                                             AS total_cnt,
      COUNT(*) FILTER (WHERE qi.severity = 'critical')    AS critical_cnt,
      COUNT(*) FILTER (WHERE qi.severity = 'warning')     AS warning_cnt,
      COUNT(*) FILTER (WHERE qi.severity = 'info')        AS info_cnt
    FROM benchmark_quality_issues qi
    WHERE qi.run_id = p_run_id
    GROUP BY qi.staging_id
  ) issue_counts ON issue_counts.staging_id = s.id
  WHERE (r.scope = 'all'
         OR (r.scope = 'source' AND s.source_name = r.scope_value)
         OR (r.scope = 'upload' AND s.upload_id::text = r.scope_value))
  ON CONFLICT (run_id, staging_id) DO UPDATE SET
    confidence_score   = EXCLUDED.confidence_score,
    quality_score      = EXCLUDED.quality_score,
    completeness_score = EXCLUDED.completeness_score,
    reliability_score  = EXCLUDED.reliability_score,
    issue_count        = EXCLUDED.issue_count,
    critical_count     = EXCLUDED.critical_count,
    output_decision    = EXCLUDED.output_decision;
END;
$$;

-- ─── MASTER RUN FUNCTION ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_data_quality_engine(
  p_scope       text DEFAULT 'all',
  p_scope_value text DEFAULT NULL,
  p_run_by      text DEFAULT 'system'
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_run_id      uuid;
  v_total       integer := 0;
  v_issues      integer := 0;
  v_n           integer;
BEGIN
  -- Create the run record
  INSERT INTO benchmark_quality_runs (scope, scope_value, run_by, status)
  VALUES (p_scope, p_scope_value, p_run_by, 'running')
  RETURNING id INTO v_run_id;

  -- Count checked records
  SELECT COUNT(*) INTO v_total
  FROM benchmark_import_staging s
  WHERE (p_scope = 'all'
         OR (p_scope = 'source' AND s.source_name = p_scope_value)
         OR (p_scope = 'upload' AND s.upload_id::text = p_scope_value));

  -- Run all 7 checks
  v_n := run_duplicate_check(v_run_id, p_scope, p_scope_value);         v_issues := v_issues + v_n;
  v_n := run_missing_values_check(v_run_id, p_scope, p_scope_value);    v_issues := v_issues + v_n;
  v_n := run_invalid_unit_check(v_run_id, p_scope, p_scope_value);      v_issues := v_issues + v_n;
  v_n := run_outlier_check(v_run_id, p_scope, p_scope_value);           v_issues := v_issues + v_n;
  v_n := run_stale_benchmark_check(v_run_id, p_scope, p_scope_value);   v_issues := v_issues + v_n;
  v_n := run_date_range_check(v_run_id, p_scope, p_scope_value);        v_issues := v_issues + v_n;
  v_n := run_missing_source_check(v_run_id, p_scope, p_scope_value);    v_issues := v_issues + v_n;

  -- Compute per-record scores
  PERFORM compute_quality_scores(v_run_id);

  -- Update run summary
  UPDATE benchmark_quality_runs
  SET
    status             = 'completed',
    records_checked    = v_total,
    issues_found       = v_issues,
    approved_count     = (SELECT COUNT(*) FROM benchmark_quality_scores WHERE run_id = v_run_id AND output_decision = 'approved'),
    needs_review_count = (SELECT COUNT(*) FROM benchmark_quality_scores WHERE run_id = v_run_id AND output_decision = 'needs_review'),
    rejected_count     = (SELECT COUNT(*) FROM benchmark_quality_scores WHERE run_id = v_run_id AND output_decision = 'rejected'),
    avg_confidence     = (SELECT AVG(confidence_score)   FROM benchmark_quality_scores WHERE run_id = v_run_id),
    avg_quality        = (SELECT AVG(quality_score)      FROM benchmark_quality_scores WHERE run_id = v_run_id),
    avg_completeness   = (SELECT AVG(completeness_score) FROM benchmark_quality_scores WHERE run_id = v_run_id),
    avg_reliability    = (SELECT AVG(reliability_score)  FROM benchmark_quality_scores WHERE run_id = v_run_id),
    completed_at       = now()
  WHERE id = v_run_id;

  RETURN v_run_id;

EXCEPTION WHEN OTHERS THEN
  UPDATE benchmark_quality_runs
  SET status = 'failed', error_message = SQLERRM, completed_at = now()
  WHERE id = v_run_id;
  RAISE;
END;
$$;

-- ─── QUALITY SUMMARY VIEW ─────────────────────────────────────────────────────
CREATE OR REPLACE VIEW benchmark_quality_run_detail AS
SELECT
  r.id            AS run_id,
  r.scope,
  r.scope_value,
  r.status,
  r.records_checked,
  r.issues_found,
  r.approved_count,
  r.needs_review_count,
  r.rejected_count,
  r.avg_confidence,
  r.avg_quality,
  r.avg_completeness,
  r.avg_reliability,
  r.run_by,
  r.started_at,
  r.completed_at,
  r.error_message,
  (r.completed_at - r.started_at) AS duration
FROM benchmark_quality_runs r
ORDER BY r.started_at DESC;

GRANT SELECT ON benchmark_quality_run_detail TO authenticated;

-- Issues per check type for the latest run
CREATE OR REPLACE VIEW benchmark_quality_check_summary AS
SELECT
  qi.run_id,
  qi.check_type,
  COUNT(*)                                          AS total_issues,
  COUNT(*) FILTER (WHERE qi.severity = 'critical') AS critical_count,
  COUNT(*) FILTER (WHERE qi.severity = 'warning')  AS warning_count,
  COUNT(*) FILTER (WHERE qi.severity = 'info')     AS info_count,
  COUNT(*) FILTER (WHERE qi.resolved = true)       AS resolved_count,
  COUNT(*) FILTER (WHERE qi.output_decision = 'rejected')     AS rejected_count,
  COUNT(*) FILTER (WHERE qi.output_decision = 'needs_review') AS needs_review_count,
  COUNT(*) FILTER (WHERE qi.output_decision = 'approved')     AS approved_count
FROM benchmark_quality_issues qi
GROUP BY qi.run_id, qi.check_type;

GRANT SELECT ON benchmark_quality_check_summary TO authenticated;
