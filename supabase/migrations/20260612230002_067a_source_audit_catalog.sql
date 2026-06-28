-- Source Audit Catalog: tracks metadata quality, API availability, and reliability for every data source

CREATE TABLE source_audit_catalog (
  source_audit_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Identity
  source_name         text NOT NULL,
  dataset_name        text NOT NULL,
  mode                text,                         -- trucking, rail, air, maritime, intermodal
  submode             text,
  owner               text,                         -- FMCSA, BLS, FRED, proprietary, etc.
  website_url         text,
  api_url             text,

  -- Access
  access_method       text CHECK (access_method IN ('api','bulk_download','scrape','manual','sftp','feed')) DEFAULT 'api',
  api_available       boolean NOT NULL DEFAULT false,
  auth_required       boolean NOT NULL DEFAULT false,

  -- Freshness
  refresh_frequency   text CHECK (refresh_frequency IN ('realtime','daily','weekly','monthly','quarterly','annual','on_demand','unknown')) DEFAULT 'unknown',
  last_checked        date,
  historical_depth    text,                         -- e.g. "10 years", "since 2010"

  -- Coverage
  geography           text,                         -- national, state, regional, local, global
  kpi_domain          text,                         -- maps to TBHI domain categories
  grain               text,                         -- company, carrier, aggregate, indicator

  -- Quality signals
  schema_stability    text CHECK (schema_stability IN ('stable','volatile','unknown')) DEFAULT 'unknown',
  reliability_score   numeric(4,1) CHECK (reliability_score >= 0 AND reliability_score <= 10),
  tbhi_priority_score numeric(4,1) CHECK (tbhi_priority_score >= 0 AND tbhi_priority_score <= 10),

  -- Linkages
  benchmark_source_id uuid REFERENCES benchmark_sources(id) ON DELETE SET NULL,
  api_integration_id  uuid,                         -- soft link to api_integrations

  -- Meta
  notes               text,
  status              text CHECK (status IN ('active','inactive','under_review','deprecated')) DEFAULT 'active',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_source_audit_mode      ON source_audit_catalog(mode);
CREATE INDEX idx_source_audit_owner     ON source_audit_catalog(owner);
CREATE INDEX idx_source_audit_domain    ON source_audit_catalog(kpi_domain);
CREATE INDEX idx_source_audit_api       ON source_audit_catalog(api_available);
CREATE INDEX idx_source_audit_status    ON source_audit_catalog(status);
CREATE INDEX idx_source_audit_priority  ON source_audit_catalog(tbhi_priority_score DESC NULLS LAST);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_source_audit_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER trg_source_audit_updated
  BEFORE UPDATE ON source_audit_catalog
  FOR EACH ROW EXECUTE FUNCTION update_source_audit_timestamp();

ALTER TABLE source_audit_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_source_audit" ON source_audit_catalog FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_source_audit" ON source_audit_catalog FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "update_source_audit" ON source_audit_catalog FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_source_audit" ON source_audit_catalog FOR DELETE
  TO authenticated USING (true);

-- ── Seed: representative transportation data sources ───────────────────────
INSERT INTO source_audit_catalog
  (source_name, dataset_name, mode, owner, website_url, api_url, access_method, api_available, auth_required,
   refresh_frequency, historical_depth, geography, kpi_domain, grain, schema_stability, reliability_score, tbhi_priority_score, notes)
VALUES
  ('FMCSA Motor Carrier Census', 'Motor Carrier Management Information System (MCMIS)', 'trucking', 'FMCSA', 'https://www.fmcsa.dot.gov', 'https://mobile.fmcsa.dot.gov/qc/services', 'api', true, true, 'monthly', '20+ years', 'national', 'safety', 'carrier', 'stable', 9.2, 9.5, 'Primary safety & compliance source for trucking carriers'),
  ('BLS Occupational Employment', 'Occupational Employment & Wage Statistics (OEWS)', 'trucking', 'BLS', 'https://www.bls.gov/oes', null, 'bulk_download', false, false, 'annual', '30+ years', 'national', 'workforce', 'aggregate', 'stable', 9.0, 8.5, 'Driver wages, OOC codes 53-3000s'),
  ('FRED Economic Data', 'Freight Transportation Services Index', 'trucking', 'FRED', 'https://fred.stlouisfed.org', 'https://api.stlouisfed.org/fred', 'api', true, true, 'monthly', '30+ years', 'national', 'operations', 'aggregate', 'stable', 9.5, 9.0, 'FRED API requires free key; TSI series TSIFRGHT'),
  ('BTS Freight Facts', 'Freight Facts and Figures', 'trucking', 'BTS', 'https://www.bts.gov', null, 'bulk_download', false, false, 'annual', '15+ years', 'national', 'operations', 'aggregate', 'stable', 8.5, 7.5, 'Annual freight volume and ton-miles by mode'),
  ('NHTSA Crash Data', 'Fatality Analysis Reporting System (FARS)', 'trucking', 'NHTSA', 'https://www.nhtsa.gov/research-data', 'https://api.nhtsa.dot.gov', 'api', true, false, 'annual', '40+ years', 'national', 'safety', 'aggregate', 'stable', 9.0, 9.0, 'CMV crash fatality statistics'),
  ('PHMSA Hazmat Incident Reports', 'Hazardous Materials Incident Reports', 'trucking', 'PHMSA', 'https://www.phmsa.dot.gov', null, 'bulk_download', false, false, 'monthly', '20+ years', 'national', 'compliance', 'carrier', 'stable', 8.5, 8.0, 'Hazmat incident and spill records by carrier'),
  ('Census Bureau', 'Commodity Flow Survey (CFS)', 'trucking', 'CENSUS', 'https://www.census.gov/programs-surveys/cfs', null, 'bulk_download', false, false, 'quarterly', '30+ years', 'national', 'operations', 'aggregate', 'stable', 8.8, 7.0, 'Commodity flow tonnage and value by mode'),
  ('DAT Freight Intelligence', 'Spot Market Load-to-Truck Ratio', 'trucking', 'DAT', 'https://www.dat.com', null, 'api', true, true, 'daily', '10+ years', 'national', 'financial_health', 'aggregate', 'volatile', 8.0, 8.5, 'Proprietary — requires subscription'),
  ('ATRI Research', 'Operational Costs of Trucking', 'trucking', 'ATRI', 'https://atri-online.org', null, 'manual', false, false, 'annual', '20+ years', 'national', 'financial_health', 'aggregate', 'stable', 8.5, 8.0, 'Gold standard for per-mile cost benchmarks'),
  ('STB Carload Waybill Sample', 'Railroad Carload Waybill Sample', 'rail', 'STB', 'https://www.stb.gov', null, 'bulk_download', false, true, 'annual', '30+ years', 'national', 'operations', 'aggregate', 'stable', 8.0, 6.5, 'Confidential waybill data; requires application'),
  ('FAA Wildlife Strike Database', 'Wildlife Strike Database', 'air', 'FAA', 'https://wildlife.faa.gov', null, 'bulk_download', false, false, 'monthly', '30+ years', 'national', 'safety', 'aggregate', 'stable', 7.5, 5.0, 'Aviation safety; limited trucking relevance'),
  ('MARAD Vessel Trade Data', 'US Waterborne Foreign Trade', 'maritime', 'MARAD', 'https://www.maritime.dot.gov', null, 'bulk_download', false, false, 'monthly', '20+ years', 'national', 'operations', 'aggregate', 'stable', 8.0, 5.5, 'Port call and cargo statistics'),
  ('BEA Industry Accounts', 'GDP by Industry: Transportation', 'trucking', 'BEA', 'https://www.bea.gov', 'https://apps.bea.gov/api', 'api', true, true, 'quarterly', '50+ years', 'national', 'financial_health', 'aggregate', 'stable', 9.0, 8.0, 'Transportation sector GDP contribution'),
  ('FHWA Traffic Volume', 'Traffic Volume Trends', 'trucking', 'FHWA', 'https://www.fhwa.dot.gov/policyinformation', null, 'bulk_download', false, false, 'monthly', '30+ years', 'national', 'fleet_management', 'aggregate', 'stable', 8.5, 7.0, 'VMT by vehicle class; Class 8 truck utilization proxy');
