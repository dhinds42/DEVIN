-- api_source_catalog: central registry for all API data sources
CREATE TABLE IF NOT EXISTS api_source_catalog (
  source_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name        text NOT NULL,
  provider_name      text NOT NULL,
  transportation_mode text,
  api_available      boolean NOT NULL DEFAULT true,
  authentication_required boolean NOT NULL DEFAULT false,
  auth_type          text CHECK (auth_type IN ('api_key','oauth','bearer_token','username_password','none')),
  base_url           text,
  endpoint           text,
  refresh_frequency  text CHECK (refresh_frequency IN ('realtime','hourly','daily','weekly','monthly','quarterly','annual','on_demand')),
  active_status      boolean NOT NULL DEFAULT true,
  priority_score     numeric(4,2) DEFAULT 5.0,
  reliability_score  numeric(4,2) DEFAULT 5.0,
  -- Extended operational fields
  description        text,
  category           text,
  data_format        text,
  rate_limit_per_day integer,
  last_tested_at     timestamptz,
  last_test_status   text CHECK (last_test_status IN ('success','failed','timeout','pending')),
  last_test_message  text,
  last_synced_at     timestamptz,
  total_records_synced bigint DEFAULT 0,
  total_api_calls    bigint DEFAULT 0,
  estimated_cost_usd numeric(10,4) DEFAULT 0,
  error_message      text,
  consecutive_failures integer DEFAULT 0,
  retry_max_attempts integer DEFAULT 3,
  retry_backoff_seconds integer DEFAULT 60,
  benchmark_categories text[],
  notes              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE api_source_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_api_source_catalog" ON api_source_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_api_source_catalog" ON api_source_catalog FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_api_source_catalog" ON api_source_catalog FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_api_source_catalog" ON api_source_catalog FOR DELETE TO authenticated USING (true);

-- Sync usage log for tracking API calls, costs, and records per source
CREATE TABLE IF NOT EXISTS api_source_sync_log (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id          uuid REFERENCES api_source_catalog(source_id) ON DELETE SET NULL,
  source_name        text NOT NULL,
  operation          text NOT NULL,
  status             text NOT NULL CHECK (status IN ('success','failed','timeout','partial')),
  started_at         timestamptz NOT NULL DEFAULT now(),
  completed_at       timestamptz,
  duration_ms        integer,
  records_fetched    integer DEFAULT 0,
  records_stored     integer DEFAULT 0,
  records_skipped    integer DEFAULT 0,
  api_calls_made     integer DEFAULT 1,
  estimated_cost_usd numeric(10,4) DEFAULT 0,
  endpoint_called    text,
  error_message      text,
  response_preview   jsonb,
  triggered_by       text DEFAULT 'manual',
  created_at         timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE api_source_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_api_source_sync_log" ON api_source_sync_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_api_source_sync_log" ON api_source_sync_log FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_api_source_sync_log" ON api_source_sync_log FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_api_source_sync_log" ON api_source_sync_log FOR DELETE TO authenticated USING (true);

-- Seed core transportation API sources
INSERT INTO api_source_catalog (
  source_name, provider_name, transportation_mode, api_available,
  authentication_required, auth_type, base_url, endpoint,
  refresh_frequency, active_status, priority_score, reliability_score,
  description, category, data_format, rate_limit_per_day
) VALUES
  ('FMCSA Motor Carrier Safety Data', 'Federal Motor Carrier Safety Administration', 'trucking', true, true, 'api_key',
   'https://mobile.fmcsa.dot.gov/qc/services', '/carriers', 'monthly', true, 9.0, 8.5,
   'Motor carrier safety records, OOS rates, inspection data', 'Safety & Regulatory', 'JSON', 5000),

  ('BLS Producer Price Index', 'Bureau of Labor Statistics', 'trucking', true, false, 'none',
   'https://api.bls.gov/publicAPI/v2', '/timeseries/data', 'monthly', true, 9.0, 9.5,
   'Diesel, fuel, labor cost indices for trucking', 'Economic & Macro', 'JSON', 500),

  ('FRED Economic Data', 'Federal Reserve Bank of St. Louis', 'all_modes', true, true, 'api_key',
   'https://api.stlouisfed.org/fred', '/series/observations', 'monthly', true, 8.5, 9.8,
   'Macroeconomic indicators, interest rates, inflation, employment', 'Economic & Macro', 'JSON', 1000),

  ('Census Bureau Freight Statistics', 'U.S. Census Bureau', 'all_modes', true, true, 'api_key',
   'https://api.census.gov/data', '/cbp', 'annual', true, 8.0, 9.0,
   'County business patterns, freight by mode, shipment data', 'Transport Statistics', 'JSON', 500),

  ('BEA GDP by Industry', 'Bureau of Economic Analysis', 'all_modes', true, false, 'none',
   'https://apps.bea.gov/api/data', '/GDPbyIndustry', 'quarterly', true, 7.5, 9.2,
   'GDP contributions by transportation industry sector', 'Economic & Macro', 'JSON', 1000),

  ('NHTSA Safety Ratings', 'National Highway Traffic Safety Administration', 'trucking', true, false, 'none',
   'https://api.nhtsa.gov', '/vehicles', 'monthly', true, 8.0, 8.8,
   'Vehicle safety ratings, recall data, crash statistics', 'Safety & Regulatory', 'JSON', 10000),

  ('BTS Transportation Statistics', 'Bureau of Transportation Statistics', 'all_modes', true, false, 'none',
   'https://www.bts.gov/api', '/freight', 'monthly', true, 8.5, 8.0,
   'Freight by mode, on-time performance, tonnage statistics', 'Transport Statistics', 'JSON', 1000),

  ('FAA Air Carrier Statistics', 'Federal Aviation Administration', 'air', true, true, 'api_key',
   'https://api.faa.gov', '/carriers', 'monthly', false, 6.0, 7.5,
   'Air carrier performance, delays, freight operations', 'Transport Statistics', 'JSON', 2000),

  ('FHWA Highway Statistics', 'Federal Highway Administration', 'trucking', true, false, 'none',
   'https://www.fhwa.dot.gov/policyinformation', '/statistics', 'annual', true, 7.5, 8.5,
   'Highway usage, truck mileage, fuel tax receipts', 'Transport Statistics', 'JSON', 500),

  ('MARAD Maritime Data', 'Maritime Administration', 'maritime', true, false, 'none',
   'https://www.maritime.dot.gov/api', '/statistics', 'annual', false, 5.0, 7.0,
   'Port statistics, vessel data, waterborne freight', 'Transport Statistics', 'JSON', 200),

  ('PHMSA Pipeline Safety Data', 'Pipeline and Hazardous Materials Safety Administration', 'pipeline', true, false, 'none',
   'https://www.phmsa.dot.gov/api', '/incidents', 'annual', false, 5.0, 8.0,
   'Pipeline incidents, hazardous materials transport data', 'Safety & Regulatory', 'JSON', 500),

  ('STB Railroad Statistics', 'Surface Transportation Board', 'rail', true, false, 'none',
   'https://www.stb.gov/api', '/reports', 'quarterly', false, 5.5, 7.5,
   'Railroad financial and operational performance', 'Transport Statistics', 'JSON', 200);
