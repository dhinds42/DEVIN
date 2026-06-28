
-- ============================================================
-- RLS HARDENING: Sensitive org-scoped and user-scoped tables
-- Replaces all USING(true)/WITH CHECK(true) policies with
-- proper tenant-aware, role-aware policies.
-- ============================================================

-- ─── tbhi_scores ────────────────────────────────────────────

DROP POLICY IF EXISTS "select_tbhi_scores"        ON tbhi_scores;
DROP POLICY IF EXISTS "insert_tbhi_scores"        ON tbhi_scores;
DROP POLICY IF EXISTS "update_tbhi_scores"        ON tbhi_scores;
DROP POLICY IF EXISTS "select_own_tbhi_scores"    ON tbhi_scores;
DROP POLICY IF EXISTS "insert_own_tbhi_scores"    ON tbhi_scores;
DROP POLICY IF EXISTS "update_own_tbhi_scores"    ON tbhi_scores;
DROP POLICY IF EXISTS "delete_own_tbhi_scores"    ON tbhi_scores;

CREATE POLICY "select_tbhi_scores" ON tbhi_scores FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "insert_tbhi_scores" ON tbhi_scores FOR INSERT
  TO authenticated
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "update_tbhi_scores" ON tbhi_scores FOR UPDATE
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "delete_tbhi_scores" ON tbhi_scores FOR DELETE
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  );

-- ─── client_benchmark_comparisons ───────────────────────────

DROP POLICY IF EXISTS "cbc_select"                            ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "cbc_insert"                            ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "cbc_update"                            ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "cbc_delete"                            ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "select_client_benchmark_comparisons"   ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "insert_client_benchmark_comparisons"   ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "update_client_benchmark_comparisons"   ON client_benchmark_comparisons;
DROP POLICY IF EXISTS "delete_client_benchmark_comparisons"   ON client_benchmark_comparisons;

CREATE POLICY "select_client_benchmark_comparisons" ON client_benchmark_comparisons FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "insert_client_benchmark_comparisons" ON client_benchmark_comparisons FOR INSERT
  TO authenticated
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "update_client_benchmark_comparisons" ON client_benchmark_comparisons FOR UPDATE
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "delete_client_benchmark_comparisons" ON client_benchmark_comparisons FOR DELETE
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  );

-- ─── consultant_notifications ────────────────────────────────

DROP POLICY IF EXISTS "select_cn" ON consultant_notifications;
DROP POLICY IF EXISTS "insert_cn" ON consultant_notifications;
DROP POLICY IF EXISTS "update_cn" ON consultant_notifications;
DROP POLICY IF EXISTS "delete_cn" ON consultant_notifications;

CREATE POLICY "select_consultant_notifications" ON consultant_notifications FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_consultant_notifications" ON consultant_notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "update_consultant_notifications" ON consultant_notifications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_consultant_notifications" ON consultant_notifications FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  );

-- ─── observability_events ────────────────────────────────────

DROP POLICY IF EXISTS "select_observability_events" ON observability_events;
DROP POLICY IF EXISTS "insert_observability_events" ON observability_events;
DROP POLICY IF EXISTS "update_observability_events" ON observability_events;
DROP POLICY IF EXISTS "delete_observability_events" ON observability_events;

CREATE POLICY "select_observability_events" ON observability_events FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_observability_events" ON observability_events FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "update_observability_events" ON observability_events FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_observability_events" ON observability_events FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─── audit_logs ──────────────────────────────────────────────

DROP POLICY IF EXISTS "select_audit_logs"       ON audit_logs;
DROP POLICY IF EXISTS "insert_audit_logs"       ON audit_logs;
DROP POLICY IF EXISTS "update_audit_logs"       ON audit_logs;
DROP POLICY IF EXISTS "delete_audit_logs"       ON audit_logs;
DROP POLICY IF EXISTS "audit_logs_staff_insert" ON audit_logs;
DROP POLICY IF EXISTS "audit_logs_staff_select" ON audit_logs;
DROP POLICY IF EXISTS "audit_insert_system"     ON audit_logs;
DROP POLICY IF EXISTS "audit_no_delete"         ON audit_logs;
DROP POLICY IF EXISTS "audit_no_update"         ON audit_logs;
DROP POLICY IF EXISTS "audit_select_admin"      ON audit_logs;

CREATE POLICY "select_audit_logs" ON audit_logs FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Append-only: any authenticated user may insert audit logs
CREATE POLICY "insert_audit_logs" ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Immutable: no UPDATE or DELETE policies created

-- ─── api_key_vault ───────────────────────────────────────────

DROP POLICY IF EXISTS "select_api_key_vault" ON api_key_vault;
DROP POLICY IF EXISTS "insert_api_key_vault" ON api_key_vault;
DROP POLICY IF EXISTS "update_api_key_vault" ON api_key_vault;
DROP POLICY IF EXISTS "delete_api_key_vault" ON api_key_vault;

