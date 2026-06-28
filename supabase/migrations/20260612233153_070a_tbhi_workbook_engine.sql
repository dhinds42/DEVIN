-- ── 070a: TBHI Workbook Engine ──────────────────────────────────────────────

-- ── 1. Enhance raw_data_ingestion with workbook-tracing columns ───────────────
ALTER TABLE raw_data_ingestion
  ADD COLUMN IF NOT EXISTS source_file_name     text,
  ADD COLUMN IF NOT EXISTS workbook_sheet        text,
  ADD COLUMN IF NOT EXISTS row_number            integer,
  ADD COLUMN IF NOT EXISTS import_batch_label    text,
  ADD COLUMN IF NOT EXISTS validation_status     text DEFAULT 'pending'
    CHECK (validation_status IN ('pending','valid','invalid','flagged')),
  ADD COLUMN IF NOT EXISTS raw_json              jsonb,
  ADD COLUMN IF NOT EXISTS duplicate_flag        boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS override_flag         boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS reviewed_by           uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS reviewed_at           timestamptz;

-- ── 2. formula_evaluator_cache ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS formula_evaluator_cache (
  cache_id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  formula_id          uuid REFERENCES formula_library(id) ON DELETE CASCADE,
  entity_id           uuid,
  entity_type         text,
  transportation_mode text,
  period_start        date,
  period_end          date,
  input_params        jsonb,
  computed_value      numeric(18,6),
  computed_at         timestamptz DEFAULT now(),
  invalidated_at      timestamptz,
  is_current          boolean DEFAULT true,
  computation_ms      integer,
  error_message       text
);

ALTER TABLE formula_evaluator_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_formula_cache" ON formula_evaluator_cache FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_formula_cache" ON formula_evaluator_cache FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_formula_cache" ON formula_evaluator_cache FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_formula_cache" ON formula_evaluator_cache FOR DELETE TO authenticated USING (true);
CREATE INDEX IF NOT EXISTS idx_formula_cache_entity ON formula_evaluator_cache(entity_id, period_end, is_current);

-- ── 3. Seed workflow_definitions ─────────────────────────────────────────────
INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, trigger_config, n8n_workflow_id, webhook_url, is_active, is_template, run_count, last_run_status)
SELECT 'Auto-Normalization Trigger','auto-normalization','Data Pipeline',
  'Replaces Apps Script onEdit on Raw_Data tab. Fires on raw_data_ingestion inserts, calls Normalization Engine.',
  'webhook','{"event":"raw_data_ingestion.insert","batch_mode":true,"delay_seconds":60}'::jsonb,
  'n8n-wf-001','/functions/v1/normalization-engine',true,true,0,NULL
WHERE NOT EXISTS (SELECT 1 FROM workflow_definitions WHERE slug = 'auto-normalization');

INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, trigger_config, n8n_workflow_id, webhook_url, is_active, is_template, run_count, last_run_status)
SELECT 'Scorecard Rebuild Trigger','scorecard-rebuild','Scoring',
  'Replaces TBHI_Scorecard formula recalc. Fires after normalization completes. Calls scorecard-engine.',
  'webhook','{"event":"normalized_indicator_values.insert","depends_on":"auto-normalization"}'::jsonb,
  'n8n-wf-002','/functions/v1/scorecard-engine',true,true,0,NULL
WHERE NOT EXISTS (SELECT 1 FROM workflow_definitions WHERE slug = 'scorecard-rebuild');

INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, trigger_config, n8n_workflow_id, webhook_url, is_active, is_template, run_count, last_run_status)
SELECT 'Anomaly Detection Run','anomaly-detection','Monitoring',
  'Replaces Anomaly_Log tab formula checks. Evaluates z-scores vs alert_thresholds, routes critical anomalies.',
  'schedule','{"cron":"0 6 * * *","depends_on":"scorecard-rebuild","severity_filter":["warning","critical","fatal"]}'::jsonb,
  'n8n-wf-003','/functions/v1/agent-runner',true,true,0,NULL
WHERE NOT EXISTS (SELECT 1 FROM workflow_definitions WHERE slug = 'anomaly-detection');

INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, trigger_config, n8n_workflow_id, webhook_url, is_active, is_template, run_count, last_run_status)
SELECT 'Source Health Check','source-health-check','Data Pipeline',
  'Replaces Source_Audit freshness checks. Polls data_source_catalog, updates refresh_status and feed_sync_log.',
  'schedule','{"cron":"0 */4 * * *","check_real_time":true,"stale_threshold_hours":{"real_time":1,"daily":28,"weekly":180}}'::jsonb,
  'n8n-wf-004','/functions/v1/api-proxy',true,true,0,NULL
WHERE NOT EXISTS (SELECT 1 FROM workflow_definitions WHERE slug = 'source-health-check');

INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, trigger_config, n8n_workflow_id, webhook_url, is_active, is_template, run_count, last_run_status)
SELECT 'Peer Group Rebalance','peer-group-rebalance','Scoring',
  'Replaces Peer_Groups slicer recalc. Monthly: re-evaluates peer_group_rules, recomputes P25/P50/P75.',
  'schedule','{"cron":"0 3 1 * *","recompute_percentiles":true,"reassign_members":true}'::jsonb,
  'n8n-wf-005','/functions/v1/normalization-engine',true,true,0,NULL
WHERE NOT EXISTS (SELECT 1 FROM workflow_definitions WHERE slug = 'peer-group-rebalance');

INSERT INTO workflow_definitions (name, slug, category, description, trigger_type, trigger_config, n8n_workflow_id, webhook_url, is_active, is_template, run_count, last_run_status)
SELECT 'KPI Dictionary Sync','kpi-dictionary-sync','Data Pipeline',
  'Replaces KPI_Dictionary validation rules. Validates indicator_dictionary vs raw kpi_name values.',
  'webhook','{"event":"indicator_dictionary.update","sync_formula_weights":true,"flag_unknown_kpis":true}'::jsonb,
  'n8n-wf-006','/functions/v1/agent-runner',true,true,0,NULL
WHERE NOT EXISTS (SELECT 1 FROM workflow_definitions WHERE slug = 'kpi-dictionary-sync');

-- ── 4. Seed formula_library ───────────────────────────────────────────────────
INSERT INTO formula_library (name, slug, description, formula_type, expression, parameters, category, applies_to_all_modes, version, is_active)
VALUES
('TBHI Composite Score','tbhi-composite-score',
 'Replaces TBHI_Scorecard!B2. Weighted average of 12 domain scores (0–100) via formula_weights table.',
 'weighted_average','SUM(domain_scores[i] * weights[i]) / SUM(weights[i])',
 '{"inputs":["financial_health_score","operational_efficiency_score","safety_compliance_score","workforce_stability_score","customer_retention_score","profitability_intelligence_score","growth_trajectory_score","market_positioning_score","leadership_resilience_score","benchmark_awareness_score","insurance_risk_score","regulatory_standing_score"],"weights_table":"formula_weights"}'::jsonb,
 'Scoring',true,'1.0',true),
('Z-Score Normalization','z-score-normalization',
 'Replaces Normalization!C2. (raw - peer_mean)/peer_stddev capped ±3σ, rescaled 0–100.',
 'custom','CLAMP((raw_value - peer_mean) / NULLIF(peer_stddev,0),-3,3) * (100.0/6) + 50',
 '{"inputs":["raw_value","peer_mean","peer_stddev"],"clamp_min":-3,"clamp_max":3,"output_range":"0-100"}'::jsonb,
 'Normalization',true,'1.0',true),
('Percentile Rank','percentile-rank',
 'Replaces Normalization!D2 PERCENTRANK. Entity rank within peer group as 0–100 percentile.',
 'percentile','PERCENT_RANK() OVER (PARTITION BY peer_group_id, kpi_name, period_end ORDER BY raw_value) * 100',
 '{"inputs":["raw_value","peer_group_id","kpi_name","period_end"],"output_range":"0-100"}'::jsonb,
 'Normalization',true,'1.0',true),
('Winsorized Mean','winsorized-mean',
 'Replaces Normalization!E2 TRIMMEAN. Clips at P5/P95 before computing peer mean.',
 'average','AVG(CASE WHEN raw_value BETWEEN p05 AND p95 THEN raw_value END)',
 '{"inputs":["raw_value_series"],"lower_percentile":0.05,"upper_percentile":0.95}'::jsonb,
 'Normalization',true,'1.0',true),
('Exposure Rate','exposure-rate',
 'Replaces Raw_Data!G formula. numerator/denominator * exposure_basis for frequency KPIs.',
 'custom','CASE WHEN denominator > 0 THEN (numerator / denominator) * exposure_basis ELSE NULL END',
 '{"inputs":["numerator","denominator","exposure_basis"],"null_on_zero_denom":true}'::jsonb,
 'Normalization',true,'1.0',true),
('Rolling Average 12-Month','rolling-avg-12m',
 'Replaces TBHI_Scorecard trend column. 12-period rolling average of normalized scores.',
 'average','AVG(normalized_score) OVER (PARTITION BY entity_id,kpi_name ORDER BY period_end ROWS BETWEEN 11 PRECEDING AND CURRENT ROW)',
 '{"inputs":["normalized_score","entity_id","kpi_name","period_end"],"window_periods":12}'::jsonb,
 'Scoring',true,'1.0',true),
