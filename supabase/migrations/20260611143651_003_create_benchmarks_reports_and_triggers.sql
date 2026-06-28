-- Create benchmark data table
CREATE TABLE benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transportation_mode TEXT NOT NULL CHECK (transportation_mode IN (
    'trucking', 'logistics', 'freight_brokerage', 'warehousing', 'nemt',
    'last_mile_delivery', 'transit', 'school_transportation', 'rail', 'maritime', 'aviation'
  )),
  category TEXT NOT NULL CHECK (category IN (
    'operations', 'financial_performance', 'fleet_management', 'compliance', 'safety',
    'workforce', 'technology', 'customer_performance', 'profitability',
    'leadership', 'growth_readiness', 'business_resilience'
  )),
  metric_name TEXT NOT NULL,
  percentile_25 REAL NOT NULL,
  percentile_50 REAL NOT NULL,
  percentile_75 REAL NOT NULL,
  percentile_90 REAL NOT NULL,
  year INTEGER NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_benchmarks_mode_category ON benchmarks(transportation_mode, category);

ALTER TABLE benchmarks ENABLE ROW LEVEL SECURITY;

-- Benchmarks are read-only for authenticated users
CREATE POLICY "select_benchmarks" ON benchmarks FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "insert_benchmarks" ON benchmarks FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "update_benchmarks" ON benchmarks FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "delete_benchmarks" ON benchmarks FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Create stored reports table
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL DEFAULT 'full' CHECK (report_type IN ('full', 'summary', 'category', 'benchmark')),
  pdf_url TEXT,
  status TEXT NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'ready', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reports_assessment ON reports(assessment_id);
CREATE INDEX idx_reports_org ON reports(organization_id);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_reports" ON reports FOR SELECT
  TO authenticated USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "insert_own_reports" ON reports FOR INSERT
  TO authenticated WITH CHECK (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "update_own_reports" ON reports FOR UPDATE
  TO authenticated USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin', 'consultant'))
  );

CREATE POLICY "delete_own_reports" ON reports FOR DELETE
  TO authenticated USING (
    organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Function to auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (user_id, first_name, last_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