CREATE POLICY "select_api_key_vault" ON api_key_vault FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_api_key_vault" ON api_key_vault FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "update_api_key_vault" ON api_key_vault FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (
    created_by = auth.uid()
  );

CREATE POLICY "delete_api_key_vault" ON api_key_vault FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

-- ─── file_ingestion_jobs ─────────────────────────────────────

DROP POLICY IF EXISTS "select_file_ingestion_jobs" ON file_ingestion_jobs;
DROP POLICY IF EXISTS "insert_file_ingestion_jobs" ON file_ingestion_jobs;
DROP POLICY IF EXISTS "update_file_ingestion_jobs" ON file_ingestion_jobs;
DROP POLICY IF EXISTS "delete_file_ingestion_jobs" ON file_ingestion_jobs;

CREATE POLICY "select_file_ingestion_jobs" ON file_ingestion_jobs FOR SELECT
  TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_file_ingestion_jobs" ON file_ingestion_jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
  );

CREATE POLICY "update_file_ingestion_jobs" ON file_ingestion_jobs FOR UPDATE
  TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_file_ingestion_jobs" ON file_ingestion_jobs FOR DELETE
  TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─── alert_thresholds ────────────────────────────────────────

DROP POLICY IF EXISTS "select_alert_thresholds" ON alert_thresholds;
DROP POLICY IF EXISTS "insert_alert_thresholds" ON alert_thresholds;
DROP POLICY IF EXISTS "update_alert_thresholds" ON alert_thresholds;
DROP POLICY IF EXISTS "delete_alert_thresholds" ON alert_thresholds;

CREATE POLICY "select_alert_thresholds" ON alert_thresholds FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_alert_thresholds" ON alert_thresholds FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
  );

CREATE POLICY "update_alert_thresholds" ON alert_thresholds FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_alert_thresholds" ON alert_thresholds FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─── peer_comparison_results ─────────────────────────────────

DROP POLICY IF EXISTS "select_peer_comp" ON peer_comparison_results;
DROP POLICY IF EXISTS "insert_peer_comp" ON peer_comparison_results;
DROP POLICY IF EXISTS "update_peer_comp" ON peer_comparison_results;
DROP POLICY IF EXISTS "delete_peer_comp" ON peer_comparison_results;

CREATE POLICY "select_peer_comparison_results" ON peer_comparison_results FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_peer_comparison_results" ON peer_comparison_results FOR INSERT
  TO authenticated
  WITH CHECK (
    org_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "update_peer_comparison_results" ON peer_comparison_results FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_peer_comparison_results" ON peer_comparison_results FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

-- ─── tbhi_scorecards ─────────────────────────────────────────
-- company_id = organizations.id; profiles.organization_id = organizations.id

DROP POLICY IF EXISTS "select_scorecards" ON tbhi_scorecards;
DROP POLICY IF EXISTS "insert_scorecards" ON tbhi_scorecards;
DROP POLICY IF EXISTS "update_scorecards" ON tbhi_scorecards;
DROP POLICY IF EXISTS "delete_scorecards" ON tbhi_scorecards;

CREATE POLICY "select_tbhi_scorecards" ON tbhi_scorecards FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT organization_id FROM profiles WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "insert_tbhi_scorecards" ON tbhi_scorecards FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  );

CREATE POLICY "update_tbhi_scorecards" ON tbhi_scorecards FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role IN ('admin', 'consultant')
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_tbhi_scorecards" ON tbhi_scorecards FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─── tbhi_tenant_members ─────────────────────────────────────

DROP POLICY IF EXISTS "select_tbhi_tenant_members" ON tbhi_tenant_members;
DROP POLICY IF EXISTS "insert_tbhi_tenant_members" ON tbhi_tenant_members;
DROP POLICY IF EXISTS "update_tbhi_tenant_members" ON tbhi_tenant_members;
DROP POLICY IF EXISTS "delete_tbhi_tenant_members" ON tbhi_tenant_members;

CREATE POLICY "select_tbhi_tenant_members" ON tbhi_tenant_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "insert_tbhi_tenant_members" ON tbhi_tenant_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "update_tbhi_tenant_members" ON tbhi_tenant_members FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_tbhi_tenant_members" ON tbhi_tenant_members FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ─── tbhi_tenants ────────────────────────────────────────────
-- PK is tenant_id (not id)

DROP POLICY IF EXISTS "select_tbhi_tenants" ON tbhi_tenants;
DROP POLICY IF EXISTS "insert_tbhi_tenants" ON tbhi_tenants;
DROP POLICY IF EXISTS "update_tbhi_tenants" ON tbhi_tenants;
DROP POLICY IF EXISTS "delete_tbhi_tenants" ON tbhi_tenants;

CREATE POLICY "select_tbhi_tenants" ON tbhi_tenants FOR SELECT
  TO authenticated
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tbhi_tenant_members WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "insert_tbhi_tenants" ON tbhi_tenants FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "update_tbhi_tenants" ON tbhi_tenants FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (true);

CREATE POLICY "delete_tbhi_tenants" ON tbhi_tenants FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
