-- report_templates table
CREATE TABLE IF NOT EXISTS report_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name            TEXT NOT NULL,
  report_type     TEXT NOT NULL,
  description     TEXT,
  config          JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_default      BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rtempl_org_type ON report_templates(organization_id, report_type);

ALTER TABLE report_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rtempl_select" ON report_templates FOR SELECT TO authenticated USING (
  organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
);
CREATE POLICY "rtempl_insert" ON report_templates FOR INSERT TO authenticated WITH CHECK (
  organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
);
CREATE POLICY "rtempl_update" ON report_templates FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')))
  WITH CHECK (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "rtempl_delete" ON report_templates FOR DELETE TO authenticated USING (
  organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON report_templates TO authenticated;

-- Add template_id + extend report types
ALTER TABLE reports ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES report_templates(id) ON DELETE SET NULL;

DO $$ BEGIN
  ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_report_type_check;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

ALTER TABLE reports ADD CONSTRAINT reports_report_type_check
  CHECK (report_type IN ('full','summary','category','benchmark','health_check','benchmark_report','compliance','safety','financial','fleet'));
