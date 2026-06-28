
-- MODULE 14: Benchmark-Domain AI Agents
-- Adds 4 new agents + prompts for all 7 benchmark agents

-- ── New agents (upsert on agent_type) ────────────────────────────────────────

INSERT INTO ai_agents (
  agent_type, display_name, agent_name, description,
  provider, model, max_tokens, system_prompt,
  input_schema, output_schema,
  token_tracking_enabled, cost_tracking_enabled, cost_per_1k_tokens,
  is_enabled, status, configuration
)
VALUES

  ('benchmark_validation',
   'Benchmark Validation Agent', 'Benchmark Validation Agent',
   'Validates newly ingested benchmark records: range checks, unit consistency, outlier detection, and source credibility scoring.',
   'openai', 'gpt-4o', 4096,
   'You are a transportation benchmark data quality validator. Examine raw benchmark records and return a precise validation report: flag records that fail range checks, have inconsistent units, are statistical outliers, or come from low-credibility sources. Always return structured JSON.',
   '{"required":["records"],"properties":{"records":{"type":"array","description":"Array of raw benchmark records to validate"},"transportation_mode":{"type":"string"},"peer_group_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"valid_count":{"type":"integer"},"invalid_count":{"type":"integer"},"flagged_count":{"type":"integer"},"validation_results":{"type":"array"}}}'::jsonb,
   true, true, 0.005, true, 'idle', '{}'::jsonb),

  ('source_monitoring',
   'Source Monitoring Agent', 'Source Monitoring Agent',
   'Monitors benchmark data sources for staleness, schema changes, reliability degradation, and API availability. Generates health summaries and recommended actions.',
   'openai', 'gpt-4o', 4096,
   'You are a data source health monitoring specialist for transportation benchmark data. Analyze source metadata and sync logs. Identify sources that are stale, failing, or degraded. Produce actionable health reports with prioritized remediation steps.',
   '{"required":["sources"],"properties":{"sources":{"type":"array"},"sync_logs":{"type":"array"},"alert_threshold_hours":{"type":"number","default":72}}}'::jsonb,
   '{"type":"object","properties":{"overall_health_score":{"type":"number"},"critical_issues":{"type":"array"},"warnings":{"type":"array"},"healthy_sources":{"type":"array"},"recommended_actions":{"type":"array"}}}'::jsonb,
   true, true, 0.005, true, 'idle', '{}'::jsonb),

  ('peer_group_assignment',
   'Peer Group Assignment Agent', 'Peer Group Assignment Agent',
   'Analyzes organizational profiles and recommends optimal peer group assignments based on fleet size, revenue, geography, transportation mode, and service type.',
   'openai', 'gpt-4o', 4096,
   'You are a transportation industry peer group classification specialist. Given an organization profile and available peer groups, determine the best-fit peer group assignments. Score confidence based on how closely the org matches each group criteria. Return structured JSON.',
   '{"required":["org_profile","peer_groups"],"properties":{"org_profile":{"type":"object"},"peer_groups":{"type":"array"},"max_assignments":{"type":"integer","default":3}}}'::jsonb,
   '{"type":"object","properties":{"primary_assignment":{"type":"object"},"secondary_assignments":{"type":"array"},"excluded_groups":{"type":"array"},"classification_notes":{"type":"string"}}}'::jsonb,
   true, true, 0.005, true, 'idle', '{}'::jsonb),

  ('benchmark_trend',
   'Benchmark Trend Agent', 'Benchmark Trend Agent',
   'Analyzes multi-year benchmark time series to identify trends, seasonality, anomalies, and inflection points across transportation KPIs.',
   'openai', 'gpt-4o-mini', 8192,
   'You are a transportation KPI trend analyst. Given a time series of benchmark data points, identify directional trends, year-over-year changes, seasonal patterns, structural breaks, and anomalous data points. Return precise JSON.',
   '{"required":["time_series"],"properties":{"time_series":{"type":"array"},"metric_name":{"type":"string"},"transportation_mode":{"type":"string"},"analysis_window_years":{"type":"integer","default":5}}}'::jsonb,
   '{"type":"object","properties":{"trend_direction":{"type":"string"},"cagr_pct":{"type":"number"},"yoy_changes":{"type":"array"},"anomalies":{"type":"array"},"forecast_next_period":{"type":"object"},"narrative":{"type":"string"}}}'::jsonb,
   true, true, 0.001, true, 'idle', '{}'::jsonb)

ON CONFLICT (agent_type) DO UPDATE SET
  display_name         = EXCLUDED.display_name,
  description          = EXCLUDED.description,
  system_prompt        = EXCLUDED.system_prompt,
  input_schema         = EXCLUDED.input_schema,
  output_schema        = EXCLUDED.output_schema,
  updated_at           = now();

