-- ── MODULE 10: NORMALIZATION ENGINE ──────────────────────────────────────────
-- Adds 6 normalization method functions, 4 output score tables, and a
-- master run_normalization_engine() RPC.
-- Tables: normalization_category_scores, normalization_peer_rankings,
--         normalization_variance_scores, normalization_method_runs

-- ── Output Tables ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS normalization_category_scores (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id              uuid REFERENCES normalization_runs(run_id) ON DELETE CASCADE,
  entity_id           uuid,
  entity_name         text,
  transportation_mode text,
  peer_group_id       uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  category            text NOT NULL,
  kpi_count           integer NOT NULL DEFAULT 0,
  weighted_score      numeric(6,2),   -- 0–100
  avg_percentile      numeric(6,2),
  avg_z_score         numeric(10,4),
  flagged_kpi_count   integer NOT NULL DEFAULT 0,
  missing_kpi_count   integer NOT NULL DEFAULT 0,
  period_end          date,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS normalization_peer_rankings (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id              uuid REFERENCES normalization_runs(run_id) ON DELETE CASCADE,
  entity_id           uuid,
  entity_name         text,
  transportation_mode text,
  peer_group_id       uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  kpi_name            text NOT NULL,
  domain              text,
  peer_rank           integer,          -- rank within peer group (1 = best)
  peer_count          integer,          -- total peers in group
  percentile_rank     numeric(6,2),     -- 0–100
  raw_value           numeric(18,6),
  peer_mean           numeric(18,6),
  peer_median         numeric(18,6),
  above_peer_mean     boolean,
  period_end          date,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS normalization_variance_scores (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id              uuid REFERENCES normalization_runs(run_id) ON DELETE CASCADE,
  entity_id           uuid,
  entity_name         text,
  transportation_mode text,
  kpi_name            text NOT NULL,
  domain              text,
  benchmark_value     numeric(18,6),   -- reference benchmark value
  actual_value        numeric(18,6),   -- entity's actual value
  variance_abs        numeric(18,6),   -- actual − benchmark
  variance_pct        numeric(10,4),   -- % deviation from benchmark
  variance_score      numeric(6,2),    -- 0–100, higher = closer to benchmark
  direction           text CHECK (direction IN ('above','below','on_target')),
  period_end          date,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS normalization_method_runs (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id              uuid REFERENCES normalization_runs(run_id) ON DELETE CASCADE,
  method              text NOT NULL,
  records_in          integer NOT NULL DEFAULT 0,
  records_out         integer NOT NULL DEFAULT 0,
  records_skipped     integer NOT NULL DEFAULT 0,
  avg_score_before    numeric(6,2),
  avg_score_after     numeric(6,2),
  duration_ms         integer,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_cat_scores_run       ON normalization_category_scores(run_id);
CREATE INDEX IF NOT EXISTS idx_cat_scores_entity    ON normalization_category_scores(entity_id);
CREATE INDEX IF NOT EXISTS idx_peer_rankings_run    ON normalization_peer_rankings(run_id);
CREATE INDEX IF NOT EXISTS idx_peer_rankings_entity ON normalization_peer_rankings(entity_id);
CREATE INDEX IF NOT EXISTS idx_variance_run         ON normalization_variance_scores(run_id);
CREATE INDEX IF NOT EXISTS idx_variance_entity      ON normalization_variance_scores(entity_id);
CREATE INDEX IF NOT EXISTS idx_method_runs_run      ON normalization_method_runs(run_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE normalization_category_scores  ENABLE ROW LEVEL SECURITY;
ALTER TABLE normalization_peer_rankings    ENABLE ROW LEVEL SECURITY;
ALTER TABLE normalization_variance_scores  ENABLE ROW LEVEL SECURITY;
ALTER TABLE normalization_method_runs      ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_cat_scores"   ON normalization_category_scores  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_cat_scores"   ON normalization_category_scores  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_cat_scores"   ON normalization_category_scores  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_cat_scores"   ON normalization_category_scores  FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_peer_rank"    ON normalization_peer_rankings    FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_rank"    ON normalization_peer_rankings    FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_rank"    ON normalization_peer_rankings    FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_rank"    ON normalization_peer_rankings    FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_variance"     ON normalization_variance_scores  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_variance"     ON normalization_variance_scores  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_variance"     ON normalization_variance_scores  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_variance"     ON normalization_variance_scores  FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_method_runs"  ON normalization_method_runs      FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_method_runs"  ON normalization_method_runs      FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_method_runs"  ON normalization_method_runs      FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_method_runs"  ON normalization_method_runs      FOR DELETE TO authenticated USING (true);

-- ── Method 1: Percentile Ranking ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION apply_percentile_ranking(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT
      niv.normalized_value_id,
      niv.kpi_name AS kpi,
      niv.domain,
      niv.raw_value,
      niv.entity_id,
      niv.peer_group_id,
      niv.period_end,
      niv.directionality,
      PERCENT_RANK() OVER (
        PARTITION BY niv.kpi_name, niv.peer_group_id, niv.period_end
        ORDER BY CASE WHEN niv.directionality = 'lower_is_better' THEN -niv.raw_value ELSE niv.raw_value END
      ) * 100 AS pct_rank
    FROM normalized_indicator_values niv
    JOIN raw_data_ingestion rdi ON rdi.raw_data_id = niv.raw_data_id
    WHERE niv.run_id = p_run_id
      AND niv.raw_value IS NOT NULL
  LOOP
    UPDATE normalized_indicator_values
      SET percentile_rank = ROUND(rec.pct_rank::numeric, 2)
    WHERE normalized_value_id = rec.normalized_value_id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ── Method 2: Z-Score Normalization ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION apply_z_score(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT
      niv.normalized_value_id,
      niv.raw_value,
      niv.directionality,
      AVG(niv2.raw_value) OVER (PARTITION BY niv.kpi_name, niv.peer_group_id) AS peer_mean,
      STDDEV(niv2.raw_value) OVER (PARTITION BY niv.kpi_name, niv.peer_group_id) AS peer_std
    FROM normalized_indicator_values niv
    JOIN normalized_indicator_values niv2
      ON niv2.kpi_name = niv.kpi_name
     AND niv2.peer_group_id = niv.peer_group_id
     AND niv2.run_id = p_run_id
    WHERE niv.run_id = p_run_id
      AND niv.raw_value IS NOT NULL
  LOOP
    DECLARE
      v_z numeric(10,6);
    BEGIN
      IF rec.peer_std IS NULL OR rec.peer_std = 0 THEN
        v_z := 0;
      ELSE
        v_z := (rec.raw_value - rec.peer_mean) / rec.peer_std;
        IF rec.directionality = 'lower_is_better' THEN v_z := -v_z; END IF;
      END IF;
      UPDATE normalized_indicator_values
        SET z_score   = v_z,
            peer_mean = rec.peer_mean,
            peer_standard_deviation = rec.peer_std,
            z_flag    = (ABS(v_z) > 3),
            score_0_100 = GREATEST(0, LEAST(100, 50 + (v_z * 12.5)))
      WHERE normalized_value_id = rec.normalized_value_id;
      v_count := v_count + 1;
    END;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ── Method 3: Winsorization (clamp outliers to P5–P95) ───────────────────────
CREATE OR REPLACE FUNCTION apply_winsorization(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT
      niv.normalized_value_id,
      niv.raw_value,
      PERCENTILE_CONT(0.05) WITHIN GROUP (ORDER BY niv2.raw_value)
        OVER (PARTITION BY niv.kpi_name, niv.peer_group_id) AS p5,
      PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY niv2.raw_value)
        OVER (PARTITION BY niv.kpi_name, niv.peer_group_id) AS p95
    FROM normalized_indicator_values niv
    JOIN normalized_indicator_values niv2
      ON niv2.kpi_name = niv.kpi_name
     AND niv2.peer_group_id = niv.peer_group_id
     AND niv2.run_id = p_run_id
    WHERE niv.run_id = p_run_id
      AND niv.raw_value IS NOT NULL
  LOOP
    UPDATE normalized_indicator_values
      SET winsor_low      = rec.p5,
          winsor_high     = rec.p95,
          winsorized_rate = GREATEST(rec.p5, LEAST(rec.p95, rec.raw_value))
    WHERE normalized_value_id = rec.normalized_value_id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ── Method 4: Exposure-Based Rates ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION apply_exposure_rates(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  rec RECORD;
BEGIN
  -- Update raw_data_ingestion exposure_rate field, then sync to normalized
  FOR rec IN
    SELECT
      niv.normalized_value_id,
      niv.raw_data_id,
      rdi.numerator,
      rdi.denominator,
      rdi.exposure_value,
      rdi.raw_value
    FROM normalized_indicator_values niv
    JOIN raw_data_ingestion rdi ON rdi.raw_data_id = niv.raw_data_id
    WHERE niv.run_id = p_run_id
      AND (rdi.denominator > 0 OR rdi.exposure_value > 0)
  LOOP
    DECLARE
      v_rate numeric(18,6);
    BEGIN
      IF rec.denominator IS NOT NULL AND rec.denominator > 0 THEN
        v_rate := rec.numerator / rec.denominator;
      ELSIF rec.exposure_value IS NOT NULL AND rec.exposure_value > 0 THEN
        v_rate := rec.raw_value / rec.exposure_value;
      ELSE
        CONTINUE;
      END IF;
      UPDATE normalized_indicator_values
        SET exposure_rate = v_rate,
            raw_value = COALESCE(raw_value, v_rate)
      WHERE normalized_value_id = rec.normalized_value_id;
      v_count := v_count + 1;
    END;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ── Method 5: Rolling Averages (3m / 6m / 12m) ───────────────────────────────
CREATE OR REPLACE FUNCTION apply_rolling_averages(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT
      niv.normalized_value_id,
      niv.entity_id,
      niv.kpi_name,
      niv.period_end,
      niv.final_kpi_score,
      AVG(niv2.final_kpi_score) FILTER (
        WHERE niv2.period_end >= (niv.period_end - INTERVAL '3 months')
          AND niv2.period_end <= niv.period_end
      ) AS r3m,
      AVG(niv2.final_kpi_score) FILTER (
        WHERE niv2.period_end >= (niv.period_end - INTERVAL '6 months')
          AND niv2.period_end <= niv.period_end
      ) AS r6m,
      AVG(niv2.final_kpi_score) FILTER (
        WHERE niv2.period_end >= (niv.period_end - INTERVAL '12 months')
          AND niv2.period_end <= niv.period_end
      ) AS r12m
    FROM normalized_indicator_values niv
    LEFT JOIN normalized_indicator_values niv2
      ON niv2.entity_id = niv.entity_id
     AND niv2.kpi_name  = niv.kpi_name
     AND niv2.final_kpi_score IS NOT NULL
    WHERE niv.run_id = p_run_id
    GROUP BY niv.normalized_value_id, niv.entity_id, niv.kpi_name,
             niv.period_end, niv.final_kpi_score
  LOOP
    UPDATE normalized_indicator_values
      SET rolling_3m  = ROUND(rec.r3m::numeric, 2),
          rolling_6m  = ROUND(rec.r6m::numeric, 2),
          rolling_12m = ROUND(rec.r12m::numeric, 2)
    WHERE normalized_value_id = rec.normalized_value_id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- ── Method 6: Peer Group Rankings ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION apply_peer_group_rankings(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
  rec RECORD;
BEGIN
  DELETE FROM normalization_peer_rankings WHERE run_id = p_run_id;

  INSERT INTO normalization_peer_rankings (
    run_id, entity_id, entity_name, transportation_mode, peer_group_id,
    kpi_name, domain, peer_rank, peer_count, percentile_rank,
    raw_value, peer_mean, peer_median, above_peer_mean, period_end
  )
  SELECT
    p_run_id,
    niv.entity_id,
    rdi.entity_name,
    niv.transportation_mode,
    niv.peer_group_id,
    rdi.kpi_name,
    niv.domain,
    RANK() OVER (
      PARTITION BY rdi.kpi_name, niv.peer_group_id
      ORDER BY CASE WHEN rdi.directionality = 'lower_is_better' THEN niv.raw_value ELSE -niv.raw_value END
    ) AS peer_rank,
    COUNT(*) OVER (PARTITION BY rdi.kpi_name, niv.peer_group_id) AS peer_count,
    COALESCE(niv.percentile_rank, 50) AS percentile_rank,
    niv.raw_value,
    AVG(niv.raw_value) OVER (PARTITION BY rdi.kpi_name, niv.peer_group_id) AS peer_mean,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY niv2.raw_value)
      OVER (PARTITION BY rdi.kpi_name, niv.peer_group_id) AS peer_median,
    niv.raw_value > AVG(niv.raw_value) OVER (PARTITION BY rdi.kpi_name, niv.peer_group_id) AS above_peer_mean,
    niv.period_end
  FROM normalized_indicator_values niv
  JOIN raw_data_ingestion rdi ON rdi.raw_data_id = niv.raw_data_id
  JOIN normalized_indicator_values niv2
    ON niv2.kpi_name = rdi.kpi_name
   AND niv2.peer_group_id = niv.peer_group_id
   AND niv2.run_id = p_run_id
  WHERE niv.run_id = p_run_id
    AND niv.entity_id IS NOT NULL;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ── Category Score Rollup ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION compute_category_scores(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
BEGIN
  DELETE FROM normalization_category_scores WHERE run_id = p_run_id;

  INSERT INTO normalization_category_scores (
    run_id, entity_id, entity_name, transportation_mode, peer_group_id,
    category, kpi_count, weighted_score, avg_percentile, avg_z_score,
    flagged_kpi_count, missing_kpi_count, period_end
  )
  SELECT
    p_run_id,
    niv.entity_id,
    rdi.entity_name,
    niv.transportation_mode,
    niv.peer_group_id,
    COALESCE(niv.domain, 'uncategorized') AS category,
    COUNT(*)                                    AS kpi_count,
    ROUND(AVG(COALESCE(niv.final_kpi_score, 40))::numeric, 2) AS weighted_score,
    ROUND(AVG(niv.percentile_rank)::numeric, 2) AS avg_percentile,
    ROUND(AVG(niv.z_score)::numeric, 4)         AS avg_z_score,
    COUNT(*) FILTER (WHERE niv.z_flag)          AS flagged_kpi_count,
    COUNT(*) FILTER (WHERE rdi.missing_flag)    AS missing_kpi_count,
    MAX(niv.period_end)                         AS period_end
  FROM normalized_indicator_values niv
  JOIN raw_data_ingestion rdi ON rdi.raw_data_id = niv.raw_data_id
  WHERE niv.run_id = p_run_id
  GROUP BY niv.entity_id, rdi.entity_name, niv.transportation_mode,
           niv.peer_group_id, COALESCE(niv.domain, 'uncategorized');

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ── Benchmark Variance Scores ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION compute_variance_scores(p_run_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
BEGIN
  DELETE FROM normalization_variance_scores WHERE run_id = p_run_id;

  INSERT INTO normalization_variance_scores (
    run_id, entity_id, entity_name, transportation_mode,
    kpi_name, domain, benchmark_value, actual_value,
    variance_abs, variance_pct, variance_score, direction, period_end
  )
  SELECT
    p_run_id,
    niv.entity_id,
    rdi.entity_name,
    niv.transportation_mode,
    rdi.kpi_name,
    niv.domain,
    niv.peer_mean                   AS benchmark_value,
    niv.raw_value                   AS actual_value,
    niv.raw_value - niv.peer_mean   AS variance_abs,
    CASE WHEN niv.peer_mean != 0 THEN
      ROUND(((niv.raw_value - niv.peer_mean) / niv.peer_mean * 100)::numeric, 4)
    ELSE NULL END                   AS variance_pct,
    -- Score: 100 at benchmark, –1 per 1% deviation, floor 0
    GREATEST(0, LEAST(100, 100 - ABS(
      CASE WHEN niv.peer_mean != 0 THEN
        ((niv.raw_value - niv.peer_mean) / niv.peer_mean * 100)
      ELSE 0 END
    )))::numeric(6,2)              AS variance_score,
    CASE
      WHEN niv.raw_value > niv.peer_mean THEN 'above'
      WHEN niv.raw_value < niv.peer_mean THEN 'below'
      ELSE 'on_target'
    END                            AS direction,
    niv.period_end
  FROM normalized_indicator_values niv
  JOIN raw_data_ingestion rdi ON rdi.raw_data_id = niv.raw_data_id
  WHERE niv.run_id = p_run_id
    AND niv.peer_mean IS NOT NULL
    AND niv.raw_value IS NOT NULL;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ── Master Run Function ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_normalization_engine(
  p_entity_id     uuid    DEFAULT NULL,
  p_peer_group_id uuid    DEFAULT NULL,
  p_period_end    date    DEFAULT NULL,
  p_batch_id      uuid    DEFAULT NULL,
  p_run_by        text    DEFAULT 'admin'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_run_id            uuid;
  v_staging_count     integer;
  v_exp_count         integer;
  v_winsor_count      integer;
  v_zscore_count      integer;
  v_pct_count         integer;
  v_roll_count        integer;
  v_peer_rank_count   integer;
  v_cat_count         integer;
  v_var_count         integer;
  v_methods           text[];
  v_started           timestamptz := clock_timestamp();
BEGIN
  -- 1. Create run record
  INSERT INTO normalization_runs (
    entity_id, peer_group_id, period_start, period_end,
    status, triggered_by, started_at
  ) VALUES (
    p_entity_id, p_peer_group_id, NULL, p_period_end,
    'running', p_run_by, v_started
  ) RETURNING run_id INTO v_run_id;

  -- 2. Snapshot pending raw_data_ingestion into normalized_indicator_values
  INSERT INTO normalized_indicator_values (
    raw_data_id, entity_id, transportation_mode, submode,
    period_end, raw_value, peer_group_id,
    normalization_method, run_id, domain
  )
  SELECT
    raw_data_id, entity_id, transportation_mode, submode,
    period_end, raw_value, peer_group_id,
    'z_score', v_run_id,
    CASE transportation_mode
      WHEN 'trucking'   THEN 'operations'
      WHEN 'rail'       THEN 'operations'
      WHEN 'aviation'   THEN 'safety'
      ELSE 'uncategorized'
    END
  FROM raw_data_ingestion
  WHERE status = 'pending'
    AND (p_entity_id     IS NULL OR entity_id     = p_entity_id)
    AND (p_peer_group_id IS NULL OR peer_group_id = p_peer_group_id)
    AND (p_period_end    IS NULL OR period_end    = p_period_end)
    AND (p_batch_id      IS NULL OR batch_id      = p_batch_id);

  GET DIAGNOSTICS v_staging_count = ROW_COUNT;

  IF v_staging_count = 0 THEN
    UPDATE normalization_runs
      SET status = 'completed', completed_at = clock_timestamp(),
          records_ingested = 0, records_normalized = 0,
          methods_used = '{}'
    WHERE run_id = v_run_id;
    RETURN jsonb_build_object('run_id', v_run_id, 'records', 0, 'methods', '[]'::jsonb);
  END IF;

  -- 3. Update run ingested count
  UPDATE normalization_runs SET records_ingested = v_staging_count WHERE run_id = v_run_id;

  -- 4. Apply methods in sequence
  v_methods := '{}';

  -- Exposure-based rates (first — sets correct raw_value before z-score)
  v_exp_count := apply_exposure_rates(v_run_id);
  IF v_exp_count > 0 THEN v_methods := array_append(v_methods, 'exposure_rate'); END IF;

  -- Winsorization
  v_winsor_count := apply_winsorization(v_run_id);
  IF v_winsor_count > 0 THEN v_methods := array_append(v_methods, 'winsorized_z'); END IF;

  -- Z-Score (computes peer_mean, std, score_0_100)
  v_zscore_count := apply_z_score(v_run_id);
  IF v_zscore_count > 0 THEN v_methods := array_append(v_methods, 'z_score'); END IF;

  -- Percentile Ranking (requires raw_value + directionality)
  -- Sync directionality from raw_data_ingestion first
  UPDATE normalized_indicator_values niv
    SET normalization_method = 'percentile'
  FROM raw_data_ingestion rdi
  WHERE rdi.raw_data_id = niv.raw_data_id
    AND niv.run_id = v_run_id;

  -- Compute final_kpi_score from score_0_100 before percentile
  UPDATE normalized_indicator_values
    SET final_kpi_score = GREATEST(0, LEAST(100, COALESCE(score_0_100, 50) - missing_penalty))
  WHERE run_id = v_run_id;

  v_pct_count := apply_percentile_ranking(v_run_id);
  IF v_pct_count > 0 THEN v_methods := array_append(v_methods, 'percentile'); END IF;

  -- Rolling Averages
  v_roll_count := apply_rolling_averages(v_run_id);
  IF v_roll_count > 0 THEN v_methods := array_append(v_methods, 'rolling_avg'); END IF;

  -- Peer group rankings
  v_peer_rank_count := apply_peer_group_rankings(v_run_id);
  IF v_peer_rank_count > 0 THEN v_methods := array_append(v_methods, 'peer_group_ranking'); END IF;

  -- Category scores rollup
  v_cat_count := compute_category_scores(v_run_id);

  -- Benchmark variance scores
  v_var_count := compute_variance_scores(v_run_id);

  -- 5. Mark raw records as normalized
  UPDATE raw_data_ingestion
    SET status = 'normalized', updated_at = now()
  WHERE status = 'pending'
    AND raw_data_id IN (
      SELECT raw_data_id FROM normalized_indicator_values WHERE run_id = v_run_id
    );

  -- 6. Finalize run
  UPDATE normalization_runs
    SET status            = 'completed',
        completed_at      = clock_timestamp(),
        records_normalized = v_staging_count,
        records_failed    = 0,
        records_flagged   = (SELECT COUNT(*) FROM normalized_indicator_values WHERE run_id = v_run_id AND z_flag),
        methods_used      = v_methods
  WHERE run_id = v_run_id;

  RETURN jsonb_build_object(
    'run_id',             v_run_id,
    'records',            v_staging_count,
    'methods',            to_jsonb(v_methods),
    'peer_rankings',      v_peer_rank_count,
    'category_scores',    v_cat_count,
    'variance_scores',    v_var_count
  );
EXCEPTION WHEN OTHERS THEN
  UPDATE normalization_runs
    SET status = 'failed', completed_at = clock_timestamp(),
        error_log = jsonb_build_object('error', SQLERRM)
  WHERE run_id = v_run_id;
  RAISE;
END;
$$;

-- ── Stats View ────────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW normalization_engine_stats AS
SELECT
  (SELECT COUNT(*) FROM normalization_runs)                           AS total_runs,
  (SELECT COUNT(*) FROM normalization_runs WHERE status = 'completed') AS completed_runs,
  (SELECT COUNT(*) FROM normalization_runs WHERE status = 'failed')    AS failed_runs,
  (SELECT COUNT(*) FROM normalized_indicator_values)                  AS total_normalized,
  (SELECT COUNT(*) FROM normalized_indicator_values WHERE z_flag)     AS total_flagged,
  (SELECT COUNT(*) FROM raw_data_ingestion WHERE status = 'pending')  AS pending_raw,
  (SELECT COUNT(*) FROM normalization_category_scores)                AS category_scores_count,
  (SELECT COUNT(*) FROM normalization_peer_rankings)                  AS peer_rankings_count,
  (SELECT COUNT(*) FROM normalization_variance_scores)                AS variance_scores_count;
