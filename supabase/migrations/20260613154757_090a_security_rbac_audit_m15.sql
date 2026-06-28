
-- ============================================================
-- MODULE 15: SECURITY — RBAC, Audit Logging, Version History
-- ============================================================

-- 1. ROLE HELPER FUNCTIONS (SECURITY DEFINER so RLS policies can call them)
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
  SELECT COALESCE(role, 'client') FROM profiles WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
  SELECT get_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
  SELECT get_user_role() IN ('admin', 'consultant');
$$;

CREATE OR REPLACE FUNCTION has_role(required_role text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
  SELECT CASE
    WHEN required_role = 'admin'      THEN get_user_role() = 'admin'
    WHEN required_role = 'consultant' THEN get_user_role() IN ('admin', 'consultant')
    WHEN required_role = 'client'     THEN true
    ELSE false
  END;
$$;

-- 2. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name      text        NOT NULL,
  record_id       text,
  action          text        NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_data        jsonb,
  new_data        jsonb,
  changed_fields  text[],
  user_id         uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  user_role       text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table   ON audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user    ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_select_admin"     ON audit_logs FOR SELECT  TO authenticated USING (is_admin());
CREATE POLICY "audit_insert_system"    ON audit_logs FOR INSERT  TO authenticated WITH CHECK (true);
CREATE POLICY "audit_no_update"        ON audit_logs FOR UPDATE  TO authenticated USING (false);
CREATE POLICY "audit_no_delete"        ON audit_logs FOR DELETE  TO authenticated USING (false);

-- 3. AUDIT TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION audit_trigger_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  _old_data      jsonb;
  _new_data      jsonb;
  _changed_fields text[];
  _record_id     text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    _old_data  := to_jsonb(OLD);
    _new_data  := NULL;
    _record_id := OLD.id::text;
  ELSIF TG_OP = 'INSERT' THEN
    _old_data  := NULL;
    _new_data  := to_jsonb(NEW);
    _record_id := NEW.id::text;
  ELSE
    _old_data  := to_jsonb(OLD);
    _new_data  := to_jsonb(NEW);
    _record_id := NEW.id::text;
    SELECT array_agg(key) INTO _changed_fields
    FROM (
      SELECT key FROM jsonb_each(_new_data)
      WHERE _new_data->key IS DISTINCT FROM _old_data->key
        AND key NOT IN ('updated_at')
    ) AS diff;
  END IF;

  INSERT INTO audit_logs (
    table_name, record_id, action, old_data, new_data,
    changed_fields, user_id, user_role
  ) VALUES (
    TG_TABLE_NAME, _record_id, TG_OP, _old_data, _new_data,
    _changed_fields, auth.uid(), get_user_role()
  );

  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;

-- 4. VERSION HISTORY TABLE
CREATE TABLE IF NOT EXISTS version_history (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name     text        NOT NULL,
  record_id      uuid        NOT NULL,
  version_number integer     NOT NULL DEFAULT 1,
  snapshot       jsonb       NOT NULL,
  change_summary text,
  changed_by     uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_role text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_version_history_record  ON version_history(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_version_history_created ON version_history(created_at DESC);

ALTER TABLE version_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "version_select_staff"  ON version_history FOR SELECT  TO authenticated USING (is_staff());
CREATE POLICY "version_insert_system" ON version_history FOR INSERT  TO authenticated WITH CHECK (true);
CREATE POLICY "version_no_update"     ON version_history FOR UPDATE  TO authenticated USING (false);
CREATE POLICY "version_no_delete"     ON version_history FOR DELETE  TO authenticated USING (false);

-- 5. VERSION TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION version_trigger_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  _next_version integer;
BEGIN
  SELECT COALESCE(MAX(version_number), 0) + 1 INTO _next_version
  FROM version_history
  WHERE table_name = TG_TABLE_NAME AND record_id = NEW.id;

  INSERT INTO version_history (
    table_name, record_id, version_number, snapshot, changed_by, changed_by_role
  ) VALUES (
    TG_TABLE_NAME, NEW.id, _next_version, to_jsonb(NEW), auth.uid(), get_user_role()
  );

  RETURN NEW;
END;
$$;

-- 6. APPLY AUDIT TRIGGERS
CREATE OR REPLACE TRIGGER audit_benchmarks
  AFTER INSERT OR UPDATE OR DELETE ON benchmarks
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE OR REPLACE TRIGGER audit_benchmark_metrics
  AFTER INSERT OR UPDATE OR DELETE ON benchmark_metrics
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE OR REPLACE TRIGGER audit_benchmark_sources
  AFTER INSERT OR UPDATE OR DELETE ON benchmark_sources
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE OR REPLACE TRIGGER audit_ai_agents
  AFTER INSERT OR UPDATE OR DELETE ON ai_agents
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE OR REPLACE TRIGGER audit_ingestion_workflows
  AFTER INSERT OR UPDATE OR DELETE ON ingestion_workflows
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

CREATE OR REPLACE TRIGGER audit_profiles
  AFTER UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_fn();

-- 7. APPLY VERSION TRIGGERS
CREATE OR REPLACE TRIGGER version_benchmarks
  AFTER INSERT OR UPDATE ON benchmarks
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

CREATE OR REPLACE TRIGGER version_benchmark_metrics
  AFTER INSERT OR UPDATE ON benchmark_metrics
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

CREATE OR REPLACE TRIGGER version_ai_agents
  AFTER INSERT OR UPDATE ON ai_agents
  FOR EACH ROW EXECUTE FUNCTION version_trigger_fn();

-- 8. RBAC RESTRICTIVE POLICIES — block clients from admin-only tables
-- ai_agents
CREATE POLICY "rbac_staff_only_ai_agents"
  ON ai_agents AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- ai_agent_runs
CREATE POLICY "rbac_staff_only_ai_agent_runs"
  ON ai_agent_runs AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- ai_prompt_library
CREATE POLICY "rbac_staff_only_ai_prompt_library"
  ON ai_prompt_library AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- ingestion_workflows
CREATE POLICY "rbac_staff_only_ingestion_workflows"
  ON ingestion_workflows AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- ingestion_workflow_steps
CREATE POLICY "rbac_staff_only_workflow_steps"
  ON ingestion_workflow_steps AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- ingestion_workflow_events
CREATE POLICY "rbac_staff_only_workflow_events"
  ON ingestion_workflow_events AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- benchmark_import_staging
CREATE POLICY "rbac_staff_only_import_staging"
  ON benchmark_import_staging AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- benchmark_file_uploads: block client writes
CREATE POLICY "rbac_staff_only_file_uploads_write"
  ON benchmark_file_uploads AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (is_staff());

-- benchmark_sources: staff only (admin/consultant)
CREATE POLICY "rbac_staff_only_benchmark_sources"
  ON benchmark_sources AS RESTRICTIVE FOR ALL TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

-- benchmark_metrics write: staff only
CREATE POLICY "rbac_staff_only_benchmark_metrics_write"
  ON benchmark_metrics AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (is_staff());

CREATE POLICY "rbac_staff_only_benchmark_metrics_update"
  ON benchmark_metrics AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

CREATE POLICY "rbac_staff_only_benchmark_metrics_delete"
  ON benchmark_metrics AS RESTRICTIVE FOR DELETE TO authenticated
  USING (is_staff());

-- benchmarks write: staff only
CREATE POLICY "rbac_staff_only_benchmarks_write"
  ON benchmarks AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (is_staff());

CREATE POLICY "rbac_staff_only_benchmarks_update"
  ON benchmarks AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (is_staff()) WITH CHECK (is_staff());

CREATE POLICY "rbac_staff_only_benchmarks_delete"
  ON benchmarks AS RESTRICTIVE FOR DELETE TO authenticated
  USING (is_staff());

-- 9. AUDIT STATS FUNCTION
CREATE OR REPLACE FUNCTION get_audit_stats()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_events',    COUNT(*),
    'events_today',    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE),
    'events_week',     COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'),
    'insert_count',    COUNT(*) FILTER (WHERE action = 'INSERT'),
    'update_count',    COUNT(*) FILTER (WHERE action = 'UPDATE'),
    'delete_count',    COUNT(*) FILTER (WHERE action = 'DELETE'),
    'unique_users',    COUNT(DISTINCT user_id),
    'tables_audited',  COUNT(DISTINCT table_name)
  ) INTO result FROM audit_logs;
  RETURN result;
END;
$$;

-- 10. VERSION STATS FUNCTION
CREATE OR REPLACE FUNCTION get_version_stats()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_versions',  COUNT(*),
    'unique_records',  COUNT(DISTINCT record_id),
    'tables_tracked',  COUNT(DISTINCT table_name),
    'versions_today',  COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)
  ) INTO result FROM version_history;
  RETURN result;
END;
$$;

-- 11. ROLE SUMMARY VIEW (admin only)
CREATE OR REPLACE VIEW user_role_summary AS
  SELECT
    p.id,
    p.user_id,
    p.first_name,
    p.last_name,
    p.role,
    p.status,
    p.created_at,
    o.name AS organization_name
  FROM profiles p
  LEFT JOIN organizations o ON o.id = p.organization_id;
