-- ═══════════════════════════════════════════════════════════════════════════
-- 022 · TBHI™ Foundation Extended — New Tables + Column Backfill
-- ═══════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. ROLES & PERMISSIONS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS roles (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name        TEXT NOT NULL UNIQUE,
  description      TEXT,
  permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_system        BOOLEAN NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "roles_select" ON roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "roles_write"  ON roles FOR ALL    TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));
GRANT SELECT, INSERT, UPDATE, DELETE ON roles TO authenticated;

INSERT INTO roles (role_name, description, permissions_json, is_system) VALUES
  ('admin',      'Full platform access',                 '["*"]', true),
  ('consultant', 'Create and manage assessments/reports','["assessments.*","reports.*","benchmarks.read","clients.*"]', true),
  ('client',     'Read own assessments and reports',     '["assessments.read","reports.read","documents.read"]', true)
ON CONFLICT (role_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS permissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_name TEXT NOT NULL UNIQUE,
  module_name     TEXT NOT NULL,
  action_type     TEXT NOT NULL CHECK (action_type IN ('read','write','delete','admin','all')),
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "permissions_select" ON permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "permissions_write"  ON permissions FOR ALL    TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));
GRANT SELECT, INSERT, UPDATE, DELETE ON permissions TO authenticated;

INSERT INTO permissions (permission_name, module_name, action_type) VALUES
  ('assessments.read',   'assessments',   'read'),
  ('assessments.write',  'assessments',   'write'),
  ('assessments.delete', 'assessments',   'delete'),
  ('reports.read',       'reports',       'read'),
  ('reports.write',      'reports',       'write'),
  ('benchmarks.read',    'benchmarks',    'read'),
  ('benchmarks.write',   'benchmarks',    'write'),
  ('billing.read',       'billing',       'read'),
  ('billing.write',      'billing',       'write'),
  ('documents.read',     'documents',     'read'),
  ('documents.write',    'documents',     'write'),
  ('agents.read',        'agents',        'read'),
  ('agents.write',       'agents',        'write'),
  ('workflow.read',      'workflow',      'read'),
  ('workflow.write',     'workflow',      'write'),
  ('clients.read',       'clients',       'read'),
  ('clients.write',      'clients',       'write'),
  ('platform.admin',     'platform',      'admin')
