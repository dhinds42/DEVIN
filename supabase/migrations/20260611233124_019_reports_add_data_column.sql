-- Add structured report data + health_check type to reports table

ALTER TABLE reports ADD COLUMN IF NOT EXISTS report_data JSONB;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS transportation_mode TEXT;

-- Extend report_type CHECK to include health_check
DO $$ BEGIN
  ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_report_type_check;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

ALTER TABLE reports
  ADD CONSTRAINT reports_report_type_check
  CHECK (report_type IN ('full', 'summary', 'category', 'benchmark', 'health_check'));

-- Index for fast lookup of health check reports
CREATE INDEX IF NOT EXISTS idx_reports_type_org ON reports(organization_id, report_type);

GRANT SELECT, INSERT, UPDATE ON reports TO authenticated;
