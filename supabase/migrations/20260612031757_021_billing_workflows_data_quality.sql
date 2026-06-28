-- ── Billing Products ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS billing_products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  product_type    TEXT NOT NULL CHECK (product_type IN ('one_time','subscription')),
  stripe_product_id TEXT,
  stripe_price_id   TEXT,
  amount_cents    INTEGER NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'usd',
  billing_interval TEXT CHECK (billing_interval IN ('month','year',NULL)),
  description     TEXT,
  features        JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO billing_products (name, slug, product_type, amount_cents, currency, description, features, sort_order) VALUES
('Starter Health Check',       'starter-health-check',       'one_time',     49700,  'usd', 'Fundamental TBHI assessment for small carriers. Includes 9-section health check report and 30-day action plan.', '["TBHI Score & Risk Level","9-Section Executive Report","30-Day Action Plan","PDF Export","Email Delivery"]', 1),
('Professional Health Check',  'professional-health-check',  'one_time',     99700,  'usd', 'Full TBHI assessment with benchmark comparison and 90-day roadmap for growing carriers.', '["Everything in Starter","Benchmark Comparison","90-Day Roadmap","12-Month Strategy","Priority Recommendations","Consultant Review"]', 2),
('Enterprise Health Check',    'enterprise-health-check',    'one_time',     199700, 'usd', 'Comprehensive enterprise-grade TBHI with custom KPIs, board-ready reporting, and implementation support.', '["Everything in Professional","Custom KPI Tracking","Board-Ready Report","Implementation Support","Quarterly Review","Dedicated Consultant"]', 3),
('Monthly Monitoring',         'monthly-monitoring',         'subscription', 29700,  'usd', 'Continuous TBHI monitoring with monthly score updates, alerts, and trend analysis.', '["Monthly TBHI Score Update","Trend Analysis","Performance Alerts","Monthly Report","Benchmark Alerts","Priority Support"]', 4)
ON CONFLICT (slug) DO NOTHING;

-- ── Billing Subscriptions (admin-managed) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS billing_subscriptions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id       UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  product_id            UUID NOT NULL REFERENCES billing_products(id),
  stripe_subscription_id TEXT,
  stripe_customer_id    TEXT,
  status                TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','trialing','past_due','cancelled','unpaid','paused')),
  current_period_start  TIMESTAMPTZ,
  current_period_end    TIMESTAMPTZ,
  trial_end             TIMESTAMPTZ,
  cancel_at             TIMESTAMPTZ,
  cancelled_at          TIMESTAMPTZ,
  amount_cents          INTEGER NOT NULL,
  currency              TEXT NOT NULL DEFAULT 'usd',
  billing_interval      TEXT,
  notes                 TEXT,
  created_by            UUID REFERENCES profiles(id),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bsub_org ON billing_subscriptions(organization_id);
ALTER TABLE billing_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bsub_all_auth" ON billing_subscriptions FOR ALL TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON billing_subscriptions TO authenticated;

-- ── Billing Invoices ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS billing_invoices (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  product_id          UUID REFERENCES billing_products(id),
  subscription_id     UUID REFERENCES billing_subscriptions(id),
  stripe_invoice_id   TEXT,
  invoice_number      TEXT,
  status              TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','open','paid','void','uncollectible')),
  amount_cents        INTEGER NOT NULL,
  amount_paid_cents   INTEGER NOT NULL DEFAULT 0,
  currency            TEXT NOT NULL DEFAULT 'usd',
  description         TEXT,
  due_date            DATE,
  paid_at             TIMESTAMPTZ,
  invoice_pdf_url     TEXT,
  line_items          JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_binv_org ON billing_invoices(organization_id);
ALTER TABLE billing_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "binv_all_auth" ON billing_invoices FOR ALL TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON billing_invoices TO authenticated;

-- ── Workflow Definitions ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workflow_definitions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL,
  category        TEXT NOT NULL DEFAULT 'general',
  description     TEXT,
  trigger_type    TEXT NOT NULL DEFAULT 'webhook' CHECK (trigger_type IN ('webhook','schedule','manual','event')),
  trigger_config  JSONB NOT NULL DEFAULT '{}'::jsonb,
  n8n_workflow_id TEXT,
  webhook_url     TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT false,
  is_template     BOOLEAN NOT NULL DEFAULT true,
  run_count       INTEGER NOT NULL DEFAULT 0,
  last_run_at     TIMESTAMPTZ,
  last_run_status TEXT CHECK (last_run_status IN ('success','failed','running',NULL)),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wdef_org ON workflow_definitions(organization_id);
ALTER TABLE workflow_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wdef_all_auth" ON workflow_definitions FOR ALL TO authenticated
  USING (organization_id IS NULL OR organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON workflow_definitions TO authenticated;

-- ── Workflow Executions ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workflow_executions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id     UUID NOT NULL REFERENCES workflow_definitions(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','success','failed','cancelled')),
  trigger_source  TEXT,
  input_data      JSONB,
  output_data     JSONB,
  error_message   TEXT,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ,
  duration_ms     INTEGER
);
CREATE INDEX IF NOT EXISTS idx_wexec_wf ON workflow_executions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_wexec_org ON workflow_executions(organization_id);
ALTER TABLE workflow_executions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wexec_all_auth" ON workflow_executions FOR ALL TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON workflow_executions TO authenticated;

-- ── Data Quality Results ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_quality_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id   UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  overall_score   NUMERIC(5,2) NOT NULL DEFAULT 0,
  completeness_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  section_scores  JSONB NOT NULL DEFAULT '{}'::jsonb,
  issues          JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  calculated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(assessment_id)
);
CREATE INDEX IF NOT EXISTS idx_dqr_org ON data_quality_results(organization_id);
ALTER TABLE data_quality_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dqr_all_auth" ON data_quality_results FOR ALL TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON data_quality_results TO authenticated;

-- Seed workflow templates (org-level = NULL = global templates)
INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, is_template, is_active) VALUES
('Assessment Complete Notification',  'assessment-complete-notify',  'notifications', 'Auto-email client when TBHI assessment is completed', 'event',    true, false),
('Benchmark Auto-Update',             'benchmark-auto-update',       'data',          'Pulls latest industry benchmarks from configured sources nightly', 'schedule', true, false),
('Report Auto-Generate',              'report-auto-generate',        'reports',       'Auto-generates health check report when score is calculated', 'event',    true, false),
('Low Score Alert',                   'low-score-alert',             'alerts',        'Sends consultant alert when client score drops below threshold', 'event',    true, false),
('Monthly Monitoring Digest',         'monthly-monitoring-digest',   'reports',       'Generates and delivers monthly performance digest to subscribed clients', 'schedule', true, false),
('Stripe Invoice Sync',               'stripe-invoice-sync',         'billing',       'Syncs Stripe invoice events to billing module', 'webhook',  true, false),
('Document Extraction Pipeline',      'doc-extraction-pipeline',     'data',          'Auto-runs AI extraction on newly uploaded benchmark documents', 'event',    true, false),
('CRM Lead Sync',                     'crm-lead-sync',               'integrations',  'Syncs new health check inquiries to CRM (HubSpot / Salesforce)', 'webhook',  true, false)
ON CONFLICT DO NOTHING;
