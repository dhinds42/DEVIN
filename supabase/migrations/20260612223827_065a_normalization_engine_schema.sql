-- ── Raw Data Ingestion ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS raw_data_ingestion (
  raw_data_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id           uuid REFERENCES data_source_catalog(id) ON DELETE SET NULL,
  entity_id           uuid,                -- organization / company ID
  entity_name         text,
  transportation_mode text NOT NULL DEFAULT 'trucking',
  submode             text,
  kpi_name            text NOT NULL,
  raw_value           numeric(18,6),
  numerator           numeric(18,6),
  denominator         numeric(18,6),
  exposure_value      numeric(18,6),       -- miles / vehicles / drivers / etc.
  period_start        date,
  period_end          date,
  source_name         text,
  peer_group_id       uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  directionality      text NOT NULL DEFAULT 'higher_is_better'
                        CHECK (directionality IN ('higher_is_better','lower_is_better','target_value','neutral')),
  weight              numeric(6,4) NOT NULL DEFAULT 1.0,
  missing_flag        boolean NOT NULL DEFAULT false,
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','processing','normalized','failed','rejected')),
  batch_id            uuid,                -- groups records from same import batch
  import_notes        text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- ── Normalized Indicator Values ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS normalized_indicator_values (
  normalized_value_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  raw_data_id          uuid REFERENCES raw_data_ingestion(raw_data_id) ON DELETE SET NULL,
  indicator_id         uuid REFERENCES indicator_dictionary(id) ON DELETE SET NULL,
  entity_id            uuid,
  transportation_mode  text NOT NULL DEFAULT 'trucking',
  submode              text,
  period_end           date,
  -- Raw inputs
  raw_value            numeric(18,6),
  exposure_rate        numeric(18,6),      -- raw_value / exposure_value
  -- Winsorization
  winsor_low           numeric(18,6),      -- lower fence (e.g. 5th pct)
  winsor_high          numeric(18,6),      -- upper fence (e.g. 95th pct)
  winsorized_rate      numeric(18,6),      -- rate after clamping
  -- Peer statistics
  peer_mean            numeric(18,6),
  peer_standard_deviation numeric(18,6),
  -- Normalization outputs
  z_score              numeric(10,6),
  percentile_rank      numeric(6,4),       -- 0.0–100.0
  score_0_100          numeric(6,2),       -- linear-scaled score before penalties
  -- Penalty / adjustment
  missing_penalty      numeric(6,4) NOT NULL DEFAULT 0.0,  -- deducted for missing/low-quality data
  final_kpi_score      numeric(6,2),       -- score_0_100 - missing_penalty
  -- Flags
  z_flag               boolean NOT NULL DEFAULT false,  -- true if |z| > 3 (outlier)
  low_sample_flag      boolean NOT NULL DEFAULT false,
  -- Rolling averages (0 when not enough history)
  rolling_3m           numeric(6,2),
  rolling_6m           numeric(6,2),
  rolling_12m          numeric(6,2),
  -- Classification
  domain               text,               -- scoring domain (financial_health, etc.)
  normalization_method text NOT NULL DEFAULT 'z_score'
                          CHECK (normalization_method IN ('z_score','percentile','min_max','exposure_rate','winsorized_z','rolling_avg','missing_penalty')),
  -- Provenance
  peer_group_id        uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  run_id               uuid,              -- batch normalization run
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

-- ── Normalization Runs (audit log of each normalization batch) ────────────────
CREATE TABLE IF NOT EXISTS normalization_runs (
  run_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id       uuid,
  entity_name     text,
  transportation_mode text,
  peer_group_id   uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  period_start    date,
  period_end      date,
  records_ingested integer NOT NULL DEFAULT 0,
  records_normalized integer NOT NULL DEFAULT 0,
  records_failed   integer NOT NULL DEFAULT 0,
  records_flagged  integer NOT NULL DEFAULT 0,  -- outliers / z_flag
  methods_used     text[] NOT NULL DEFAULT '{}',
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','running','completed','failed')),
  error_log       jsonb,
  run_metadata    jsonb,
  triggered_by    text NOT NULL DEFAULT 'manual',  -- 'manual','auto','scoring_engine','api'
  started_at      timestamptz,
  completed_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ── Normalization Config (peer group statistics cache) ────────────────────────
-- Stores pre-computed peer stats (mean/stdev/pct) for fast normalization
CREATE TABLE IF NOT EXISTS normalization_peer_stats (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  peer_group_id   uuid NOT NULL REFERENCES peer_groups(peer_group_id) ON DELETE CASCADE,
  kpi_name        text NOT NULL,
  domain          text,
  period_end      date,
  sample_count    integer NOT NULL DEFAULT 0,
  mean_value      numeric(18,6),
  std_dev         numeric(18,6),
  p5_value        numeric(18,6),
  p25_value       numeric(18,6),
  p50_value       numeric(18,6),
  p75_value       numeric(18,6),
  p95_value       numeric(18,6),
  winsor_low      numeric(18,6),
  winsor_high     numeric(18,6),
  computed_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (peer_group_id, kpi_name, period_end)
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_raw_data_entity         ON raw_data_ingestion(entity_id);
CREATE INDEX IF NOT EXISTS idx_raw_data_status         ON raw_data_ingestion(status);
CREATE INDEX IF NOT EXISTS idx_raw_data_kpi            ON raw_data_ingestion(kpi_name);
CREATE INDEX IF NOT EXISTS idx_raw_data_period         ON raw_data_ingestion(period_end);
CREATE INDEX IF NOT EXISTS idx_raw_data_batch          ON raw_data_ingestion(batch_id);
CREATE INDEX IF NOT EXISTS idx_normalized_entity       ON normalized_indicator_values(entity_id);
CREATE INDEX IF NOT EXISTS idx_normalized_indicator    ON normalized_indicator_values(indicator_id);
CREATE INDEX IF NOT EXISTS idx_normalized_period       ON normalized_indicator_values(period_end);
CREATE INDEX IF NOT EXISTS idx_normalized_domain       ON normalized_indicator_values(domain);
CREATE INDEX IF NOT EXISTS idx_normalized_run          ON normalized_indicator_values(run_id);
CREATE INDEX IF NOT EXISTS idx_norm_runs_entity        ON normalization_runs(entity_id);
CREATE INDEX IF NOT EXISTS idx_norm_runs_status        ON normalization_runs(status);
CREATE INDEX IF NOT EXISTS idx_peer_stats_group        ON normalization_peer_stats(peer_group_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE raw_data_ingestion           ENABLE ROW LEVEL SECURITY;
ALTER TABLE normalized_indicator_values  ENABLE ROW LEVEL SECURITY;
ALTER TABLE normalization_runs           ENABLE ROW LEVEL SECURITY;
ALTER TABLE normalization_peer_stats     ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_raw_data"    ON raw_data_ingestion           FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_raw_data"    ON raw_data_ingestion           FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_raw_data"    ON raw_data_ingestion           FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_raw_data"    ON raw_data_ingestion           FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_norm_vals"   ON normalized_indicator_values  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_norm_vals"   ON normalized_indicator_values  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_norm_vals"   ON normalized_indicator_values  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_norm_vals"   ON normalized_indicator_values  FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_norm_runs"   ON normalization_runs           FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_norm_runs"   ON normalization_runs           FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_norm_runs"   ON normalization_runs           FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_norm_runs"   ON normalization_runs           FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_peer_stats"  ON normalization_peer_stats     FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_stats"  ON normalization_peer_stats     FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_stats"  ON normalization_peer_stats     FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_stats"  ON normalization_peer_stats     FOR DELETE TO authenticated USING (true);
