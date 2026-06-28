-- Phase 8: Seed risk_rules table
-- Covers all 12 TBHI categories with critical/high/medium/low risk levels
-- Actions: block (stop scoring), alert (notify immediately), flag (highlight), notify (queue notification)

-- ── FINANCIAL HEALTH ─────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Operating Ratio Critical',
  'Operating ratio above 100% means the company is losing money on operations',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "operating_ratio", "operator": ">", "value": 100}]}',
  'critical',
  'block',
  true
),
(
  'Operating Ratio High Risk',
  'Operating ratio above 95% signals serious financial stress',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "operating_ratio", "operator": ">", "value": 95}]}',
  'high',
  'alert',
  true
),
(
  'Net Profit Margin Negative',
  'Negative net profit margin indicates the company is operating at a loss',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "net_profit_margin", "operator": "<", "value": 0}]}',
  'critical',
  'block',
  true
),
(
  'Net Profit Margin Low',
  'Net profit margin below 2% indicates very thin profitability',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "net_profit_margin", "operator": "<", "value": 2}]}',
  'high',
  'alert',
  true
),
(
  'Current Ratio Critical',
  'Current ratio below 1.0 means liabilities exceed short-term assets',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "current_ratio", "operator": "<", "value": 1.0}]}',
  'critical',
  'alert',
  true
),
(
  'Current Ratio Low',
  'Current ratio below 1.2 indicates limited liquidity buffer',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "current_ratio", "operator": "<", "value": 1.2}]}',
  'high',
  'flag',
  true
),
(
  'Debt to Equity Critical',
  'Debt-to-equity above 4.0 indicates dangerously high leverage',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "debt_to_equity", "operator": ">", "value": 4.0}]}',
  'critical',
  'alert',
  true
),
(
  'Debt to Equity High',
  'Debt-to-equity above 2.5 indicates elevated financial leverage',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "debt_to_equity", "operator": ">", "value": 2.5}]}',
  'high',
  'flag',
  true
),
(
  'DSO Elevated',
  'Days sales outstanding above 60 days signals collection problems',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "days_sales_outstanding", "operator": ">", "value": 60}]}',
  'medium',
  'flag',
  true
),
(
  'EBITDA Margin Low',
  'EBITDA margin below 5% leaves minimal coverage for debt and capital',
  'threshold',
  'financial_health',
  true,
  '{"conditions": [{"field": "ebitda_margin", "operator": "<", "value": 5}]}',
  'high',
  'flag',
  true
);

-- ── SAFETY ────────────────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Accident Rate Critical',
  'Accident rate above 6 per million miles is critically dangerous and regulatorily exposed',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "accident_rate_mm", "operator": ">", "value": 6}]}',
  'critical',
  'block',
  true
),
(
  'Accident Rate High',
  'Accident rate above 3 per million miles exceeds industry average',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "accident_rate_mm", "operator": ">", "value": 3}]}',
  'high',
  'alert',
  true
),
(
  'Driver OOS Rate Critical',
  'Driver out-of-service rate above 15% triggers regulatory scrutiny',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "driver_oos_rate_calc", "operator": ">", "value": 15}]}',
  'critical',
  'alert',
  true
),
(
  'Driver OOS Rate High',
  'Driver out-of-service rate above 8% indicates systemic driver qualification issues',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "driver_oos_rate_calc", "operator": ">", "value": 8}]}',
  'high',
  'flag',
  true
),
(
  'Vehicle OOS Rate Critical',
  'Vehicle out-of-service rate above 20% signals major maintenance failures',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "vehicle_oos_rate_calc", "operator": ">", "value": 20}]}',
  'critical',
  'alert',
  true
),
(
  'Vehicle OOS Rate High',
  'Vehicle out-of-service rate above 10% indicates maintenance program deficiencies',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "vehicle_oos_rate_calc", "operator": ">", "value": 10}]}',
  'high',
  'flag',
  true
),
(
  'FMCSA SMS Score Critical',
  'FMCSA SMS percentile above 75 in any BASIC triggers intervention risk',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "fmcsa_sms_pct", "operator": ">", "value": 75}]}',
  'critical',
  'alert',
  true
),
(
  'FMCSA SMS Score Elevated',
  'FMCSA SMS percentile above 60 warrants proactive safety review',
  'threshold',
  'safety',
  true,
  '{"conditions": [{"field": "fmcsa_sms_pct", "operator": ">", "value": 60}]}',
  'medium',
  'flag',
  true
);

