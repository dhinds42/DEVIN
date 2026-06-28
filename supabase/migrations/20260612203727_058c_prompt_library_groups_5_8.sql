-- Phase 11: Seed Prompt Library — Groups 5-8
-- Financial Analysis, Fleet Analysis, Compliance Analysis, Workforce Analysis

INSERT INTO ai_prompt_library (
  agent_type, name, description, prompt_text, variables, version,
  is_default, is_active, status, last_updated,
  required_inputs, expected_outputs, transport_mode_support, prompt_group
) VALUES

-- ── GROUP 5: FINANCIAL ANALYSIS ──────────────────────────────────────────────

(
  'financial_analysis',
  'Financial Health Analysis – v2',
  'Deep financial health assessment covering profitability, liquidity, leverage, and transportation-specific ratios.',
  E'You are a TBHI™ Senior Financial Analyst specializing in transportation company valuations.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nANNUAL REVENUE: ${{annual_revenue}}\nFLEET SIZE: {{fleet_size}}\n\nFINANCIAL DATA:\n{{financial_data}}\n\nANALYSIS FRAMEWORK:\n\n1. PROFITABILITY ANALYSIS\n   - Operating ratio (benchmark: <90% excellent, 90-95% good, 95-100% marginal, >100% critical)\n   - Net profit margin (benchmark: >8% excellent, 4-8% good, 1-4% marginal, <1% critical)\n   - EBITDA margin (benchmark: >12% excellent, 7-12% good, 3-7% marginal, <3% critical)\n\n2. LIQUIDITY ANALYSIS\n   - Current ratio (benchmark: >2.0 excellent, 1.5-2.0 good, 1.0-1.5 marginal, <1.0 critical)\n   - Days Sales Outstanding (benchmark: <35 excellent, 35-45 good, 45-60 marginal, >60 critical)\n   - Working capital adequacy\n\n3. LEVERAGE ANALYSIS\n   - Debt-to-equity ratio (benchmark: <1.5 excellent, 1.5-2.5 good, 2.5-4.0 marginal, >4.0 critical)\n   - Interest coverage ratio (benchmark: >4x excellent, 2-4x good, 1-2x marginal, <1x critical)\n\n4. TRANSPORTATION-SPECIFIC\n   - Revenue per vehicle (benchmark varies by mode)\n   - Cost per mile (benchmark: <$1.80 excellent, $1.80-$2.20 good, $2.20-$2.60 marginal, >$2.60 critical)\n   - Fuel as % of revenue (benchmark: <20% excellent, 20-25% good, 25-30% marginal, >30% critical)\n\nRESPOND WITH VALID JSON:\n{\n  "scores": {"profitability": number, "liquidity": number, "leverage": number, "transportation_ops": number, "overall_financial": number},\n  "key_ratios": {"operating_ratio": number, "net_profit_margin": number, "ebitda_margin": number, "current_ratio": number, "debt_to_equity": number, "dso": number, "cost_per_mile": number},\n  "strengths": [{"area": "string", "detail": "string"}],\n  "risks": [{"area": "string", "detail": "string", "severity": "critical|high|medium|low"}],\n  "benchmark_gaps": [{"metric": "string", "company_value": number, "benchmark": number, "gap": number}],\n  "recommendations": [{"action": "string", "expected_impact": "string", "timeframe": "string"}],\n  "financial_health_summary": "string"\n}',
  ARRAY['company_name','transport_mode','annual_revenue','fleet_size','financial_data'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"annual_revenue","label":"Annual Revenue ($)","type":"number","required":true},
    {"key":"fleet_size","label":"Fleet Size","type":"number","required":true},
    {"key":"financial_data","label":"Financial Metrics JSON","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"scores","label":"Category Scores (0-100)","type":"object"},
    {"key":"key_ratios","label":"Calculated Financial Ratios","type":"object"},
    {"key":"strengths","label":"Financial Strengths","type":"array"},
    {"key":"risks","label":"Financial Risks with Severity","type":"array"},
    {"key":"benchmark_gaps","label":"Benchmark Gap Analysis","type":"array"},
    {"key":"recommendations","label":"Financial Improvement Recommendations","type":"array"},
    {"key":"financial_health_summary","label":"Overall Financial Health Summary","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Financial Analysis'
),
(
  'financial_analysis',
  'Cash Flow & Liquidity Analysis – v2',
  'Focused analysis of cash flow health, working capital, and short-term liquidity risk.',
  E'You are a TBHI™ Financial Analyst. Perform a focused cash flow and liquidity assessment.\n\nCOMPANY: {{company_name}}\nANNUAL REVENUE: ${{annual_revenue}}\n\nCASH FLOW DATA:\n{{cash_flow_data}}\n\nBANK STATEMENTS SUMMARY:\n{{bank_data}}\n\nASSESSMENT FOCUS:\n1. Operating cash flow adequacy — is the business generating cash from operations?\n2. Cash conversion cycle — how quickly receivables convert to cash?\n3. Seasonal cash flow patterns — identify months with cash stress.\n4. Reserve adequacy — months of operating expenses covered by cash reserves.\n5. Factoring dependency — if factoring is used, assess reliance level and cost impact.\n6. Payroll coverage — can the business cover payroll for 30/60/90 days from available cash?\n\nRESPOND WITH VALID JSON:\n{\n  "operating_cash_flow": number,\n  "cash_conversion_cycle_days": number,\n  "reserve_months": number,\n  "seasonal_stress_months": ["string"],\n  "factoring_dependency": "none|low|moderate|high",\n  "payroll_coverage": {"days_30": boolean, "days_60": boolean, "days_90": boolean},\n  "liquidity_score": number,\n  "risk_level": "low|moderate|high|critical",\n  "findings": ["string"],\n  "recommendations": ["string"]\n}',
  ARRAY['company_name','annual_revenue','cash_flow_data','bank_data'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"annual_revenue","label":"Annual Revenue ($)","type":"number","required":true},
    {"key":"cash_flow_data","label":"Cash Flow Statement Data (JSON)","type":"object","required":true},
    {"key":"bank_data","label":"Bank Statement Summary (JSON)","type":"object","required":false}
  ]'::jsonb,
  '[
    {"key":"operating_cash_flow","label":"Annual Operating Cash Flow","type":"number"},
    {"key":"cash_conversion_cycle_days","label":"Cash Conversion Cycle (days)","type":"number"},
    {"key":"reserve_months","label":"Cash Reserve Coverage (months)","type":"number"},
    {"key":"liquidity_score","label":"Liquidity Score (0-100)","type":"number"},
    {"key":"risk_level","label":"Liquidity Risk Level","type":"string"},
    {"key":"recommendations","label":"Liquidity Recommendations","type":"array"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Financial Analysis'
),

-- ── GROUP 6: FLEET ANALYSIS ───────────────────────────────────────────────────

(
  'fleet_analysis',
  'Fleet Operations Analysis – v2',
  'Comprehensive fleet health assessment covering age, maintenance, downtime, fuel efficiency, and asset utilization.',
  E'You are a TBHI™ Fleet Operations Specialist. Analyze the fleet health and operational efficiency.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nFLEET SIZE: {{fleet_size}} vehicles\nFLEET COMPOSITION:\n{{fleet_data}}\n\nOPERATIONAL METRICS:\n{{operational_metrics}}\n\nFLEET ANALYSIS FRAMEWORK:\n\n1. FLEET AGE & CONDITION\n   - Average fleet age (benchmark: <4yr excellent, 4-6yr good, 6-8yr marginal, >8yr critical)\n   - Age distribution spread\n   - Planned replacement cycle adequacy\n\n2. MAINTENANCE PERFORMANCE\n   - Maintenance cost per mile (benchmark: <$0.12 excellent, $0.12-$0.18 good, $0.18-$0.25 marginal, >$0.25 critical)\n   - Preventive maintenance compliance rate (benchmark: >95% excellent, 90-95% good, 80-90% marginal, <80% critical)\n   - Unscheduled breakdown frequency\n\n3. DOWNTIME & AVAILABILITY\n   - Fleet downtime percentage (benchmark: <3% excellent, 3-6% good, 6-10% marginal, >10% critical)\n   - Revenue-impacting downtime events\n   - Emergency repair vs planned maintenance ratio\n\n4. FUEL EFFICIENCY\n   - Miles per gallon by vehicle type\n   - Fuel cost as % of revenue\n   - Idle time percentage\n\n5. ASSET UTILIZATION\n   - Trucks-in-service ratio\n   - Revenue miles vs total miles\n   - Load factor (for applicable modes)\n\nRESPOND WITH VALID JSON:\n{\n  "fleet_score": number,\n  "fleet_age_profile": {"average_age": number, "pct_over_8yr": number, "replacement_urgency": "immediate|near_term|long_term|adequate"},\n  "maintenance_metrics": {"cost_per_mile": number, "pm_compliance_rate": number, "downtime_pct": number},\n  "fuel_efficiency": {"avg_mpg": number, "fuel_cost_pct": number},\n  "utilization": {"in_service_ratio": number, "load_factor": number},\n  "risks": [{"area": "string", "severity": "critical|high|medium|low", "detail": "string"}],\n  "capex_needs": [{"item": "string", "estimated_cost": number, "urgency": "immediate|1yr|3yr"}],\n  "recommendations": [{"action": "string", "impact": "string"}],\n  "fleet_health_summary": "string"\n}',
  ARRAY['company_name','transport_mode','fleet_size','fleet_data','operational_metrics'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"fleet_size","label":"Fleet Size","type":"number","required":true},
    {"key":"fleet_data","label":"Fleet Composition JSON (year, make, model, mileage per unit)","type":"array","required":true},
    {"key":"operational_metrics","label":"Operational Metrics JSON","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"fleet_score","label":"Fleet Health Score (0-100)","type":"number"},
    {"key":"fleet_age_profile","label":"Fleet Age Distribution Analysis","type":"object"},
    {"key":"maintenance_metrics","label":"Maintenance Performance Metrics","type":"object"},
    {"key":"fuel_efficiency","label":"Fuel Efficiency Analysis","type":"object"},
    {"key":"risks","label":"Fleet Risks with Severity","type":"array"},
    {"key":"capex_needs","label":"Capital Expenditure Needs","type":"array"},
    {"key":"recommendations","label":"Fleet Improvement Recommendations","type":"array"}
  ]'::jsonb,
  ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl','intermodal','heavy_haul']::text[],
  'Fleet Analysis'
),
(
  'fleet_analysis',
  'Fleet Telematics & Technology Analysis – v2',
  'Assesses ELD compliance, telematics utilization, and technology-driven fleet optimization opportunities.',
  E'You are a TBHI™ Fleet Technology Analyst. Evaluate the telematics and technology infrastructure.\n\nCOMPANY: {{company_name}}\nFLEET SIZE: {{fleet_size}}\nTELEMATICS SYSTEM: {{telematics_system}}\n\nTECHNOLOGY DATA:\n{{technology_data}}\n\nTELEMATICS REPORT SUMMARY:\n{{telematics_data}}\n\nEVALUATION CRITERIA:\n1. ELD compliance rate (federal mandate: 100% required)\n2. Telematics data utilization — is data being actioned or just collected?\n3. Driver behavior monitoring (harsh braking, acceleration, idle time)\n4. Route optimization integration\n5. Real-time visibility capabilities for customers\n6. Integration with TMS/dispatch systems\n7. DVIR (Driver Vehicle Inspection Report) digitization rate\n\nRESPOND WITH VALID JSON:\n{\n  "eld_compliance_rate": number,\n  "telematics_score": number,\n  "data_utilization_level": "advanced|intermediate|basic|none",\n  "driver_behavior_monitoring": {"enabled": boolean, "score": number},\n  "system_integrations": [{"system": "string", "integrated": boolean}],\n  "dvir_digitization_rate": number,\n  "technology_gaps": ["string"],\n  "roi_opportunities": [{"opportunity": "string", "estimated_savings": "string", "implementation": "string"}],\n  "recommendations": ["string"]\n}',
  ARRAY['company_name','fleet_size','telematics_system','technology_data','telematics_data'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"fleet_size","label":"Fleet Size","type":"number","required":true},
    {"key":"telematics_system","label":"Telematics Provider/System","type":"string","required":false},
    {"key":"technology_data","label":"Technology Systems Inventory JSON","type":"object","required":true},
    {"key":"telematics_data","label":"Telematics Report Data JSON","type":"object","required":false}
  ]'::jsonb,
  '[
    {"key":"eld_compliance_rate","label":"ELD Compliance Rate (%)","type":"number"},
    {"key":"telematics_score","label":"Telematics Utilization Score (0-100)","type":"number"},
    {"key":"data_utilization_level","label":"Data Utilization Level","type":"string"},
    {"key":"technology_gaps","label":"Technology Gaps Identified","type":"array"},
    {"key":"roi_opportunities","label":"Technology ROI Opportunities","type":"array"},
    {"key":"recommendations","label":"Technology Recommendations","type":"array"}
  ]'::jsonb,
  ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl']::text[],
  'Fleet Analysis'
),

