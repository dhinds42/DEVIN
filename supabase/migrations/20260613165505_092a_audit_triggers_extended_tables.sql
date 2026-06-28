
-- ============================================================
-- MODULE 16: AUDIT & VERSION TRIGGERS FOR MISSING TABLES
-- Covers: benchmark_categories, ai_prompt_library,
--         formula_weights, formula_library, risk_rules,
--         reports, role_permissions
-- ============================================================

-- ── 1. benchmark_categories ──────────────────────────────────

CREATE TRIGGER audit_benchmark_categories
  AFTER INSERT OR UPDATE OR DELETE ON benchmark_categories
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE TRIGGER version_benchmark_categories
  AFTER INSERT OR UPDATE ON benchmark_categories
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 2. ai_prompt_library (prompt changes) ────────────────────

CREATE TRIGGER audit_ai_prompt_library
  AFTER INSERT OR UPDATE OR DELETE ON ai_prompt_library
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE TRIGGER version_ai_prompt_library
  AFTER INSERT OR UPDATE ON ai_prompt_library
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 3. formula_library (formula changes) ─────────────────────

CREATE TRIGGER audit_formula_library
  AFTER INSERT OR UPDATE OR DELETE ON formula_library
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE TRIGGER version_formula_library
  AFTER INSERT OR UPDATE ON formula_library
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 4. formula_weights ───────────────────────────────────────

CREATE TRIGGER audit_formula_weights
  AFTER INSERT OR UPDATE OR DELETE ON formula_weights
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE TRIGGER version_formula_weights
  AFTER INSERT OR UPDATE ON formula_weights
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 5. risk_rules ────────────────────────────────────────────

CREATE TRIGGER audit_risk_rules
  AFTER INSERT OR UPDATE OR DELETE ON risk_rules
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE TRIGGER version_risk_rules
  AFTER INSERT OR UPDATE ON risk_rules
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 6. reports (status & approval changes) ───────────────────

CREATE TRIGGER audit_reports
  AFTER INSERT OR UPDATE OR DELETE ON reports
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE TRIGGER version_reports
  AFTER INSERT OR UPDATE ON reports
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 7. role_permissions (permission grants/revocations) ──────

CREATE TRIGGER audit_role_permissions
  AFTER INSERT OR UPDATE OR DELETE ON role_permissions
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

-- ── 8. Extend audit_logs RLS to allow all authenticated reads ─
-- (The 090a migration already sets RLS policies; ensure
--  staff can read all logs, not just their own actions.)

-- Drop any overly-restrictive existing policy and replace
DO $$
BEGIN
  -- Staff read policy: admins and consultants can read all audit logs
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'audit_logs' AND policyname = 'audit_logs_staff_select'
  ) THEN
    EXECUTE $pol$
      CREATE POLICY "audit_logs_staff_select" ON audit_logs
        FOR SELECT TO authenticated
        USING (is_staff())
    $pol$;
  END IF;

  -- Version history staff read policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'version_history' AND policyname = 'version_history_staff_select'
  ) THEN
    EXECUTE $pol$
      CREATE POLICY "version_history_staff_select" ON version_history
        FOR SELECT TO authenticated
        USING (is_staff())
    $pol$;
  END IF;
END $$;