-- ── COMPLIANCE ────────────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Compliance Completion Critical',
  'Compliance completion rate below 70% indicates systemic non-compliance',
  'threshold',
  'compliance',
  true,
  '{"conditions": [{"field": "compliance_completion_calc", "operator": "<", "value": 70}]}',
  'critical',
  'block',
  true
),
(
  'Compliance Completion Low',
  'Compliance completion rate below 85% requires corrective action',
  'threshold',
  'compliance',
  true,
  '{"conditions": [{"field": "compliance_completion_calc", "operator": "<", "value": 85}]}',
  'high',
  'alert',
  true
),
(
  'HOS Violation Rate Critical',
  'HOS violation rate above 10% triggers DOT audit risk',
  'threshold',
  'compliance',
  true,
  '{"conditions": [{"field": "hos_violation_rate_calc", "operator": ">", "value": 10}]}',
  'critical',
  'alert',
  true
),
(
  'HOS Violation Rate High',
  'HOS violation rate above 5% indicates hours-of-service management issues',
  'threshold',
  'compliance',
  true,
  '{"conditions": [{"field": "hos_violation_rate_calc", "operator": ">", "value": 5}]}',
  'high',
  'flag',
  true
),
(
  'IFTA Compliance Failure',
  'IFTA compliance rate below 90% creates tax liability exposure',
  'threshold',
  'compliance',
  true,
  '{"conditions": [{"field": "ifta_compliance_calc", "operator": "<", "value": 90}]}',
  'high',
  'alert',
  true
),
(
  'IFTA Compliance Warning',
  'IFTA compliance rate below 95% warrants audit preparation',
  'threshold',
  'compliance',
  true,
  '{"conditions": [{"field": "ifta_compliance_calc", "operator": "<", "value": 95}]}',
  'medium',
  'flag',
  true
);

-- ── FLEET MANAGEMENT ──────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Fleet Downtime Critical',
  'Fleet downtime above 15% severely limits revenue-generating capacity',
  'threshold',
  'fleet_management',
  true,
  '{"conditions": [{"field": "fleet_downtime_pct_calc", "operator": ">", "value": 15}]}',
  'critical',
  'alert',
  true
),
(
  'Fleet Downtime High',
  'Fleet downtime above 8% indicates maintenance backlog',
  'threshold',
  'fleet_management',
  true,
  '{"conditions": [{"field": "fleet_downtime_pct_calc", "operator": ">", "value": 8}]}',
  'high',
  'flag',
  true
),
(
  'PM Compliance Rate Low',
  'Preventive maintenance compliance below 80% creates breakdown and safety risk',
  'threshold',
  'fleet_management',
  true,
  '{"conditions": [{"field": "pm_compliance_rate_calc", "operator": "<", "value": 80}]}',
  'high',
  'alert',
  true
),
(
  'Fleet Average Age High',
  'Average fleet age above 8 years increases maintenance costs and breakdown risk',
  'threshold',
  'fleet_management',
  true,
  '{"conditions": [{"field": "fleet_avg_age", "operator": ">", "value": 8}]}',
  'medium',
  'flag',
  true
),
(
  'Maintenance CPM Elevated',
  'Maintenance cost per mile above $0.25 indicates aging or poorly maintained fleet',
  'threshold',
  'fleet_management',
  true,
  '{"conditions": [{"field": "maintenance_cpm", "operator": ">", "value": 0.25}]}',
  'medium',
  'flag',
  true
);

