
-- Extend server_logs with missing columns
ALTER TABLE server_logs
  ADD COLUMN IF NOT EXISTS tenant_id           uuid,
  ADD COLUMN IF NOT EXISTS related_entity_type text,
  ADD COLUMN IF NOT EXISTS related_entity_id   uuid,
  ADD COLUMN IF NOT EXISTS request_id          text,
  ADD COLUMN IF NOT EXISTS ip_address          text,
  ADD COLUMN IF NOT EXISTS user_agent          text,
  ADD COLUMN IF NOT EXISTS environment         text NOT NULL DEFAULT 'production',
  ADD COLUMN IF NOT EXISTS archived_status     boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS archived_at         timestamptz;

-- Index for common query patterns
CREATE INDEX IF NOT EXISTS idx_server_logs_severity     ON server_logs(severity);
CREATE INDEX IF NOT EXISTS idx_server_logs_module       ON server_logs(module_name);
CREATE INDEX IF NOT EXISTS idx_server_logs_created_at   ON server_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_server_logs_archived     ON server_logs(archived_status);
CREATE INDEX IF NOT EXISTS idx_server_logs_environment  ON server_logs(environment);

-- Add severity CHECK if not already there
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'server_logs_severity_check' AND conrelid = 'server_logs'::regclass
  ) THEN
    ALTER TABLE server_logs
      ADD CONSTRAINT server_logs_severity_check
      CHECK (severity IN ('debug', 'info', 'warning', 'error', 'critical'));
  END IF;
END $$;
