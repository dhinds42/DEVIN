
CREATE TABLE IF NOT EXISTS dataset_detection_rules (
  rule_id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_family         text NOT NULL,
  dataset_type           text NOT NULL,
  required_columns_json  jsonb NOT NULL DEFAULT '[]',
  optional_columns_json  jsonb NOT NULL DEFAULT '[]',
  source_name            text,
  confidence_threshold   numeric(5,2) NOT NULL DEFAULT 80.00,
  route_to_workflow      text NOT NULL,
  active_status          boolean NOT NULL DEFAULT true,
  priority               integer NOT NULL DEFAULT 10,
  notes                  text,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dataset_family, dataset_type)
);

ALTER TABLE dataset_detection_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_dataset_detection_rules" ON dataset_detection_rules
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_dataset_detection_rules" ON dataset_detection_rules
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_dataset_detection_rules" ON dataset_detection_rules
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_dataset_detection_rules" ON dataset_detection_rules
  FOR DELETE TO authenticated USING (true);

-- Seeds
INSERT INTO dataset_detection_rules
  (dataset_family, dataset_type, required_columns_json, optional_columns_json, source_name, confidence_threshold, route_to_workflow, priority, notes)
VALUES
(
  'FMCSA',
  'crash',
  '["report_state","report_number","dot_number","report_date","injuries","fatalities","tow_away"]',
  '["hazmat_released","citation_issued_desc","light_condition_desc","weather_condition_desc","road_surface_condition_desc","trafficway_desc","time_weight","severity_weight"]',
  'FMCSA Motor Carrier Management Information System',
  75.00,
  'FMCSA Crash Import Workflow',
  1,
  'Detects FMCSA crash records by presence of report_state, report_number, dot_number, fatalities, and injuries columns.'
),
(
  'FMCSA',
  'basic_measure',
  '["dot_number","veh_maint_measure","hos_driv_measure","unsafe_driv_measure","insp_total","driver_insp_total","vehicle_insp_total"]',
  '["veh_maint_viol_rate","driver_oos_rate","vehicle_oos_rate","unsafe_driv_viol_rate","hos_driv_viol_rate","total_crashes"]',
  'FMCSA BASIC Measures Dataset',
  75.00,
  'FMCSA BASIC Measure Import Workflow',
  2,
  'Detects FMCSA BASIC measure records by presence of dot_number and the five BASIC measure columns.'
),
(
  'IRS_SOI',
  'historical_financial',
  '["total_assets","total_receipts","net_income"]',
  '["net_worth","total_deductions","cost_of_goods_sold","interest_paid","business_receipts","deficit","number_of_returns"]',
  'IRS Statistics of Income — Corporation Income Tax Returns',
  60.00,
  'IRS SOI Financial Benchmark Import Workflow',
  3,
  'Detects IRS SOI wide-format financial tables by presence of financial metric row labels and year columns. Required pattern: total_assets, total_receipts, net_income metrics.'
),
(
  'IRS_SOI',
  'release_calendar',
  '["date_of_public_release","program_name","program_content_and_frequency","program_year"]',
  '["tbhi_relevance","source_priority","monitoring_status","notes"]',
  'IRS SOI Release Schedule',
  80.00,
  'IRS SOI Release Calendar Import Workflow',
  4,
  'Detects IRS SOI release schedule CSVs by the four standard columns published on the IRS SOI web page.'
)
ON CONFLICT (dataset_family, dataset_type) DO UPDATE
  SET required_columns_json = EXCLUDED.required_columns_json,
      optional_columns_json = EXCLUDED.optional_columns_json,
      route_to_workflow = EXCLUDED.route_to_workflow,
      confidence_threshold = EXCLUDED.confidence_threshold,
      updated_at = now();