-- ── WORKFORCE ─────────────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Driver Turnover Critical',
  'Annual driver turnover above 100% indicates severe retention crisis',
  'threshold',
  'workforce',
  true,
  '{"conditions": [{"field": "driver_turnover_calc", "operator": ">", "value": 100}]}',
  'critical',
  'alert',
  true
),
(
  'Driver Turnover High',
  'Annual driver turnover above 60% exceeds industry average and creates capacity risk',
  'threshold',
  'workforce',
  true,
  '{"conditions": [{"field": "driver_turnover_calc", "operator": ">", "value": 60}]}',
  'high',
  'flag',
  true
),
(
  'Seat Fill Rate Critical',
  'Seat fill rate below 75% means significant unused capacity and revenue loss',
  'threshold',
  'workforce',
  true,
  '{"conditions": [{"field": "seat_fill_rate_calc", "operator": "<", "value": 75}]}',
  'critical',
  'alert',
  true
),
(
  'Seat Fill Rate Low',
  'Seat fill rate below 85% indicates driver shortage or dispatch inefficiency',
  'threshold',
  'workforce',
  true,
  '{"conditions": [{"field": "seat_fill_rate_calc", "operator": "<", "value": 85}]}',
  'high',
  'flag',
  true
),
(
  'Training Completion Low',
  'Driver training completion below 75% creates safety and compliance liability',
  'threshold',
  'workforce',
  true,
  '{"conditions": [{"field": "training_completion_calc", "operator": "<", "value": 75}]}',
  'high',
  'alert',
  true
);

-- ── OPERATIONS ────────────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'OTD Rate Critical',
  'On-time delivery rate below 85% jeopardizes customer contracts',
  'threshold',
  'operations',
  true,
  '{"conditions": [{"field": "otd_rate", "operator": "<", "value": 85}]}',
  'critical',
  'alert',
  true
),
(
  'OTD Rate Low',
  'On-time delivery rate below 92% warrants operational review',
  'threshold',
  'operations',
  true,
  '{"conditions": [{"field": "otd_rate", "operator": "<", "value": 92}]}',
  'high',
  'flag',
  true
),
(
  'Load Factor Low',
  'Load factor below 75% indicates poor freight density or route optimization',
  'threshold',
  'operations',
  true,
  '{"conditions": [{"field": "load_factor_pct", "operator": "<", "value": 75}]}',
  'medium',
  'flag',
  true
),
(
  'Empty Mile Percentage High',
  'Empty miles above 35% represents significant revenue and fuel loss',
  'threshold',
  'operations',
  true,
  '{"conditions": [{"field": "empty_mile_pct", "operator": ">", "value": 35}]}',
  'high',
  'flag',
  true
);

-- ── TECHNOLOGY ────────────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'ELD Compliance Critical',
  'ELD compliance rate below 90% is an immediate regulatory violation risk',
  'threshold',
  'technology',
  true,
  '{"conditions": [{"field": "eld_compliance_rate", "operator": "<", "value": 90}]}',
  'critical',
  'block',
  true
),
(
  'ELD Compliance Low',
  'ELD compliance rate below 95% requires immediate attention',
  'threshold',
  'technology',
  true,
  '{"conditions": [{"field": "eld_compliance_rate", "operator": "<", "value": 95}]}',
  'high',
  'alert',
  true
),
(
  'Tech Adoption Index Low',
  'Tech adoption index below 40 indicates significant technology gaps',
  'threshold',
  'technology',
  true,
  '{"conditions": [{"field": "tech_adoption_index", "operator": "<", "value": 40}]}',
  'medium',
  'notify',
  true
);

-- ── CUSTOMER PERFORMANCE ──────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Customer Retention Critical',
  'Customer retention rate below 70% signals severe relationship failures',
  'threshold',
  'customer_performance',
  true,
  '{"conditions": [{"field": "customer_retention_rate", "operator": "<", "value": 70}]}',
  'critical',
  'alert',
  true
),
(
  'Customer Retention Low',
  'Customer retention rate below 85% indicates service quality issues',
  'threshold',
  'customer_performance',
  true,
  '{"conditions": [{"field": "customer_retention_rate", "operator": "<", "value": 85}]}',
  'high',
  'flag',
  true
),
(
  'Customer Concentration Risk High',
  'Top customer representing more than 40% of revenue creates dangerous dependency',
  'threshold',
  'customer_performance',
  true,
  '{"conditions": [{"field": "customer_concentration_risk", "operator": ">", "value": 40}]}',
  'high',
  'alert',
  true
),
(
  'Customer Concentration Risk Medium',
  'Top customer representing more than 25% of revenue warrants diversification strategy',
  'threshold',
  'customer_performance',
  true,
  '{"conditions": [{"field": "customer_concentration_risk", "operator": ">", "value": 25}]}',
  'medium',
  'flag',
  true
);

