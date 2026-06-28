-- ── fuel_benchmark_sources ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fuel_benchmark_sources (
  source_id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name           text NOT NULL,
  publisher             text NOT NULL,
  website_url           text,
  api_url               text,
  api_key_required      boolean NOT NULL DEFAULT false,
  access_type           text CHECK (access_type IN ('free','api_key','subscription','licensed','restricted')),
  fuel_types_supported  text[],
  transportation_modes  text[],
  update_frequency      text CHECK (update_frequency IN ('realtime','daily','weekly','monthly','quarterly','annual','on_demand')),
  data_format           text CHECK (data_format IN ('api','json','csv','xlsx','pdf','html','other')),
  tbhi_category         text,
  active_status         boolean NOT NULL DEFAULT true,
  notes                 text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fuel_benchmark_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fuel_benchmark_sources" ON fuel_benchmark_sources FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fuel_benchmark_sources" ON fuel_benchmark_sources FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fuel_benchmark_sources" ON fuel_benchmark_sources FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fuel_benchmark_sources" ON fuel_benchmark_sources FOR DELETE TO authenticated USING (true);

-- ── fuel_energy_factors ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fuel_energy_factors (
  factor_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fuel_type        text NOT NULL,
  region           text NOT NULL DEFAULT 'USA',
  energy_basis     text CHECK (energy_basis IN ('per_gallon','per_liter','per_kg','per_mmbtu','per_kwh','per_therm')),
  lhv_value        numeric(12,4),
  hhv_value        numeric(12,4),
  unit             text NOT NULL DEFAULT 'BTU',
  source_name      text NOT NULL,
  source_version   text,
  effective_year   integer NOT NULL,
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fuel_energy_factors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fuel_energy_factors" ON fuel_energy_factors FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fuel_energy_factors" ON fuel_energy_factors FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fuel_energy_factors" ON fuel_energy_factors FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fuel_energy_factors" ON fuel_energy_factors FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_fuel_energy_factors_fuel ON fuel_energy_factors(fuel_type);
CREATE INDEX idx_fuel_energy_factors_year ON fuel_energy_factors(effective_year);

-- ── fuel_emission_factors ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fuel_emission_factors (
  factor_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fuel_type          text NOT NULL,
  region             text NOT NULL DEFAULT 'USA',
  co2_factor         numeric(12,6),    -- kg CO2 per unit
  ch4_factor         numeric(12,8),    -- kg CH4 per unit
  n2o_factor         numeric(12,8),    -- kg N2O per unit
  nox_factor         numeric(12,8),    -- kg NOx per unit
  pm_factor          numeric(12,8),    -- kg PM2.5 per unit
  tank_to_wheel_flag boolean NOT NULL DEFAULT true,
  well_to_wheel_flag boolean NOT NULL DEFAULT false,
  source_name        text NOT NULL,
  source_version     text,
  effective_year     integer NOT NULL,
  unit_basis         text NOT NULL DEFAULT 'per_gallon',
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fuel_emission_factors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fuel_emission_factors" ON fuel_emission_factors FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fuel_emission_factors" ON fuel_emission_factors FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fuel_emission_factors" ON fuel_emission_factors FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fuel_emission_factors" ON fuel_emission_factors FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_fuel_emission_factors_fuel ON fuel_emission_factors(fuel_type);
CREATE INDEX idx_fuel_emission_factors_year ON fuel_emission_factors(effective_year);

-- ── fuel_performance_metrics ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fuel_performance_metrics (
  metric_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id        uuid,
  assessment_id     uuid,
  vehicle_id        text,
  route_id          text,
  fuel_type         text NOT NULL DEFAULT 'diesel',
  gallons_used      numeric(14,4),
  energy_used       numeric(14,4),  -- MMBtu
  miles_traveled    numeric(14,4),
  operating_hours   numeric(10,2),
  payload_weight    numeric(14,4),  -- tons
  -- Calculated intensities (aggregate-first, then divide)
  fuel_intensity    numeric(12,6),  -- gal/mile
  energy_intensity  numeric(12,6),  -- MMBtu/mile
  co2_intensity     numeric(12,6),  -- kg CO2/mile
  nox_proxy         numeric(12,8),  -- kg NOx/mile
  pm_proxy          numeric(12,8),  -- kg PM/mile
  period_start      date,
  period_end        date,
  mode              text,
  data_confidence   text CHECK (data_confidence IN ('high','medium','low','estimated')) DEFAULT 'medium',
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fuel_performance_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fuel_performance_metrics" ON fuel_performance_metrics FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fuel_performance_metrics" ON fuel_performance_metrics FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fuel_performance_metrics" ON fuel_performance_metrics FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fuel_performance_metrics" ON fuel_performance_metrics FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_fpm_company    ON fuel_performance_metrics(company_id);
CREATE INDEX idx_fpm_assessment ON fuel_performance_metrics(assessment_id);
CREATE INDEX idx_fpm_period     ON fuel_performance_metrics(period_start, period_end);

-- ── fuel_baselines ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fuel_baselines (
  baseline_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_class      text NOT NULL,   -- 'Class 8 Tractor','Class 6-7 Truck','Cargo Van', etc.
  powertrain_class   text NOT NULL DEFAULT 'diesel',  -- 'diesel','natural_gas','electric','hybrid'
  fuel_type          text NOT NULL DEFAULT 'diesel',
  route_category     text,            -- 'long_haul','regional','local','urban'
  season             text CHECK (season IN ('annual','q1','q2','q3','q4')),
  metric_name        text NOT NULL,   -- 'fuel_intensity','energy_intensity','co2_intensity', etc.
  p50_value          numeric(14,6),
  p75_value          numeric(14,6),
  p80_value          numeric(14,6),
  p90_value          numeric(14,6),
  unit               text NOT NULL,
  source_name        text NOT NULL,
  confidence_score   numeric(4,2) DEFAULT 7.0 CHECK (confidence_score BETWEEN 0 AND 10),
  effective_year     integer NOT NULL DEFAULT 2024,
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fuel_baselines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fuel_baselines" ON fuel_baselines FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fuel_baselines" ON fuel_baselines FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fuel_baselines" ON fuel_baselines FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fuel_baselines" ON fuel_baselines FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_fuel_baselines_class  ON fuel_baselines(vehicle_class, powertrain_class);
CREATE INDEX idx_fuel_baselines_metric ON fuel_baselines(metric_name);
