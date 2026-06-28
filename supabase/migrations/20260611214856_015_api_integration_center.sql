-- ============================================================
-- Migration 015: API Integration Center
-- ============================================================

-- ── api_integrations: per-source configuration ──

CREATE TABLE IF NOT EXISTS api_integrations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  source_code           TEXT NOT NULL UNIQUE,
  display_name          TEXT NOT NULL,
  description           TEXT,
  api_base_url          TEXT NOT NULL,
  documentation_url     TEXT,

  -- Credentials stored as JSONB (api_key, client_id, etc.)
  config                JSONB NOT NULL DEFAULT '{}',

  -- Schedule
  schedule_enabled      BOOLEAN NOT NULL DEFAULT false,
  schedule_interval_hours INTEGER NOT NULL DEFAULT 24
    CHECK (schedule_interval_hours > 0),
  cron_expression       TEXT,
  next_sync_at          TIMESTAMPTZ,

  -- Status tracking
  status                TEXT NOT NULL DEFAULT 'inactive'
    CHECK (status IN ('active','inactive','error','rate_limited')),
  last_tested_at        TIMESTAMPTZ,
  last_test_status      TEXT
    CHECK (last_test_status IS NULL OR last_test_status IN ('success','failed','timeout')),
  last_test_message     TEXT,
  last_synced_at        TIMESTAMPTZ,
  total_records_synced  INTEGER NOT NULL DEFAULT 0,
  error_message         TEXT,

  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_int_source_code ON api_integrations(source_code);
CREATE INDEX IF NOT EXISTS idx_api_int_status      ON api_integrations(status);
CREATE INDEX IF NOT EXISTS idx_api_int_next_sync   ON api_integrations(next_sync_at)
  WHERE schedule_enabled = true AND next_sync_at IS NOT NULL;

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_api_int_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_api_int_updated_at ON api_integrations;
CREATE TRIGGER trg_api_int_updated_at
  BEFORE UPDATE ON api_integrations
  FOR EACH ROW EXECUTE FUNCTION set_api_int_updated_at();

-- RLS
ALTER TABLE api_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_api_integrations" ON api_integrations FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "insert_api_integrations" ON api_integrations FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "update_api_integrations" ON api_integrations FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "delete_api_integrations" ON api_integrations FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

GRANT SELECT, INSERT, UPDATE ON api_integrations TO authenticated;

-- ── api_sync_logs ──

CREATE TABLE IF NOT EXISTS api_sync_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  integration_id    UUID NOT NULL REFERENCES api_integrations(id) ON DELETE CASCADE,
  source_code       TEXT NOT NULL,
  operation         TEXT NOT NULL DEFAULT 'sync'
    CHECK (operation IN ('test','sync','manual_sync','scheduled_sync')),
  status            TEXT NOT NULL DEFAULT 'running'
    CHECK (status IN ('running','success','partial','failed','cancelled')),

  started_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at      TIMESTAMPTZ,
  duration_ms       INTEGER,

  endpoint_called   TEXT,
  records_fetched   INTEGER NOT NULL DEFAULT 0,
  records_stored    INTEGER NOT NULL DEFAULT 0,
  records_skipped   INTEGER NOT NULL DEFAULT 0,

  error_message     TEXT,
  error_details     JSONB,
  response_preview  JSONB,
  log_output        TEXT,

  initiated_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sync_log_integration ON api_sync_logs(integration_id);
CREATE INDEX IF NOT EXISTS idx_sync_log_source      ON api_sync_logs(source_code);
CREATE INDEX IF NOT EXISTS idx_sync_log_status      ON api_sync_logs(status);
CREATE INDEX IF NOT EXISTS idx_sync_log_created     ON api_sync_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sync_log_operation   ON api_sync_logs(operation);

-- RLS
ALTER TABLE api_sync_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_sync_logs" ON api_sync_logs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "insert_sync_logs" ON api_sync_logs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "update_sync_logs" ON api_sync_logs FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));

GRANT SELECT, INSERT, UPDATE ON api_sync_logs TO authenticated;

-- ── Seed 6 default integrations ──

INSERT INTO api_integrations (source_code, display_name, description, api_base_url, documentation_url, config)
VALUES
  (
    'FMCSA',
    'FMCSA (Federal Motor Carrier Safety)',
    'Carrier safety ratings, inspections, violations, and BASIC scores from the Federal Motor Carrier Safety Administration.',
    'https://mobile.fmcsa.dot.gov/qc/services',
    'https://www.fmcsa.dot.gov/developer/apiprogram',
    '{"api_key": "", "api_key_param": "webKey", "rate_limit_per_day": 5000}'
  ),
  (
    'BLS',
    'BLS (Bureau of Labor Statistics)',
    'Employment, wages, occupational data, and industry benchmarks from the U.S. Bureau of Labor Statistics.',
    'https://api.bls.gov/publicAPI/v2',
    'https://www.bls.gov/developers/',
    '{"api_key": "", "rate_limit_per_day": 500}'
  ),
  (
    'FRED',
    'FRED (Federal Reserve Economic Data)',
    'Economic indicators, fuel prices, CPI, interest rates, and transportation cost indices from the Federal Reserve Bank of St. Louis.',
    'https://api.stlouisfed.org/fred',
    'https://fred.stlouisfed.org/docs/api/fred/',
    '{"api_key": "", "default_series": ["GASREGCOVW","DCOILWTICO","CPIAUCSL","UNRATE","TRFVOLUSM227SFWA"]}'
  ),
  (
    'CENSUS',
    'Census Bureau (Economic Data)',
    'Industry statistics, revenue data, and transportation sector benchmarks from the U.S. Census Bureau.',
    'https://api.census.gov/data',
    'https://www.census.gov/data/developers/about.html',
    '{"api_key": "", "default_dataset": "ecnbasic"}'
  ),
  (
    'BEA',
    'BEA (Bureau of Economic Analysis)',
    'GDP, industry value-added, transportation sector output, and economic accounts from the Bureau of Economic Analysis.',
    'https://apps.bea.gov/api/data',
    'https://apps.bea.gov/API/docs/index.htm',
    '{"api_key": "", "user_id": ""}'
  ),
  (
    'NHTSA',
    'NHTSA (National Highway Traffic Safety)',
    'Vehicle safety ratings, recalls, crash data, and fleet safety statistics from the National Highway Traffic Safety Administration.',
    'https://api.nhtsa.dot.gov',
    'https://www.nhtsa.gov/nhtsa-datasets-and-apis',
    '{"api_key": "", "requires_key": false}'
  )
ON CONFLICT (source_code) DO NOTHING;
