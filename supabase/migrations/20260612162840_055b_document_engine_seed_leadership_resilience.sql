-- Phase 6: Seed Leadership, Business Resilience + fill category gaps
-- Also backfill benchmark_enabled, scoring_enabled, version_tracking_enabled on existing records

-- ─── Fill gaps in Financial ───────────────────────────────────────────────────
INSERT INTO document_requirements (
  name, description, document_type, document_category, assessment_type,
  transportation_mode, applies_to_all_modes, is_required, is_active,
  sort_order, deadline_days, review_frequency, ai_extraction_enabled,
  benchmark_enabled, scoring_enabled, version_tracking_enabled,
  accepted_formats, max_size_mb, related_metric
) VALUES
(
  'Balance Sheet (Most Recent Year-End)',
  'Complete balance sheet showing assets, liabilities, and equity as of most recent fiscal year-end.',
  'balance_sheet', 'Financial', 'health_check',
  'all', true, true, true,
  11, 7, 'annual', true,
  true, true, true,
  ARRAY['pdf','xlsx'], 25, 'total_assets'
),
(
  'Cash Flow Statement (Trailing 12 Months)',
  'Operating, investing, and financing cash flow statement for the trailing 12-month period.',
  'cash_flow_statement', 'Financial', 'health_check',
  'all', true, true, true,
  12, 7, 'quarterly', true,
  true, true, true,
  ARRAY['pdf','xlsx'], 25, 'operating_cash_flow'
),
(
  'Accounts Payable Aging Report',
  'Current AP aging report showing outstanding payables by vendor and aging bucket.',
  'accounts_payable_aging', 'Financial', 'health_check',
  'all', true, false, true,
  13, 14, 'monthly', true,
  true, true, false,
  ARRAY['pdf','xlsx','csv'], 10, 'days_payable_outstanding'
),
(
  'Budget vs. Forecast (Current Year)',
  'Current year budget and variance analysis comparing actuals to plan.',
  'budget_forecast', 'Financial', 'growth_advisory',
  'all', true, false, true,
  14, 14, 'quarterly', false,
  false, true, true,
  ARRAY['pdf','xlsx'], 25, 'budget_variance_pct'
),

-- ─── Fill gaps in Operations ──────────────────────────────────────────────────
(
  'Dispatch Activity Report (Last 30 Days)',
  'Dispatch log or report showing load assignments, driver scheduling, and completion rates.',
  'dispatch_activity_report', 'Operations', 'health_check',
  'all', true, false, true,
  9, 7, 'monthly', true,
  false, true, false,
  ARRAY['pdf','xlsx','csv'], 10, 'loads_per_driver'
),
(
  'Route Performance Report',
  'Route efficiency analysis showing miles, time, and cost per route segment.',
  'route_performance_report', 'Operations', 'health_check',
  'all', true, false, true,
  10, 14, 'monthly', true,
  true, true, false,
  ARRAY['pdf','xlsx'], 15, 'cost_per_mile'
),
(
  'Equipment Downtime Report',
  'Maintenance downtime log showing vehicle out-of-service events, root cause, and duration.',
  'equipment_downtime_report', 'Operations', 'health_check',
  'all', true, false, true,
  11, 14, 'monthly', false,
  false, true, false,
  ARRAY['pdf','xlsx','csv'], 10, 'fleet_downtime_pct'
),

-- ─── Fill gaps in Fleet ───────────────────────────────────────────────────────
(
  'Fuel Efficiency and Consumption Report',
  'Fleet-wide fuel consumption data by vehicle, route, and driver including MPG benchmarks.',
  'fuel_efficiency_report', 'Fleet', 'health_check',
  'all', true, false, true,
  10, 14, 'quarterly', true,
  true, true, false,
  ARRAY['pdf','xlsx','csv'], 10, 'fleet_avg_mpg'
),

-- ─── Fill gaps in Safety ──────────────────────────────────────────────────────
(
  'Insurance Loss Run Report (3 Years)',
  'Insurance loss runs for all lines of coverage for the past 3 years.',
  'insurance_loss_runs', 'Safety', 'health_check',
  'all', true, true, true,
  10, 10, 'annual', true,
  true, true, true,
  ARRAY['pdf'], 25, 'accident_rate_per_million_miles'
),
(
  'Safety Committee Meeting Records',
  'Minutes and attendance records from safety committee meetings over the past 12 months.',
  'safety_meeting_records', 'Safety', 'health_check',
  'all', true, false, true,
  11, 21, 'annual', false,
  false, true, false,
  ARRAY['pdf','docx'], 10, 'safety_meeting_frequency'
),

