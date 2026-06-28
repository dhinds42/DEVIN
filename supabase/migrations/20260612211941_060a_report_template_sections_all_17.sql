-- Phase 12 (060a): Seed report_template_sections for 17 templates
-- Template IDs (confirmed):
--   benchmark_intelligence:       c5d2d352-aa92-4237-886c-e89b1edefe76
--   benchmark_comparison:         c55b3f40-4a24-4433-9fb9-b86e3f2cafaf
--   industry_position:            727424d1-e955-4376-9f30-329529f503f7
--   economic_risk:                b1cf2715-ba9c-410b-b68c-3fb2709292f4
--   benchmark_trend:              571626a6-0f2c-4646-aec4-cd2b4af147f3
--   compliance_report:            7f853b91-110b-4da1-b2f5-dd8dee75d613
--   safety_report:                be9fb008-f0a8-46dc-8523-053f40d32643
--   fleet_performance:            7793301d-e14f-484e-bd21-15601fb1c952
--   financial_health:             876e5ae6-de42-4b5f-a879-827a13dce5ea
--   workforce:                    6f8da9b3-b2d3-4201-97e9-ea78154212f4
--   technology:                   a6ab3d29-0221-4772-b5d6-deb0547cf016
--   customer_performance:         7125a726-ddbf-4f1e-acd4-8d60cea84ee8
--   strategic_growth:             2434440a-d52a-4a1c-a115-167fb3fc2825
--   ai_usage:                     44d5cac4-fde4-4dee-85d9-1d2bb36ad54f
--   api_health:                   5414dd36-cafe-4105-8976-71e523eb8dae
--   workflow_performance:         71bffc9b-bebe-47e3-a18c-cad82df0670c
--   benchmark_source_reliability: 0d3c8a18-883b-4092-93de-cd73e8c6ebe6

INSERT INTO report_template_sections
  (template_id, title, section_type, sort_order, content, is_required, config)
VALUES