('Trend Delta','trend-delta',
 'Replaces TBHI_Scorecard!TrendScore. Current period score minus prior period score.',
 'custom','current_score - LAG(current_score,1) OVER (PARTITION BY entity_id ORDER BY period_end)',
 '{"inputs":["current_score","entity_id","period_end"],"lag_periods":1}'::jsonb,
 'Scoring',true,'1.0',true),
('Peer Percentile P50','peer-percentile-p50',
 'Replaces Peer_Groups!D slicer. Median normalized score for a peer group KPI period.',
 'percentile','PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY normalized_score)',
 '{"inputs":["normalized_score","peer_group_id","kpi_name","period_end"],"percentile":0.5}'::jsonb,
 'Peer Comparison',true,'1.0',true),
('Missing Data Penalty','missing-data-penalty',
 'Replaces Normalization!MissingFlag logic. Penalizes domain scores when required KPIs are absent.',
 'conditional','domain_score * (1 - (missing_required_count::float / NULLIF(total_required_count,0)) * penalty_rate)',
 '{"inputs":["domain_score","missing_required_count","total_required_count"],"penalty_rate":0.15,"max_penalty":0.30}'::jsonb,
 'Normalization',true,'1.0',true),
('Source Reliability Weight','source-reliability-weight',
 'Replaces Source_Audit reliability influence. Scales KPI contribution by source reliability score.',
 'weighted_average','normalized_value * COALESCE(source_reliability_score / 100.0, 1.0)',
 '{"inputs":["normalized_value","source_reliability_score"],"default_weight":1.0,"min_weight":0.5}'::jsonb,
 'Normalization',true,'1.0',true),
('Anomaly Z-Score Flag','anomaly-z-score-flag',
 'Replaces Anomaly_Log!ZScore formula. Flags when |z_score| exceeds threshold.',
 'conditional','ABS((current_value - rolling_mean) / NULLIF(rolling_stddev,0)) > z_threshold',
 '{"inputs":["current_value","rolling_mean","rolling_stddev","z_threshold"],"default_threshold":2.5}'::jsonb,
 'Monitoring',true,'1.0',true),
('Score Drop Alert','score-drop-alert',
 'Replaces Anomaly_Log!ScoreDrop conditional. Triggers on TBHI score drop exceeding percent_drop_limit.',
 'conditional','((prior_score - current_score) / NULLIF(prior_score,0)) * 100 > percent_drop_limit',
 '{"inputs":["current_score","prior_score","percent_drop_limit"],"default_limit":10}'::jsonb,
 'Monitoring',true,'1.0',true)
ON CONFLICT (slug) DO NOTHING;

-- ── 5. Seed dashboard_widgets ─────────────────────────────────────────────────
INSERT INTO dashboard_widgets (name, widget_type, data_source, query_config, display_config, is_active, roles)
SELECT t.name, t.widget_type, t.data_source, t.query_config::jsonb, t.display_config::jsonb, true, ARRAY['admin','consultant']
FROM (VALUES
  ('Raw Data Ingestion','stat_card','raw_data_ingestion',
   '{"metric":"count","group_by":"validation_status"}',
   '{"title":"Raw Data Ingestion","subtitle":"Replaces Raw_Data tab","link":"/engines/tbhi-workbook","icon":"Database"}'),
  ('Normalization Coverage','stat_card','normalized_indicator_values',
   '{"metric":"coverage_pct","period":"current"}',
   '{"title":"Normalization Coverage","subtitle":"Replaces Normalization tab","link":"/engines/normalization","icon":"FlaskConical"}'),
  ('Formula Evaluator','stat_card','formula_library',
   '{"metric":"active_count","show_cache":true}',
   '{"title":"Formula Evaluator","subtitle":"Replaces spreadsheet formulas","link":"/engines/tbhi-workbook","icon":"Calculator"}'),
  ('Workflow Triggers','stat_card','workflow_definitions',
   '{"metric":"active_count","show_last_run":true}',
   '{"title":"Workflow Triggers","subtitle":"Replaces Apps Script","link":"/workflow","icon":"GitBranch"}'),
  ('Peer Group Assignment','stat_card','peer_groups',
   '{"metric":"member_count","show_unassigned":true}',
   '{"title":"Peer Group Assignment","subtitle":"Replaces Peer_Groups slicer","link":"/benchmarks/peer-groups","icon":"Users"}'),
  ('Anomaly Pipeline','stat_card','anomaly_logs',
   '{"metric":"open_critical","show_warnings":true}',
   '{"title":"Anomaly Pipeline","subtitle":"Replaces Anomaly_Log tab","link":"/engines/alerts","icon":"AlertTriangle"}')
) AS t(name, widget_type, data_source, query_config, display_config)
WHERE NOT EXISTS (
  SELECT 1 FROM dashboard_widgets dw WHERE dw.name = t.name AND dw.data_source = t.data_source
);
