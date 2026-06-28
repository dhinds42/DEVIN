
-- ── 1. Fix audit_logs column mismatch ────────────────────────────────────────
ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS old_data       jsonb,
  ADD COLUMN IF NOT EXISTS new_data       jsonb,
  ADD COLUMN IF NOT EXISTS changed_fields text[],
  ADD COLUMN IF NOT EXISTS user_role      text;

-- entity_type as generated alias for table_name (skip if already exists)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='audit_logs' AND column_name='entity_type') THEN
    ALTER TABLE audit_logs ADD COLUMN entity_type text GENERATED ALWAYS AS (table_name) STORED;
  END IF;
END $$;

-- ── 2. version_history extra columns ─────────────────────────────────────────
ALTER TABLE version_history
  ADD COLUMN IF NOT EXISTS previous_data_json jsonb,
  ADD COLUMN IF NOT EXISTS new_data_json      jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='version_history' AND column_name='entity_type') THEN
    ALTER TABLE version_history ADD COLUMN entity_type text GENERATED ALWAYS AS (table_name) STORED;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='version_history' AND column_name='entity_id') THEN
    ALTER TABLE version_history ADD COLUMN entity_id uuid GENERATED ALWAYS AS (record_id) STORED;
  END IF;
END $$;

-- ── 3. Missing audit triggers (idempotent via DROP IF EXISTS + CREATE) ────────

-- report_templates
DROP TRIGGER IF EXISTS audit_report_templates ON report_templates;
CREATE TRIGGER audit_report_templates
  AFTER INSERT OR UPDATE OR DELETE ON report_templates
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

DROP TRIGGER IF EXISTS version_report_templates ON report_templates;
CREATE TRIGGER version_report_templates
  AFTER INSERT OR UPDATE ON report_templates
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- billing_products
DROP TRIGGER IF EXISTS audit_billing_products ON billing_products;
CREATE TRIGGER audit_billing_products
  AFTER INSERT OR UPDATE OR DELETE ON billing_products
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

DROP TRIGGER IF EXISTS version_billing_products ON billing_products;
CREATE TRIGGER version_billing_products
  AFTER INSERT OR UPDATE ON billing_products
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- api_key_vault
DROP TRIGGER IF EXISTS audit_api_key_vault ON api_key_vault;
CREATE TRIGGER audit_api_key_vault
  AFTER INSERT OR UPDATE OR DELETE ON api_key_vault
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

-- api_integrations
DROP TRIGGER IF EXISTS audit_api_integrations ON api_integrations;
CREATE TRIGGER audit_api_integrations
  AFTER INSERT OR UPDATE OR DELETE ON api_integrations
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

-- intake_submissions
DROP TRIGGER IF EXISTS audit_intake_submissions ON intake_submissions;
CREATE TRIGGER audit_intake_submissions
  AFTER INSERT OR UPDATE OR DELETE ON intake_submissions
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

-- version_assessments (assessments audit already exists)
DROP TRIGGER IF EXISTS version_assessments ON assessments;
CREATE TRIGGER version_assessments
  AFTER INSERT OR UPDATE ON assessments
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- intake_submissions version
DROP TRIGGER IF EXISTS version_intake_submissions ON intake_submissions;
CREATE TRIGGER version_intake_submissions
  AFTER INSERT OR UPDATE ON intake_submissions
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- ── 4. Insert-policy for audit_logs so triggers can write ────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename='audit_logs' AND policyname='audit_logs_staff_insert'
  ) THEN
    EXECUTE $pol$CREATE POLICY "audit_logs_staff_insert" ON audit_logs FOR INSERT TO authenticated WITH CHECK (true)$pol$;
  END IF;
END $$;
