-- Create assessments table
CREATE TABLE assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  consultant_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_progress', 'completed', 'reviewed')),
  transportation_mode TEXT NOT NULL CHECK (transportation_mode IN (
    'trucking', 'logistics', 'freight_brokerage', 'warehousing', 'nemt',
    'last_mile_delivery', 'transit', 'school_transportation', 'rail', 'maritime', 'aviation'
  )),
  overall_score INTEGER,
  category_scores JSONB NOT NULL DEFAULT '{}',
  ai_findings JSONB DEFAULT '[]',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_assessments_org ON assessments(organization_id);
CREATE INDEX idx_assessments_consultant ON assessments(consultant_id);
CREATE INDEX idx_assessments_status ON assessments(status);

ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_assessments" ON assessments FOR SELECT
  TO authenticated USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
    OR consultant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "insert_own_assessments" ON assessments FOR INSERT
  TO authenticated WITH CHECK (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "update_own_assessments" ON assessments FOR UPDATE
  TO authenticated USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "delete_own_assessments" ON assessments FOR DELETE
  TO authenticated USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'consultant'))
  );

-- Create assessment questions table
CREATE TABLE assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN (
    'operations', 'financial_performance', 'fleet_management', 'compliance', 'safety',
    'workforce', 'technology', 'customer_performance', 'profitability',
    'leadership', 'growth_readiness', 'business_resilience'
  )),
  transportation_mode TEXT NOT NULL CHECK (transportation_mode IN (
    'trucking', 'logistics', 'freight_brokerage', 'warehousing', 'nemt',
    'last_mile_delivery', 'transit', 'school_transportation', 'rail', 'maritime', 'aviation'
  )),
  question_text TEXT NOT NULL,
  description TEXT,
  weight REAL NOT NULL DEFAULT 1.0,
  evidence_required BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_questions_category_mode ON assessment_questions(category, transportation_mode);

-- Create assessment responses table
CREATE TABLE assessment_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
  response_value INTEGER NOT NULL CHECK (response_value >= 0 AND response_value <= 100),
  evidence_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(assessment_id, question_id)
);

CREATE INDEX idx_responses_assessment ON assessment_responses(assessment_id);

ALTER TABLE assessment_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_responses" ON assessment_responses FOR SELECT
  TO authenticated USING (
    assessment_id IN (
      SELECT a.id FROM assessments a WHERE a.organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "insert_own_responses" ON assessment_responses FOR INSERT
  TO authenticated WITH CHECK (
    assessment_id IN (
      SELECT a.id FROM assessments a WHERE a.organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "update_own_responses" ON assessment_responses FOR UPDATE
  TO authenticated USING (
    assessment_id IN (
      SELECT a.id FROM assessments a WHERE a.organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "delete_own_responses" ON assessment_responses FOR DELETE
  TO authenticated USING (
    assessment_id IN (
      SELECT a.id FROM assessments a WHERE a.organization_id IN (
        SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
      )
    )
  );
