
-- ── 1. Expand report_templates ──────────────────────────────────────────────
ALTER TABLE report_templates
  ADD COLUMN IF NOT EXISTS template_type TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS icon TEXT,
  ADD COLUMN IF NOT EXISTS color TEXT;

-- Drop the old report_type CHECK so we can accept free-form template types
ALTER TABLE report_templates DROP CONSTRAINT IF EXISTS report_templates_report_type_check;

-- Backfill template_type from report_type for existing rows
UPDATE report_templates SET template_type = report_type WHERE template_type IS NULL;

-- ── 2. Expand reports.report_type CHECK ─────────────────────────────────────
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_report_type_check;
ALTER TABLE reports ADD CONSTRAINT reports_report_type_check
  CHECK (report_type IN (
    'full','summary','category','benchmark','health_check',
    'benchmark_report','compliance','safety','financial','fleet',
    'tbhi_executive','benchmark_intelligence','benchmark_comparison',
    'industry_position','economic_risk','benchmark_trend',
    'compliance_report','safety_report','fleet_performance',
    'financial_health','workforce','technology',
    'customer_performance','strategic_growth',
    'ai_usage','api_health','workflow_performance',
    'benchmark_source_reliability'
  ));

-- ── 3. Create report_template_sections ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS report_template_sections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id     UUID NOT NULL REFERENCES report_templates(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  section_type    TEXT NOT NULL DEFAULT 'content',
  sort_order      INT  NOT NULL DEFAULT 0,
  content         TEXT,
  is_required     BOOLEAN NOT NULL DEFAULT true,
  config          JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rts_template_id ON report_template_sections(template_id);
CREATE INDEX IF NOT EXISTS idx_rts_sort ON report_template_sections(template_id, sort_order);

ALTER TABLE report_template_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_rts" ON report_template_sections FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_rts" ON report_template_sections FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_rts" ON report_template_sections FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_rts" ON report_template_sections FOR DELETE TO authenticated USING (true);
