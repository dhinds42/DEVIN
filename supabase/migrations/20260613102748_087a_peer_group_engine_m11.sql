-- ── MODULE 11: PEER GROUP ENGINE ─────────────────────────────────────────────

-- ── Peer Assignment Runs (audit log) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS peer_assignment_runs (
  run_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by     text NOT NULL DEFAULT 'admin',
  scope            text NOT NULL DEFAULT 'all',
  scope_value      uuid,
  orgs_evaluated   integer NOT NULL DEFAULT 0,
  orgs_assigned    integer NOT NULL DEFAULT 0,
  assignments_made integer NOT NULL DEFAULT 0,
  status           text NOT NULL DEFAULT 'running'
                     CHECK (status IN ('running','completed','failed')),
  error_message    text,
  started_at       timestamptz NOT NULL DEFAULT now(),
  completed_at     timestamptz
);

-- ── Peer Comparison Results ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS peer_comparison_results (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id              uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  peer_group_id       uuid NOT NULL REFERENCES peer_groups(peer_group_id) ON DELETE CASCADE,
  scoring_domain      text NOT NULL,
  metric_key          text,
  org_value           numeric(10,4),
  peer_p25            numeric(10,4),
  peer_p50            numeric(10,4),
  peer_p75            numeric(10,4),
  peer_p90            numeric(10,4),
  peer_mean           numeric(10,4),
  percentile_rank     numeric(6,2),
  vs_median           numeric(10,4),
  vs_median_pct       numeric(10,4),
  performance_tier    text CHECK (performance_tier IN ('top_quartile','above_median','below_median','bottom_quartile','no_data')),
  computed_at         timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_peer_comp
  ON peer_comparison_results (org_id, peer_group_id, scoring_domain, (COALESCE(metric_key, '')));

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_assign_runs_status ON peer_assignment_runs(status);
CREATE INDEX IF NOT EXISTS idx_peer_comp_org      ON peer_comparison_results(org_id);
CREATE INDEX IF NOT EXISTS idx_peer_comp_group    ON peer_comparison_results(peer_group_id);
CREATE INDEX IF NOT EXISTS idx_peer_comp_domain   ON peer_comparison_results(scoring_domain);

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE peer_assignment_runs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE peer_comparison_results  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_assign_runs"  ON peer_assignment_runs FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_assign_runs"  ON peer_assignment_runs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_assign_runs"  ON peer_assignment_runs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_assign_runs"  ON peer_assignment_runs FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_peer_comp"    ON peer_comparison_results FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_comp"    ON peer_comparison_results FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_comp"    ON peer_comparison_results FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_comp"    ON peer_comparison_results FOR DELETE TO authenticated USING (true);

-- ── assign_org_to_peer_groups(org_id) ────────────────────────────────────────
CREATE OR REPLACE FUNCTION assign_org_to_peer_groups(
  p_org_id      uuid,
  p_assigned_by text DEFAULT 'auto'
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count   integer := 0;
  grp       RECORD;
  org       RECORD;
  v_match   boolean;
  v_confidence numeric(5,4);
  v_rules_total integer;
  v_rules_matched integer;
BEGIN
  SELECT
    COALESCE(o.transportation_mode, 'trucking') AS transportation_mode,
    COALESCE(o.fleet_size, 0)                   AS fleet_size,
    COALESCE(o.annual_revenue, 0)               AS annual_revenue,
    COALESCE(o.service_type, '')                AS service_type,
    COALESCE(o.geography, '')                   AS geography
  INTO org
  FROM organizations o
  WHERE o.id = p_org_id;

  IF NOT FOUND THEN RETURN 0; END IF;

  FOR grp IN
    SELECT peer_group_id, transportation_mode,
           fleet_size_min, fleet_size_max,
           revenue_min, revenue_max,
           geography, service_type
    FROM peer_groups
    WHERE active_status = true
  LOOP
    v_match := true;
    v_rules_matched := 0;
    v_rules_total := 0;

    IF grp.transportation_mode != org.transportation_mode THEN
      CONTINUE;
    END IF;

    IF grp.fleet_size_min IS NOT NULL OR grp.fleet_size_max IS NOT NULL THEN
      v_rules_total := v_rules_total + 1;
      IF (grp.fleet_size_min IS NULL OR org.fleet_size >= grp.fleet_size_min)
       AND (grp.fleet_size_max IS NULL OR org.fleet_size <= grp.fleet_size_max) THEN
        v_rules_matched := v_rules_matched + 1;
      ELSE
        v_match := false;
      END IF;
    END IF;

    IF grp.revenue_min IS NOT NULL OR grp.revenue_max IS NOT NULL THEN
      v_rules_total := v_rules_total + 1;
      IF (grp.revenue_min IS NULL OR org.annual_revenue >= grp.revenue_min)
       AND (grp.revenue_max IS NULL OR org.annual_revenue <= grp.revenue_max) THEN
        v_rules_matched := v_rules_matched + 1;
      ELSE
        v_match := false;
      END IF;
    END IF;

    IF grp.service_type IS NOT NULL AND grp.service_type != '' THEN
      v_rules_total := v_rules_total + 1;
      IF org.service_type ILIKE '%' || grp.service_type || '%' THEN
        v_rules_matched := v_rules_matched + 1;
      END IF;
    END IF;

    IF grp.geography IS NOT NULL AND grp.geography != '' THEN
      v_rules_total := v_rules_total + 1;
      IF grp.geography = 'national' OR org.geography ILIKE '%' || grp.geography || '%' THEN
        v_rules_matched := v_rules_matched + 1;
      END IF;
    END IF;

    IF NOT v_match THEN CONTINUE; END IF;

    v_confidence := CASE
      WHEN v_rules_total = 0 THEN 1.0
      ELSE ROUND(((v_rules_matched + 1.0) / (v_rules_total + 1.0))::numeric, 4)
    END;

    INSERT INTO peer_group_mappings (
      company_id, peer_group_id, confidence_score, assigned_by, is_primary, assigned_at
    )
    VALUES (
      p_org_id, grp.peer_group_id, v_confidence, p_assigned_by,
      (v_confidence >= 0.9), now()
    )
    ON CONFLICT (company_id, peer_group_id)
    DO UPDATE SET
      confidence_score = EXCLUDED.confidence_score,
      assigned_by      = EXCLUDED.assigned_by,
      assigned_at      = now(),
      is_primary       = EXCLUDED.is_primary;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- ── run_peer_assignment_batch() ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_peer_assignment_batch(
  p_triggered_by text DEFAULT 'admin'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_run_id         uuid;
  v_org_count      integer := 0;
  v_assigned_count integer := 0;
  v_total_maps     integer := 0;
  org_rec          RECORD;
  v_maps           integer;
BEGIN
  INSERT INTO peer_assignment_runs (triggered_by, scope, status)
  VALUES (p_triggered_by, 'all', 'running')
  RETURNING run_id INTO v_run_id;

  FOR org_rec IN
    SELECT id FROM organizations WHERE active_status = true
  LOOP
    v_org_count := v_org_count + 1;
    v_maps := assign_org_to_peer_groups(org_rec.id, p_triggered_by);
    IF v_maps > 0 THEN
      v_assigned_count := v_assigned_count + 1;
      v_total_maps     := v_total_maps + v_maps;
    END IF;
  END LOOP;

  UPDATE peer_groups pg
    SET member_count = (
      SELECT COUNT(*) FROM peer_group_mappings m WHERE m.peer_group_id = pg.peer_group_id
    );

  UPDATE peer_assignment_runs
    SET status           = 'completed',
        completed_at     = now(),
        orgs_evaluated   = v_org_count,
        orgs_assigned    = v_assigned_count,
        assignments_made = v_total_maps
  WHERE run_id = v_run_id;

  RETURN jsonb_build_object(
    'run_id',           v_run_id,
    'orgs_evaluated',   v_org_count,
    'orgs_assigned',    v_assigned_count,
    'assignments_made', v_total_maps
  );
EXCEPTION WHEN OTHERS THEN
  UPDATE peer_assignment_runs
    SET status = 'failed', completed_at = now(), error_message = SQLERRM
  WHERE run_id = v_run_id;
  RAISE;
END;
$$;

-- ── assign_single_org(org_id) ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION assign_single_org(
  p_org_id       uuid,
  p_triggered_by text DEFAULT 'admin'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_run_id uuid;
  v_maps   integer;
BEGIN
  INSERT INTO peer_assignment_runs (triggered_by, scope, scope_value, status)
  VALUES (p_triggered_by, 'org', p_org_id, 'running')
  RETURNING run_id INTO v_run_id;

  v_maps := assign_org_to_peer_groups(p_org_id, p_triggered_by);

  UPDATE peer_groups pg
    SET member_count = (
      SELECT COUNT(*) FROM peer_group_mappings m WHERE m.peer_group_id = pg.peer_group_id
    );

  UPDATE peer_assignment_runs
    SET status = 'completed', completed_at = now(),
        orgs_evaluated = 1,
        orgs_assigned = CASE WHEN v_maps > 0 THEN 1 ELSE 0 END,
        assignments_made = v_maps
  WHERE run_id = v_run_id;

  RETURN jsonb_build_object('run_id', v_run_id, 'assignments_made', v_maps);
EXCEPTION WHEN OTHERS THEN
  UPDATE peer_assignment_runs SET status = 'failed', completed_at = now(), error_message = SQLERRM WHERE run_id = v_run_id;
  RAISE;
END;
$$;

-- ── compare_org_to_peers(org_id, peer_group_id) ───────────────────────────────
CREATE OR REPLACE FUNCTION compare_org_to_peers(
  p_org_id        uuid,
  p_peer_group_id uuid
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count     integer := 0;
  b           RECORD;
  v_org_score numeric(10,4);
  v_pct_rank  numeric(6,2);
  v_tier      text;
BEGIN
  DELETE FROM peer_comparison_results
  WHERE org_id = p_org_id AND peer_group_id = p_peer_group_id;

  FOR b IN
    SELECT * FROM peer_group_benchmarks WHERE peer_group_id = p_peer_group_id
  LOOP
    SELECT AVG(niv.final_kpi_score) INTO v_org_score
    FROM normalized_indicator_values niv
    WHERE niv.entity_id = p_org_id
      AND niv.domain = b.scoring_domain
      AND niv.final_kpi_score IS NOT NULL;

    IF v_org_score IS NULL THEN
      SELECT ts.domain_score INTO v_org_score
      FROM tbhi_scores ts
      WHERE ts.org_id = p_org_id
        AND ts.domain_key = b.scoring_domain
      ORDER BY ts.created_at DESC
      LIMIT 1;
    END IF;

    IF v_org_score IS NULL THEN CONTINUE; END IF;

    v_pct_rank := CASE
      WHEN b.p90_value IS NOT NULL AND v_org_score >= b.p90_value THEN
        90 + 10 * LEAST(1, (v_org_score - b.p90_value) / NULLIF(b.p90_value * 0.1, 0))
      WHEN b.p75_value IS NOT NULL AND v_org_score >= b.p75_value THEN
        75 + 15 * LEAST(1, (v_org_score - b.p75_value) / NULLIF(b.p90_value - b.p75_value, 0))
      WHEN b.p50_value IS NOT NULL AND v_org_score >= b.p50_value THEN
        50 + 25 * LEAST(1, (v_org_score - b.p50_value) / NULLIF(b.p75_value - b.p50_value, 0))
      WHEN b.p25_value IS NOT NULL AND v_org_score >= b.p25_value THEN
        25 + 25 * LEAST(1, (v_org_score - b.p25_value) / NULLIF(b.p50_value - b.p25_value, 0))
      ELSE GREATEST(0, 25 * LEAST(1, v_org_score / NULLIF(b.p25_value, 0)))
    END;

    v_tier := CASE
      WHEN v_pct_rank >= 75 THEN 'top_quartile'
      WHEN v_pct_rank >= 50 THEN 'above_median'
      WHEN v_pct_rank >= 25 THEN 'below_median'
      ELSE 'bottom_quartile'
    END;

    INSERT INTO peer_comparison_results (
      org_id, peer_group_id, scoring_domain, metric_key,
      org_value, peer_p25, peer_p50, peer_p75, peer_p90, peer_mean,
      percentile_rank, vs_median, vs_median_pct, performance_tier
    )
    VALUES (
      p_org_id, p_peer_group_id, b.scoring_domain, b.metric_key,
      v_org_score, b.p25_value, b.p50_value, b.p75_value, b.p90_value, b.mean_value,
      ROUND(v_pct_rank::numeric, 2),
      ROUND((v_org_score - COALESCE(b.p50_value, 0))::numeric, 4),
      CASE WHEN b.p50_value IS NOT NULL AND b.p50_value != 0
        THEN ROUND(((v_org_score - b.p50_value) / b.p50_value * 100)::numeric, 2)
        ELSE NULL END,
      v_tier
    );

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- ── compute_peer_percentile_rankings(peer_group_id) ───────────────────────────
CREATE OR REPLACE FUNCTION compute_peer_percentile_rankings(
  p_peer_group_id uuid
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer := 0;
BEGIN
  DELETE FROM normalization_peer_stats WHERE peer_group_id = p_peer_group_id;

  INSERT INTO normalization_peer_stats (
    peer_group_id, kpi_name, domain, period_end,
    sample_count, mean_value, std_dev,
    p5_value, p25_value, p50_value, p75_value, p95_value,
    winsor_low, winsor_high, computed_at
  )
  SELECT
    p_peer_group_id,
    rdi.kpi_name,
    niv.domain,
    MAX(niv.period_end),
    COUNT(*)::integer,
    ROUND(AVG(niv.raw_value)::numeric, 6),
    ROUND(STDDEV(niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.05) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.05) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY niv.raw_value)::numeric, 6),
    now()
  FROM normalized_indicator_values niv
  JOIN raw_data_ingestion rdi ON rdi.raw_data_id = niv.raw_data_id
  WHERE niv.peer_group_id = p_peer_group_id
    AND niv.raw_value IS NOT NULL
  GROUP BY rdi.kpi_name, niv.domain;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- ── get_peer_engine_stats() ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_peer_engine_stats()
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT jsonb_build_object(
    'total_groups',          (SELECT COUNT(*)::int FROM peer_groups),
    'active_groups',         (SELECT COUNT(*)::int FROM peer_groups WHERE active_status),
    'total_mappings',        (SELECT COUNT(*)::int FROM peer_group_mappings),
    'total_comparisons',     (SELECT COUNT(*)::int FROM peer_comparison_results),
    'total_assignment_runs', (SELECT COUNT(*)::int FROM peer_assignment_runs),
    'modes_covered',         (SELECT COUNT(DISTINCT transportation_mode)::int FROM peer_groups WHERE active_status),
    'top_quartile_count',    (SELECT COUNT(*)::int FROM peer_comparison_results WHERE performance_tier = 'top_quartile'),
    'bottom_quartile_count', (SELECT COUNT(*)::int FROM peer_comparison_results WHERE performance_tier = 'bottom_quartile')
  );
$$;

-- ── Peer Engine Summary View ──────────────────────────────────────────────────
CREATE OR REPLACE VIEW peer_engine_summary AS
SELECT
  pg.peer_group_id,
  pg.peer_group_name,
  pg.transportation_mode,
  pg.submode,
  pg.service_type,
  pg.geography,
  pg.fleet_size_min,
  pg.fleet_size_max,
  pg.member_count,
  pg.active_status,
  COUNT(DISTINCT pr.rule_id)            AS rule_count,
  COUNT(DISTINCT pgb.id)                AS benchmark_count,
  COUNT(DISTINCT pcr.id)                AS comparison_count,
  ROUND(AVG(pcr.percentile_rank)::numeric, 2) AS avg_percentile_rank,
  pg.created_at
FROM peer_groups pg
LEFT JOIN peer_group_rules pr         ON pr.peer_group_id = pg.peer_group_id AND pr.active_status
LEFT JOIN peer_group_benchmarks pgb   ON pgb.peer_group_id = pg.peer_group_id
LEFT JOIN peer_comparison_results pcr ON pcr.peer_group_id = pg.peer_group_id
GROUP BY pg.peer_group_id, pg.peer_group_name, pg.transportation_mode, pg.submode,
         pg.service_type, pg.geography, pg.fleet_size_min, pg.fleet_size_max,
         pg.member_count, pg.active_status, pg.created_at;
