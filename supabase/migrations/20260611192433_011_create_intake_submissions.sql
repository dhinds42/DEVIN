-- Create intake_submissions table to store Transportation Health Check form data
CREATE TABLE intake_submissions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by          UUID NOT NULL REFERENCES profiles(id),
  assessment_id       UUID REFERENCES assessments(id) ON DELETE SET NULL,
  transportation_mode TEXT NOT NULL CHECK (transportation_mode IN (
    'trucking', 'logistics', 'freight_brokerage', 'warehousing', 'nemt',
    'last_mile_delivery', 'transit', 'school_transportation', 'rail', 'maritime', 'aviation'
  )),
  status              TEXT NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'in_progress', 'submitted')),
  section_data        JSONB NOT NULL DEFAULT '{}',
  completed_sections  TEXT[] NOT NULL DEFAULT '{}',
  current_section     TEXT NOT NULL DEFAULT 'company_profile',
  last_saved_at       TIMESTAMPTZ,
  submitted_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_intake_org      ON intake_submissions(organization_id);
CREATE INDEX idx_intake_created  ON intake_submissions(created_by);
CREATE INDEX idx_intake_status   ON intake_submissions(status);
CREATE INDEX idx_intake_mode     ON intake_submissions(transportation_mode);

ALTER TABLE intake_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "intake_select" ON intake_submissions FOR SELECT
  TO authenticated USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "intake_insert" ON intake_submissions FOR INSERT
  TO authenticated WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "intake_update" ON intake_submissions FOR UPDATE
  TO authenticated USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "intake_delete" ON intake_submissions FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_intake_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_intake_updated_at
  BEFORE UPDATE ON intake_submissions
  FOR EACH ROW EXECUTE FUNCTION set_intake_updated_at();
