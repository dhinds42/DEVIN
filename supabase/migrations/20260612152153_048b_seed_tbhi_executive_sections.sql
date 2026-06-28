
-- Seed 24 sections for TBHI Executive Report
DO $$
DECLARE
  v_template_id UUID;
BEGIN
  SELECT id INTO v_template_id FROM report_templates WHERE report_type = 'tbhi_executive' AND is_system = true LIMIT 1;
  IF v_template_id IS NULL THEN
    RAISE EXCEPTION 'TBHI Executive Report template not found';
  END IF;

  INSERT INTO report_template_sections (template_id, title, section_type, sort_order, is_required, content, config) VALUES
  (v_template_id, 'Cover Page',                  'cover',          1,  true,
   'TBHI Transportation Health & Benchmarking Intelligence
Executive Report

Organization: {{organizationName}}
Assessment Date: {{assessmentDate}}
Transportation Mode: {{transportationMode}}
Prepared by: Transportation Benchmarking & Health Institute (TBHI)

CONFIDENTIAL — FOR AUTHORIZED RECIPIENTS ONLY',
   '{"render":"cover","show_logo":true,"show_score":true}'),

  (v_template_id, 'Table of Contents',           'toc',            2,  true,
   'This report contains the following sections:
1. Executive Summary
2. TBHI Score Overview
3. Score Methodology
4. Category Scorecard
5. Financial Analysis
6. Operations Analysis
7. Fleet Analysis
8. Safety Analysis
9. Compliance Analysis
10. Workforce Analysis
11. Technology Analysis
12. Customer Performance
13. Growth Readiness
14. Industry Benchmarks
15. Benchmark Comparison
16. Economic Conditions
17. Industry Positioning
18. Key Findings & Risk Flags
19. Strategic Recommendations
20. Priority Action Plan
21. 90-Day Roadmap
22. Supporting Data & Sources
23. Assessment Methodology
24. Disclaimer',
   '{"render":"toc","auto_generate":true}'),

  (v_template_id, 'Executive Summary',           'summary',        3,  true,
   '{{organizationName}} received an overall TBHI Score of {{overallScore}} (Grade: {{grade}}) on {{assessmentDate}}.

This assessment evaluated {{organizationName}} across 8 core performance categories within the {{transportationMode}} sector. The organization demonstrated {{strengthSummary}} in key operational areas while opportunities for improvement were identified in {{improvementAreas}}.

Total findings: {{findingsCount}} | Recommendations issued: {{recommendationsCount}}

This report provides a comprehensive view of organizational health, benchmark positioning, and a prioritized roadmap for performance improvement.',
   '{"render":"summary","highlight_score":true}'),

  (v_template_id, 'TBHI Score Overview',         'score',          4,  true,
   'Overall TBHI Score: {{overallScore}} / 100
Grade: {{grade}}
Percentile Ranking: {{percentileRank}}
Industry Average: {{industryAvgScore}}

Score Components:
- Financial Health:       {{score_financial}} / 100
- Operations Efficiency:  {{score_operations}} / 100
- Fleet Management:       {{score_fleet}} / 100
- Safety Performance:     {{score_safety}} / 100
- Compliance Posture:     {{score_compliance}} / 100
- Workforce Management:   {{score_workforce}} / 100
- Technology Adoption:    {{score_technology}} / 100
- Customer Performance:   {{score_customer}} / 100',
   '{"render":"score_grid","show_gauge":true,"show_comparison":true}'),

  (v_template_id, 'Score Methodology',           'methodology',    5,  false,
   'The TBHI Score is a composite index calculated from 8 weighted performance categories. Each category is scored on a 0–100 scale using a combination of quantitative metrics derived from submitted documents, self-reported data, and third-party benchmark sources.

Scoring Model:
- Financial Health (20% weight): Operating ratio, revenue trends, EBITDA margin, liquidity ratios
- Operations Efficiency (18% weight): On-time performance, load factor, empty miles ratio, throughput
- Fleet Management (15% weight): Utilization rates, maintenance compliance, age profile, uptime
- Safety Performance (17% weight): Incident rates, DOT scores, driver behavior, preventability
- Compliance Posture (12% weight): Regulatory filings, audit outcomes, violation history
- Workforce Management (10% weight): Driver retention, turnover costs, training completion
- Technology Adoption (5% weight): TMS/ELD adoption, telematics, digital process maturity
- Customer Performance (3% weight): OTD rates, damage claims, satisfaction scores

Grades: A (85–100) · B (70–84) · C (55–69) · D (40–54) · F (0–39)',
   '{"render":"methodology","collapsible":true}'),

  (v_template_id, 'Category Scorecard',          'scorecard',      6,  true,
   'Detailed Category Performance

FINANCIAL HEALTH — {{score_financial}}/100 ({{grade_financial}})
Status: {{status_financial}} | Trend: {{trend_financial}}
Key metrics: Operating Ratio {{operating_ratio}} | Revenue Growth {{revenue_growth}} | EBITDA Margin {{ebitda_margin}}

OPERATIONS EFFICIENCY — {{score_operations}}/100 ({{grade_operations}})
Status: {{status_operations}} | Trend: {{trend_operations}}
Key metrics: OTP Rate {{otp_rate}} | Load Factor {{load_factor}} | Empty Miles {{empty_miles_pct}}

FLEET MANAGEMENT — {{score_fleet}}/100 ({{grade_fleet}})
Status: {{status_fleet}} | Trend: {{trend_fleet}}
Key metrics: Utilization {{fleet_utilization}} | Avg Age {{fleet_avg_age}} yrs | Downtime {{fleet_downtime}}

SAFETY PERFORMANCE — {{score_safety}}/100 ({{grade_safety}})
Status: {{status_safety}} | Trend: {{trend_safety}}
Key metrics: Incident Rate {{incident_rate}} | BASIC Scores {{basic_scores}} | Preventable Accidents {{preventable_pct}}

COMPLIANCE POSTURE — {{score_compliance}}/100 ({{grade_compliance}})
Status: {{status_compliance}} | Trend: {{trend_compliance}}
Key metrics: Violations {{violation_count}} | Open CAPs {{open_caps}} | Audit Score {{audit_score}}

WORKFORCE MANAGEMENT — {{score_workforce}}/100 ({{grade_workforce}})
Status: {{status_workforce}} | Trend: {{trend_workforce}}
Key metrics: Driver Turnover {{driver_turnover_pct}} | Retention Rate {{retention_rate}} | Training Completion {{training_completion}}

TECHNOLOGY ADOPTION — {{score_technology}}/100 ({{grade_technology}})
Status: {{status_technology}} | Trend: {{trend_technology}}
Key metrics: ELD Compliance {{eld_compliance}} | TMS Utilization {{tms_utilization}} | Digital Maturity {{digital_maturity_score}}

CUSTOMER PERFORMANCE — {{score_customer}}/100 ({{grade_customer}})
Status: {{status_customer}} | Trend: {{trend_customer}}
Key metrics: OTD Rate {{otd_rate}} | Damage Claims {{damage_claim_rate}} | NPS Score {{nps_score}}',
   '{"render":"scorecard","show_trend_arrows":true,"show_benchmarks":true}'),

  (v_template_id, 'Financial Analysis',          'analysis',       7,  true,
   'Financial Health Analysis — Category Score: {{score_financial}}/100

REVENUE & PROFITABILITY
Revenue (TTM): {{revenue_ttm}}
Year-over-Year Growth: {{revenue_yoy_growth}}
Operating Ratio: {{operating_ratio}} (Industry Benchmark: {{benchmark_operating_ratio}})
EBITDA Margin: {{ebitda_margin}} (Industry Benchmark: {{benchmark_ebitda_margin}})
Net Profit Margin: {{net_profit_margin}}

LIQUIDITY & CAPITAL STRUCTURE
Current Ratio: {{current_ratio}} (Target: ≥ 1.5)
Debt-to-Equity: {{debt_to_equity}}
Days Sales Outstanding: {{dso}} days
Cash Reserves: {{cash_reserves}}

FINDINGS: {{findings_financial}}

RECOMMENDATIONS: {{recommendations_financial}}',
   '{"render":"analysis","category":"financial","chart_type":"bar"}'),

  (v_template_id, 'Operations Analysis',         'analysis',       8,  true,
   'Operations Efficiency Analysis — Category Score: {{score_operations}}/100

THROUGHPUT & UTILIZATION
On-Time Performance: {{otp_rate}} (Industry Benchmark: {{benchmark_otp}})
Load Factor: {{load_factor}} (Industry Benchmark: {{benchmark_load_factor}})
Empty Miles Ratio: {{empty_miles_pct}} (Industry Benchmark: {{benchmark_empty_miles}})
Revenue per Mile: {{revenue_per_mile}}
Cost per Mile: {{cost_per_mile}}

ROUTING & EFFICIENCY
Average Load Time: {{avg_load_time}} hrs
Fuel Efficiency: {{mpg}} MPG (Industry Benchmark: {{benchmark_mpg}})
Driver Utilization: {{driver_utilization}}

FINDINGS: {{findings_operations}}

RECOMMENDATIONS: {{recommendations_operations}}',
   '{"render":"analysis","category":"operations","chart_type":"line"}'),

  (v_template_id, 'Fleet Analysis',              'analysis',       9,  true,
   'Fleet Management Analysis — Category Score: {{score_fleet}}/100

FLEET COMPOSITION
Total Units: {{total_fleet_units}} | Power Units: {{power_units}} | Trailers: {{trailer_units}}
Fleet Age Distribution: 0-3 yrs: {{fleet_age_0_3}} | 3-7 yrs: {{fleet_age_3_7}} | 7+ yrs: {{fleet_age_7plus}}
Average Fleet Age: {{fleet_avg_age}} years (Industry Benchmark: {{benchmark_fleet_age}})

UTILIZATION & MAINTENANCE
Fleet Utilization Rate: {{fleet_utilization}} (Industry Benchmark: {{benchmark_utilization}})
Planned Downtime: {{planned_downtime}} | Unplanned Downtime: {{unplanned_downtime}}
Preventive Maintenance Compliance: {{pm_compliance}}
Cost per Unit per Month: {{cost_per_unit_month}}

FINDINGS: {{findings_fleet}}

RECOMMENDATIONS: {{recommendations_fleet}}',
   '{"render":"analysis","category":"fleet","chart_type":"bar"}'),

  (v_template_id, 'Safety Analysis',             'analysis',       10, true,
   'Safety Performance Analysis — Category Score: {{score_safety}}/100

INCIDENT METRICS
Total Incidents (TTM): {{total_incidents}}
Preventable Accident Rate: {{preventable_accident_rate}} per million miles (Industry Benchmark: {{benchmark_accident_rate}})
DOT Recordable Incidents: {{dot_recordable}} | OSHA Recordable: {{osha_recordable}}
Driver OOS Rate: {{driver_oos_rate}} | Vehicle OOS Rate: {{vehicle_oos_rate}}

FMCSA BASIC SCORES
Unsafe Driving: {{basic_unsafe_driving}} | Hours of Service: {{basic_hours}} | Vehicle Maintenance: {{basic_maintenance}}
Controlled Substances: {{basic_controlled}} | Hazardous Materials: {{basic_hazmat}}
Driver Fitness: {{basic_driver_fitness}} | Crash Indicator: {{basic_crash}}

FINDINGS: {{findings_safety}}

RECOMMENDATIONS: {{recommendations_safety}}',
   '{"render":"analysis","category":"safety","chart_type":"radar"}'),

  (v_template_id, 'Compliance Analysis',         'analysis',       11, true,
   'Compliance Posture Analysis — Category Score: {{score_compliance}}/100

REGULATORY STATUS
Active Violations: {{active_violations}}
Open Corrective Action Plans: {{open_caps}}
Last DOT Audit: {{last_dot_audit_date}} — Result: {{dot_audit_result}}
IFTA Compliance: {{ifta_status}} | IRP Compliance: {{irp_status}}
Hours of Service Violations (90-day): {{hos_violations_90d}}

INSURANCE & BONDING
Liability Coverage: {{liability_coverage}} | Cargo Coverage: {{cargo_coverage}}
Insurance Expiry: {{insurance_expiry}}

STATE COMPLIANCE SUMMARY
Operating States: {{operating_states}}
State-Specific Violations: {{state_violations_summary}}

FINDINGS: {{findings_compliance}}

RECOMMENDATIONS: {{recommendations_compliance}}',
   '{"render":"analysis","category":"compliance","chart_type":"status"}'),

  (v_template_id, 'Workforce Analysis',          'analysis',       12, true,
   'Workforce Management Analysis — Category Score: {{score_workforce}}/100

DRIVER WORKFORCE
Total Drivers: {{total_drivers}} | Company Drivers: {{company_drivers}} | Owner Operators: {{owner_operators}}
Annual Turnover Rate: {{driver_turnover_pct}} (Industry Benchmark: {{benchmark_turnover}})
Average Tenure: {{avg_driver_tenure}} years
Retention Rate (12-month): {{retention_rate}}
Cost to Replace per Driver: {{replacement_cost_per_driver}}

TRAINING & COMPLIANCE
Training Completion Rate: {{training_completion}}
CDL Expiration Alerts: {{cdl_expiry_count}} drivers expiring within 90 days
Medical Certificate Compliance: {{medical_cert_compliance}}

RECRUITING METRICS
Time to Fill: {{time_to_fill}} days | Hire Rate: {{hire_rate}}
Active Openings: {{active_openings}}

FINDINGS: {{findings_workforce}}

RECOMMENDATIONS: {{recommendations_workforce}}',
   '{"render":"analysis","category":"workforce","chart_type":"bar"}'),

  (v_template_id, 'Technology Analysis',         'analysis',       13, true,
   'Technology Adoption Analysis — Category Score: {{score_technology}}/100

REGULATORY TECHNOLOGY
ELD Compliance Rate: {{eld_compliance}} (Mandate: 100%)
ELD Provider: {{eld_provider}} | Model: {{eld_model}}
HOS Exception Usage: {{hos_exception_pct}}

FLEET & OPERATIONS TECHNOLOGY
TMS Platform: {{tms_platform}} | Utilization: {{tms_utilization}}
Telematics Coverage: {{telematics_coverage}} of fleet
GPS/Tracking: {{gps_coverage}} | Dashcam Coverage: {{dashcam_coverage}}

DIGITAL MATURITY SCORE: {{digital_maturity_score}}/100
Driver App Adoption: {{driver_app_adoption}}
Electronic BOL Usage: {{ebol_usage}}
EDI/API Integration: {{edi_integration}}

FINDINGS: {{findings_technology}}

RECOMMENDATIONS: {{recommendations_technology}}',
   '{"render":"analysis","category":"technology","chart_type":"gauge"}'),

  (v_template_id, 'Customer Performance',        'analysis',       14, true,
   'Customer Performance Analysis — Category Score: {{score_customer}}/100

SERVICE QUALITY
On-Time Delivery Rate: {{otd_rate}} (Target: ≥ 98%)
Industry Benchmark OTD: {{benchmark_otd}}
Claims Ratio: {{damage_claim_rate}} per 100 shipments
Claim Resolution Time: {{claim_resolution_days}} days average

CUSTOMER SATISFACTION
Net Promoter Score (NPS): {{nps_score}} (Industry Benchmark: {{benchmark_nps}})
Customer Retention Rate: {{customer_retention_rate}}
SLA Compliance: {{sla_compliance}}
Customer Complaints (90-day): {{complaint_count}}

TOP CUSTOMER ANALYSIS
Revenue Concentration (Top 5 Customers): {{top5_revenue_concentration}}
Longest Customer Tenure: {{longest_customer_tenure}} years

FINDINGS: {{findings_customer}}

RECOMMENDATIONS: {{recommendations_customer}}',
   '{"render":"analysis","category":"customer","chart_type":"bar"}'),

  (v_template_id, 'Growth Readiness',            'analysis',       15, true,
   'Strategic Growth Readiness — Category Score: {{score_growth}}/100

CAPACITY & SCALABILITY
Current Capacity Utilization: {{capacity_utilization}}
Available Capacity: {{available_capacity}}
Expansion Capability (short-term): {{expansion_capability_short}}
Capital Availability for Growth: {{capital_for_growth}}

MARKET POSITIONING
Serviceable Markets: {{serviceable_markets}}
Revenue Diversification Index: {{revenue_diversification}}
Largest Revenue Concentration: {{largest_revenue_concentration}}

GROWTH INDICATORS
Year-over-Year Revenue Growth: {{revenue_yoy_growth}}
Customer Acquisition Rate: {{customer_acquisition_rate}}
New Lane Development (TTM): {{new_lanes_ttm}}

FINDINGS: {{findings_growth}}

RECOMMENDATIONS: {{recommendations_growth}}',
   '{"render":"analysis","category":"growth","chart_type":"bar"}'),

  (v_template_id, 'Industry Benchmarks',         'benchmarks',     16, true,
   'TBHI Industry Benchmark Data — {{transportationMode}} Sector

Benchmark data sourced from TBHI benchmark database, FMCSA safety data, ATA industry surveys, and verified third-party providers. Benchmarks represent the most recent available period: {{benchmark_period}}.

OPERATING PERFORMANCE BENCHMARKS
Metric                          | Organization | P25   | P50   | P75   | P90
--------------------------------|--------------|-------|-------|-------|------
Operating Ratio                 | {{operating_ratio}} | {{b_or_p25}} | {{b_or_p50}} | {{b_or_p75}} | {{b_or_p90}}
EBITDA Margin                   | {{ebitda_margin}} | {{b_em_p25}} | {{b_em_p50}} | {{b_em_p75}} | {{b_em_p90}}
Revenue per Mile                | {{revenue_per_mile}} | {{b_rpm_p25}} | {{b_rpm_p50}} | {{b_rpm_p75}} | {{b_rpm_p90}}
On-Time Performance             | {{otp_rate}}  | {{b_otp_p25}} | {{b_otp_p50}} | {{b_otp_p75}} | {{b_otp_p90}}
Driver Turnover Rate            | {{driver_turnover_pct}} | {{b_dt_p25}} | {{b_dt_p50}} | {{b_dt_p75}} | {{b_dt_p90}}
Preventable Accident Rate/MMM   | {{preventable_accident_rate}} | {{b_par_p25}} | {{b_par_p50}} | {{b_par_p75}} | {{b_par_p90}}',
   '{"render":"benchmark_table","source":"tbhi_db","show_percentiles":true}'),

  (v_template_id, 'Benchmark Comparison',        'comparison',     17, true,
   'Performance vs. Industry Benchmarks

ABOVE BENCHMARK AREAS (Organizational Strengths)
{{above_benchmark_items}}

AT BENCHMARK AREAS (Meets Industry Standard)
{{at_benchmark_items}}

BELOW BENCHMARK AREAS (Priority Improvement Opportunities)
{{below_benchmark_items}}

BENCHMARK POSITIONING SUMMARY
Overall Percentile: {{overall_percentile}}th percentile
Strongest Category vs. Benchmark: {{strongest_vs_benchmark}}
Weakest Category vs. Benchmark: {{weakest_vs_benchmark}}
Number of metrics above P75: {{metrics_above_p75}}
Number of metrics below P25: {{metrics_below_p25}}',
   '{"render":"comparison","chart_type":"waterfall","show_gap_analysis":true}'),

  (v_template_id, 'Economic Conditions',         'context',        18, false,
   'Macroeconomic Context — Assessment Period: {{assessmentDate}}

FUEL & ENERGY
Diesel Price Index: {{diesel_price_index}} | 12-Month Change: {{diesel_12m_change}}
Fuel Cost as % of Revenue: {{fuel_cost_pct}} (Industry Benchmark: {{benchmark_fuel_pct}})
Fuel Hedging in Place: {{fuel_hedging}}

LABOR MARKET CONDITIONS
CDL Driver Shortage Estimate: {{driver_shortage_estimate}}
Average Driver Wage (Regional): {{avg_driver_wage_regional}}
Driver Wage Inflation (12M): {{driver_wage_inflation}}

FREIGHT MARKET CONDITIONS
Freight Demand Index: {{freight_demand_index}}
Spot Rate Trend: {{spot_rate_trend}}
Contract Rate Environment: {{contract_rate_environment}}

REGULATORY PIPELINE
Upcoming Regulatory Changes: {{upcoming_regulatory_changes}}
Estimated Compliance Cost Impact: {{regulatory_cost_impact}}',
   '{"render":"context","data_source":"economic_conditions","collapsible":true}'),

  (v_template_id, 'Industry Positioning',        'positioning',    19, true,
   'Transportation Industry Positioning Analysis

COMPETITIVE POSITION
Industry Segment: {{industry_segment}} | Sub-Segment: {{industry_sub_segment}}
Estimated Market Position: {{market_position_estimate}}
Peer Group Size: {{peer_group_size}} carriers
TBHI Rank within Peer Group: {{peer_group_rank}}

COMPETITIVE ADVANTAGES
{{competitive_advantages}}

COMPETITIVE VULNERABILITIES
{{competitive_vulnerabilities}}

MARKET SHARE & TRAJECTORY
Revenue Rank (Estimated): {{revenue_rank_estimate}}
3-Year Revenue CAGR: {{revenue_cagr_3yr}}
Fleet Growth Rate vs. Industry: {{fleet_growth_vs_industry}}

STRATEGIC DIFFERENTIATION FACTORS
{{strategic_differentiation_factors}}',
   '{"render":"positioning","chart_type":"bubble","peer_comparison":true}'),

  (v_template_id, 'Key Findings & Risk Flags',   'findings',       20, true,
   'Key Findings Summary — {{findingsCount}} Total Findings

CRITICAL FINDINGS (Immediate Action Required)
{{critical_findings}}

HIGH PRIORITY FINDINGS
{{high_findings}}

MEDIUM PRIORITY FINDINGS
{{medium_findings}}

LOW PRIORITY / INFORMATIONAL FINDINGS
{{low_findings}}

RISK HEAT MAP SUMMARY
Financial Risk: {{risk_level_financial}} | Operational Risk: {{risk_level_operations}}
Safety Risk: {{risk_level_safety}} | Compliance Risk: {{risk_level_compliance}}
Workforce Risk: {{risk_level_workforce}} | Technology Risk: {{risk_level_technology}}',
   '{"render":"findings","show_heat_map":true,"severity_colors":true}'),

  (v_template_id, 'Strategic Recommendations',   'recommendations',21, true,
   'Strategic Recommendations — {{recommendationsCount}} Total

TIER 1: CRITICAL — ADDRESS WITHIN 30 DAYS
{{tier1_recommendations}}

TIER 2: HIGH PRIORITY — ADDRESS WITHIN 90 DAYS
{{tier2_recommendations}}

TIER 3: MEDIUM PRIORITY — ADDRESS WITHIN 6 MONTHS
{{tier3_recommendations}}

TIER 4: LONG-TERM INITIATIVES — 6–18 MONTHS
{{tier4_recommendations}}

ESTIMATED IMPACT SUMMARY
Potential Score Improvement if Tier 1 addressed: +{{tier1_score_impact}} points
Potential Score Improvement if All Tiers addressed: +{{all_tiers_score_impact}} points',
   '{"render":"recommendations","show_impact":true,"tier_colors":true}'),

  (v_template_id, 'Priority Action Plan',        'action_plan',    22, true,
   'Priority Action Plan

IMMEDIATE ACTIONS (0–30 Days)
{{immediate_actions}}

SHORT-TERM ACTIONS (31–90 Days)
{{short_term_actions}}

MEDIUM-TERM ACTIONS (91–180 Days)
{{medium_term_actions}}

STRATEGIC INITIATIVES (181+ Days)
{{strategic_actions}}

RESOURCE REQUIREMENTS
Estimated FTE Hours Required: {{estimated_fte_hours}}
Estimated Investment: {{estimated_investment}}
Expected ROI: {{expected_roi}}',
   '{"render":"action_plan","show_timeline":true,"show_owner_fields":true}'),

  (v_template_id, '90-Day Roadmap',              'roadmap',        23, false,
   '90-Day Improvement Roadmap

WEEK 1-2: FOUNDATION
{{roadmap_week_1_2}}

WEEK 3-4: QUICK WINS
{{roadmap_week_3_4}}

MONTH 2: SYSTEMATIC IMPROVEMENTS
{{roadmap_month_2}}

MONTH 3: VALIDATION & MEASUREMENT
{{roadmap_month_3}}

SUCCESS METRICS
{{roadmap_success_metrics}}

NEXT ASSESSMENT TARGET
Recommended Re-Assessment Date: {{next_assessment_date}}
Target TBHI Score: {{target_score}} (Current: {{overallScore}})',
   '{"render":"roadmap","show_gantt":false,"show_milestones":true}'),

  (v_template_id, 'Supporting Data & Sources',   'appendix',       24, false,
   'Data Sources & Methodology Notes

DOCUMENTS REVIEWED
{{documents_reviewed_list}}

BENCHMARK DATA SOURCES
{{benchmark_sources_list}}

THIRD-PARTY DATA SOURCES
- FMCSA Safety Measurement System (SMS)
- Bureau of Labor Statistics (BLS) — Transportation Employment Data
- American Trucking Associations (ATA) — Industry Statistics
- DAT Solutions — Freight Market Data
- TBHI Proprietary Benchmark Database

DATA COLLECTION PERIOD
Primary Data: {{data_collection_start}} through {{data_collection_end}}
Benchmark Period: {{benchmark_period}}

ASSESSMENT TEAM
Lead Analyst: TBHI AI Analysis Engine
Human Review: {{reviewer_name}}
Review Date: {{review_date}}',
   '{"render":"appendix","collapsible":true}'),

  (v_template_id, 'Assessment Methodology',      'methodology',    25, false,
   'TBHI Assessment Methodology

The TBHI Assessment is conducted using a structured multi-source data collection framework. Organizations submit financial statements, safety records, operational data, and compliance documentation through the secure TBHI portal.

DATA COLLECTION
Self-reported data is validated against third-party sources including FMCSA public records, DOT authority filings, and industry databases. AI-powered document extraction agents process submitted documents to derive quantitative metrics.

SCORING ALGORITHM
Each of the 8 performance categories is scored using a weighted combination of quantitative metrics and qualitative indicators. Category weights reflect the relative importance of each domain to overall organizational health as determined by TBHI''s methodology committee.

BENCHMARK COMPARISON
Organization metrics are compared against the TBHI benchmark database, which contains anonymized data from thousands of transportation carriers across all modes and sizes.

LIMITATIONS
This report reflects data available at the time of assessment. Scores may change as new data becomes available. This report is not a regulatory finding or legal determination.',
   '{"render":"methodology","collapsible":true}'),

  (v_template_id, 'Disclaimer',                  'disclaimer',     26, true,
   'DISCLAIMER & CONFIDENTIALITY NOTICE

This report has been prepared by the Transportation Benchmarking & Health Institute (TBHI) for the exclusive use of {{organizationName}} and its authorized representatives. The information contained herein is confidential and proprietary.

This report is based on information provided by {{organizationName}} and publicly available data sources as of {{assessmentDate}}. TBHI makes no warranty, express or implied, regarding the accuracy, completeness, or fitness for a particular purpose of the information contained in this report.

This report does not constitute legal, regulatory, financial, or compliance advice. {{organizationName}} should consult with qualified professionals regarding any specific regulatory, legal, or financial matters.

TBHI scores and rankings are proprietary assessments intended for benchmarking and improvement planning purposes only. They do not constitute endorsements, certifications, or regulatory approvals.

Copyright © {{report_year}} Transportation Benchmarking & Health Institute. All rights reserved.
Unauthorized reproduction or distribution is prohibited.',
   '{"render":"disclaimer","show_signature_block":true}');

END $$;
