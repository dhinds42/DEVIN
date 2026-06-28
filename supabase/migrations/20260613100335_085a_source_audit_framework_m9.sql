
-- MODULE 9: SOURCE AUDIT FRAMEWORK
-- Add last_reviewed as an alias column for last_checked per MODULE 9 spec.
-- The table already has all other required fields from migration 067a.

ALTER TABLE source_audit_catalog
  ADD COLUMN IF NOT EXISTS last_reviewed date;

-- Backfill from last_checked
UPDATE source_audit_catalog
SET last_reviewed = last_checked
WHERE last_reviewed IS NULL AND last_checked IS NOT NULL;

-- Bidirectional sync: keep last_reviewed and last_checked in sync
CREATE OR REPLACE FUNCTION sync_source_audit_reviewed()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.last_reviewed IS DISTINCT FROM OLD.last_reviewed THEN
    NEW.last_checked := NEW.last_reviewed;
  ELSIF NEW.last_checked IS DISTINCT FROM OLD.last_checked THEN
    NEW.last_reviewed := NEW.last_checked;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_source_audit_reviewed ON source_audit_catalog;
CREATE TRIGGER trg_sync_source_audit_reviewed
  BEFORE INSERT OR UPDATE ON source_audit_catalog
  FOR EACH ROW EXECUTE FUNCTION sync_source_audit_reviewed();

-- update_frequency view alias for refresh_frequency + source_audit_id as PK exposed
-- Canonical MODULE 9 view
CREATE OR REPLACE VIEW source_audit_catalog_m9 AS
SELECT
  source_audit_id,
  source_name,
  dataset_name,
  owner,
  website_url,
  api_available,
  refresh_frequency  AS update_frequency,
  historical_depth,
  geography,
  reliability_score,
  schema_stability,
  tbhi_priority_score,
  COALESCE(last_reviewed, last_checked) AS last_reviewed,
  -- additional enriched fields
  mode,
  submode,
  api_url,
  access_method,
  auth_required,
  kpi_domain,
  grain,
  benchmark_source_id,
  notes,
  status,
  created_at,
  updated_at
FROM source_audit_catalog;

GRANT SELECT ON source_audit_catalog_m9 TO authenticated;