-- ─── Fill gaps in Customer ────────────────────────────────────────────────────
(
  'Customer Claim and Dispute Register',
  'Log of customer-filed claims, disputes, and resolution outcomes over the past 24 months.',
  'customer_claims_register', 'Customer', 'health_check',
  'all', true, false, true,
  7, 21, 'quarterly', true,
  false, true, false,
  ARRAY['pdf','xlsx','csv'], 10, 'customer_claim_rate'
),

-- ─── Fill gaps in Compliance ──────────────────────────────────────────────────
(
  'Operating Licenses and Permits Summary',
  'Summary of all active operating licenses, permits, and regulatory registrations.',
  'operating_licenses_summary', 'Compliance', 'health_check',
  'all', true, true, true,
  10, 7, 'annual', false,
  false, true, true,
  ARRAY['pdf'], 20, 'compliance_score'
),

-- ─── Leadership Category ──────────────────────────────────────────────────────
(
  'Executive Team Resumes and Biographies',
  'Professional bios and resumes for all C-suite and VP-level leadership team members.',
  'executive_team_bios', 'Leadership', 'health_check',
  'all', true, true, true,
  1, 14, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 25, NULL
),
(
  'Organizational Chart (Full Company)',
  'Complete org chart showing reporting relationships across all departments and locations.',
  'full_org_chart', 'Leadership', 'health_check',
  'all', true, true, true,
  2, 14, 'annual', false,
  false, false, true,
  ARRAY['pdf','png','xlsx'], 15, NULL
),
(
  'Board of Directors or Advisory Board Documentation',
  'List of board members or advisors with bios, roles, and meeting cadence documentation.',
  'board_advisory_docs', 'Leadership', 'growth_advisory',
  'all', true, false, true,
  3, 21, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 10, NULL
),
(
  'Ownership and Equity Structure',
  'Cap table or equity structure document showing ownership percentages and any dilution events.',
  'ownership_equity_structure', 'Leadership', 'health_check',
  'all', true, true, true,
  4, 10, 'annual', false,
  false, true, true,
  ARRAY['pdf','xlsx'], 10, NULL
),
(
  'Company Culture and Values Documentation',
  'Documented company values, mission statement, and culture initiatives.',
  'culture_values_docs', 'Leadership', 'health_check',
  'all', true, false, true,
  5, 30, 'annual', false,
  false, false, false,
  ARRAY['pdf','docx'], 10, NULL
),
(
  'Employee Engagement or Satisfaction Survey',
  'Most recent employee engagement survey results or satisfaction score analysis.',
  'employee_engagement_survey', 'Leadership', 'growth_advisory',
  'all', true, false, true,
  6, 30, 'annual', true,
  false, true, false,
  ARRAY['pdf','xlsx'], 10, 'employee_satisfaction_score'
),
(
  'Management Incentive Plan Documentation',
  'Management compensation, bonus structure, and incentive plan documentation.',
  'management_incentive_plan', 'Leadership', 'growth_advisory',
  'all', true, false, true,
  7, 21, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 10, NULL
),

