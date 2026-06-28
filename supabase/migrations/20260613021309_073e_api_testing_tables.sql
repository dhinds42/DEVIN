
-- Create api_test_results (if not already created by 073c partial run)
CREATE TABLE IF NOT EXISTS api_test_results (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_id         uuid REFERENCES api_key_manager(id) ON DELETE SET NULL,
  source_name    text NOT NULL,
  test_date      timestamptz NOT NULL DEFAULT now(),
  test_status    text NOT NULL CHECK (test_status IN ('passed','failed','timeout','error')),
  response_time_ms integer,
  records_returned integer,
  sample_response_json jsonb,
  error_message  text,
  tested_by      text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE api_test_results ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_api_test_results" ON api_test_results
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_api_test_results" ON api_test_results
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('consultant','admin')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DROP TRIGGER IF EXISTS trg_api_test_failure ON api_test_results;
CREATE TRIGGER trg_api_test_failure
  AFTER INSERT ON api_test_results
  FOR EACH ROW EXECUTE FUNCTION notify_api_test_failure();

-- Create api_usage_tracking
CREATE TABLE IF NOT EXISTS api_usage_tracking (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_id               uuid REFERENCES api_key_manager(id) ON DELETE SET NULL,
  source_name          text NOT NULL,
  request_count        integer NOT NULL DEFAULT 0,
  daily_count          integer NOT NULL DEFAULT 0,
  monthly_count        integer NOT NULL DEFAULT 0,
  cost_estimate        numeric(10,4),
  records_imported     integer NOT NULL DEFAULT 0,
  rate_limit_remaining integer,
  usage_date           date NOT NULL DEFAULT CURRENT_DATE,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE api_usage_tracking ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_api_usage_tracking" ON api_usage_tracking
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_api_usage_tracking" ON api_usage_tracking
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('consultant','admin')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Create api_error_log
CREATE TABLE IF NOT EXISTS api_error_log (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_id          uuid REFERENCES api_key_manager(id) ON DELETE SET NULL,
  source_name     text NOT NULL,
  error_type      text NOT NULL,
  error_message   text NOT NULL,
  severity        text NOT NULL DEFAULT 'error' CHECK (severity IN ('info','warning','error','critical')),
  retry_count     integer NOT NULL DEFAULT 0,
  resolved_status text NOT NULL DEFAULT 'open' CHECK (resolved_status IN ('open','resolved','suppressed')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  resolved_at     timestamptz
);

ALTER TABLE api_error_log ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_api_error_log" ON api_error_log
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_api_error_log" ON api_error_log
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('consultant','admin')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Seed api_usage_tracking (skip if already seeded)
INSERT INTO api_usage_tracking (source_name, request_count, daily_count, monthly_count, cost_estimate, records_imported, rate_limit_remaining, usage_date)
SELECT t.source_name, t.request_count, t.daily_count, t.monthly_count, t.cost_estimate, t.records_imported, t.rate_limit_remaining, t.usage_date
FROM (VALUES
  ('Zillow',       1450, 145, 1450,  14.50::numeric, 3625,  855,  CURRENT_DATE),
  ('Realtor.com',   980,  98,  980,   9.80::numeric,  980, 1020,  CURRENT_DATE),
  ('Redfin',        320,  32,  320,   0.00::numeric,  800,  168,  CURRENT_DATE),
  ('CoStar',       2100, 210, 2100,  42.00::numeric, 10500, 2900, CURRENT_DATE),
  ('OpenAI',       5800, 580, 5800, 116.00::numeric,    0, 4200,  CURRENT_DATE),
  ('Google Maps',  8900, 890, 8900,  17.80::numeric,    0, 1100,  CURRENT_DATE),
  ('HubSpot CRM',   445,  44,  445,   0.00::numeric, 4450, 9555,  CURRENT_DATE),
  ('Twilio',        120,  12,  120,   1.68::numeric,    0, 9880,  CURRENT_DATE)
) AS t(source_name, request_count, daily_count, monthly_count, cost_estimate, records_imported, rate_limit_remaining, usage_date)
WHERE NOT EXISTS (SELECT 1 FROM api_usage_tracking WHERE source_name = t.source_name AND usage_date = t.usage_date);

-- Seed api_error_log
INSERT INTO api_error_log (source_name, error_type, error_message, severity, retry_count, resolved_status, created_at)
SELECT t.source_name, t.error_type, t.error_message, t.severity, t.retry_count, t.resolved_status, t.created_at
FROM (VALUES
  ('Redfin',     'rate_limit',    'HTTP 429: Rate limit exceeded. Retry after 3600s',  'error',    3, 'open',       now() - interval '6 hours'),
  ('Twilio',     'auth_error',    'HTTP 401: Invalid auth credentials',                 'critical', 1, 'open',       now() - interval '1 day'),
  ('Redfin',     'timeout',       'Connection timed out after 30000ms',                 'warning',  2, 'open',       now() - interval '30 minutes'),
  ('Google Maps','quota_exceeded','Daily quota of 10000 requests reached',              'warning',  0, 'resolved',   now() - interval '2 days'),
  ('Zillow',     'parse_error',   'Unexpected schema: missing listing_date field',       'info',     0, 'resolved',   now() - interval '3 days'),
  ('OpenAI',     'server_error',  'HTTP 503: Service temporarily unavailable',          'error',    5, 'resolved',   now() - interval '4 days'),
  ('CoStar',     'ssl_error',     'SSL certificate verification failed',                'critical', 0, 'suppressed', now() - interval '5 days'),
  ('Realtor.com','timeout',       'Read timeout after 15000ms',                         'warning',  1, 'resolved',   now() - interval '6 days')
) AS t(source_name, error_type, error_message, severity, retry_count, resolved_status, created_at)
WHERE NOT EXISTS (SELECT 1 FROM api_error_log WHERE source_name = t.source_name AND error_type = t.error_type AND resolved_status = t.resolved_status);

-- Seed api_test_results (after trigger is attached)
INSERT INTO api_test_results (source_name, test_status, response_time_ms, records_returned, error_message, tested_by, test_date)
SELECT t.source_name, t.test_status, t.response_time_ms, t.records_returned, t.error_message, t.tested_by, t.test_date
FROM (VALUES
  ('Zillow',      'passed',  312, 25,  NULL,                              'admin',  now() - interval '2 hours'),
  ('Zillow',      'passed',  298, 25,  NULL,                              'admin',  now() - interval '1 day'),
  ('Realtor.com', 'passed',  445, 10,  NULL,                              'admin',  now() - interval '3 hours'),
  ('CoStar',      'passed',  512, 50,  NULL,                              'admin',  now() - interval '4 hours'),
  ('OpenAI',      'passed',  189, NULL,NULL,                              'system', now() - interval '1 hour'),
  ('Google Maps', 'passed',  233, NULL,NULL,                              'system', now() - interval '2 hours'),
  ('HubSpot CRM', 'passed',  378, 100, NULL,                              'admin',  now() - interval '5 hours')
) AS t(source_name, test_status, response_time_ms, records_returned, error_message, tested_by, test_date)
WHERE NOT EXISTS (SELECT 1 FROM api_test_results WHERE source_name = t.source_name);