-- ── GROWTH READINESS ──────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Revenue Decline Critical',
  'Revenue declining more than 10% YoY signals fundamental business contraction',
  'threshold',
  'growth_readiness',
  true,
  '{"conditions": [{"field": "revenue_growth_rate_calc", "operator": "<", "value": -10}]}',
  'critical',
  'alert',
  true
),
(
  'Revenue Stagnant',
  'Revenue growth below 0% indicates business decline',
  'threshold',
  'growth_readiness',
  true,
  '{"conditions": [{"field": "revenue_growth_rate_calc", "operator": "<", "value": 0}]}',
  'high',
  'flag',
  true
),
(
  'Capacity Expansion Score Low',
  'Low capacity expansion score indicates limited ability to scale operations',
  'threshold',
  'growth_readiness',
  true,
  '{"conditions": [{"field": "capacity_expansion_score", "operator": "<", "value": 40}]}',
  'medium',
  'notify',
  true
);

-- ── PROFITABILITY INTELLIGENCE ────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Rate Pressure Index High',
  'Rate pressure index above 80 indicates severe margin compression from market rates',
  'threshold',
  'profitability_intelligence',
  true,
  '{"conditions": [{"field": "rate_pressure_index_calc", "operator": ">", "value": 80}]}',
  'high',
  'alert',
  true
),
(
  'Fuel Pressure Index Critical',
  'Fuel pressure index above 85 means fuel costs are consuming most of revenue',
  'threshold',
  'profitability_intelligence',
  true,
  '{"conditions": [{"field": "fuel_pressure_index_calc", "operator": ">", "value": 85}]}',
  'critical',
  'alert',
  true
),
(
  'Freight Velocity Low',
  'Low freight velocity index indicates poor asset utilization and revenue yield',
  'threshold',
  'profitability_intelligence',
  true,
  '{"conditions": [{"field": "freight_velocity_index_calc", "operator": "<", "value": 40}]}',
  'medium',
  'flag',
  true
);

-- ── LEADERSHIP ────────────────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'Leadership Depth Low',
  'Leadership depth score below 40 indicates key-person dependency risk',
  'threshold',
  'leadership',
  true,
  '{"conditions": [{"field": "leadership_depth_calc", "operator": "<", "value": 40}]}',
  'high',
  'flag',
  true
),
(
  'Management Experience Low',
  'Management experience index below 30 indicates insufficient industry expertise in leadership',
  'threshold',
  'leadership',
  true,
  '{"conditions": [{"field": "mgmt_experience_index", "operator": "<", "value": 30}]}',
  'medium',
  'notify',
  true
);

-- ── BUSINESS RESILIENCE ───────────────────────────────────────────────────────

INSERT INTO risk_rules (name, description, rule_type, category, applies_to_all_modes, conditions, risk_level, action, is_active)
VALUES
(
  'BCP Readiness Critical',
  'Business continuity plan readiness below 30 means no effective disaster recovery',
  'threshold',
  'business_resilience',
  true,
  '{"conditions": [{"field": "bcp_readiness_calc", "operator": "<", "value": 30}]}',
  'critical',
  'alert',
  true
),
(
  'BCP Readiness Low',
  'Business continuity plan readiness below 60 indicates significant resilience gaps',
  'threshold',
  'business_resilience',
  true,
  '{"conditions": [{"field": "bcp_readiness_calc", "operator": "<", "value": 60}]}',
  'medium',
  'notify',
  true
),
(
  'Combined Financial and Safety Critical',
  'Company with both operating ratio above 95 and accident rate above 3 is in crisis',
  'composite',
  'financial_health',
  true,
  '{"operator": "AND", "conditions": [{"field": "operating_ratio", "operator": ">", "value": 95}, {"field": "accident_rate_mm", "operator": ">", "value": 3}]}',
  'critical',
  'block',
  true
),
(
  'Low Score Overall Warning',
  'TBHI composite score below 40 requires immediate comprehensive review',
  'composite',
  'composite',
  true,
  '{"conditions": [{"field": "tbhi_composite", "operator": "<", "value": 40}]}',
  'critical',
  'block',
  true
),
(
  'TBHI Score Moderate Risk',
  'TBHI composite score below 60 warrants in-depth advisory engagement',
  'composite',
  'composite',
  true,
  '{"conditions": [{"field": "tbhi_composite", "operator": "<", "value": 60}]}',
  'high',
  'alert',
  true
);