-- ─── Business Resilience Category ────────────────────────────────────────────
(
  'Business Continuity Plan (BCP)',
  'Formal business continuity plan covering operations disruption scenarios, recovery procedures, and contact trees.',
  'business_continuity_plan_full', 'Business Resilience', 'health_check',
  'all', true, false, true,
  1, 30, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 25, NULL
),
(
  'Cyber Incident Response Plan',
  'Documented cybersecurity incident response plan including escalation procedures and recovery steps.',
  'cyber_incident_response', 'Business Resilience', 'health_check',
  'all', true, false, true,
  2, 30, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 15, NULL
),
(
  'Risk Register (Enterprise)',
  'Enterprise risk register identifying top operational, financial, regulatory, and strategic risks.',
  'enterprise_risk_register', 'Business Resilience', 'health_check',
  'all', true, false, true,
  3, 21, 'quarterly', true,
  true, true, true,
  ARRAY['pdf','xlsx'], 15, 'risk_maturity_score'
),
(
  'Insurance Coverage Summary (All Lines)',
  'Summary of all insurance policies including auto liability, cargo, workers comp, cyber, and umbrella.',
  'insurance_coverage_summary', 'Business Resilience', 'health_check',
  'all', true, true, true,
  4, 7, 'annual', true,
  true, true, true,
  ARRAY['pdf'], 25, 'insurance_adequacy_score'
),
(
  'Key Man and Succession Documentation',
  'Key person dependency analysis and documented succession plan for critical roles.',
  'key_man_succession_docs', 'Business Resilience', 'growth_advisory',
  'all', true, false, true,
  5, 30, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 10, NULL
),
(
  'Disaster Recovery Plan (IT and Operations)',
  'IT disaster recovery documentation including RTO/RPO targets, backup procedures, and failover processes.',
  'disaster_recovery_plan', 'Business Resilience', 'health_check',
  'all', true, false, true,
  6, 30, 'annual', false,
  false, true, true,
  ARRAY['pdf','docx'], 15, NULL
),
(
  'Fuel Price Hedging or Risk Mitigation Policy',
  'Documentation of fuel surcharge policies, hedging strategy, or other fuel price risk mitigation.',
  'fuel_hedging_policy', 'Business Resilience', 'growth_advisory',
  'all', true, false, true,
  7, 30, 'annual', false,
  false, true, false,
  ARRAY['pdf','docx'], 10, 'fuel_cost_pct_of_revenue'
),
(
  'Revenue Concentration Analysis',
  'Analysis of customer revenue concentration showing top 5 and top 10 customer dependency risk.',
  'revenue_concentration_analysis', 'Business Resilience', 'health_check',
  'all', true, false, true,
  8, 14, 'quarterly', true,
  true, true, false,
  ARRAY['pdf','xlsx'], 10, 'customer_concentration_pct'
),
(
  'Force Majeure and Regulatory Change Log',
  'Log of significant external disruptions (weather, regulatory changes, supply chain) and company response.',
  'force_majeure_log', 'Business Resilience', 'growth_advisory',
  'all', true, false, true,
  9, 30, 'annual', false,
  false, false, true,
  ARRAY['pdf','docx','xlsx'], 10, NULL
)
ON CONFLICT DO NOTHING;

-- ─── Backfill benchmark/scoring/version metadata on existing records ─────────
-- Financial
UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('financial_statement','ytd_income_statement','tax_returns','accounts_receivable_aging','bank_statements');

UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = false
WHERE document_type IN ('fuel_cost_summary','customer_revenue_breakdown','payroll_summary');

-- Safety
UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('fmcsa_sms_report','accident_register');

UPDATE document_requirements SET benchmark_enabled = false, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('driver_qualification_files','drug_testing_program','safety_management_system','safety_training_records');

-- Fleet
UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('fleet_inventory','maintenance_records','dot_inspection_reports');

UPDATE document_requirements SET benchmark_enabled = false, scoring_enabled = true, version_tracking_enabled = false
WHERE document_type IN ('vehicle_registrations','pm_program_docs','telematics_report');

-- Compliance
UPDATE document_requirements SET benchmark_enabled = false, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('dot_audit_report','eld_compliance_docs','general_liability_cert','workers_comp_cert');

-- Operations
UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = false
WHERE document_type IN ('otd_performance_report','trip_volume_summary','capacity_utilization_report');

-- Growth / Strategy
UPDATE document_requirements SET benchmark_enabled = false, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('strategic_plan','business_continuity_plan','succession_plan','risk_register');

UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = false
WHERE document_type IN ('revenue_projection');

-- Workforce
UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = false
WHERE document_type IN ('driver_turnover_report');

UPDATE document_requirements SET benchmark_enabled = false, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('org_chart','hr_policy_manual','driver_training_checklist');

-- Technology
UPDATE document_requirements SET benchmark_enabled = false, scoring_enabled = true, version_tracking_enabled = true
WHERE document_type IN ('cybersecurity_policy','data_backup_procedures');

UPDATE document_requirements SET benchmark_enabled = true, scoring_enabled = true, version_tracking_enabled = false
WHERE document_type IN ('tech_systems_inventory','telematics_system_overview');
