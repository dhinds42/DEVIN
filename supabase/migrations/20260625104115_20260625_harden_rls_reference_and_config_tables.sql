
-- ============================================================
-- RLS HARDENING: Shared reference tables + system config
-- Reference tables: SELECT for all authenticated, 
--   INSERT/UPDATE/DELETE for admin/consultant only
-- System config: SELECT for authenticated, mutations for admin only
-- ============================================================

-- ─── peer_groups ─────────────────────────────────────────────
-- Was USING(true) for all ops — global reference data

DROP POLICY IF EXISTS "select_peer_groups" ON peer_groups;
DROP POLICY IF EXISTS "insert_peer_groups" ON peer_groups;
DROP POLICY IF EXISTS "update_peer_groups" ON peer_groups;
DROP POLICY IF EXISTS "delete_peer_groups" ON peer_groups;

CREATE POLICY "select_peer_groups" ON peer_groups FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "insert_peer_groups" ON peer_groups FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "update_peer_groups" ON peer_groups FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_peer_groups" ON peer_groups FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─── benchmark_categories ────────────────────────────────────
-- INSERT was permissive (WITH CHECK null = no check); fix it

DROP POLICY IF EXISTS "insert_benchmark_categories" ON benchmark_categories;

CREATE POLICY "insert_benchmark_categories" ON benchmark_categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

-- ─── benchmark_metrics ───────────────────────────────────────
-- Duplicate insert policies exist; consolidate

DROP POLICY IF EXISTS "insert_benchmark_metrics"              ON benchmark_metrics;
DROP POLICY IF EXISTS "rbac_staff_only_benchmark_metrics_write" ON benchmark_metrics;

CREATE POLICY "insert_benchmark_metrics" ON benchmark_metrics FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

-- ─── feature_flags ───────────────────────────────────────────
-- Has admin_all_ff (correct) but also permissive fallback policies

DROP POLICY IF EXISTS "delete_feature_flags" ON feature_flags;
DROP POLICY IF EXISTS "insert_feature_flags" ON feature_flags;
DROP POLICY IF EXISTS "update_feature_flags" ON feature_flags;
DROP POLICY IF EXISTS "select_feature_flags" ON feature_flags;
-- Keep admin_all_ff and auth_read_ff (already scoped correctly)

-- ─── environment_settings ────────────────────────────────────
-- Has admin_all_es but also permissive fallback policies

DROP POLICY IF EXISTS "delete_env_settings" ON environment_settings;
DROP POLICY IF EXISTS "insert_env_settings" ON environment_settings;
DROP POLICY IF EXISTS "update_env_settings" ON environment_settings;
DROP POLICY IF EXISTS "select_env_settings" ON environment_settings;
-- Keep admin_all_es (already scoped correctly)
-- Add explicit SELECT for all authenticated (settings are needed by the app)
CREATE POLICY "select_environment_settings" ON environment_settings FOR SELECT
  TO authenticated USING (true);
