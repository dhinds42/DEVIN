-- ── 071a: API Key Vault, API Monitoring, File-Based Data Ingestion ────────────

-- ── 1. API Key Vault ──────────────────────────────────────────────────────────
-- Secure registry for all external API credentials used by the platform.
-- Replaces plain secret_name strings in api_key_manager with a full vault.
CREATE TABLE IF NOT EXISTS api_key_vault (
  vault_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_name              text NOT NULL,
  provider              text NOT NULL,         -- openai, grok, fmcsa, bls, fred, etc.
  service_label         text,                  -- human-readable service description
  integration_id        uuid,                  -- soft ref to api_integrations
  masked_value          text,                  -- last 4 chars shown: ****abcd
  secret_env_var        text,                  -- env var name storing the actual key
  auth_type             text DEFAULT 'api_key'
    CHECK (auth_type IN ('api_key','bearer_token','oauth2','basic','hmac','custom')),
  scope                 text[],                -- ['benchmark','normalization','reports']
  status                text DEFAULT 'active'
    CHECK (status IN ('active','inactive','revoked','rotation_pending','expired')),
  last_rotated          timestamptz,
  rotation_due          timestamptz,
  rotation_interval_days integer DEFAULT 90,
  usage_count           bigint DEFAULT 0,
  last_used_at          timestamptz,
  rate_limit_per_day    integer,
  rate_limit_per_minute integer,
  daily_usage_count     integer DEFAULT 0,
  daily_reset_at        timestamptz,
  test_endpoint         text,
  last_test_status      text CHECK (last_test_status IN ('ok','fail','timeout','unknown') OR last_test_status IS NULL),
  last_tested_at        timestamptz,
  notes                 text,
  created_by            uuid REFERENCES profiles(id),
  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);

ALTER TABLE api_key_vault ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_api_key_vault" ON api_key_vault FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_api_key_vault" ON api_key_vault FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_api_key_vault" ON api_key_vault FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_api_key_vault" ON api_key_vault FOR DELETE TO authenticated USING (true);

CREATE OR REPLACE FUNCTION update_api_key_vault_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER trg_api_key_vault_updated_at
  BEFORE UPDATE ON api_key_vault
  FOR EACH ROW EXECUTE FUNCTION update_api_key_vault_updated_at();

-- ── 2. API Monitoring Logs ────────────────────────────────────────────────────
-- Append-only log of every outbound API call made by the platform.
CREATE TABLE IF NOT EXISTS api_monitoring_logs (
  log_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id      uuid,                    -- soft ref to api_integrations
  vault_id            uuid REFERENCES api_key_vault(vault_id),
  provider            text,
  endpoint_url        text,
  http_method         text DEFAULT 'GET'
    CHECK (http_method IN ('GET','POST','PUT','PATCH','DELETE','HEAD')),
  status_code         integer,
  response_time_ms    integer,
  request_size_bytes  integer,
  response_size_bytes integer,
  is_success          boolean GENERATED ALWAYS AS (status_code BETWEEN 200 AND 299) STORED,
  error_code          text,
  error_message       text,
  triggered_by        text,                    -- 'workflow:slug','manual','scheduler','n8n'
  workflow_run_id     uuid,
  rate_limited        boolean DEFAULT false,
  retried             boolean DEFAULT false,
  retry_count         integer DEFAULT 0,
  environment         text DEFAULT 'production',
  logged_at           timestamptz DEFAULT now()
);

