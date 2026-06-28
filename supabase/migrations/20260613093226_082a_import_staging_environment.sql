-- MODULE 6: Import Staging Environment
-- Adds MODULE 6 canonical field names as columns where aliases differ,
-- and creates the staging view with proper MODULE 6 field names.

-- Add metric_definition as a proper column (synced from metric_description)
ALTER TABLE benchmark_import_staging
  ADD COLUMN IF NOT EXISTS metric_definition text,
  ADD COLUMN IF NOT EXISTS benchmark_value   text;

-- Backfill from existing columns
UPDATE benchmark_import_staging
  SET metric_definition = metric_description
  WHERE metric_definition IS NULL AND metric_description IS NOT NULL;

UPDATE benchmark_import_staging
  SET benchmark_value = extracted_value
  WHERE benchmark_value IS NULL AND extracted_value IS NOT NULL;

-- Trigger: keep metric_definition + benchmark_value in sync with their source columns
CREATE OR REPLACE FUNCTION sync_staging_aliases() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- incoming writes to canonical names → propagate to legacy columns
  IF NEW.metric_definition IS DISTINCT FROM OLD.metric_definition THEN
    NEW.metric_description := NEW.metric_definition;
  ELSIF NEW.metric_description IS DISTINCT FROM OLD.metric_description THEN
    NEW.metric_definition := NEW.metric_description;
  END IF;

  IF NEW.benchmark_value IS DISTINCT FROM OLD.benchmark_value THEN
    NEW.extracted_value := NEW.benchmark_value;
  ELSIF NEW.extracted_value IS DISTINCT FROM OLD.extracted_value THEN
    NEW.benchmark_value := NEW.extracted_value;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_staging_aliases ON benchmark_import_staging;
CREATE TRIGGER trg_sync_staging_aliases
  BEFORE INSERT OR UPDATE ON benchmark_import_staging
  FOR EACH ROW EXECUTE FUNCTION sync_staging_aliases();

-- MODULE 6 canonical view with proper field names
CREATE OR REPLACE VIEW benchmark_import_staging_m6 AS
SELECT
  id                AS staging_id,
  upload_id         AS file_id,
  source_id,
  source_name,
  report_name,
  report_year,
  metric_name,
  COALESCE(metric_definition, metric_description) AS metric_definition,
  COALESCE(benchmark_value, extracted_value)       AS benchmark_value,
  value_numeric,
  unit,
  transportation_mode,
  industry_segment,
  geography,
  COALESCE(reporting_period, period_label)         AS reporting_period,
  page_number,
  table_reference,
  confidence_score,
  data_quality_score,
  extraction_method,
  quality_issues,
  staging_status,
  review_status,
  approved_by,
  approved_at,
  rejection_reason,
  review_notes,
  reviewed_by,
  reviewed_at,
  source_type,
  created_at,
  updated_at
FROM benchmark_import_staging;

GRANT SELECT ON benchmark_import_staging_m6 TO authenticated;

-- Staging stats function for dashboard
CREATE OR REPLACE FUNCTION get_staging_stats()
RETURNS TABLE(
  total          bigint,
  pending        bigint,
  needs_review   bigint,
  approved       bigint,
  rejected       bigint,
  imported       bigint,
  avg_confidence numeric,
  avg_quality    numeric,
  high_conf      bigint
) LANGUAGE sql SECURITY DEFINER AS $$
  SELECT
    COUNT(*)                                                           AS total,
    COUNT(*) FILTER (WHERE staging_status = 'pending')                AS pending,
    COUNT(*) FILTER (WHERE review_status  = 'needs_review')           AS needs_review,
    COUNT(*) FILTER (WHERE staging_status = 'approved')               AS approved,
    COUNT(*) FILTER (WHERE staging_status = 'rejected')               AS rejected,
    COUNT(*) FILTER (WHERE staging_status = 'imported')               AS imported,
    ROUND(AVG(confidence_score)::numeric, 3)                          AS avg_confidence,
    ROUND(AVG(data_quality_score)::numeric, 1)                        AS avg_quality,
    COUNT(*) FILTER (WHERE confidence_score >= 0.8)                   AS high_conf
  FROM benchmark_import_staging;
$$;

GRANT EXECUTE ON FUNCTION get_staging_stats() TO authenticated;