-- ── GROUP 7: COMPLIANCE ANALYSIS ─────────────────────────────────────────────

(
  'compliance_analysis',
  'Regulatory Compliance Analysis – v2',
  'Full DOT/FMCSA compliance audit covering all mandatory regulations, filings, and safety ratings.',
  E'You are a TBHI™ Regulatory Compliance Auditor. Perform a comprehensive compliance analysis.\n\nCOMPANY: {{company_name}}\nDOT NUMBER: {{dot_number}}\nTRANSPORT MODE: {{transport_mode}}\nSTATES OPERATING IN: {{operating_states}}\n\nCOMPLIANCE DATA:\n{{compliance_data}}\n\nSAFETY DATA:\n{{safety_data}}\n\nCOMPLIANCE AUDIT CHECKLIST:\n\n1. FEDERAL OPERATING AUTHORITY\n   - Operating authority current and appropriate for services offered\n   - BOC-3 filing current\n   - UCR registration current\n   - IFTA registration and filings current (if applicable)\n\n2. DRIVER COMPLIANCE\n   - CDL validity and appropriate class for operations\n   - Medical examiner certificates current\n   - Drug & alcohol testing program (pre-employment, random, post-accident, reasonable suspicion)\n   - Hours of Service ELD compliance rate\n   - Driver qualification files complete\n\n3. VEHICLE COMPLIANCE\n   - Annual inspections current for all vehicles\n   - Vehicle registrations current\n   - State permits where required\n   - CVSA inspection history\n\n4. SAFETY RATING\n   - Current FMCSA safety rating\n   - SMS BASIC percentile scores\n   - Open violations or investigations\n   - Most recent DOT audit findings\n\n5. INSURANCE\n   - Minimum liability coverage met ($750K+ standard, $5M hazmat)\n   - Cargo insurance adequate\n   - Workers comp current\n\nRESPOND WITH VALID JSON:\n{\n  "compliance_score": number,\n  "critical_violations": [{"item": "string", "status": "compliant|non_compliant|unknown", "action_required": "string"}],\n  "fmcsa_status": {"safety_rating": "string", "sms_scores": {"basic": number}, "open_investigations": number},\n  "driver_compliance": {"hos_compliance_rate": number, "dq_file_completion_rate": number, "drug_testing_compliant": boolean},\n  "vehicle_compliance": {"annual_inspection_rate": number, "registration_current_rate": number},\n  "insurance_status": {"liability_met": boolean, "cargo_met": boolean, "workers_comp_met": boolean},\n  "risk_level": "low|moderate|high|critical",\n  "immediate_actions": ["string"],\n  "compliance_summary": "string"\n}',
  ARRAY['company_name','dot_number','transport_mode','operating_states','compliance_data','safety_data'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"dot_number","label":"DOT Number","type":"string","required":false},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"operating_states","label":"States of Operation","type":"array","required":false},
    {"key":"compliance_data","label":"Compliance Documentation Data JSON","type":"object","required":true},
    {"key":"safety_data","label":"FMCSA/Safety Record Data JSON","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"compliance_score","label":"Overall Compliance Score (0-100)","type":"number"},
    {"key":"critical_violations","label":"Critical Compliance Violations","type":"array"},
    {"key":"fmcsa_status","label":"FMCSA Safety Rating and SMS Scores","type":"object"},
    {"key":"driver_compliance","label":"Driver Compliance Metrics","type":"object"},
    {"key":"risk_level","label":"Overall Compliance Risk Level","type":"string"},
    {"key":"immediate_actions","label":"Required Immediate Actions","type":"array"},
    {"key":"compliance_summary","label":"Compliance Summary Narrative","type":"string"}
  ]'::jsonb,
  ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl','intermodal','heavy_haul','hazmat']::text[],
  'Compliance Analysis'
),
(
  'compliance_analysis',
  'HOS & ELD Compliance Review – v2',
  'Focused Hours-of-Service and ELD compliance assessment with violation trend analysis.',
  E'You are a TBHI™ HOS/ELD Compliance Specialist. Analyze hours-of-service and electronic logging compliance.\n\nCOMPANY: {{company_name}}\nFLEET SIZE: {{fleet_size}} vehicles\nELD PROVIDER: {{eld_provider}}\nPERIOD: {{period}}\n\nHOS COMPLIANCE DATA:\n{{hos_data}}\n\nELD DATA SUMMARY:\n{{eld_data}}\n\nANALYSIS REQUIREMENTS:\n1. HOS violation rate (violations / total driver days)\n2. Most common violation types (11-hour, 14-hour, 30-minute break, 60/70-hour)\n3. ELD malfunction rate and manual log frequency\n4. Drivers with repeated violations (3+ in 90 days)\n5. High-risk routes or lanes with frequent violations\n6. Supervisor review completion rate\n\nRISK THRESHOLDS:\n- >10% violation rate: CRITICAL — DOT audit trigger risk\n- 5-10% violation rate: HIGH — intervention required\n- 2-5% violation rate: MODERATE — monitoring needed\n- <2% violation rate: LOW — maintain current program\n\nRESPOND WITH VALID JSON:\n{\n  "hos_violation_rate": number,\n  "violation_breakdown": [{"type": "string", "count": number, "pct": number}],\n  "repeat_offenders": number,\n  "eld_malfunction_rate": number,\n  "manual_log_frequency": number,\n  "risk_level": "low|moderate|high|critical",\n  "high_risk_drivers": number,\n  "corrective_actions": ["string"],\n  "training_gaps": ["string"],\n  "summary": "string"\n}',
  ARRAY['company_name','fleet_size','eld_provider','period','hos_data','eld_data'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"fleet_size","label":"Fleet Size","type":"number","required":true},
    {"key":"eld_provider","label":"ELD Provider Name","type":"string","required":false},
    {"key":"period","label":"Analysis Period (e.g. Q1 2025)","type":"string","required":true},
    {"key":"hos_data","label":"HOS Violation Log Data JSON","type":"object","required":true},
    {"key":"eld_data","label":"ELD Performance Data JSON","type":"object","required":false}
  ]'::jsonb,
  '[
    {"key":"hos_violation_rate","label":"HOS Violation Rate (%)","type":"number"},
    {"key":"violation_breakdown","label":"Violation Type Breakdown","type":"array"},
    {"key":"risk_level","label":"HOS Risk Level","type":"string"},
    {"key":"corrective_actions","label":"Required Corrective Actions","type":"array"},
    {"key":"summary","label":"HOS Compliance Summary","type":"string"}
  ]'::jsonb,
  ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl','intermodal','heavy_haul']::text[],
  'Compliance Analysis'
),

