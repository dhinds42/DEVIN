-- Missing tables from Phase 27 and 28

-- system_performance_metrics
CREATE TABLE IF NOT EXISTS system_performance_metrics (
  metric_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name     text NOT NULL,
  operation_name  text NOT NULL,
  duration_ms     integer NOT NULL,
  status          text NOT NULL DEFAULT 'success' CHECK (status IN ('success','failure','timeout','partial')),
  threshold_ms    integer,
  metadata_json   jsonb DEFAULT '{}',
  created_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE system_performance_metrics ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='system_performance_metrics' AND policyname='select_system_performance_metrics') THEN
    CREATE POLICY "select_system_performance_metrics" ON system_performance_metrics FOR SELECT TO authenticated USING (true);
    CREATE POLICY "insert_system_performance_metrics" ON system_performance_metrics FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "update_system_performance_metrics" ON system_performance_metrics FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
    CREATE POLICY "delete_system_performance_metrics" ON system_performance_metrics FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- performance_thresholds
CREATE TABLE IF NOT EXISTS performance_thresholds (
  threshold_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name      text NOT NULL,
  operation_name   text NOT NULL,
  target_ms        integer NOT NULL,
  critical_ms      integer NOT NULL,
  description      text,
  active_status    boolean NOT NULL DEFAULT true
);
ALTER TABLE performance_thresholds ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='performance_thresholds' AND policyname='select_performance_thresholds') THEN
    CREATE POLICY "select_performance_thresholds" ON performance_thresholds FOR SELECT TO authenticated USING (true);
    CREATE POLICY "insert_performance_thresholds" ON performance_thresholds FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "update_performance_thresholds" ON performance_thresholds FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
    CREATE POLICY "delete_performance_thresholds" ON performance_thresholds FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- tbhi_denominator_checks
CREATE TABLE IF NOT EXISTS tbhi_denominator_checks (
  check_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  check_name         text NOT NULL,
  check_description  text NOT NULL,
  check_type         text NOT NULL CHECK (check_type IN ('existence','nonzero','alignment','definition_match','fallback_trigger')),
  severity           text NOT NULL DEFAULT 'error' CHECK (severity IN ('info','warning','error','critical')),
  active_status      boolean NOT NULL DEFAULT true
);
ALTER TABLE tbhi_denominator_checks ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tbhi_denominator_checks' AND policyname='select_tbhi_denominator_checks') THEN
    CREATE POLICY "select_tbhi_denominator_checks" ON tbhi_denominator_checks FOR SELECT TO authenticated USING (true);
    CREATE POLICY "insert_tbhi_denominator_checks" ON tbhi_denominator_checks FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "update_tbhi_denominator_checks" ON tbhi_denominator_checks FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
    CREATE POLICY "delete_tbhi_denominator_checks" ON tbhi_denominator_checks FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- tbhi_rls_validation_rules
CREATE TABLE IF NOT EXISTS tbhi_rls_validation_rules (
  rule_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name         text NOT NULL,
  rule_description  text NOT NULL,
  applies_to_role   text NOT NULL,
  validation_query  text,
  expected_result   text,
  critical_flag     boolean NOT NULL DEFAULT true,
  active_status     boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE tbhi_rls_validation_rules ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tbhi_rls_validation_rules' AND policyname='select_tbhi_rls_validation_rules') THEN
    CREATE POLICY "select_tbhi_rls_validation_rules" ON tbhi_rls_validation_rules FOR SELECT TO authenticated USING (true);
    CREATE POLICY "insert_tbhi_rls_validation_rules" ON tbhi_rls_validation_rules FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "update_tbhi_rls_validation_rules" ON tbhi_rls_validation_rules FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
    CREATE POLICY "delete_tbhi_rls_validation_rules" ON tbhi_rls_validation_rules FOR DELETE TO authenticated USING (true);
  END IF;
END $$;