-- ── Prompts — insert only if agent_type + name combo doesn't already exist ──

INSERT INTO ai_prompt_library (
  agent_type, name, description, prompt_text, variables,
  required_inputs, expected_outputs,
  status, version, is_default, is_active,
  transport_mode_support, prompt_group
)
SELECT agent_type, name, description, prompt_text, variables,
       required_inputs, expected_outputs, status, version,
       is_default, is_active, transport_mode_support, prompt_group
FROM (VALUES

(
  'benchmark_validation'::text,
  'Benchmark Validation – v1',
  'Validates raw benchmark records against range, unit, outlier, and credibility rules.',
  E'You are a transportation benchmark data quality validator.\n\nValidate each record in the provided batch and return a detailed validation report.\n\nRecords to validate:\n{{records}}\n\nTransportation Mode (if applicable): {{transportation_mode}}\n\nValidation rules:\n1. Range check — realistic bounds per metric type\n2. Unit consistency — detect mismatched units\n3. Outlier detection — values >3σ from peer group mean\n4. Source credibility — government=95, industry=80, self-reported=50, unknown=30\n5. Completeness — flag missing metric_name, value, or time_period\n\nReturn ONLY valid JSON:\n{\n  "valid_count": 0,\n  "invalid_count": 0,\n  "flagged_count": 0,\n  "overall_quality_score": 0,\n  "validation_results": [\n    {\n      "record_id": "",\n      "metric_name": "",\n      "value": 0,\n      "status": "valid|invalid|flagged",\n      "issues": [],\n      "source_credibility_score": 0,\n      "confidence": 0,\n      "recommended_action": "accept|review|reject"\n    }\n  ],\n  "summary": {\n    "top_issues": [],\n    "recommended_batch_action": "accept_all|review_flagged|reject_batch"\n  }\n}',
  ARRAY['records', 'transportation_mode'],
  '[{"key":"records","label":"Records to Validate","type":"array","required":true},{"key":"transportation_mode","label":"Transportation Mode","type":"string","required":false}]'::jsonb,
  '[{"key":"valid_count","label":"Valid Count","type":"integer"},{"key":"invalid_count","label":"Invalid Count","type":"integer"},{"key":"flagged_count","label":"Flagged Count","type":"integer"},{"key":"validation_results","label":"Validation Results","type":"array"}]'::jsonb,
  'active', 1, true, true, ARRAY['all']::text[], 'Benchmark Quality'
),

(
  'source_monitoring'::text,
  'Source Monitoring – v1',
  'Generates a health report for all configured data sources with prioritized remediation actions.',
  E'You are a data source health monitoring specialist for the TBHI benchmark platform.\n\nAnalyze source metadata and sync history to produce a comprehensive health report.\n\nData Sources:\n{{sources}}\n\nRecent Sync Logs:\n{{sync_logs}}\n\nAlert threshold: {{alert_threshold_hours}} hours.\n\nFor each source, evaluate:\n1. Staleness: hours since last successful sync\n2. Reliability score trend\n3. Failure pattern: consecutive failures\n4. API health: HTTP status codes, timeouts\n5. Data volume drops\n\nReturn ONLY valid JSON:\n{\n  "overall_health_score": 0,\n  "summary": "",\n  "critical_issues": [{"source_name":"","issue":"","hours_stale":0,"consecutive_failures":0}],\n  "warnings": [{"source_name":"","issue":"","severity":"medium|low"}],\n  "healthy_sources": [""],\n  "recommended_actions": [\n    {"source_name":"","action":"","priority":"critical|high|medium|low","reason":"","estimated_effort":""}\n  ],\n  "trend_analysis": {"reliability_trend":"improving|stable|declining","avg_reliability_score":0}\n}',
  ARRAY['sources', 'sync_logs', 'alert_threshold_hours'],
  '[{"key":"sources","label":"Data Sources","type":"array","required":true},{"key":"sync_logs","label":"Sync Logs","type":"array","required":false},{"key":"alert_threshold_hours","label":"Alert Threshold (hours)","type":"number","required":false}]'::jsonb,
  '[{"key":"overall_health_score","label":"Health Score","type":"number"},{"key":"critical_issues","label":"Critical Issues","type":"array"},{"key":"warnings","label":"Warnings","type":"array"},{"key":"recommended_actions","label":"Recommended Actions","type":"array"}]'::jsonb,
  'active', 1, true, true, ARRAY['all']::text[], 'Source Management'
),

(
  'peer_group_assignment'::text,
  'Peer Group Assignment – v1',
  'Recommends optimal peer group assignments for an organization based on profile matching.',
  E'You are a transportation industry peer group classification specialist for the TBHI platform.\n\nOrganization Profile:\n{{org_profile}}\n\nAvailable Peer Groups:\n{{peer_groups}}\n\nMax assignments: {{max_assignments}}\n\nClassification criteria (weighted):\n1. Transportation mode match (40%)\n2. Fleet size range (25%)\n3. Revenue range (20%)\n4. Geography (10%)\n5. Service type (5%)\n\nMinimum confidence for valid assignment: 0.4\n\nReturn ONLY valid JSON:\n{\n  "org_id": "",\n  "org_name": "",\n  "primary_assignment": {"peer_group_id":"","peer_group_name":"","confidence_score":0.0,"rationale":""},\n  "secondary_assignments": [{"peer_group_id":"","peer_group_name":"","confidence_score":0.0,"rationale":""}],\n  "excluded_groups": [{"peer_group_id":"","reason":""}],\n  "classification_notes": "",\n  "data_gaps": []\n}',
  ARRAY['org_profile', 'peer_groups', 'max_assignments'],
  '[{"key":"org_profile","label":"Organization Profile","type":"object","required":true},{"key":"peer_groups","label":"Peer Groups","type":"array","required":true},{"key":"max_assignments","label":"Max Assignments","type":"integer","required":false}]'::jsonb,
  '[{"key":"primary_assignment","label":"Primary Assignment","type":"object"},{"key":"secondary_assignments","label":"Secondary Assignments","type":"array"},{"key":"classification_notes","label":"Notes","type":"string"}]'::jsonb,
  'active', 1, true, true, ARRAY['all']::text[], 'Peer Analysis'
),

(
  'benchmark_trend'::text,
  'Benchmark Trend Analysis – v1',
  'Identifies trends, anomalies, and inflection points in multi-year transportation KPI time series.',
  E'You are a transportation KPI trend analyst for the TBHI benchmark platform.\n\nMetric: {{metric_name}}\nTransportation Mode: {{transportation_mode}}\nTime Series:\n{{time_series}}\nAnalysis window: {{analysis_window_years}} years\n\nTasks:\n1. Trend direction: improving/declining/stable/volatile\n2. CAGR across full window\n3. Year-over-year % changes\n4. Anomaly detection (>2σ from rolling mean)\n5. Seasonal patterns (Q1/Q2/Q3/Q4)\n6. Inflection points (trend direction changes)\n7. Forecast next period (linear regression last 3 points)\n\nReturn ONLY valid JSON:\n{\n  "metric_name": "",\n  "transportation_mode": "",\n  "data_points_analyzed": 0,\n  "trend_direction": "improving|declining|stable|volatile|insufficient_data",\n  "cagr_pct": 0,\n  "higher_is_better": true,\n  "yoy_changes": [{"period":"","value":0,"pct_change":0}],\n  "anomalies": [{"period":"","value":0,"severity":"low|medium|high","possible_explanation":""}],\n  "seasonal_pattern": "none|Q1_peak|Q4_peak|mid_year_dip|irregular",\n  "key_inflection_points": [{"period":"","description":""}],\n  "forecast_next_period": {"period":"","value":0,"confidence_interval":{"low":0,"high":0}},\n  "narrative": ""\n}',
  ARRAY['metric_name', 'transportation_mode', 'time_series', 'analysis_window_years'],
  '[{"key":"metric_name","label":"Metric Name","type":"string","required":true},{"key":"transportation_mode","label":"Transportation Mode","type":"string","required":false},{"key":"time_series","label":"Time Series Data","type":"array","required":true},{"key":"analysis_window_years","label":"Analysis Window (years)","type":"integer","required":false}]'::jsonb,
  '[{"key":"trend_direction","label":"Trend Direction","type":"string"},{"key":"cagr_pct","label":"CAGR %","type":"number"},{"key":"anomalies","label":"Anomalies","type":"array"},{"key":"forecast_next_period","label":"Forecast","type":"object"},{"key":"narrative","label":"Narrative","type":"string"}]'::jsonb,
  'active', 1, true, true, ARRAY['all']::text[], 'Trend Analysis'
)

) AS vals(agent_type, name, description, prompt_text, variables, required_inputs, expected_outputs, status, version, is_default, is_active, transport_mode_support, prompt_group)
WHERE NOT EXISTS (
  SELECT 1 FROM ai_prompt_library p
  WHERE p.agent_type = vals.agent_type
    AND p.name = vals.name
);