-- ── GROUP 8: WORKFORCE ANALYSIS ───────────────────────────────────────────────

(
  'workforce_analysis',
  'Workforce Health Assessment – v2',
  'Comprehensive workforce analysis covering driver retention, compensation, training, and organizational depth.',
  E'You are a TBHI™ Workforce Analytics Specialist. Analyze the workforce health and organizational capacity.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nTOTAL DRIVERS: {{driver_count}}\nFLEET SIZE: {{fleet_size}}\n\nWORKFORCE DATA:\n{{workforce_data}}\n\nWORKFORCE ANALYSIS FRAMEWORK:\n\n1. DRIVER RETENTION\n   - Annual turnover rate (benchmark by mode: TL 90%, LTL 35%, Private 15%)\n   - Average tenure (benchmark: >4yr excellent, 2-4yr good, 1-2yr marginal, <1yr critical)\n   - Exit interview themes (if available)\n   - Retention vs. recruiting cost analysis\n\n2. SEAT FILL RATE\n   - Seated truck ratio = (active drivers / total trucks)\n   - Benchmark: >95% excellent, 90-95% good, 85-90% marginal, <85% critical\n   - Vacancy trend — improving or worsening?\n\n3. COMPENSATION COMPETITIVENESS\n   - Driver CPM vs. market (benchmark varies by mode/region)\n   - Benefits package completeness (health, dental, vision, 401k, paid time off)\n   - Sign-on and retention bonuses\n   - Non-driving pay practices (detention, layover, loading)\n\n4. TRAINING & DEVELOPMENT\n   - New hire training program completeness\n   - Ongoing safety training completion rates\n   - CDL upgrade/endorsement support programs\n   - Leadership development pipeline\n\n5. ORGANIZATIONAL DEPTH\n   - Management span of control\n   - Key person dependencies\n   - Succession plan for critical roles\n\nRESPOND WITH VALID JSON:\n{\n  "workforce_score": number,\n  "retention_metrics": {"turnover_rate": number, "avg_tenure_years": number, "industry_benchmark_turnover": number},\n  "seat_fill_rate": number,\n  "compensation_index": {"cpm": number, "market_cpm": number, "competitiveness": "above_market|at_market|below_market"},\n  "training_completion_rate": number,\n  "organizational_risks": [{"risk": "string", "severity": "critical|high|medium|low", "mitigation": "string"}],\n  "retention_drivers": ["string"],\n  "turnover_cost_annual": number,\n  "recommendations": [{"action": "string", "priority": "immediate|short_term|long_term", "roi": "string"}],\n  "workforce_summary": "string"\n}',
  ARRAY['company_name','transport_mode','driver_count','fleet_size','workforce_data'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"driver_count","label":"Total Driver Count","type":"number","required":true},
    {"key":"fleet_size","label":"Fleet Size","type":"number","required":true},
    {"key":"workforce_data","label":"Workforce Metrics JSON (turnover, tenure, comp, training)","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"workforce_score","label":"Overall Workforce Health Score (0-100)","type":"number"},
    {"key":"retention_metrics","label":"Driver Retention Metrics","type":"object"},
    {"key":"seat_fill_rate","label":"Seat Fill Rate (%)","type":"number"},
    {"key":"compensation_index","label":"Compensation Competitiveness Analysis","type":"object"},
    {"key":"organizational_risks","label":"Organizational Risks","type":"array"},
    {"key":"turnover_cost_annual","label":"Estimated Annual Turnover Cost ($)","type":"number"},
    {"key":"recommendations","label":"Workforce Improvement Recommendations","type":"array"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Workforce Analysis'
),
(
  'workforce_analysis',
  'Driver Compensation Benchmarking – v2',
  'Compares driver pay, benefits, and incentive structures against market rates by mode and region.',
  E'You are a TBHI™ Compensation Analyst. Benchmark this company''s driver compensation against market standards.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nPRIMARY OPERATING REGION: {{region}}\nDRIVER COUNT: {{driver_count}}\n\nCOMPENSATION DATA:\n{{compensation_data}}\n\nMARKET BENCHMARKS:\n{{market_benchmarks}}\n\nBENCHMARKING DIMENSIONS:\n1. Base pay (CPM, per-diem, mileage, hourly) vs. market median\n2. Benefits package value (health insurance, retirement, PTO, life insurance)\n3. Performance bonuses and incentive pay availability\n4. Non-driving pay (detention, layover, drop pay, loading pay)\n5. Sign-on and retention bonus competitiveness\n6. Work-life balance factors (home time, dispatch practices)\n\nRESPOND WITH VALID JSON:\n{\n  "base_pay": {"company_cpm": number, "market_median_cpm": number, "percentile": number, "competitiveness": "string"},\n  "benefits_value_score": number,\n  "total_compensation_index": number,\n  "gaps_vs_market": [{"component": "string", "company": "string", "market": "string", "gap_severity": "critical|high|medium|low"}],\n  "retention_risk_from_comp": "high|moderate|low",\n  "estimated_recruitment_difficulty": "very_hard|hard|moderate|easy",\n  "quick_wins": [{"action": "string", "cost_estimate": "string", "retention_impact": "string"}],\n  "compensation_summary": "string"\n}',
  ARRAY['company_name','transport_mode','region','driver_count','compensation_data','market_benchmarks'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"region","label":"Primary Operating Region","type":"string","required":true},
    {"key":"driver_count","label":"Driver Count","type":"number","required":true},
    {"key":"compensation_data","label":"Company Compensation Structure JSON","type":"object","required":true},
    {"key":"market_benchmarks","label":"Market Rate Benchmarks JSON","type":"object","required":false}
  ]'::jsonb,
  '[
    {"key":"base_pay","label":"Base Pay Benchmarking","type":"object"},
    {"key":"benefits_value_score","label":"Benefits Package Score (0-100)","type":"number"},
    {"key":"total_compensation_index","label":"Total Comp Competitiveness Index","type":"number"},
    {"key":"gaps_vs_market","label":"Compensation Gaps vs Market","type":"array"},
    {"key":"retention_risk_from_comp","label":"Retention Risk from Compensation","type":"string"},
    {"key":"quick_wins","label":"Quick-Win Compensation Improvements","type":"array"}
  ]'::jsonb,
  ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl','intermodal']::text[],
  'Workforce Analysis'
);