ALTER TABLE api_monitoring_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_api_monitoring_logs" ON api_monitoring_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_api_monitoring_logs" ON api_monitoring_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_api_monitoring_logs" ON api_monitoring_logs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_api_monitoring_logs" ON api_monitoring_logs FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_api_monitor_provider ON api_monitoring_logs(provider, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_monitor_success ON api_monitoring_logs(is_success, logged_at DESC);

-- ── 3. API Monitoring Alerts ──────────────────────────────────────────────────
-- Threshold rules and triggered alert instances for API health.
CREATE TABLE IF NOT EXISTS api_monitoring_alerts (
  alert_id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id      uuid,
  vault_id            uuid REFERENCES api_key_vault(vault_id),
  provider            text,
  alert_type          text NOT NULL
    CHECK (alert_type IN ('error_rate','response_time','rate_limit','key_expiry','consecutive_failures','daily_quota')),
  threshold_value     numeric(10,2),
  current_value       numeric(10,2),
  severity            text DEFAULT 'warning'
    CHECK (severity IN ('info','warning','critical')),
  status              text DEFAULT 'open'
    CHECK (status IN ('open','acknowledged','resolved','suppressed')),
  message             text,
  triggered_at        timestamptz DEFAULT now(),
  acknowledged_at     timestamptz,
  resolved_at         timestamptz,
  notified            boolean DEFAULT false
);

ALTER TABLE api_monitoring_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_api_monitoring_alerts" ON api_monitoring_alerts FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_api_monitoring_alerts" ON api_monitoring_alerts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_api_monitoring_alerts" ON api_monitoring_alerts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_api_monitoring_alerts" ON api_monitoring_alerts FOR DELETE TO authenticated USING (true);

-- ── 4. File Ingestion Jobs ────────────────────────────────────────────────────
-- Tracks each file upload/import job feeding raw_data_ingestion.
CREATE TABLE IF NOT EXISTS file_ingestion_jobs (
  job_id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name            text,
  source_id           uuid,                    -- soft ref to data_source_catalog
  file_name           text NOT NULL,
  file_type           text NOT NULL
    CHECK (file_type IN ('csv','xlsx','xls','json','tsv','parquet','xml','pdf','zip')),
  file_size_bytes     bigint,
  storage_path        text,                    -- Supabase storage path
  status              text DEFAULT 'pending'
    CHECK (status IN ('pending','validating','processing','completed','failed','cancelled')),
  transportation_mode text,
  period_start        date,
  period_end          date,
  import_batch_label  text,
  mapping_config      jsonb,                   -- column→kpi mapping config
  validation_rules    jsonb,
  row_count_total     integer,
  row_count_valid     integer DEFAULT 0,
  row_count_invalid   integer DEFAULT 0,
  row_count_skipped   integer DEFAULT 0,
  error_summary       jsonb,
  target_table        text DEFAULT 'raw_data_ingestion',
  auto_normalize      boolean DEFAULT false,
  normalize_run_id    uuid,
  upload_started_at   timestamptz,
  processing_started_at timestamptz,
  completed_at        timestamptz,
  processing_ms       integer,
  uploaded_by         uuid REFERENCES profiles(id),
  notes               text,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

ALTER TABLE file_ingestion_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_file_ingestion_jobs" ON file_ingestion_jobs FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_file_ingestion_jobs" ON file_ingestion_jobs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_file_ingestion_jobs" ON file_ingestion_jobs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_file_ingestion_jobs" ON file_ingestion_jobs FOR DELETE TO authenticated USING (true);

CREATE OR REPLACE FUNCTION update_file_ingestion_jobs_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER trg_file_ingestion_jobs_updated_at
  BEFORE UPDATE ON file_ingestion_jobs
  FOR EACH ROW EXECUTE FUNCTION update_file_ingestion_jobs_updated_at();

-- ── 5. File Ingestion Row Results ─────────────────────────────────────────────
-- Per-row validation and status for each ingestion job (sampled, not all rows).
CREATE TABLE IF NOT EXISTS file_ingestion_rows (
  row_result_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id              uuid NOT NULL REFERENCES file_ingestion_jobs(job_id) ON DELETE CASCADE,
  row_number          integer,
  raw_data_id         uuid,                    -- ref to raw_data_ingestion if inserted
  kpi_name            text,
  entity_name         text,
  raw_value           text,
  parsed_value        numeric(18,6),
  status              text DEFAULT 'pending'
    CHECK (status IN ('pending','valid','invalid','skipped','duplicate')),
  validation_errors   jsonb,
  created_at          timestamptz DEFAULT now()
);

ALTER TABLE file_ingestion_rows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_file_ingestion_rows" ON file_ingestion_rows FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_file_ingestion_rows" ON file_ingestion_rows FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_file_ingestion_rows" ON file_ingestion_rows FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_file_ingestion_rows" ON file_ingestion_rows FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_file_rows_job ON file_ingestion_rows(job_id, status);

-- ── 6. Seed api_key_vault with platform providers ────────────────────────────
INSERT INTO api_key_vault (key_name, provider, service_label, auth_type, scope, status, rotation_interval_days, test_endpoint, notes)
VALUES
('OpenAI Analysis Key',    'openai',   'OpenAI GPT-4 — Report & Analysis Engine',
 'bearer_token', ARRAY['reports','ai_agents','scoring'],      'active', 90,
 'https://api.openai.com/v1/models', 'Used by AI Agent Runner, Report Engine, and FormulaEvaluator'),
('Grok Benchmark Key',     'grok',     'Grok — Benchmark Research Engine',
 'api_key',      ARRAY['benchmark','research','normalization'], 'active', 90,
 'https://api.x.ai/v1/models', 'Used by Benchmark Acquisition Engine for KPI research and peer discovery'),
('FMCSA API Key',          'fmcsa',    'FMCSA SaferSys — Safety & Compliance Data',
 'api_key',      ARRAY['benchmark','raw_data'],                'active', 365,
 'https://mobile.fmcsa.dot.gov/qc/services/carriers/1', 'Federal Motor Carrier Safety Administration data feed'),
('BLS Statistics Key',     'bls',      'Bureau of Labor Statistics — Workforce KPIs',
 'api_key',      ARRAY['benchmark','raw_data'],                'active', 365,
 'https://api.bls.gov/publicAPI/v2/timeseries/data/', 'BLS series: employment, wages, injury rates'),
('FRED Economic Key',      'fred',     'Federal Reserve FRED — Economic Indicators',
 'api_key',      ARRAY['benchmark','raw_data'],                'active', 365,
 'https://api.stlouisfed.org/fred/series?series_id=DPCCRV1Q225SBEA&api_key=test', 'Fuel price, GDP, freight cost index'),
('Census Bureau Key',      'census',   'US Census Bureau — Demographic & Industry Data',
 'api_key',      ARRAY['benchmark','raw_data'],                'active', 365,
 'https://api.census.gov/data/2022/acs/acs5?get=NAME&for=us:1', 'Transportation industry employment census'),
('n8n Webhook Key',        'n8n',      'n8n Automation — Workflow Orchestration',
 'api_key',      ARRAY['workflow','automation'],               'active', 180,
 NULL, 'Webhook authentication key for n8n → Supabase edge function calls'),
('Stripe Payments Key',    'stripe',   'Stripe — Billing & Subscription Management',
 'api_key',      ARRAY['billing'],                             'active', 365,
 'https://api.stripe.com/v1/customers?limit=1', 'Stripe secret key for checkout and subscription flows'),
('Supabase Service Key',   'supabase', 'Supabase — Database & Storage Backend',
 'bearer_token', ARRAY['database','storage','edge_functions'],  'active', 0,
 NULL, 'SERVICE_ROLE_KEY — never expose to client. Used by edge functions only'),
('NHTSA Safety Data Key',  'nhtsa',    'NHTSA — Vehicle Safety & Recall Data',
 'api_key',      ARRAY['benchmark','raw_data'],                'active', 365,
 'https://api.nhtsa.dot.gov/recalls/recallsByVehicle?make=ford&model=ranger&modelYear=2023', 'National Highway Traffic Safety Administration'),
('DAT Freight Key',        'dat',      'DAT Solutions — Spot Rate & Load Board Data',
 'api_key',      ARRAY['benchmark'],                           'active', 90,
 NULL, 'Freight market spot rates, load-to-truck ratios'),
('ATRI Research Key',      'atri',     'ATRI — Trucking Cost & Operations Research',
 'api_key',      ARRAY['benchmark'],                           'active', 365,
 NULL, 'American Transportation Research Institute operational cost data');

-- ── 7. Seed api_monitoring_logs — representative call history ─────────────────
INSERT INTO api_monitoring_logs (provider, endpoint_url, http_method, status_code, response_time_ms, request_size_bytes, response_size_bytes, triggered_by)
VALUES
('openai',  'https://api.openai.com/v1/chat/completions',     'POST', 200, 1840, 2048, 4096, 'workflow:auto-normalization'),
('openai',  'https://api.openai.com/v1/chat/completions',     'POST', 200, 2210, 1900, 5120, 'workflow:scorecard-rebuild'),
('grok',    'https://api.x.ai/v1/chat/completions',           'POST', 200,  980,  512, 2048, 'workflow:anomaly-detection'),
('fmcsa',   'https://mobile.fmcsa.dot.gov/qc/services/carriers/123456', 'GET', 200, 430, 128, 8192, 'workflow:source-health-check'),
('bls',     'https://api.bls.gov/publicAPI/v2/timeseries/data/', 'POST', 200, 650, 256, 16384, 'workflow:auto-normalization'),
('fred',    'https://api.stlouisfed.org/fred/series/observations', 'GET', 200, 380, 128, 4096, 'workflow:source-health-check'),
('openai',  'https://api.openai.com/v1/chat/completions',     'POST', 429, 120, 1024, 256, 'workflow:scorecard-rebuild'),
('fmcsa',   'https://mobile.fmcsa.dot.gov/qc/services/carriers/999999', 'GET', 404, 210, 128, 512, 'manual'),
('census',  'https://api.census.gov/data/2022/acs/acs5',      'GET', 200, 920, 64, 32768, 'workflow:kpi-dictionary-sync'),
('grok',    'https://api.x.ai/v1/chat/completions',           'POST', 200, 1150, 768, 3072, 'workflow:peer-group-rebalance'),
('bls',     'https://api.bls.gov/publicAPI/v2/timeseries/data/', 'POST', 200, 590, 256, 12288, 'scheduler'),
('nhtsa',   'https://api.nhtsa.dot.gov/recalls/recallsByVehicle', 'GET', 200, 340, 64, 6144, 'workflow:source-health-check'),
('openai',  'https://api.openai.com/v1/chat/completions',     'POST', 500, 30, 2048, 128, 'workflow:scorecard-rebuild'),
('stripe',  'https://api.stripe.com/v1/customers',            'GET', 200, 280, 64, 2048, 'scheduler'),
('n8n',     '/hooks/v1/auto-normalization',                   'POST', 200, 45, 512, 256, 'workflow:auto-normalization');

-- ── 8. Seed api_monitoring_alerts ────────────────────────────────────────────
INSERT INTO api_monitoring_alerts (provider, alert_type, threshold_value, current_value, severity, status, message)
VALUES
('openai', 'error_rate',          5.0,  8.3, 'warning',  'open',         'OpenAI error rate 8.3% exceeds 5% threshold over last 1h'),
('openai', 'response_time',    2000.0, 2210.0,'info',    'acknowledged', 'OpenAI p95 response time 2210ms above 2000ms soft limit'),
('fmcsa',  'consecutive_failures', 3.0,  4.0, 'critical', 'open',        'FMCSA endpoint returned 4 consecutive non-2xx responses'),
('bls',    'daily_quota',        500.0, 487.0, 'warning', 'open',        'BLS API daily quota 97.4% consumed (487/500 calls)');
