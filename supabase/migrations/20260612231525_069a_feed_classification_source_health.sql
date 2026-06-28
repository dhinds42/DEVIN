-- Enhance data_source_catalog with feed classification and source health monitoring

ALTER TABLE data_source_catalog
  ADD COLUMN IF NOT EXISTS feed_type            text CHECK (feed_type IN (
    'real_time','near_real_time','daily','weekly','monthly','quarterly','annual','manual_upload'
  )),
  ADD COLUMN IF NOT EXISTS real_time_enabled     boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS batch_enabled         boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS source_reliability_score numeric(4,2) CHECK (source_reliability_score >= 0 AND source_reliability_score <= 10),
  ADD COLUMN IF NOT EXISTS schema_change_risk    text CHECK (schema_change_risk IN ('low','medium','high','unknown')) DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS refresh_status        text CHECK (refresh_status IN ('healthy','degraded','stale','failed','never_run','paused')) DEFAULT 'never_run',
  ADD COLUMN IF NOT EXISTS last_successful_sync  timestamptz,
  ADD COLUMN IF NOT EXISTS last_failed_sync      timestamptz,
  ADD COLUMN IF NOT EXISTS failure_count         integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS consecutive_failures  integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS avg_sync_duration_ms  integer,
  ADD COLUMN IF NOT EXISTS records_last_sync     integer,
  ADD COLUMN IF NOT EXISTS priority_tier         integer CHECK (priority_tier BETWEEN 1 AND 5) DEFAULT 3,
  ADD COLUMN IF NOT EXISTS health_notes          text;

CREATE INDEX IF NOT EXISTS idx_dsc_feed_type      ON data_source_catalog(feed_type);
CREATE INDEX IF NOT EXISTS idx_dsc_refresh_status ON data_source_catalog(refresh_status);
CREATE INDEX IF NOT EXISTS idx_dsc_real_time      ON data_source_catalog(real_time_enabled);
CREATE INDEX IF NOT EXISTS idx_dsc_priority       ON data_source_catalog(priority_tier);
CREATE INDEX IF NOT EXISTS idx_dsc_last_sync      ON data_source_catalog(last_successful_sync DESC NULLS LAST);

-- Back-fill feed_type from existing update_frequency values
UPDATE data_source_catalog SET feed_type = 
  CASE update_frequency
    WHEN 'realtime'   THEN 'real_time'
    WHEN 'daily'      THEN 'daily'
    WHEN 'weekly'     THEN 'weekly'
    WHEN 'monthly'    THEN 'monthly'
    WHEN 'quarterly'  THEN 'quarterly'
    WHEN 'annual'     THEN 'annual'
    WHEN 'on_demand'  THEN 'manual_upload'
    ELSE 'monthly'
  END
WHERE feed_type IS NULL;

-- Back-fill real_time_enabled for API sources
UPDATE data_source_catalog
  SET real_time_enabled = true
  WHERE source_type = 'api' AND feed_type IN ('real_time','near_real_time');

-- Back-fill batch_enabled
UPDATE data_source_catalog
  SET batch_enabled = true
  WHERE feed_type IN ('daily','weekly','monthly','quarterly','annual','manual_upload');

-- Back-fill priority tier from source type
UPDATE data_source_catalog SET priority_tier =
  CASE source_type
    WHEN 'government_database' THEN 1
    WHEN 'api'                 THEN 2
    WHEN 'market_data'         THEN 2
    WHEN 'research_report'     THEN 3
    WHEN 'survey'              THEN 3
    WHEN 'manual_entry'        THEN 4
    WHEN 'client_data'         THEN 4
    ELSE 3
  END
WHERE priority_tier = 3;

-- ── Feed health log: append-only sync event history ───────────────────────────
CREATE TABLE IF NOT EXISTS feed_sync_log (
  sync_id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id         uuid NOT NULL REFERENCES data_source_catalog(id) ON DELETE CASCADE,
  sync_started_at   timestamptz NOT NULL DEFAULT now(),
  sync_ended_at     timestamptz,
  duration_ms       integer,
  status            text CHECK (status IN ('success','partial','failed','timeout','skipped')) NOT NULL,
  records_synced    integer DEFAULT 0,
  records_failed    integer DEFAULT 0,
  error_code        text,
  error_message     text,
  triggered_by      text CHECK (triggered_by IN ('scheduled','manual','webhook','api','system')) DEFAULT 'scheduled',
  feed_type         text,
  notes             text,
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_fsl_source      ON feed_sync_log(source_id);
CREATE INDEX idx_fsl_status      ON feed_sync_log(status);
CREATE INDEX idx_fsl_started_at  ON feed_sync_log(sync_started_at DESC);

ALTER TABLE feed_sync_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_feed_sync_log" ON feed_sync_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_feed_sync_log" ON feed_sync_log FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_feed_sync_log" ON feed_sync_log FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_feed_sync_log" ON feed_sync_log FOR DELETE TO authenticated USING (true);

-- Seed a few representative sync log entries against existing sources
INSERT INTO feed_sync_log (source_id, sync_started_at, sync_ended_at, duration_ms, status, records_synced, feed_type, triggered_by)
SELECT id, now() - interval '2 hours',  now() - interval '2 hours' + interval '340 ms',  340,  'success', 1842, feed_type, 'scheduled'
FROM data_source_catalog WHERE status = 'active' LIMIT 3;

INSERT INTO feed_sync_log (source_id, sync_started_at, sync_ended_at, duration_ms, status, records_synced, records_failed, error_message, feed_type, triggered_by)
SELECT id, now() - interval '6 hours',  now() - interval '6 hours' + interval '1200 ms', 1200, 'partial', 200, 15, 'Rate limit exceeded on endpoint /metrics', feed_type, 'scheduled'
FROM data_source_catalog WHERE status = 'active' LIMIT 1 OFFSET 3;

INSERT INTO feed_sync_log (source_id, sync_started_at, duration_ms, status, error_message, feed_type, triggered_by)
SELECT id, now() - interval '30 minutes', null, 'failed', 'Connection timeout after 30s', feed_type, 'scheduled'
FROM data_source_catalog WHERE status = 'active' LIMIT 1 OFFSET 4;
