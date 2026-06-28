-- Alert Thresholds: mode-specific threshold configuration for TBHI KPI monitoring

CREATE TABLE alert_thresholds (
  threshold_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transportation_mode   text,                              -- null = applies to all modes
  submode               text,
  kpi_name              text NOT NULL,
  kpi_domain            text,                             -- maps to TBHI domain category
  warning_threshold     numeric(6,2),                     -- score below this = warning
  critical_threshold    numeric(6,2),                     -- score below this = critical
  percent_drop_limit    numeric(5,2),                     -- % drop in one period = flag
  persistence_periods   integer NOT NULL DEFAULT 1,       -- # of consecutive periods before alerting
  hysteresis_enabled    boolean NOT NULL DEFAULT false,   -- require threshold recovery before clearing
  hysteresis_value      numeric(6,2),                     -- clear alert when score recovers above this
  z_score_warning       numeric(5,2) DEFAULT 2.0,         -- z-score magnitude for warning
  z_score_critical      numeric(5,2) DEFAULT 3.0,         -- z-score magnitude for critical
  stale_data_days       integer DEFAULT 30,               -- days without refresh = stale flag
  missing_data_flag     boolean NOT NULL DEFAULT true,    -- flag missing required KPIs
  active_status         boolean NOT NULL DEFAULT true,
  description           text,
  created_by            uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_threshold_mode_kpi UNIQUE (transportation_mode, submode, kpi_name)
);

CREATE INDEX idx_alert_thresh_mode    ON alert_thresholds(transportation_mode);
CREATE INDEX idx_alert_thresh_kpi     ON alert_thresholds(kpi_name);
CREATE INDEX idx_alert_thresh_active  ON alert_thresholds(active_status);

-- Anomaly Logs: append-only log of detected anomalies

