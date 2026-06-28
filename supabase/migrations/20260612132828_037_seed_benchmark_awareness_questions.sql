-- ═══════════════════════════════════════════════════════════════════════════════
-- MIGRATION 037 — Seed Section 14: Benchmark Awareness
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT INTO question_bank (
  id, section_id, question_text, question_type, category, subcategory,
  applies_to_all_modes, options, validation, help_text,
  scoring_weight, sort_order, is_active,
  assessment_type, transportation_mode, scoring_enabled,
  related_metric, related_document_type
) VALUES

-- KPI tracking maturity
('b1000000-0014-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000014',
 'How would you describe your current KPI tracking practice?', 'radio', 'benchmark_awareness', 'kpi_maturity',
 true,
 '[{"value":"none","label":"We do not formally track KPIs"},{"value":"basic","label":"We track a few basic metrics informally"},{"value":"structured","label":"We track a defined set of KPIs regularly"},{"value":"advanced","label":"We have a formal KPI dashboard with targets and reviews"}]',
 '{"required":true}',
 'KPI tracking maturity is a leading indicator of operational discipline.',
 0.20, 1, true, 'health_check', 'all', true, 'kpi_tracking_maturity', NULL),

-- Industry benchmark awareness
('b1000000-0014-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000014',
 'Are you aware of industry benchmark ranges for metrics like operating ratio, on-time delivery, and driver turnover?', 'radio', 'benchmark_awareness', 'industry_knowledge',
 true,
 '[{"value":"not_aware","label":"Not aware of industry benchmarks"},{"value":"somewhat","label":"Somewhat aware — I have a general sense"},{"value":"aware","label":"Aware — I know the key benchmarks for my sector"},{"value":"expert","label":"Highly aware — I actively compare against benchmarks"}]',
 '{"required":true}',
 'Benchmark awareness drives proactive improvement rather than reactive management.',
 0.15, 2, true, 'health_check', 'all', true, 'benchmark_awareness_level', NULL),

-- How metrics are compared
('b1000000-0014-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000014',
 'How do you currently compare your performance against peers or industry standards?', 'multiselect', 'benchmark_awareness', 'comparison_methods',
 true,
 '[{"value":"industry_reports","label":"Industry association reports"},{"value":"tms_benchmarks","label":"TMS / software benchmarks"},{"value":"broker_data","label":"Broker or load board data"},{"value":"consulting","label":"Consulting or advisory benchmarks"},{"value":"peer_groups","label":"Peer groups / mastermind groups"},{"value":"no_comparison","label":"We do not compare externally"}]',
 NULL,
 'Select all that apply. Multiple data sources increase benchmark reliability.',
 0.10, 3, true, 'health_check', 'all', false, 'benchmark_comparison_methods', NULL),

-- Industry association membership
('b1000000-0014-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000014',
 'Are you a member of any transportation industry associations?', 'boolean', 'benchmark_awareness', 'industry_engagement',
 true, NULL, '{"required":true}',
 'Associations provide benchmarking data, peer comparison, and regulatory advocacy.',
 0.10, 4, true, 'health_check', 'all', true, 'industry_association_member', NULL),

-- Associations list
('b1000000-0014-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000014',
 'Which industry associations are you a member of?', 'text', 'benchmark_awareness', 'industry_engagement',
 true, NULL,
 '{"placeholder":"e.g. ATA, OOIDA, TIA, NPTC","showIf":{"field":"industry_association_member","operator":"eq","value":"yes"}}',
 'American Trucking Association (ATA), Owner-Operator Independent Drivers Association (OOIDA), etc.',
 0.00, 5, true, 'health_check', 'all', false, NULL, NULL),

-- Data review frequency
('b1000000-0014-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000014',
 'How frequently does leadership review operational KPI performance?', 'radio', 'benchmark_awareness', 'review_cadence',
 true,
 '[{"value":"daily","label":"Daily"},{"value":"weekly","label":"Weekly"},{"value":"monthly","label":"Monthly"},{"value":"quarterly","label":"Quarterly"},{"value":"annually","label":"Annually or less"},{"value":"never","label":"Never formally reviewed"}]',
 '{"required":true}',
 'Regular review cadence is essential to act on performance data.',
 0.15, 6, true, 'health_check', 'all', true, 'kpi_review_frequency', NULL),

-- Which KPIs are tracked
('b1000000-0014-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000014',
 'Which of the following metrics do you formally track? (select all that apply)', 'multiselect', 'benchmark_awareness', 'tracked_metrics',
 true,
 '[{"value":"operating_ratio","label":"Operating Ratio"},{"value":"cost_per_mile","label":"Cost per Mile"},{"value":"revenue_per_truck","label":"Revenue per Truck"},{"value":"on_time_rate","label":"On-Time Delivery Rate"},{"value":"driver_turnover","label":"Driver Turnover Rate"},{"value":"fuel_cost_pct","label":"Fuel Cost % of Revenue"},{"value":"cargo_claim_rate","label":"Cargo Claim Rate"},{"value":"safety_score","label":"Safety Score / FMCSA SMS"},{"value":"customer_retention","label":"Customer Retention Rate"},{"value":"nps","label":"Net Promoter Score (NPS)"}]',
 '{"required":true}',
 'Tracking more KPIs correlates strongly with better performance outcomes.',
 0.20, 7, true, 'health_check', 'all', true, 'tracked_kpi_count', NULL),

-- Benchmark gap acknowledgment
('b1000000-0014-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000014',
 'Do you know the specific areas where your company underperforms industry benchmarks?', 'radio', 'benchmark_awareness', 'gap_awareness',
 true,
 '[{"value":"no_idea","label":"No — I am not sure how we compare"},{"value":"general","label":"Generally — I know our weak areas but not specific gaps"},{"value":"specific","label":"Yes — I can identify specific metric gaps"},{"value":"detailed","label":"Yes — I have detailed benchmark gap analysis"}]',
 '{"required":true}',
 'Gap awareness is the foundation of targeted improvement.',
 0.15, 8, true, 'health_check', 'all', true, 'benchmark_gap_awareness', NULL),

-- Technology used for tracking
('b1000000-0014-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000014',
 'What tools do you primarily use to track business performance metrics?', 'radio', 'benchmark_awareness', 'tracking_tools',
 true,
 '[{"value":"spreadsheets","label":"Spreadsheets (Excel / Google Sheets)"},{"value":"tms_reports","label":"Built-in TMS / ERP reports"},{"value":"bi_tool","label":"Dedicated BI tool (Power BI, Tableau, etc.)"},{"value":"custom_dashboard","label":"Custom dashboard or scorecard"},{"value":"none","label":"No formal tracking tool"}]',
 NULL,
 'Better tooling = faster insight = faster action.',
 0.05, 9, true, 'health_check', 'all', true, 'performance_tracking_tool', NULL),

-- Goal setting
('b1000000-0014-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000014',
 'Do you set formal performance targets or goals tied to benchmarks?', 'radio', 'benchmark_awareness', 'goal_setting',
 true,
 '[{"value":"no_targets","label":"No formal targets set"},{"value":"informal","label":"Informal targets discussed in meetings"},{"value":"annual","label":"Annual targets set at leadership level"},{"value":"cascaded","label":"Targets set and cascaded to operational teams"},{"value":"benchmark_linked","label":"Targets explicitly linked to industry benchmarks"}]',
 '{"required":true}',
 'Benchmark-linked goal setting drives the highest performance improvements.',
 0.10, 10, true, 'health_check', 'all', true, 'benchmark_goal_setting', NULL)

ON CONFLICT (id) DO NOTHING;
