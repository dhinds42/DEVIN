
-- Replace TBHI Executive Report sections with the canonical 24 sections
DO $$
DECLARE
  v_template_id UUID;
BEGIN
  SELECT id INTO v_template_id
  FROM report_templates
  WHERE report_type = 'tbhi_executive' AND is_system = true
  LIMIT 1;

  IF v_template_id IS NULL THEN
    RAISE EXCEPTION 'TBHI Executive Report system template not found';
  END IF;

  -- Clear previous seed
  DELETE FROM report_template_sections WHERE template_id = v_template_id;

  -- Insert canonical 24 sections
  INSERT INTO report_template_sections (template_id, title, section_type, sort_order, is_required, content, config)
  VALUES

  -- 1. Cover Page
  (v_template_id, 'Cover Page', 'cover', 1, true,
   'TBHI Transportation Health & Benchmarking Intelligence
Executive Report

Organization: {{organizationName}}
Assessment Date: {{assessmentDate}}
Transportation Mode: {{transportationMode}}
Report Period: {{reportPeriod}}

Prepared by: Transportation Benchmarking & Health Institute (TBHI)
Report ID: {{reportId}}

CONFIDENTIAL — FOR AUTHORIZED RECIPIENTS ONLY
This document contains proprietary benchmarking and strategic analysis.',
   '{"render":"cover","show_logo":true,"show_score":true,"show_grade":true}'),

  -- 2. Executive Summary
  (v_template_id, 'Executive Summary', 'summary', 2, true,
   'Executive Summary

{{organizationName}} was assessed across 8 core performance categories within the {{transportationMode}} sector, yielding an overall TBHI Score of {{overallScore}}/100 (Grade {{grade}}).

KEY HIGHLIGHTS
{{executiveSummaryHighlights}}

CRITICAL CONCERNS
{{criticalConcerns}}

STRATEGIC OPPORTUNITIES
{{strategicOpportunities}}

This assessment encompassed {{documentsReviewed}} documents reviewed, {{questionsAnswered}} assessment questions, and comparison against {{benchmarkPeerCount}} peer-group carriers. Total findings issued: {{findingsCount}}. Priority recommendations: {{recommendationsCount}}.

OVERALL ASSESSMENT: {{overallAssessmentStatement}}',
   '{"render":"summary","highlight_score":true,"show_status_banner":true}'),

  -- 3. Overall TBHI Score
  (v_template_id, 'Overall TBHI Score', 'score', 3, true,
   'Overall TBHI Score

COMPOSITE SCORE: {{overallScore}} / 100
GRADE: {{grade}}
INDUSTRY PERCENTILE: {{percentileRank}}th
PEER GROUP AVERAGE: {{peerGroupAvgScore}}
INDUSTRY AVERAGE: {{industryAvgScore}}

SCORE TREND
Prior Assessment Score: {{priorScore}}
Change: {{scoreChange}} points ({{scoreChangePct}}%)
Trajectory: {{scoreTrend}}

SCORE CONTEXT
{{organizationName}} scores in the {{percentileBand}} percentile of {{transportationMode}} carriers assessed through TBHI. The score reflects performance across financial health, operational efficiency, safety, compliance, fleet management, workforce, technology adoption, and customer service.',
   '{"render":"score_gauge","show_peer_band":true,"show_grade":true,"show_trend":true,"chart_type":"gauge"}'),

  -- 4. Category Scores
  (v_template_id, 'Category Scores', 'scorecard', 4, true,
   'Category Performance Scorecard

CATEGORY              | SCORE | GRADE | TREND | BENCHMARK GAP
----------------------|-------|-------|-------|---------------
Financial Health      | {{score_financial}}/100  | {{grade_financial}}  | {{trend_financial}}  | {{gap_financial}}
Operations Efficiency | {{score_operations}}/100 | {{grade_operations}} | {{trend_operations}} | {{gap_operations}}
Fleet Management      | {{score_fleet}}/100      | {{grade_fleet}}      | {{trend_fleet}}      | {{gap_fleet}}
Safety Performance    | {{score_safety}}/100     | {{grade_safety}}     | {{trend_safety}}     | {{gap_safety}}
Compliance Posture    | {{score_compliance}}/100 | {{grade_compliance}} | {{trend_compliance}} | {{gap_compliance}}
Workforce Management  | {{score_workforce}}/100  | {{grade_workforce}}  | {{trend_workforce}}  | {{gap_workforce}}
Technology Adoption   | {{score_technology}}/100 | {{grade_technology}} | {{trend_technology}} | {{gap_technology}}
Customer Performance  | {{score_customer}}/100   | {{grade_customer}}   | {{trend_customer}}   | {{gap_customer}}

HIGHEST SCORING CATEGORY: {{topCategory}} ({{topCategoryScore}}/100)
LOWEST SCORING CATEGORY: {{bottomCategory}} ({{bottomCategoryScore}}/100)
MOST IMPROVED: {{mostImprovedCategory}}',
   '{"render":"scorecard","show_bar_chart":true,"show_trend_arrows":true,"show_benchmark":true,"chart_type":"radar"}'),

  -- 5. Risk Heat Map
  (v_template_id, 'Risk Heat Map', 'risk_heatmap', 5, true,
   'Risk Heat Map

Risk levels are assessed across 6 dimensions (Probability × Impact):
CRITICAL = Immediate action required | HIGH = Address within 30 days | MEDIUM = Address within 90 days | LOW = Monitor

RISK MATRIX
Category             | Risk Level       | Probability | Impact | Primary Driver
---------------------|------------------|-------------|--------|----------------
Financial            | {{risk_financial}}     | {{prob_financial}}  | {{impact_financial}}  | {{driver_financial}}
Operational          | {{risk_operational}}   | {{prob_operational}}| {{impact_operational}}| {{driver_operational}}
Safety               | {{risk_safety}}        | {{prob_safety}}     | {{impact_safety}}     | {{driver_safety}}
Compliance           | {{risk_compliance}}    | {{prob_compliance}} | {{impact_compliance}} | {{driver_compliance}}
Workforce            | {{risk_workforce}}     | {{prob_workforce}}  | {{impact_workforce}}  | {{driver_workforce}}
Technology           | {{risk_technology}}    | {{prob_technology}} | {{impact_technology}} | {{driver_technology}}

AGGREGATE RISK PROFILE
Highest Risk Area: {{highestRiskArea}}
Risk Trend (vs. prior period): {{overallRiskTrend}}
Critical Risks Requiring Immediate Action: {{criticalRiskCount}}',
   '{"render":"risk_heatmap","color_coded":true,"show_matrix":true}'),

  -- 6. Benchmark Comparison
  (v_template_id, 'Benchmark Comparison', 'comparison', 6, true,
   'Industry Benchmark Comparison

Benchmark Source: TBHI Benchmark Database — {{benchmarkPeriod}}
Peer Group: {{peerGroupDescription}} (n={{benchmarkPeerCount}} carriers)

KEY METRIC COMPARISON
Metric                     | Organization    | P25      | P50 (Median) | P75      | P90
---------------------------|-----------------|----------|--------------|----------|-------
Operating Ratio            | {{operating_ratio}}    | {{b_or_p25}}  | {{b_or_p50}}        | {{b_or_p75}}  | {{b_or_p90}}
EBITDA Margin              | {{ebitda_margin}}      | {{b_em_p25}}  | {{b_em_p50}}        | {{b_em_p75}}  | {{b_em_p90}}
Revenue per Mile           | {{revenue_per_mile}}   | {{b_rpm_p25}} | {{b_rpm_p50}}       | {{b_rpm_p75}} | {{b_rpm_p90}}
On-Time Performance        | {{otp_rate}}           | {{b_otp_p25}} | {{b_otp_p50}}       | {{b_otp_p75}} | {{b_otp_p90}}
Driver Turnover Rate       | {{driver_turnover_pct}}| {{b_dt_p25}}  | {{b_dt_p50}}        | {{b_dt_p75}}  | {{b_dt_p90}}
Preventable Accident Rate  | {{accident_rate}}      | {{b_par_p25}} | {{b_par_p50}}       | {{b_par_p75}} | {{b_par_p90}}
Fleet Utilization          | {{fleet_utilization}}  | {{b_fu_p25}}  | {{b_fu_p50}}        | {{b_fu_p75}}  | {{b_fu_p90}}

BENCHMARK POSITIONING
Metrics Above P75 (Top Quartile): {{metricsAboveP75}}
Metrics Below P25 (Bottom Quartile): {{metricsBelowP25}}
Overall Benchmark Percentile: {{overallBenchmarkPercentile}}th',
   '{"render":"benchmark_table","show_percentile_bands":true,"highlight_org":true,"data_source":"tbhi_db"}'),

  -- 7. Industry Position
  (v_template_id, 'Industry Position', 'positioning', 7, true,
   'Transportation Industry Positioning

COMPETITIVE PROFILE
Industry Segment: {{industrySegment}}
Sub-Segment: {{industrySubSegment}}
Fleet Size Category: {{fleetSizeCategory}}
Geographic Footprint: {{geographicFootprint}}
Revenue Tier: {{revenueTier}}

PEER GROUP RANKING
TBHI Rank within Peer Group: {{peerGroupRank}} of {{benchmarkPeerCount}}
Percentile Position: {{overallPercentile}}th percentile
Market Position Estimate: {{marketPositionEstimate}}

COMPETITIVE STRENGTHS
{{competitiveStrengths}}

COMPETITIVE VULNERABILITIES
{{competitiveVulnerabilities}}

DIFFERENTIATION FACTORS
{{differentiationFactors}}

3-YEAR TRAJECTORY
Revenue CAGR: {{revenueCagr3yr}} | Fleet Growth vs. Industry: {{fleetGrowthVsIndustry}}
Strategic Direction: {{strategicDirection}}',
   '{"render":"positioning","show_quadrant":true,"peer_comparison":true}'),

  -- 8. Financial Findings
  (v_template_id, 'Financial Findings', 'findings', 8, true,
   'Financial Health Findings — Category Score: {{score_financial}}/100

REVENUE & PROFITABILITY
Revenue (TTM): {{revenue_ttm}} | YoY Growth: {{revenue_yoy_growth}}
Operating Ratio: {{operating_ratio}} (Benchmark P50: {{b_or_p50}}) — {{or_vs_benchmark}}
EBITDA Margin: {{ebitda_margin}} (Benchmark P50: {{b_em_p50}}) — {{em_vs_benchmark}}
Net Profit Margin: {{net_profit_margin}}
Cost per Mile: {{cost_per_mile}} | Revenue per Mile: {{revenue_per_mile}}

LIQUIDITY & STABILITY
Current Ratio: {{current_ratio}} | Quick Ratio: {{quick_ratio}}
Debt-to-Equity: {{debt_to_equity}} | DSO: {{dso}} days
Cash Reserves: {{cash_reserves}} | Available Credit: {{available_credit}}

KEY FINDINGS
{{financial_findings_detail}}

RISK FLAGS
{{financial_risk_flags}}',
   '{"render":"findings_detail","category":"financial","show_charts":true,"severity_badges":true}'),

  -- 9. Operations Findings
  (v_template_id, 'Operations Findings', 'findings', 9, true,
   'Operations Efficiency Findings — Category Score: {{score_operations}}/100

THROUGHPUT & UTILIZATION
On-Time Performance: {{otp_rate}} (Benchmark: {{b_otp_p50}})
Load Factor: {{load_factor}} | Empty Miles Ratio: {{empty_miles_pct}}
Revenue per Mile: {{revenue_per_mile}} | Fuel Efficiency: {{mpg}} MPG
Driver Utilization: {{driver_utilization}} | Avg Load Time: {{avg_load_time}} hrs

ROUTING & DISPATCH
Lane Efficiency Score: {{lane_efficiency_score}}
Deadhead Ratio: {{deadhead_ratio}}
Dock-to-Dock Cycle Time: {{dock_to_dock_time}} hrs

KEY FINDINGS
{{operations_findings_detail}}

RISK FLAGS
{{operations_risk_flags}}',
   '{"render":"findings_detail","category":"operations","show_charts":true}'),

  -- 10. Fleet Findings
  (v_template_id, 'Fleet Findings', 'findings', 10, true,
   'Fleet Management Findings — Category Score: {{score_fleet}}/100

FLEET COMPOSITION
Total Units: {{total_fleet_units}} | Power Units: {{power_units}} | Trailers: {{trailer_units}}
Average Fleet Age: {{fleet_avg_age}} years (Benchmark: {{b_fleet_age_p50}})
Age Distribution: 0-3 yrs {{fleet_age_0_3}} | 3-7 yrs {{fleet_age_3_7}} | 7+ yrs {{fleet_age_7plus}}

UTILIZATION & MAINTENANCE
Fleet Utilization Rate: {{fleet_utilization}} (Benchmark: {{b_fu_p50}})
Planned Downtime: {{planned_downtime}} | Unplanned Downtime: {{unplanned_downtime}}
PM Compliance: {{pm_compliance}} | Cost per Unit/Month: {{cost_per_unit_month}}
Average Repair Cost per Incident: {{avg_repair_cost}}

KEY FINDINGS
{{fleet_findings_detail}}

RISK FLAGS
{{fleet_risk_flags}}',
   '{"render":"findings_detail","category":"fleet","show_charts":true}'),

  -- 11. Safety Findings
  (v_template_id, 'Safety Findings', 'findings', 11, true,
   'Safety Performance Findings — Category Score: {{score_safety}}/100

INCIDENT METRICS (TRAILING 12 MONTHS)
Total Incidents: {{total_incidents}} | Preventable: {{preventable_incidents}}
Preventable Accident Rate: {{preventable_accident_rate}}/MMM (Benchmark: {{b_par_p50}}/MMM)
DOT Recordable: {{dot_recordable}} | OSHA Recordable: {{osha_recordable}}
Driver OOS Rate: {{driver_oos_rate}} | Vehicle OOS Rate: {{vehicle_oos_rate}}
Injury Frequency Rate: {{injury_frequency_rate}}

FMCSA BASIC SCORES
Unsafe Driving: {{basic_unsafe_driving}} | HOS Compliance: {{basic_hours}}
Vehicle Maintenance: {{basic_maintenance}} | Driver Fitness: {{basic_driver_fitness}}
Controlled Substances/Alcohol: {{basic_controlled}} | Crash Indicator: {{basic_crash}}

KEY FINDINGS
{{safety_findings_detail}}

RISK FLAGS
{{safety_risk_flags}}',
   '{"render":"findings_detail","category":"safety","show_basic_gauge":true}'),

  -- 12. Compliance Findings
  (v_template_id, 'Compliance Findings', 'findings', 12, true,
   'Compliance Posture Findings — Category Score: {{score_compliance}}/100

REGULATORY STATUS
Active Violations: {{active_violations}} | Violations (12M): {{violations_12m}}
Open Corrective Action Plans: {{open_caps}}
Last DOT Audit: {{last_dot_audit_date}} — Result: {{dot_audit_result}}
HOS Violations (90-day): {{hos_violations_90d}}

OPERATING AUTHORITY & INSURANCE
Authority Status: {{authority_status}} | Insurance Expiry: {{insurance_expiry}}
Liability Coverage: {{liability_coverage}} | Cargo Coverage: {{cargo_coverage}}
IFTA Compliance: {{ifta_status}} | IRP Compliance: {{irp_status}}

STATE COMPLIANCE
Operating States: {{operating_states}}
State Violations Summary: {{state_violations_summary}}

KEY FINDINGS
{{compliance_findings_detail}}

RISK FLAGS
{{compliance_risk_flags}}',
   '{"render":"findings_detail","category":"compliance","show_status_indicators":true}'),

  -- 13. Workforce Findings
  (v_template_id, 'Workforce Findings', 'findings', 13, true,
   'Workforce Management Findings — Category Score: {{score_workforce}}/100

DRIVER WORKFORCE
Total Drivers: {{total_drivers}} | Company: {{company_drivers}} | Owner-Op: {{owner_operators}}
Annual Turnover Rate: {{driver_turnover_pct}} (Benchmark: {{b_dt_p50}})
Average Tenure: {{avg_driver_tenure}} years | Retention (12M): {{retention_rate}}
Replacement Cost per Driver: {{replacement_cost_per_driver}}

TRAINING & CERTIFICATION
Training Completion Rate: {{training_completion}}
CDL Expiring within 90 Days: {{cdl_expiry_count}} drivers
Medical Certificate Compliance: {{medical_cert_compliance}}
Safety Training Hours (per driver/yr): {{safety_training_hours}}

RECRUITING
Time to Fill: {{time_to_fill}} days | Hire Rate: {{hire_rate}}
Active Openings: {{active_openings}} | Applicant Funnel: {{applicant_funnel}}

KEY FINDINGS
{{workforce_findings_detail}}

RISK FLAGS
{{workforce_risk_flags}}',
   '{"render":"findings_detail","category":"workforce","show_charts":true}'),

  -- 14. Technology Findings
  (v_template_id, 'Technology Findings', 'findings', 14, true,
   'Technology Adoption Findings — Category Score: {{score_technology}}/100

REGULATORY TECHNOLOGY
ELD Compliance Rate: {{eld_compliance}} (Mandate: 100%)
ELD Provider: {{eld_provider}} | Model: {{eld_model}}
HOS Exception Usage: {{hos_exception_pct}}

FLEET & OPERATIONAL TECHNOLOGY
TMS Platform: {{tms_platform}} | Utilization: {{tms_utilization}}
Telematics Coverage: {{telematics_coverage}} | GPS/Tracking: {{gps_coverage}}
Dashcam Coverage: {{dashcam_coverage}} | ADAS Features: {{adas_features}}

DIGITAL PROCESS MATURITY
Digital Maturity Score: {{digital_maturity_score}}/100
Driver App Adoption: {{driver_app_adoption}}
Electronic BOL: {{ebol_usage}} | EDI/API Integration: {{edi_integration}}
Predictive Maintenance: {{predictive_maintenance_status}}

KEY FINDINGS
{{technology_findings_detail}}

RISK FLAGS
{{technology_risk_flags}}',
   '{"render":"findings_detail","category":"technology","show_maturity_radar":true}'),

  -- 15. Customer Findings
  (v_template_id, 'Customer Findings', 'findings', 15, true,
   'Customer Performance Findings — Category Score: {{score_customer}}/100

SERVICE DELIVERY
On-Time Delivery Rate: {{otd_rate}} (Benchmark: {{b_otd_p50}})
Damage/Claims Rate: {{damage_claim_rate}} per 100 shipments
Claim Resolution Time: {{claim_resolution_days}} days avg
SLA Compliance: {{sla_compliance}}

CUSTOMER SATISFACTION & RETENTION
Net Promoter Score (NPS): {{nps_score}} (Benchmark: {{b_nps_p50}})
Customer Retention Rate: {{customer_retention_rate}}
Complaints (90-day): {{complaint_count}}
Escalation Rate: {{escalation_rate}}

REVENUE CONCENTRATION
Top 5 Customer Concentration: {{top5_revenue_concentration}}
Longest Tenure Customer: {{longest_customer_tenure}} years
New Customer Acquisition (12M): {{new_customers_12m}}

KEY FINDINGS
{{customer_findings_detail}}

RISK FLAGS
{{customer_risk_flags}}',
   '{"render":"findings_detail","category":"customer","show_charts":true}'),

  -- 16. Growth Readiness
  (v_template_id, 'Growth Readiness', 'analysis', 16, true,
   'Strategic Growth Readiness Assessment

CAPACITY & SCALABILITY
Current Capacity Utilization: {{capacity_utilization}}
Available Capacity (short-term): {{available_capacity}}
Max Scalable Capacity (12M): {{max_scalable_capacity}}
Capital Available for Growth: {{capital_for_growth}}

MARKET & REVENUE POSITIONING
Revenue Diversification Index: {{revenue_diversification}}
Largest Customer Concentration: {{largest_revenue_concentration}}
Serviceable Market Estimate: {{serviceable_market_estimate}}
Addressable Adjacent Markets: {{addressable_adjacent_markets}}

GROWTH INDICATORS
YoY Revenue Growth: {{revenue_yoy_growth}}
YoY Fleet Growth: {{fleet_growth_yoy}}
Customer Acquisition Rate: {{customer_acquisition_rate}}
New Lane Development (12M): {{new_lanes_12m}}

GROWTH READINESS SCORE: {{growth_readiness_score}}/100
GROWTH RATING: {{growth_rating}}

GROWTH INHIBITORS
{{growth_inhibitors}}

RECOMMENDED GROWTH STRATEGY
{{recommended_growth_strategy}}',
   '{"render":"analysis","category":"growth","show_score":true,"show_strategy":true}'),

  -- 17. Profit Leak Analysis
  (v_template_id, 'Profit Leak Analysis', 'analysis', 17, true,
   'Profit Leak Analysis

Estimated Annual Profit Leakage: ${{total_profit_leak_estimate}}

IDENTIFIED PROFIT LEAKS
Source                        | Est. Annual Loss | Recovery Potential | Priority
------------------------------|------------------|-------------------|----------
Empty Miles / Deadhead        | ${{leak_empty_miles}}      | {{recover_empty_miles}}      | {{priority_empty_miles}}
Driver Turnover Cost          | ${{leak_turnover}}         | {{recover_turnover}}         | {{priority_turnover}}
Fuel Inefficiency             | ${{leak_fuel}}             | {{recover_fuel}}             | {{priority_fuel}}
Preventable Accidents         | ${{leak_accidents}}        | {{recover_accidents}}        | {{priority_accidents}}
Idle Time / Low Utilization   | ${{leak_utilization}}      | {{recover_utilization}}      | {{priority_utilization}}
Billing Errors / Revenue Leakage | ${{leak_billing}}       | {{recover_billing}}          | {{priority_billing}}
Compliance Violations/Fines   | ${{leak_compliance}}       | {{recover_compliance}}       | {{priority_compliance}}
Suboptimal Routing            | ${{leak_routing}}          | {{recover_routing}}          | {{priority_routing}}

TOTAL RECOVERABLE VALUE: ${{total_recoverable_annual}}
ROI OF THIS ENGAGEMENT: {{engagement_roi}}

METHODOLOGY: Profit leakage estimates are calculated using TBHI benchmark rates applied to {{organizationName}} operational metrics.',
   '{"render":"profit_leak","show_waterfall":true,"show_totals":true}'),

  -- 18. Top 10 Risks
  (v_template_id, 'Top 10 Risks', 'risks', 18, true,
   'Top 10 Enterprise Risks

Risk ranking based on composite Probability × Impact × Time-Sensitivity scoring.

RANK 1 — {{risk_1_title}} [{{risk_1_level}}]
Category: {{risk_1_category}} | Probability: {{risk_1_probability}} | Impact: {{risk_1_impact}}
Description: {{risk_1_description}}
Mitigation: {{risk_1_mitigation}}

RANK 2 — {{risk_2_title}} [{{risk_2_level}}]
Category: {{risk_2_category}} | Description: {{risk_2_description}}
Mitigation: {{risk_2_mitigation}}

RANK 3 — {{risk_3_title}} [{{risk_3_level}}]
Category: {{risk_3_category}} | Description: {{risk_3_description}}
Mitigation: {{risk_3_mitigation}}

RANK 4 — {{risk_4_title}} [{{risk_4_level}}]
Category: {{risk_4_category}} | Description: {{risk_4_description}}
Mitigation: {{risk_4_mitigation}}

RANK 5 — {{risk_5_title}} [{{risk_5_level}}]
Category: {{risk_5_category}} | Description: {{risk_5_description}}
Mitigation: {{risk_5_mitigation}}

RANKS 6-10
{{risks_6_to_10}}

RISK REGISTER SUMMARY
Critical Risks: {{critical_risk_count}} | High: {{high_risk_count}} | Medium: {{medium_risk_count}} | Low: {{low_risk_count}}',
   '{"render":"risk_list","numbered":true,"severity_colors":true,"show_mitigation":true}'),

  -- 19. Top 10 Opportunities
  (v_template_id, 'Top 10 Opportunities', 'opportunities', 19, true,
   'Top 10 Strategic Opportunities

Opportunities ranked by estimated annual value and implementation feasibility.

OPPORTUNITY 1 — {{opp_1_title}} [${{opp_1_value}}/yr]
Category: {{opp_1_category}} | Timeframe: {{opp_1_timeframe}} | Effort: {{opp_1_effort}}
Description: {{opp_1_description}}
Action Required: {{opp_1_action}}

OPPORTUNITY 2 — {{opp_2_title}} [${{opp_2_value}}/yr]
Category: {{opp_2_category}} | Description: {{opp_2_description}}
Action Required: {{opp_2_action}}

OPPORTUNITY 3 — {{opp_3_title}} [${{opp_3_value}}/yr]
Category: {{opp_3_category}} | Description: {{opp_3_description}}
Action Required: {{opp_3_action}}

OPPORTUNITY 4 — {{opp_4_title}} [${{opp_4_value}}/yr]
Category: {{opp_4_category}} | Description: {{opp_4_description}}
Action Required: {{opp_4_action}}

OPPORTUNITY 5 — {{opp_5_title}} [${{opp_5_value}}/yr]
Category: {{opp_5_category}} | Description: {{opp_5_description}}
Action Required: {{opp_5_action}}

OPPORTUNITIES 6-10
{{opportunities_6_to_10}}

TOTAL OPPORTUNITY VALUE: ${{total_opportunity_value}}/yr
TOTAL ADDRESSABLE IMPROVEMENT: ${{total_addressable_improvement}}/yr',
   '{"render":"opportunity_list","numbered":true,"show_value":true,"show_effort":true}'),

  -- 20. 30-Day Action Plan
  (v_template_id, '30-Day Action Plan', 'action_plan', 20, true,
   '30-Day Immediate Action Plan

These actions are prioritized based on urgency, risk reduction impact, and implementation ease. Completion of all Tier-1 items is expected to improve the TBHI Score by an estimated {{tier1_score_improvement}} points.

WEEK 1 (Days 1-7): CRISIS CONTAINMENT & QUICK WINS
{{action_week_1}}

WEEK 2 (Days 8-14): PROCESS STABILIZATION
{{action_week_2}}

WEEK 3 (Days 15-21): MONITORING & MEASUREMENT SETUP
{{action_week_3}}

WEEK 4 (Days 22-30): VALIDATION & REPORTING
{{action_week_4}}

30-DAY MILESTONES
{{milestones_30_day}}

ACCOUNTABILITY
Recommended Owner: {{action_plan_owner}}
Check-In Cadence: {{checkin_cadence}}
Success Metrics: {{success_metrics_30}}

ESTIMATED RESOURCE REQUIREMENT
FTE Hours: {{fte_hours_30}} | Investment: ${{investment_30}} | Expected ROI: {{roi_30}}',
   '{"render":"action_plan","timeline_days":30,"show_owner_fields":true,"show_milestones":true}'),

  -- 21. 90-Day Improvement Plan
  (v_template_id, '90-Day Improvement Plan', 'action_plan', 21, true,
   '90-Day Systematic Improvement Plan

Building on the 30-Day Action Plan, this phase targets root-cause resolution and measurable KPI improvement. Expected TBHI Score improvement: +{{improvement_90_score}} points.

MONTH 1 (Days 1-30): FOUNDATION — See 30-Day Action Plan

MONTH 2 (Days 31-60): SYSTEMATIC IMPROVEMENTS
{{action_month_2}}

Key Focus Areas: {{focus_areas_month_2}}
Target Metrics: {{target_metrics_month_2}}
Milestones: {{milestones_month_2}}

MONTH 3 (Days 61-90): VALIDATION & OPTIMIZATION
{{action_month_3}}

Key Focus Areas: {{focus_areas_month_3}}
Target Metrics: {{target_metrics_month_3}}
Milestones: {{milestones_month_3}}

90-DAY SUCCESS CRITERIA
{{success_criteria_90}}

EXPECTED OUTCOMES AT 90 DAYS
Projected TBHI Score: {{projected_score_90}}
Estimated Annual Cost Savings: ${{savings_90}}
Risk Reduction: {{risk_reduction_90}}',
   '{"render":"action_plan","timeline_days":90,"show_phases":true,"show_projections":true}'),

  -- 22. 12-Month Roadmap
  (v_template_id, '12-Month Roadmap', 'roadmap', 22, true,
   '12-Month Strategic Improvement Roadmap

This roadmap provides a phased transformation plan to achieve sustained TBHI score improvement and operational excellence.

TARGET TBHI SCORE AT 12 MONTHS: {{target_score_12m}} (Current: {{overallScore}})
ESTIMATED IMPROVEMENT: +{{improvement_12m}} points

PHASE 1 (Q1 — Months 1-3): STABILIZE & FIX
Theme: Address critical risks, quick wins, establish measurement baseline
Priority Initiatives: {{roadmap_q1_initiatives}}
Key Milestones: {{roadmap_q1_milestones}}
Target Score: {{roadmap_q1_target_score}}

PHASE 2 (Q2 — Months 4-6): OPTIMIZE & STREAMLINE
Theme: Process optimization, technology deployment, KPI improvement
Priority Initiatives: {{roadmap_q2_initiatives}}
Key Milestones: {{roadmap_q2_milestones}}
Target Score: {{roadmap_q2_target_score}}

PHASE 3 (Q3 — Months 7-9): SCALE & GROW
Theme: Growth enablement, competitive differentiation, market expansion
Priority Initiatives: {{roadmap_q3_initiatives}}
Key Milestones: {{roadmap_q3_milestones}}
Target Score: {{roadmap_q3_target_score}}

PHASE 4 (Q4 — Months 10-12): SUSTAIN & ADVANCE
Theme: Sustain gains, prepare next-cycle strategy, benchmark leadership
Priority Initiatives: {{roadmap_q4_initiatives}}
Key Milestones: {{roadmap_q4_milestones}}
Target Score: {{roadmap_q4_target_score}}

TOTAL INVESTMENT ESTIMATE: ${{total_investment_12m}}
PROJECTED ANNUAL VALUE CREATION: ${{projected_value_12m}}',
   '{"render":"roadmap","phases":4,"show_score_trajectory":true,"show_milestones":true}'),

  -- 23. Recommended Next Engagement
  (v_template_id, 'Recommended Next Engagement', 'recommendations', 23, true,
   'Recommended Next Engagement & Services

Based on this assessment, TBHI recommends the following engagement strategy for {{organizationName}}:

IMMEDIATE RECOMMENDATION: {{next_engagement_primary}}
Rationale: {{next_engagement_rationale}}
Estimated Value: ${{next_engagement_value}}

RECOMMENDED ENGAGEMENT PACKAGE: {{recommended_package}}
Package Includes: {{package_includes}}
Estimated Duration: {{engagement_duration}}
Investment: ${{package_investment}}

PRIORITY SERVICE AREAS
1. {{service_priority_1}}
2. {{service_priority_2}}
3. {{service_priority_3}}
4. {{service_priority_4}}
5. {{service_priority_5}}

REASSESSMENT SCHEDULE
Recommended Reassessment Date: {{next_assessment_date}}
Assessment Frequency Recommendation: {{assessment_frequency}}
Target TBHI Score for Next Assessment: {{next_target_score}}

TBHI CONSULTANT RECOMMENDATION
{{consultant_recommendation}}

To schedule your next engagement, contact your TBHI account representative or visit the client portal.',
   '{"render":"engagement","show_cta":true,"show_packages":true}'),

  -- 24. Disclaimer
  (v_template_id, 'Disclaimer', 'disclaimer', 24, true,
   'DISCLAIMER & CONFIDENTIALITY NOTICE

CONFIDENTIALITY
This report has been prepared by the Transportation Benchmarking & Health Institute (TBHI) for the exclusive use of {{organizationName}} and its authorized representatives. This document is confidential and proprietary. Any reproduction, distribution, or disclosure to third parties without prior written consent of TBHI is strictly prohibited.

SCOPE & LIMITATIONS
This report is based on: (a) information and documentation provided by {{organizationName}}, (b) publicly available regulatory and safety data, and (c) the TBHI proprietary benchmark database as of {{assessmentDate}}. TBHI has not independently audited, verified, or guaranteed the completeness or accuracy of information provided by {{organizationName}}.

NO LEGAL OR REGULATORY ADVICE
This report does not constitute legal, regulatory, financial, investment, or compliance advice. {{organizationName}} should consult qualified legal, financial, and regulatory professionals regarding any specific matters arising from this report. TBHI scores and assessments do not constitute regulatory findings, certifications, endorsements, or approvals of any kind.

FORWARD-LOOKING STATEMENTS
Projections, estimates, and recommendations contained herein are based on conditions and data available at the time of assessment. Actual results may differ materially from projections. TBHI makes no warranty regarding future performance.

LIABILITY LIMITATION
To the maximum extent permitted by law, TBHI and its affiliates, officers, employees, and agents shall not be liable for any direct, indirect, incidental, or consequential damages arising from the use of or reliance on this report.

INTELLECTUAL PROPERTY
The TBHI scoring methodology, benchmark database, and analytical frameworks are proprietary intellectual property of the Transportation Benchmarking & Health Institute. Unauthorized use is prohibited.

Copyright © {{reportYear}} Transportation Benchmarking & Health Institute. All rights reserved.

Report Version: {{reportVersion}} | Generated: {{assessmentDate}} | Report ID: {{reportId}}',
   '{"render":"disclaimer","show_signature_block":true,"collapsible":false}');

END $$;