-- ═══════════════════════════════════════════════════════════════════════════
-- BENCHMARK INTELLIGENCE REPORT (8 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Benchmark Intelligence Report","subtitle":"Industry Trend Analysis & Outlier Detection"}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Executive Summary',             'summary',     2,
  'This report presents benchmark intelligence findings for {{organizationName}}, analysing {{metric_category}} metrics across {{transport_modes}}. The analysis covers {{sample_size}} peer carriers and identifies statistically significant performance outliers and emerging industry trends.

Overall benchmark confidence: {{overall_confidence_score}}/100. Market cycle phase: {{market_cycle_phase}}.', true, '{}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Outlier Metrics',               'findings',    3,
  '{{trend_summary}}', true, '{"section_description":"Metrics deviating more than 2 standard deviations from the peer mean."}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Trend Signal Analysis',         'analysis',    4,
  'Emerging trends identified across {{transport_modes}} peer group:

{{trend_signals}}

These signals indicate directional shifts in key performance benchmarks that may affect {{organizationName}}''s competitive position over the next 12–18 months.', true, '{}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Data Quality Assessment',       'analysis',    5,
  'Benchmark data quality flags identified during extraction and validation:

{{data_quality_flags}}

Data confidence score: {{overall_confidence_score}}/100. Low-confidence metrics have been excluded from primary ranking calculations.', true, '{}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Peer Group Definition',         'context',     6,
  'Peer Segment: {{peer_segment}}
Sample Size: {{sample_size}} carriers
Transport Modes: {{transport_modes}}
Data Vintage: {{data_vintage}}
Metric Category: {{metric_category}}

Inclusion criteria: carriers operating the same primary transportation modes with comparable revenue band and geographic footprint. Outliers (>3 SD) excluded from the peer mean calculation.', false, '{}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Strategic Implications',        'recommendations', 7,
  'Based on the benchmark intelligence analysis, the following strategic implications apply to {{organizationName}}:

1. Monitor the {{metric_category}} metrics flagged as outliers for early-warning signals.
2. Engage benchmark acquisition team to refresh data points older than 180 days.
3. Review mode-specific benchmarks where sample sizes fall below statistical significance thresholds.
4. Prioritise improvement initiatives in categories where the carrier falls in the P25–P50 bracket.', false, '{}'::jsonb),

('c5d2d352-aa92-4237-886c-e89b1edefe76', 'Disclaimer',                    'disclaimer',  8,
  'This benchmark intelligence report is produced for internal advisory purposes only. Benchmark data is sourced from third-party industry databases and public regulatory filings. TBHI does not warrant the completeness or accuracy of third-party data. Past benchmark performance is not indicative of future results. This report is CONFIDENTIAL and for authorised recipients only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- BENCHMARK COMPARISON REPORT (8 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Benchmark Comparison Report","subtitle":"Client vs. Industry Peer Group Performance"}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Comparison Overview',          'summary',     2,
  '{{organizationName}} has been benchmarked against {{peer_group}} using the most recent available data.

Overall percentile ranking: {{overall_percentile}}th percentile.
Transport modes assessed: {{transport_modes}}.
Assessment date: {{assessmentDate}}.', true, '{}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Above-Benchmark Metrics',      'opportunities', 3,
  'The following metrics place {{organizationName}} above the industry median (P50):

{{above_benchmark}}

These represent competitive advantages that should be maintained and marketed to prospective clients.', true, '{}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Below-Benchmark Metrics',      'findings',    4,
  'The following metrics place {{organizationName}} below the industry median (P50):

{{below_benchmark}}

Immediate improvement focus is recommended for any metric below P25.', true, '{}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Percentile Rankings',          'comparison',  5,
  'Detailed percentile rankings by category:

{{percentile_rankings}}

Rankings are relative to the {{peer_group}} peer group. P50 represents the industry median; P75 indicates top-quartile performance.', true, '{}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Comparison Summary',           'analysis',    6,
  '{{comparison_summary}}', true, '{}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Improvement Priorities',       'recommendations', 7,
  'Based on the benchmark comparison, {{organizationName}} should prioritise the following improvement areas to advance its peer ranking:

1. Target P75 performance in all metrics currently below P50 within 12 months.
2. Benchmark refresh cadence: quarterly for financial metrics, semi-annually for operational metrics.
3. Use above-benchmark metrics as differentiators in sales and client communications.', false, '{}'::jsonb),

('c55b3f40-4a24-4433-9fb9-b86e3f2cafaf', 'Disclaimer',                   'disclaimer',  8,
  'Benchmark data reflects industry averages at the time of assessment. Peer groups are defined by TBHI and may be updated as market composition changes. This report is CONFIDENTIAL and for authorised recipients only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- TRANSPORTATION INDUSTRY POSITION REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('727424d1-e955-4376-9f30-329529f503f7', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Transportation Industry Position Report","subtitle":"Competitive Standing & Market Differentiation Analysis"}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Executive Summary',             'summary',     2,
  '{{organizationName}} operates in the {{market_segment}} segment with a competitive tier rating of {{competitive_tier}}.

Positioning score: {{positioning_score}}/100.
Primary transport modes: {{transport_modes}}.
Geographic coverage: {{geographic_coverage}}.', true, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Competitive Position',         'positioning', 3,
  'Market standing: {{competitive_tier}}
Estimated market share: {{market_share_pct}}%
Pricing position: {{pricing_position}}
Brand recognition: {{brand_score}}/5
Specialisation depth: {{specialisation_depth}}', true, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Key Industry Findings',        'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Differentiation Factors',      'analysis',    5,
  '{{differentiation_factors}}', true, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Competitive Threats',          'risks',       6,
  '{{competitive_threats}}', true, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Industry Context',             'context',     7,
  '{{industry_context}}', false, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Positioning Recommendations',  'recommendations', 8,
  '{{positioning_recommendations}}', true, '{}'::jsonb),

('727424d1-e955-4376-9f30-329529f503f7', 'Disclaimer',                   'disclaimer',  9,
  'This industry position report reflects conditions at the time of assessment. Market dynamics change rapidly; rankings should be reviewed quarterly. CONFIDENTIAL — for authorised recipients only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- ECONOMIC RISK REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Economic Risk Report","subtitle":"Macroeconomic Exposure & Freight Market Outlook"}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Economic Summary',             'summary',     2,
  '{{organizationName}} economic risk assessment for {{transport_modes}} operations in {{geographic_markets}}.

Economic Outlook Score: {{economic_outlook_score}}/100
Market Cycle Phase: {{market_cycle_phase}}
GDP Growth Forecast: {{gdp_growth_forecast}}%', true, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Market Conditions',            'context',     3,
  'Current Freight Index: {{freight_index}}
Fuel Price Trend: {{fuel_price_trend}}
Driver Availability Index: {{driver_availability_index}}
Capacity Tightness: {{capacity_tightness}}
Freight Volume Trend: {{freight_volume_trend}}', true, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Key Economic Findings',        'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Economic Tailwinds',           'opportunities', 5,
  '{{tailwinds}}', true, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Economic Headwinds & Risks',   'risks',       6,
  '{{headwinds}}', true, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Mode-Specific Outlook',        'analysis',    7,
  '{{mode_specific_outlook}}', false, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Strategic Implications',       'recommendations', 8,
  '{{strategic_implications}}', true, '{}'::jsonb),

('b1cf2715-ba9c-410b-b68c-3fb2709292f4', 'Disclaimer',                   'disclaimer',  9,
  'Economic forecasts are based on publicly available data and third-party indices. Actual conditions may vary materially. This report is CONFIDENTIAL and for authorised recipients only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- COMPLIANCE REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Compliance Report","subtitle":"Regulatory Compliance Assessment — DOT/FMCSA"}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Compliance Summary',           'summary',     2,
  '{{organizationName}} compliance assessment covering {{transport_modes}} operations.

Compliance Score: {{compliance_score}}/100
Compliance Tier: {{compliance_tier}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Compliance Score',             'score',       3,
  NULL, true, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Critical Violations',          'findings',    4,
  '{{critical_violations}}', true, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Key Compliance Findings',      'findings',    5,
  '{{key_findings}}', true, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Remediation Plan',             'action_plan', 6,
  '{{remediation_plan}}', true, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Compliance Recommendations',   'recommendations', 8,
  'Immediate actions required to achieve compliance with DOT/FMCSA regulations:

1. Address all critical violations within 30 days to avoid operational disruption.
2. Implement automated HOS tracking if not already deployed.
3. Schedule CSA BASIC score review with compliance officer monthly.
4. Engage legal counsel for any open enforcement actions.', true, '{}'::jsonb),

('7f853b91-110b-4da1-b2f5-dd8dee75d613', 'Disclaimer',                   'disclaimer',  9,
  'This compliance report is for advisory purposes only and does not constitute legal advice. All regulatory interpretations should be verified with qualified DOT/FMCSA counsel. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- SAFETY REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('be9fb008-f0a8-46dc-8523-053f40d32643', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Safety Report","subtitle":"DOT Safety Ratings, CSA Scores & Programme Maturity"}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Safety Summary',               'summary',     2,
  '{{organizationName}} safety performance assessment for {{transport_modes}} operations.

Safety Score: {{safety_score}}/100
DOT Safety Rating: {{dot_rating_assessment}}
CSA Risk Level: {{csa_risk_level}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Safety Score',                 'score',       3,
  NULL, true, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'High-Risk Areas',              'risk_heatmap', 4,
  '{{high_risk_areas}}', true, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Safety Findings',              'findings',    5,
  '{{key_findings}}', true, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Programme Gaps',               'analysis',    6,
  '{{programme_gaps}}', true, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Safety Improvement Plan',      'action_plan', 8,
  'Priority safety improvement actions for {{organizationName}}:

1. Enrol all drivers in refresher safety training within 60 days.
2. Implement in-cab camera programme if CSA Unsafe Driving BASIC exceeds 65%.
3. Establish monthly safety committee meetings with driver representatives.
4. Review and update Drug & Alcohol programme to meet FMCSA Part 382 requirements.
5. Target Satisfactory DOT rating within 12 months.', true, '{}'::jsonb),

('be9fb008-f0a8-46dc-8523-053f40d32643', 'Disclaimer',                   'disclaimer',  9,
  'Safety ratings and CSA scores are derived from FMCSA public data and carrier-provided information. This report does not constitute a legal safety audit. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- FLEET PERFORMANCE REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('7793301d-e14f-484e-bd21-15601fb1c952', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Fleet Performance Report","subtitle":"Asset Health, Utilisation & Maintenance Programme Review"}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Fleet Summary',                'summary',     2,
  '{{organizationName}} fleet performance assessment covering {{transport_modes}} operations.

Fleet Score: {{fleet_score}}/100
Fleet Condition: {{fleet_condition}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Fleet Score',                  'score',       3,
  NULL, true, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Fleet Findings',               'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Age Risk Areas',               'risks',       5,
  '{{age_risk_areas}}', true, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Maintenance Programme Gaps',   'analysis',    6,
  '{{maintenance_gaps}}', true, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Fleet Improvement Plan',       'action_plan', 8,
  'Recommended fleet improvement actions for {{organizationName}}:

1. Prioritise replacement of units exceeding average fleet age by more than 3 years.
2. Implement predictive maintenance programme leveraging telematics data.
3. Target average fleet age below industry P50 benchmark within 24 months.
4. Evaluate lease-vs-own analysis for planned fleet expansion.
5. Standardise preventive maintenance intervals across all transport modes.', true, '{}'::jsonb),

('7793301d-e14f-484e-bd21-15601fb1c952', 'Disclaimer',                   'disclaimer',  9,
  'Fleet data is based on carrier-provided records and telematics exports. Physical inspection is recommended for accurate asset condition assessment. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- FINANCIAL HEALTH REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Financial Health Report","subtitle":"Profitability, Liquidity, Leverage & Operating Efficiency"}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Financial Summary',            'summary',     2,
  '{{organizationName}} financial health assessment for {{transport_modes}} operations.

Financial Score: {{financial_score}}/100
Health Tier: {{health_tier}}
Assessment Period: {{assessmentDate}}', true, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Financial Score',              'score',       3,
  NULL, true, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Key Financial Findings',       'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Ratio Analysis',               'analysis',    5,
  '{{ratio_analysis}}', true, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Risk Indicators',              'risk_heatmap', 6,
  '{{risk_indicators}}', true, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Financial Action Plan',        'action_plan', 8,
  'Priority financial improvement actions for {{organizationName}}:

1. Address any current ratio below 1.2 with immediate cash management review.
2. Target operating ratio below 90% within 12 months.
3. Review fuel surcharge programme to protect gross margin during price spikes.
4. Establish quarterly financial review cadence with senior management.
5. Explore factoring or asset-based lending to optimise working capital.', true, '{}'::jsonb),

('876e5ae6-de42-4b5f-a879-827a13dce5ea', 'Disclaimer',                   'disclaimer',  9,
  'Financial analysis is based on carrier-provided statements and may not reflect audited results. This report is for advisory purposes only. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- WORKFORCE REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Workforce Report","subtitle":"Driver Retention, Compensation Benchmarking & Talent Health"}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Workforce Summary',            'summary',     2,
  '{{organizationName}} workforce health assessment for {{transport_modes}} operations.

Workforce Score: {{workforce_score}}/100
Retention Tier: {{retention_tier}}
Driver Count: {{driver_count}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Workforce Score',              'score',       3,
  NULL, true, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Key Workforce Findings',       'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Turnover Risk Factors',        'risks',       5,
  '{{turnover_risk_factors}}', true, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Compensation Gaps',            'analysis',    6,
  '{{compensation_gaps}}', true, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Workforce Retention Plan',     'action_plan', 8,
  'Priority workforce retention actions for {{organizationName}}:

1. Benchmark driver compensation against regional market rates immediately.
2. Implement structured driver recognition programme within 90 days.
3. Review home-time policy to align with top-quartile retention carriers.
4. Establish driver advisory council to surface operational pain points.
5. Target annualised turnover below 50% within 18 months.', true, '{}'::jsonb),

('6f8da9b3-b2d3-4201-97e9-ea78154212f4', 'Disclaimer',                   'disclaimer',  9,
  'Workforce data is based on carrier-provided HR records. Compensation benchmarks reflect regional averages and may vary. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- TECHNOLOGY REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Technology Report","subtitle":"Digital Maturity, TMS/ELD Stack & Technology Investment Review"}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Technology Summary',           'summary',     2,
  '{{organizationName}} technology assessment for {{transport_modes}} operations.

Technology Score: {{technology_score}}/100
Digital Maturity Level: {{digital_maturity_level}}
TMS Platform: {{tms_platform}}
ELD Status: {{eld_status}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Technology Score',             'score',       3,
  NULL, true, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Technology Findings',          'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Capability Gaps',              'analysis',    5,
  '{{capability_gaps}}', true, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Investment Recommendations',   'recommendations', 6,
  '{{investment_recommendations}}', true, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Technology Roadmap',           'roadmap',     8,
  'Recommended technology evolution roadmap for {{organizationName}}:

Phase 1 (0–6 months): Close critical ELD and TMS compliance gaps.
Phase 2 (6–12 months): Deploy telematics across 100% of fleet; integrate API connectivity with top 3 customers.
Phase 3 (12–24 months): Implement AI-driven route optimisation and predictive maintenance platforms.
Target: Advance from {{digital_maturity_level}} to the next maturity level within 24 months.', true, '{}'::jsonb),

('a6ab3d29-0221-4772-b5d6-deb0547cf016', 'Disclaimer',                   'disclaimer',  9,
  'Technology assessments are based on carrier-provided system inventories and self-reported adoption rates. Vendor capabilities change rapidly. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- CUSTOMER PERFORMANCE REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Customer Performance Report","subtitle":"Satisfaction, Retention, Service Quality & Contract Analysis"}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Customer Summary',             'summary',     2,
  '{{organizationName}} customer performance assessment for {{transport_modes}} operations.

Customer Performance Score: {{customer_performance_score}}/100
Satisfaction Tier: {{satisfaction_tier}}
NPS Score: {{nps_score}}
Retention Rate: {{retention_rate_pct}}%
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Performance Score',            'score',       3,
  NULL, true, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Key Findings',                 'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Concentration Risk',           'risk_heatmap', 5,
  '{{concentration_risk}}

Top 3 customers represent {{top3_revenue_pct}}% of revenue. Industry standard for healthy concentration: <40%.', true, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Service Gaps',                 'analysis',    6,
  '{{service_gaps}}', true, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Benchmark Comparisons',        'comparison',  7,
  '{{benchmark_comparisons}}', false, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Customer Retention Plan',      'action_plan', 8,
  'Priority customer performance improvement actions for {{organizationName}}:

1. Implement quarterly business reviews (QBRs) for top 5 customers.
2. Deploy carrier portal to give customers real-time shipment visibility.
3. Develop service recovery protocol for on-time performance misses.
4. Diversify customer base: target top 3 concentration below 40% within 18 months.
5. Establish NPS measurement cadence — monthly for large accounts, quarterly for mid-market.', true, '{}'::jsonb),

('7125a726-ddbf-4f1e-acd4-8d60cea84ee8', 'Disclaimer',                   'disclaimer',  9,
  'Customer satisfaction data is based on carrier-provided surveys and operational records. Third-party audits are recommended for independent verification. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- STRATEGIC GROWTH REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Strategic Growth Report","subtitle":"Scalability, Capital Readiness & Market Expansion Assessment"}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Growth Summary',               'summary',     2,
  '{{organizationName}} strategic growth readiness assessment for {{transport_modes}} operations.

Growth Readiness Score: {{growth_readiness_score}}/100
Growth Tier: {{growth_tier}}
Revenue CAGR (3-yr): {{revenue_cagr_pct}}%
Capacity Utilisation: {{capacity_utilisation_pct}}%
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Growth Readiness Score',       'score',       3,
  NULL, true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Key Growth Findings',          'findings',    4,
  '{{key_findings}}', true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Growth Enablers',              'opportunities', 5,
  '{{growth_enablers}}', true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Growth Barriers',              'risks',       6,
  '{{growth_barriers}}', true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Strategic Recommendations',    'recommendations', 7,
  '{{strategic_recommendations}}', true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Growth Roadmap',               'roadmap',     8,
  'Strategic growth roadmap for {{organizationName}}:

Target markets: {{target_markets}}
Phase 1 (0–6 months): Optimise existing operations to create capacity headroom.
Phase 2 (6–18 months): Enter primary target markets with focused business development.
Phase 3 (18–36 months): Scale with technology investment and potential M&A activity.
Capital requirement: Assess financing options against {{debt_equity_ratio}} current leverage ratio.', true, '{}'::jsonb),

('2434440a-d52a-4a1c-a115-167fb3fc2825', 'Disclaimer',                   'disclaimer',  9,
  'Growth projections are illustrative and based on current market conditions. Actual results will vary. This report is CONFIDENTIAL and for authorised recipients only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- BENCHMARK TREND REPORT (8 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Benchmark Trend Report","subtitle":"Historical Performance Trend Analysis & Forecast"}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Trend Summary',                'summary',     2,
  '{{organizationName}} benchmark trend analysis covering {{transport_modes}} operations.

Period: {{trend_period}}
Metrics Tracked: {{metrics_tracked}}
Overall Trajectory: {{overall_trajectory}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Performance Trends',           'analysis',    3,
  'Year-over-year benchmark performance trends:

{{trend_data}}

Key inflection points are marked and annotated with contextual events (fuel price spikes, regulatory changes, economic shifts) that may explain performance variance.', true, '{}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Improving Metrics',            'opportunities', 4,
  '{{improving_metrics}}', true, '{}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Declining Metrics',            'findings',    5,
  '{{declining_metrics}}', true, '{}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Trend-Based Forecast',         'analysis',    6,
  'Projected 12-month performance trajectory for key metrics based on current trend lines:

{{forecast_data}}

Note: Forecasts assume continuation of current operational conditions. Significant market disruptions may materially alter projections.', false, '{}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Trend Recommendations',        'recommendations', 7,
  'Actions to sustain positive trends and reverse declining metrics for {{organizationName}}:

1. Maintain improvement initiatives in metrics showing consistent upward trajectories.
2. Conduct root-cause analysis for any metric declining >5% year-over-year.
3. Establish metric owner accountability for each benchmarked KPI.
4. Report benchmark trend progress to executive team quarterly.', false, '{}'::jsonb),

('571626a6-0f2c-4646-aec4-cd2b4af147f3', 'Disclaimer',                   'disclaimer',  8,
  'Historical benchmark data may be revised as source data is updated. Trend forecasts are statistical projections only. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- BENCHMARK SOURCE RELIABILITY REPORT (8 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Benchmark Source Reliability Report","subtitle":"Data Source Quality Scores, Sync Status & Coverage Analysis"}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Source Summary',               'summary',     2,
  'Benchmark source reliability review covering {{source_count}} data sources across {{transport_modes}} metrics.

Overall Source Quality Index: {{overall_quality_index}}/100
Sources with Critical Issues: {{critical_source_count}}
Last Full Sync: {{last_sync_date}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Source Quality Scores',        'comparison',  3,
  '{{source_quality_scores}}

Quality dimensions assessed: completeness, recency, consistency, coverage breadth, and regulatory alignment.', true, '{}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Critical Source Issues',       'findings',    4,
  '{{critical_source_issues}}

Sources with quality scores below 60 are flagged for immediate review and potential exclusion from primary benchmark calculations.', true, '{}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Sync Status Overview',         'analysis',    5,
  'Data source synchronisation status:

{{sync_status_overview}}

Sources not synced within their scheduled window are excluded from real-time benchmark comparisons until refreshed.', true, '{}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Coverage Gaps',                'risks',       6,
  '{{coverage_gaps}}

Coverage gaps reduce the statistical confidence of benchmark comparisons for the affected transport modes and metric categories.', false, '{}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Source Improvement Actions',   'action_plan', 7,
  'Recommended actions to improve benchmark source reliability:

1. Negotiate data freshness SLAs with sources currently delivering >30-day-old records.
2. Identify alternative sources for metric categories with single-source dependency.
3. Implement automated source quality scoring on every sync cycle.
4. Escalate sources with quality score < 50 to data partnership team for renegotiation.', false, '{}'::jsonb),

('0d3c8a18-883b-4092-93de-cd73e8c6ebe6', 'Disclaimer',                   'disclaimer',  8,
  'Source reliability scores are calculated algorithmically and reviewed monthly. Third-party data providers are subject to their own terms and conditions. CONFIDENTIAL.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- API HEALTH REPORT (8 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('5414dd36-cafe-4105-8976-71e523eb8dae', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"API Health Report","subtitle":"Integration Health, Uptime & Performance Metrics"}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'API Health Summary',           'summary',     2,
  'TBHI platform API health report for the period {{report_period}}.

Total Integrations: {{integration_count}}
Active Integrations: {{active_integration_count}}
Overall Uptime: {{overall_uptime_pct}}%
Critical Errors: {{critical_error_count}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'Integration Status Overview',  'analysis',    3,
  'Current status of all API integrations:

{{integration_status_overview}}

Status codes: HEALTHY (uptime >99%), DEGRADED (95–99%), CRITICAL (<95%).', true, '{}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'Error Log Summary',            'findings',    4,
  'Top errors by frequency in the reporting period:

{{error_log_summary}}

All critical errors have been escalated to the engineering on-call team.', true, '{}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'Latency Analysis',             'analysis',    5,
  'API response time analysis:

{{latency_analysis}}

P95 latency target: <2,000ms. Any integration exceeding this threshold is flagged for performance review.', false, '{}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'Authentication Issues',        'risks',       6,
  '{{authentication_issues}}

Expired API keys and certificate renewals are tracked and auto-alerted 30 days before expiry.', false, '{}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'Integration Recommendations',  'recommendations', 7,
  'Actions to improve API integration health:

1. Implement circuit breaker pattern for all non-critical integrations.
2. Establish automated health check monitoring with PagerDuty alerting.
3. Review API key rotation schedule — maximum 90-day key lifetime.
4. Add retry logic with exponential backoff for all integration endpoints.', false, '{}'::jsonb),

('5414dd36-cafe-4105-8976-71e523eb8dae', 'Disclaimer',                   'disclaimer',  8,
  'API health metrics are collected from platform monitoring systems. Uptime calculations exclude scheduled maintenance windows. CONFIDENTIAL — internal use only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- AI USAGE REPORT (9 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"AI Usage Report","subtitle":"Agent Execution, Token Consumption & Cost Analytics"}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'AI Usage Summary',             'summary',     2,
  'TBHI AI agent usage report for the period {{report_period}}.

Total Agent Runs: {{total_runs}}
Total Tokens Consumed: {{total_tokens}}
Estimated Cost: ${{total_cost}}
Unique Agents Active: {{active_agent_count}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Usage by Agent',               'analysis',    3,
  'Breakdown of AI usage by agent type:

{{usage_by_agent}}

Agents are ranked by total token consumption. High-frequency agents are candidates for prompt caching optimisation.', true, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Cost Breakdown',               'analysis',    4,
  'Token cost breakdown by model and provider:

Provider: {{provider_breakdown}}
Model: {{model_breakdown}}

Cost per assessment average: ${{avg_cost_per_assessment}}', true, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Latency Performance',          'analysis',    5,
  'Agent execution latency analysis:

{{latency_breakdown}}

P95 execution time target per agent: <15 seconds. Agents exceeding this target are candidates for prompt optimisation.', false, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Failed Runs',                  'findings',    6,
  'Failed or errored agent executions:

{{failed_runs}}

All failures are logged with error messages and input context for debugging.', true, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Prompt Version Usage',         'analysis',    7,
  'Active prompt versions across all agents:

{{prompt_version_breakdown}}

Agents using deprecated prompt versions are flagged for migration to current versions.', false, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Cost Optimisation Recommendations', 'recommendations', 8,
  'AI cost and performance optimisation actions:

1. Implement prompt caching for all agents with >50 runs/month to reduce token costs.
2. Review and prune system prompt length — target <500 tokens per agent.
3. Migrate any agent on deprecated model versions within 30 days.
4. Establish monthly AI cost budget review with engineering team.
5. Evaluate batch API for non-real-time analysis workloads to achieve up to 50% cost reduction.', false, '{}'::jsonb),

('44d5cac4-fde4-4dee-85d9-1d2bb36ad54f', 'Disclaimer',                   'disclaimer',  9,
  'AI usage data is collected from platform telemetry. Cost estimates are based on published model pricing and may not reflect actual billing. CONFIDENTIAL — internal use only.', true, '{}'::jsonb),

-- ═══════════════════════════════════════════════════════════════════════════
-- WORKFLOW PERFORMANCE REPORT (8 sections)
-- ═══════════════════════════════════════════════════════════════════════════
('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Cover Page',                   'cover',       1,
  NULL, true, '{"report_title":"Workflow Performance Report","subtitle":"Assessment Workflow Execution, Cycle Times & Bottleneck Analysis"}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Workflow Summary',             'summary',     2,
  'TBHI workflow performance report for the period {{report_period}}.

Total Workflow Runs: {{total_runs}}
Completed Successfully: {{completed_runs}}
Average Cycle Time: {{avg_cycle_time_hours}} hours
Bottleneck Step: {{bottleneck_step}}
Assessment Date: {{assessmentDate}}', true, '{}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Workflow Execution Overview',  'analysis',    3,
  'Workflow step completion rates and cycle times:

{{workflow_step_breakdown}}

Each step''s average duration is compared to target SLA times.', true, '{}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Bottlenecks & Delays',        'findings',    4,
  'Steps with the highest cycle time variance and delay frequency:

{{bottlenecks}}

Bottlenecks are defined as steps where actual time exceeds target SLA by >50%.', true, '{}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Failed & Cancelled Runs',     'risks',       5,
  '{{failed_cancelled_runs}}

Root cause categories: data quality issues, API failures, manual intervention required, timeout exceeded.', false, '{}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'SLA Performance',             'analysis',    6,
  'Workflow SLA compliance summary:

{{sla_performance}}

Target: 95% of workflows completed within the defined SLA window. Breaches are escalated to the engagement manager.', true, '{}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Workflow Improvement Actions', 'action_plan', 7,
  'Actions to improve workflow performance:

1. Automate manual approval steps wherever compliance rules permit.
2. Implement parallel agent execution for independent analysis steps.
3. Set up automated SLA alerts when a workflow step exceeds target time by 25%.
4. Review data quality gate rules to reduce preventable workflow failures.
5. Establish weekly workflow performance review cadence.', false, '{}'::jsonb),

('71bffc9b-bebe-47e3-a18c-cad82df0670c', 'Disclaimer',                   'disclaimer',  8,
  'Workflow metrics are collected from platform audit logs. Cycle times exclude scheduled maintenance windows. CONFIDENTIAL — internal use only.', true, '{}'::jsonb)

ON CONFLICT DO NOTHING;
