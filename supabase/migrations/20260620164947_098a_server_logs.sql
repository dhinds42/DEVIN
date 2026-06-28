-- ─── server_logs ──────────────────────────────────────────────────────────────
-- Persists selected production diagnostic events without storing secrets.

CREATE TABLE IF NOT EXISTS server_logs (
  log_id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  module_name     TEXT        NOT NULL,
  event_name      TEXT        NOT NULL,
  severity        TEXT        NOT NULL DEFAULT 'info'
                                CHECK (severity IN ('debug','info','warn','error','critical')),
  message         TEXT        NOT NULL,
  metadata_json   JSONB       NOT NULL DEFAULT '{}',
  user_id         UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id UUID        REFERENCES organizations(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for the most common dashboard query patterns
CREATE INDEX IF NOT EXISTS server_logs_created_at_idx    ON server_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS server_logs_module_idx        ON server_logs (module_name);
CREATE INDEX IF NOT EXISTS server_logs_severity_idx      ON server_logs (severity);
CREATE INDEX IF NOT EXISTS server_logs_user_id_idx       ON server_logs (user_id);

-- ─── RLS ──────────────────────────────────────────────────────────────────────
ALTER TABLE server_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can read logs
CREATE POLICY "admin_select_server_logs" ON server_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid()
        AND p.role = 'admin'
    )
  );

-- Any authenticated user (hook / service) can insert their own logs
CREATE POLICY "authenticated_insert_server_logs" ON server_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Admins can delete logs (for housekeeping)
CREATE POLICY "admin_delete_server_logs" ON server_logs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = auth.uid()
        AND p.role = 'admin'
    )
  );