CREATE TABLE anomaly_logs (
  anomaly_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp       timestamptz NOT NULL DEFAULT now(),

  -- Source context
  source_table    text NOT NULL,                           -- e.g. tbhi_scores, normalized_indicator_values
  field_name      text NOT NULL,                           -- column or KPI that triggered
  entity_id       uuid,                                    -- company / assessment / carrier id
  entity_name     text,                                    -- denormalized for display
  indicator_id    uuid,
  assessment_id   uuid REFERENCES assessments(id) ON DELETE SET NULL,
  transportation_mode text,

  -- State transition
  old_flag        text,                                    -- previous status/risk level
  new_flag        text,                                    -- new status/risk level
  old_value       numeric(10,4),
  new_value       numeric(10,4),

  -- Signals
  z_score         numeric(8,4),
  percent_change  numeric(8,4),
  threshold_id    uuid REFERENCES alert_thresholds(threshold_id) ON DELETE SET NULL,

  -- Classification
  severity        text CHECK (severity IN ('info','warning','critical','fatal')) NOT NULL DEFAULT 'warning',
  anomaly_type    text CHECK (anomaly_type IN (
    'score_drop','extreme_z_score','missing_data','stale_source',
    'high_risk_movement','threshold_breach','persistence_breach','recovery'
  )) NOT NULL,

  -- Resolution
  review_status   text CHECK (review_status IN ('open','acknowledged','resolved','false_positive')) NOT NULL DEFAULT 'open',
  reviewed_by     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at     timestamptz,
  notes           text,

  -- Downstream routing
  notified        boolean NOT NULL DEFAULT false,
  report_flagged  boolean NOT NULL DEFAULT false,
  dashboard_flagged boolean NOT NULL DEFAULT true,

  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_anomaly_timestamp    ON anomaly_logs(timestamp DESC);
CREATE INDEX idx_anomaly_entity       ON anomaly_logs(entity_id);
CREATE INDEX idx_anomaly_severity     ON anomaly_logs(severity);
CREATE INDEX idx_anomaly_review       ON anomaly_logs(review_status);
CREATE INDEX idx_anomaly_type         ON anomaly_logs(anomaly_type);
CREATE INDEX idx_anomaly_mode         ON anomaly_logs(transportation_mode);
CREATE INDEX idx_anomaly_assessment   ON anomaly_logs(assessment_id);
CREATE INDEX idx_anomaly_dashboard    ON anomaly_logs(dashboard_flagged, review_status);

-- Auto-update updated_at for thresholds
CREATE OR REPLACE FUNCTION update_alert_threshold_ts()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER trg_alert_threshold_updated
  BEFORE UPDATE ON alert_thresholds
  FOR EACH ROW EXECUTE FUNCTION update_alert_threshold_ts();

-- RLS: alert_thresholds
ALTER TABLE alert_thresholds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_alert_thresholds" ON alert_thresholds FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_alert_thresholds" ON alert_thresholds FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_alert_thresholds" ON alert_thresholds FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_alert_thresholds" ON alert_thresholds FOR DELETE TO authenticated USING (true);

-- RLS: anomaly_logs
ALTER TABLE anomaly_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_anomaly_logs" ON anomaly_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_anomaly_logs" ON anomaly_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_anomaly_logs" ON anomaly_logs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_anomaly_logs" ON anomaly_logs FOR DELETE TO authenticated USING (true);

-- ── Seed: default TBHI alert thresholds ──────────────────────────────────────
INSERT INTO alert_thresholds
  (transportation_mode, kpi_name, kpi_domain, warning_threshold, critical_threshold,
   percent_drop_limit, persistence_periods, hysteresis_enabled, hysteresis_value,
   z_score_warning, z_score_critical, stale_data_days, description)
VALUES
  -- Global (all modes)
  (null, 'tbhi_overall_score',      null,                  65, 50, 10, 2, true, 55, 2.0, 3.0, 30, 'Global TBHI composite score monitor'),
  (null, 'safety_score',            'safety',              70, 55, 15, 1, true, 65, 2.0, 3.0, 30, 'Safety domain — highest priority flag'),
  (null, 'compliance_score',        'compliance',          70, 55, 12, 1, true, 65, 2.0, 3.0, 30, 'Regulatory compliance domain monitor'),
  (null, 'financial_score',         'financial_health',    60, 45, 15, 2, true, 55, 2.5, 3.5, 45, 'Financial health domain monitor'),
  (null, 'operations_score',        'operations',          65, 50, 12, 2, false, null, 2.0, 3.0, 30, 'Operational efficiency monitor'),
  (null, 'workforce_score',         'workforce',           60, 45, 15, 2, false, null, 2.0, 3.0, 60, 'Workforce health domain monitor'),
  (null, 'fleet_score',             'fleet_management',    65, 50, 10, 2, false, null, 2.0, 3.0, 30, 'Fleet management domain monitor'),
  (null, 'technology_score',        'technology',          55, 40, 20, 3, false, null, 2.5, 3.5, 90, 'Technology adoption domain monitor'),
  (null, 'customer_score',          'customer_performance',65, 50, 12, 2, false, null, 2.0, 3.0, 45, 'Customer performance monitor'),
  (null, 'strategy_score',          'growth_readiness',    60, 45, 15, 3, false, null, 2.5, 3.5, 90, 'Growth strategy domain monitor'),
  (null, 'profitability_score',     'profitability_intelligence', 60, 45, 20, 2, true, 55, 2.5, 3.5, 45, 'Profitability intelligence monitor'),
  (null, 'leadership_score',        'leadership',          60, 45, 15, 3, false, null, 2.5, 3.5, 90, 'Leadership domain monitor'),
  (null, 'resilience_score',        'business_resilience', 55, 40, 20, 3, false, null, 2.5, 3.5, 90, 'Business resilience monitor'),
  -- Trucking-specific tighter safety thresholds
  ('trucking', 'safety_score',      'safety',              75, 60, 10, 1, true, 70, 1.8, 2.8, 14, 'Trucking: tighter safety threshold (FMCSA risk)'),
  ('trucking', 'compliance_score',  'compliance',          75, 60, 10, 1, true, 70, 1.8, 2.8, 14, 'Trucking: tighter compliance (CSA scores)'),
  ('trucking', 'driver_oos_rate',   'safety',              null, null, null, 1, false, null, 2.0, 3.0, 14, 'Driver out-of-service rate spike'),
  -- Hazmat tighter criticality
  ('trucking', 'compliance_score',  'compliance',          80, 65, 8,  1, true, 75, 1.5, 2.5, 7,  'Hazmat: strictest compliance threshold');