ON CONFLICT (permission_name) DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. COMPANIES (Client company profiles — distinct from TBHI orgs)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS companies (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  company_name        TEXT NOT NULL,
  contact_name        TEXT,
  email               TEXT,
  phone               TEXT,
  website             TEXT,
  transportation_mode TEXT,
  fleet_size          INTEGER,
  annual_revenue_range TEXT,
  employee_count      INTEGER,
  driver_count        INTEGER,
  operating_states    TEXT[],
  service_types       TEXT[],
  assessment_status   TEXT NOT NULL DEFAULT 'pending' CHECK (assessment_status IN ('pending','in_progress','completed','on_hold')),
  payment_status      TEXT NOT NULL DEFAULT 'unpaid'  CHECK (payment_status IN ('unpaid','invoiced','paid','refunded')),
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_companies_org ON companies(organization_id);
CREATE INDEX IF NOT EXISTS idx_companies_mode ON companies(transportation_mode);
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "companies_select" ON companies FOR SELECT TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
CREATE POLICY "companies_insert" ON companies FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
CREATE POLICY "companies_update" ON companies FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
CREATE POLICY "companies_delete" ON companies FOR DELETE TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON companies TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. EXTEND EXISTING TABLES
-- ─────────────────────────────────────────────────────────────────────────────

-- organizations
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS organization_name TEXT,
  ADD COLUMN IF NOT EXISTS industry_type     TEXT;
UPDATE organizations SET organization_name = name WHERE organization_name IS NULL;

-- assessments
ALTER TABLE assessments
  ADD COLUMN IF NOT EXISTS company_id          UUID REFERENCES companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assessment_type     TEXT NOT NULL DEFAULT 'company',
  ADD COLUMN IF NOT EXISTS risk_level          TEXT,
  ADD COLUMN IF NOT EXISTS methodology_version TEXT NOT NULL DEFAULT '1.0',
  ADD COLUMN IF NOT EXISTS overall_tbhi_score  INTEGER;
UPDATE assessments SET overall_tbhi_score = overall_score WHERE overall_tbhi_score IS NULL;

-- reports
ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS summary              TEXT,
  ADD COLUMN IF NOT EXISTS full_report_markdown TEXT,
  ADD COLUMN IF NOT EXISTS generated_by         UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- benchmark_history: add audit alias columns
ALTER TABLE benchmark_history
  ADD COLUMN IF NOT EXISTS old_value  NUMERIC,
  ADD COLUMN IF NOT EXISTS new_value  NUMERIC,
  ADD COLUMN IF NOT EXISTS changed_at TIMESTAMPTZ;
UPDATE benchmark_history SET changed_at = updated_at WHERE changed_at IS NULL;

-- workflow_definitions: add structured fields
ALTER TABLE workflow_definitions
  ADD COLUMN IF NOT EXISTS workflow_type TEXT,
  ADD COLUMN IF NOT EXISTS version       TEXT NOT NULL DEFAULT '1.0',
  ADD COLUMN IF NOT EXISTS workflow_json JSONB;

-- api_integrations: add update_frequency alias
ALTER TABLE api_integrations
  ADD COLUMN IF NOT EXISTS update_frequency TEXT;

-- api_logs: add api_id + records_returned
ALTER TABLE api_logs
  ADD COLUMN IF NOT EXISTS api_id          UUID,
  ADD COLUMN IF NOT EXISTS records_returned INTEGER,
  ADD COLUMN IF NOT EXISTS request_date    DATE;
UPDATE api_logs SET request_date = created_at::date WHERE request_date IS NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. DATA SOURCE CATALOG
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_source_catalog (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name           TEXT NOT NULL,
  publisher             TEXT,
  website_url           TEXT,
  api_url               TEXT,
  source_type           TEXT NOT NULL DEFAULT 'public' CHECK (source_type IN ('public','private','government','industry','proprietary')),
  data_format           TEXT,
  access_type           TEXT NOT NULL DEFAULT 'open' CHECK (access_type IN ('open','api_key','subscription','manual')),
  api_key_required      BOOLEAN NOT NULL DEFAULT false,
  subscription_required BOOLEAN NOT NULL DEFAULT false,
  update_frequency      TEXT,
  geographic_scope      TEXT,
  transportation_modes  TEXT[],
  benchmark_categories  TEXT[],
  status                TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated','pending')),
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE data_source_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dsc_select" ON data_source_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "dsc_write"  ON data_source_catalog FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON data_source_catalog TO authenticated;

INSERT INTO data_source_catalog (source_name, publisher, source_type, access_type, update_frequency, geographic_scope, transportation_modes, status) VALUES
  ('FMCSA SaferSys',            'US DOT / FMCSA',             'government', 'open',    'Daily',     'National', ARRAY['trucking','drayage','hazmat','heavy_haul'], 'active'),
  ('BLS Occupational Employment', 'Bureau of Labor Statistics', 'government', 'open',    'Annual',    'National', ARRAY['trucking','logistics','warehousing','nemt'], 'active'),
  ('FRED Economic Data',        'Federal Reserve Bank of STL', 'government', 'api_key', 'Monthly',   'National', ARRAY['trucking','logistics','freight_brokerage'], 'active'),
  ('Census Bureau ACS',         'US Census Bureau',            'government', 'open',    'Annual',    'National', ARRAY['trucking','logistics','warehousing'], 'active'),
  ('NHTSA Crash Data',          'NHTSA',                       'government', 'open',    'Annual',    'National', ARRAY['trucking','school_transportation','nemt'], 'active'),
  ('ATA Trucking Activity Report','American Trucking Assoc.',  'industry',   'subscription', 'Monthly', 'National', ARRAY['trucking','logistics'], 'active'),
  ('DAT Freight Analytics',     'DAT Solutions',               'private',    'api_key', 'Real-time', 'National', ARRAY['trucking','freight_brokerage','intermodal'], 'active'),
  ('FTR Transportation Intelligence','FTR',                    'industry',   'subscription','Monthly','National', ARRAY['trucking','rail','intermodal'], 'active')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. API KEY MANAGER
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS api_key_manager (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id        UUID REFERENCES data_source_catalog(id) ON DELETE CASCADE,
  provider_name    TEXT NOT NULL,
  encrypted_api_key TEXT,
  secret_name      TEXT,
  environment      TEXT NOT NULL DEFAULT 'production' CHECK (environment IN ('production','sandbox','development')),
  expiration_date  DATE,
  last_tested      TIMESTAMPTZ,
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','revoked','pending')),
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE api_key_manager ENABLE ROW LEVEL SECURITY;
CREATE POLICY "akm_all" ON api_key_manager FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));
GRANT SELECT, INSERT, UPDATE, DELETE ON api_key_manager TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. INDICATOR DICTIONARY
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS indicator_dictionary (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_name       TEXT NOT NULL,
  indicator_code       TEXT NOT NULL UNIQUE,
  definition           TEXT,
  formula_text         TEXT,
  unit                 TEXT,
  benchmark_category   TEXT,
  transportation_mode  TEXT,
  source_id            UUID REFERENCES data_source_catalog(id) ON DELETE SET NULL,
  update_frequency     TEXT,
  normalization_method TEXT,
  weight_in_index      NUMERIC(5,4) NOT NULL DEFAULT 0.0,
  status               TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','deprecated')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_indicator_dict_code ON indicator_dictionary(indicator_code);
CREATE INDEX IF NOT EXISTS idx_indicator_dict_category ON indicator_dictionary(benchmark_category, transportation_mode);
ALTER TABLE indicator_dictionary ENABLE ROW LEVEL SECURITY;
CREATE POLICY "idict_select" ON indicator_dictionary FOR SELECT TO authenticated USING (true);
CREATE POLICY "idict_write"  ON indicator_dictionary FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON indicator_dictionary TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. INDICATOR VALUES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS indicator_values (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_id        UUID NOT NULL REFERENCES indicator_dictionary(id) ON DELETE CASCADE,
  source_id           UUID REFERENCES data_source_catalog(id) ON DELETE SET NULL,
  transportation_mode TEXT,
  period_date         DATE NOT NULL,
  raw_value           NUMERIC,
  normalized_score    NUMERIC(5,2),
  benchmark_year      INTEGER,
  confidence_score    NUMERIC(5,2),
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ival_indicator ON indicator_values(indicator_id);
CREATE INDEX IF NOT EXISTS idx_ival_period ON indicator_values(period_date);
CREATE INDEX IF NOT EXISTS idx_ival_mode ON indicator_values(transportation_mode);
ALTER TABLE indicator_values ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ival_select" ON indicator_values FOR SELECT TO authenticated USING (true);
CREATE POLICY "ival_write"  ON indicator_values FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON indicator_values TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. INDEX SCORES (Industry-level composite TBHI index)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS index_scores (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transportation_mode  TEXT NOT NULL,
  period_date          DATE NOT NULL,
  category_scores      JSONB NOT NULL DEFAULT '{}'::jsonb,
  composite_score      NUMERIC(5,2) NOT NULL,
  methodology_version  TEXT NOT NULL DEFAULT '1.0',
  sample_size          INTEGER,
  confidence_interval  NUMERIC(5,2),
  notes                TEXT,
  published            BOOLEAN NOT NULL DEFAULT false,
  published_at         TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (transportation_mode, period_date, methodology_version)
);
CREATE INDEX IF NOT EXISTS idx_iscores_mode_period ON index_scores(transportation_mode, period_date);
ALTER TABLE index_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "iscores_select" ON index_scores FOR SELECT TO authenticated USING (true);
CREATE POLICY "iscores_write"  ON index_scores FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON index_scores TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. API SCHEDULES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS api_schedules (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_id         UUID REFERENCES api_integrations(id) ON DELETE CASCADE,
  run_frequency  TEXT NOT NULL DEFAULT 'daily' CHECK (run_frequency IN ('hourly','daily','weekly','monthly','on_demand')),
  cron_expression TEXT,
  last_run       TIMESTAMPTZ,
  next_run       TIMESTAMPTZ,
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','disabled')),
  run_count      INTEGER NOT NULL DEFAULT 0,
  failure_count  INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE api_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "asched_all" ON api_schedules FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON api_schedules TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. DATA QUALITY CHECKS (Benchmark source quality — different from assessment DQ)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_quality_checks (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id           UUID REFERENCES data_source_catalog(id) ON DELETE CASCADE,
  metric_id           UUID REFERENCES benchmark_metrics(id) ON DELETE CASCADE,
  check_type          TEXT NOT NULL DEFAULT 'completeness' CHECK (check_type IN ('completeness','accuracy','consistency','timeliness','validity','uniqueness')),
  result              TEXT NOT NULL DEFAULT 'pass' CHECK (result IN ('pass','warn','fail','skip')),
  issue_found         TEXT,
  severity            TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info','warning','critical')),
  recommended_action  TEXT,
  auto_correctable    BOOLEAN NOT NULL DEFAULT false,
  reviewed_by         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at         TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_dqc_source ON data_quality_checks(source_id);
CREATE INDEX IF NOT EXISTS idx_dqc_metric ON data_quality_checks(metric_id);
ALTER TABLE data_quality_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dqc_select" ON data_quality_checks FOR SELECT TO authenticated USING (true);
CREATE POLICY "dqc_write"  ON data_quality_checks FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));
GRANT SELECT, INSERT, UPDATE, DELETE ON data_quality_checks TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. REPORT SECTIONS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS report_sections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id       UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  section_name    TEXT NOT NULL,
  section_order   INTEGER NOT NULL DEFAULT 0,
  section_content TEXT,
  source_findings JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published    BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rsec_report ON report_sections(report_id);
ALTER TABLE report_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rsec_select" ON report_sections FOR SELECT TO authenticated
  USING (report_id IN (
    SELECT r.id FROM reports r WHERE r.organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  ));
CREATE POLICY "rsec_write" ON report_sections FOR ALL TO authenticated
  USING (report_id IN (
    SELECT r.id FROM reports r WHERE r.organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  ));
GRANT SELECT, INSERT, UPDATE, DELETE ON report_sections TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 12. WORKFLOW RUNS (Company-level workflow execution tracking)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workflow_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id     UUID NOT NULL REFERENCES workflow_definitions(id) ON DELETE CASCADE,
  company_id      UUID REFERENCES companies(id) ON DELETE SET NULL,
  assessment_id   UUID REFERENCES assessments(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','success','failed','cancelled')),
  trigger_source  TEXT,
  input_payload   JSONB,
  output_payload  JSONB,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ,
  error_message   TEXT,
  duration_ms     INTEGER
);
CREATE INDEX IF NOT EXISTS idx_wruns_workflow ON workflow_runs(workflow_id);
CREATE INDEX IF NOT EXISTS idx_wruns_company ON workflow_runs(company_id);
CREATE INDEX IF NOT EXISTS idx_wruns_org ON workflow_runs(organization_id);
ALTER TABLE workflow_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wruns_all" ON workflow_runs FOR ALL TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON workflow_runs TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 13. LLM CALLS (Detailed LLM/AI provider call logging)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS llm_calls (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider         TEXT NOT NULL CHECK (provider IN ('openai','anthropic','xai','google','mistral','other')),
  model            TEXT NOT NULL,
  agent_name       TEXT,
  prompt_version   TEXT,
  request_payload  JSONB,
  response_payload JSONB,
  prompt_tokens    INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens     INTEGER NOT NULL DEFAULT 0,
  token_usage      JSONB,
  estimated_cost   NUMERIC(10,6),
  latency_ms       INTEGER,
  status           TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success','failed','timeout','cancelled')),
  error_message    TEXT,
  organization_id  UUID REFERENCES organizations(id) ON DELETE SET NULL,
  assessment_id    UUID REFERENCES assessments(id) ON DELETE SET NULL,
  agent_run_id     UUID REFERENCES ai_agent_runs(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_llm_calls_org ON llm_calls(organization_id);
CREATE INDEX IF NOT EXISTS idx_llm_calls_created ON llm_calls(created_at);
CREATE INDEX IF NOT EXISTS idx_llm_calls_provider ON llm_calls(provider, model);
ALTER TABLE llm_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "llm_select" ON llm_calls FOR SELECT TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
CREATE POLICY "llm_insert" ON llm_calls FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
CREATE POLICY "llm_admin" ON llm_calls FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));
GRANT SELECT, INSERT, UPDATE, DELETE ON llm_calls TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 14. USEFUL VIEWS
-- ─────────────────────────────────────────────────────────────────────────────

-- Company assessment summary
CREATE OR REPLACE VIEW vw_company_assessment_summary AS
SELECT
  c.id                   AS company_id,
  c.company_name,
  c.organization_id,
  c.transportation_mode,
  c.assessment_status,
  c.payment_status,
  COUNT(a.id)            AS total_assessments,
  MAX(a.overall_score)   AS best_tbhi_score,
  MAX(a.completed_at)    AS last_assessed_at
FROM companies c
LEFT JOIN assessments a ON a.company_id = c.id
GROUP BY c.id, c.company_name, c.organization_id, c.transportation_mode,
         c.assessment_status, c.payment_status;

-- LLM cost summary by provider and month
CREATE OR REPLACE VIEW vw_llm_cost_summary AS
SELECT
  provider,
  model,
  DATE_TRUNC('month', created_at) AS month,
  COUNT(*)                         AS call_count,
  SUM(total_tokens)                AS total_tokens,
  SUM(estimated_cost)              AS total_cost,
  AVG(latency_ms)                  AS avg_latency_ms,
  COUNT(*) FILTER (WHERE status = 'failed') AS failed_calls
FROM llm_calls
GROUP BY provider, model, DATE_TRUNC('month', created_at)
ORDER BY month DESC, total_cost DESC;

-- Data source health view
CREATE OR REPLACE VIEW vw_data_source_health AS
SELECT
  d.id,
  d.source_name,
  d.source_type,
  d.status,
  d.update_frequency,
  COUNT(DISTINCT k.id) AS api_keys_configured,
  COUNT(DISTINCT dqc.id) AS quality_checks_run,
  COUNT(DISTINCT dqc.id) FILTER (WHERE dqc.result = 'fail') AS quality_failures
FROM data_source_catalog d
LEFT JOIN api_key_manager k ON k.source_id = d.id AND k.status = 'active'
LEFT JOIN data_quality_checks dqc ON dqc.source_id = d.id
GROUP BY d.id, d.source_name, d.source_type, d.status, d.update_frequency;

-- ─────────────────────────────────────────────────────────────────────────────
-- 15. TRIGGERS — keep denormalized columns in sync
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION sync_organization_name()
RETURNS TRIGGER AS $$
BEGIN
  NEW.organization_name := NEW.name;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_org_name ON organizations;
CREATE TRIGGER trg_sync_org_name
  BEFORE INSERT OR UPDATE OF name ON organizations
  FOR EACH ROW EXECUTE FUNCTION sync_organization_name();

CREATE OR REPLACE FUNCTION sync_tbhi_score()
RETURNS TRIGGER AS $$
BEGIN
  NEW.overall_tbhi_score := NEW.overall_score;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_tbhi_score ON assessments;
CREATE TRIGGER trg_sync_tbhi_score
  BEFORE INSERT OR UPDATE OF overall_score ON assessments
  FOR EACH ROW EXECUTE FUNCTION sync_tbhi_score();

-- Generic updated_at trigger function (idempotent)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DO $do$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['companies','data_source_catalog','api_key_manager',
      'indicator_dictionary','api_schedules','report_sections','workflow_runs','roles','permissions']
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_%s_updated_at ON %I;
       CREATE TRIGGER trg_%s_updated_at
         BEFORE UPDATE ON %I
         FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      t, t, t, t
    );
  END LOOP;
END;
$do$;
