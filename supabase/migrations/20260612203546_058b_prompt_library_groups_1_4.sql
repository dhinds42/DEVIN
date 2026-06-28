-- Phase 11: Seed Prompt Library — Groups 1-4
-- Intake Analysis, Document Extraction, Benchmark Extraction, Benchmark Comparison

-- ── GROUP 1: INTAKE ANALYSIS ─────────────────────────────────────────────────

INSERT INTO ai_prompt_library (
  agent_type, name, description, prompt_text, variables, version,
  is_default, is_active, status, last_updated,
  required_inputs, expected_outputs, transport_mode_support, prompt_group
) VALUES (
  'intake_analysis',
  'Intake Analysis – v2',
  'Comprehensive intake questionnaire analysis producing structured scoring signals for all 12 TBHI categories.',
  E'You are a TBHI™ Senior Transportation Analyst. Analyze the following intake questionnaire responses for a transportation company.\n\nCOMPANY CONTEXT:\n- Company Name: {{company_name}}\n- Transportation Mode: {{transport_mode}}\n- Years in Operation: {{years_in_operation}}\n- Fleet Size: {{fleet_size}} units\n- Annual Revenue: ${{annual_revenue}}\n\nQUESTIONNAIRE RESPONSES:\n{{questionnaire_data}}\n\nINSTRUCTIONS:\n1. Analyze responses across all 12 TBHI categories: Financial Health, Operations, Fleet Management, Safety, Compliance, Workforce, Technology, Customer Performance, Growth Readiness, Profitability Intelligence, Leadership, Business Resilience.\n2. For each category, identify: key strengths (max 3), critical gaps (max 3), and a preliminary score signal (0-100).\n3. Flag any responses that require document verification or clarification.\n4. Identify the top 3 priority improvement areas.\n5. Assess overall business health tier: Excellent (80-100), Healthy (70-79), Stable (60-69), At Risk (50-59), High Risk (40-49), Critical (<40).\n\nRESPOND WITH VALID JSON:\n{\n  "company_overview": "string",\n  "category_signals": [\n    {"category": "string", "score_signal": number, "strengths": ["string"], "gaps": ["string"]}\n  ],\n  "verification_flags": [{"field": "string", "reason": "string", "priority": "high|medium|low"}],\n  "priority_areas": [{"area": "string", "description": "string", "urgency": "immediate|short_term|long_term"}],\n  "health_tier": "string",\n  "analyst_notes": "string"\n}',
  ARRAY['company_name','transport_mode','years_in_operation','fleet_size','annual_revenue','questionnaire_data'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"years_in_operation","label":"Years in Operation","type":"number","required":true},
    {"key":"fleet_size","label":"Fleet Size (units)","type":"number","required":true},
    {"key":"annual_revenue","label":"Annual Revenue ($)","type":"number","required":false},
    {"key":"questionnaire_data","label":"Questionnaire JSON Responses","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"company_overview","label":"Company Overview Summary","type":"string"},
    {"key":"category_signals","label":"Per-Category Score Signals","type":"array"},
    {"key":"verification_flags","label":"Fields Needing Verification","type":"array"},
    {"key":"priority_areas","label":"Top Priority Improvement Areas","type":"array"},
    {"key":"health_tier","label":"Overall Health Tier","type":"string"},
    {"key":"analyst_notes","label":"Analyst Notes","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Intake Analysis'
),
(
  'intake_analysis',
  'Intake Quick Screen – v2',
  'Rapid intake triage for incomplete submissions — identifies minimum viable data and red flags.',
  E'You are a TBHI™ intake screening agent. Perform a rapid triage assessment of this partial intake submission.\n\nSUBMISSION DATA:\n{{submission_data}}\n\nTRANSPORT MODE: {{transport_mode}}\n\nTASKS:\n1. Identify which of the 12 TBHI categories have sufficient data for preliminary scoring.\n2. List missing critical data points (blockers for full analysis).\n3. Flag any immediate red flags (operating ratio > 95%, negative profit margin, FMCSA unsatisfactory rating, etc.).\n4. Provide a completeness score (0-100%) and recommended next steps.\n\nRESPOND WITH VALID JSON:\n{\n  "completeness_score": number,\n  "categories_ready": ["string"],\n  "categories_blocked": [{"category": "string", "missing_fields": ["string"]}],\n  "red_flags": [{"flag": "string", "severity": "critical|high|medium", "field": "string", "value": "string"}],\n  "next_steps": ["string"]\n}',
  ARRAY['submission_data','transport_mode'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"submission_data","label":"Partial Submission JSON","type":"object","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true}
  ]'::jsonb,
  '[
    {"key":"completeness_score","label":"Data Completeness Score (%)","type":"number"},
    {"key":"categories_ready","label":"Categories Ready to Score","type":"array"},
    {"key":"categories_blocked","label":"Blocked Categories with Missing Fields","type":"array"},
    {"key":"red_flags","label":"Immediate Red Flags","type":"array"},
    {"key":"next_steps","label":"Recommended Next Steps","type":"array"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Intake Analysis'
),

-- ── GROUP 2: DOCUMENT EXTRACTION ─────────────────────────────────────────────

(
  'document_extraction',
  'Document Extraction – v2',
  'Extracts structured financial and operational metrics from uploaded company documents.',
  E'You are a TBHI™ Document Intelligence Agent. Extract structured data from the following document.\n\nDOCUMENT TYPE: {{document_type}}\nDOCUMENT CONTENT:\n{{document_text}}\n\nCOMPANY: {{company_name}}\nPERIOD: {{period}}\n\nEXTRACTION RULES:\n1. Extract ALL numeric values with their labels, units, and time periods.\n2. Identify the document period (fiscal year, quarter, month).\n3. Flag any values that appear anomalous (negative revenue, expenses > 200% of revenue, etc.).\n4. Cross-reference extracted values against known TBHI formula inputs.\n5. Rate data quality: completeness (% of expected fields found), accuracy confidence (high/medium/low).\n\nFORMULA INPUTS TO FIND (if present):\n- Revenue, Operating Expenses, Net Income, EBITDA, Total Assets, Total Liabilities\n- Accounts Receivable, Accounts Payable, Cash, Total Miles, Fuel Costs\n- Driver Count, Vehicle Count, Insurance Premiums, Payroll\n\nRESPOND WITH VALID JSON:\n{\n  "document_period": "string",\n  "extracted_values": [{"field": "string", "value": number, "unit": "string", "confidence": "high|medium|low"}],\n  "anomalies": [{"field": "string", "value": "string", "expected_range": "string", "severity": "string"}],\n  "tbhi_inputs_found": {"key": "value"},\n  "data_quality": {"completeness_pct": number, "accuracy_confidence": "high|medium|low", "notes": "string"},\n  "missing_fields": ["string"]\n}',
  ARRAY['document_type','document_text','company_name','period'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"document_type","label":"Document Type (e.g. income_statement, balance_sheet)","type":"string","required":true},
    {"key":"document_text","label":"Document Text Content","type":"string","required":true},
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"period","label":"Reporting Period (e.g. FY2024)","type":"string","required":false}
  ]'::jsonb,
  '[
    {"key":"document_period","label":"Identified Document Period","type":"string"},
    {"key":"extracted_values","label":"All Extracted Numeric Values","type":"array"},
    {"key":"anomalies","label":"Detected Anomalies","type":"array"},
    {"key":"tbhi_inputs_found","label":"TBHI Formula Inputs Identified","type":"object"},
    {"key":"data_quality","label":"Data Quality Assessment","type":"object"},
    {"key":"missing_fields","label":"Expected But Missing Fields","type":"array"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Document Extraction'
),
(
  'document_extraction',
  'Financial Statement Extractor – v2',
  'Specialized extraction prompt for income statements, balance sheets, and cash flow statements.',
  E'You are a TBHI™ Financial Document Specialist. Extract and normalize all financial data from this statement.\n\nSTATEMENT TYPE: {{statement_type}}\nCOMPANY: {{company_name}}\nPERIOD: {{period}}\n\nSTATEMENT CONTENT:\n{{document_text}}\n\nNORMALIZATION RULES:\n1. Convert all values to USD (annual basis unless stated otherwise).\n2. Identify prior period comparisons and calculate YoY growth rates.\n3. Calculate operating ratio = (total operating expenses / total revenue) × 100.\n4. Calculate net profit margin = (net income / revenue) × 100.\n5. Calculate EBITDA if components are present.\n6. Validate that balance sheet balances (assets = liabilities + equity).\n\nRESPOND WITH VALID JSON:\n{\n  "income_statement": {"revenue": number, "operating_expenses": number, "gross_profit": number, "net_income": number, "ebitda": number},\n  "balance_sheet": {"total_assets": number, "total_liabilities": number, "total_equity": number, "current_assets": number, "current_liabilities": number},\n  "derived_ratios": {"operating_ratio": number, "net_profit_margin": number, "current_ratio": number, "debt_to_equity": number},\n  "yoy_growth": {"revenue_growth_pct": number, "net_income_growth_pct": number},\n  "validation_notes": ["string"],\n  "confidence": "high|medium|low"\n}',
  ARRAY['statement_type','company_name','period','document_text'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"statement_type","label":"Statement Type (income_statement|balance_sheet|cash_flow)","type":"string","required":true},
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"period","label":"Reporting Period","type":"string","required":true},
    {"key":"document_text","label":"Statement Text Content","type":"string","required":true}
  ]'::jsonb,
  '[
    {"key":"income_statement","label":"Normalized Income Statement","type":"object"},
    {"key":"balance_sheet","label":"Normalized Balance Sheet","type":"object"},
    {"key":"derived_ratios","label":"Calculated Financial Ratios","type":"object"},
    {"key":"yoy_growth","label":"Year-over-Year Growth Rates","type":"object"},
    {"key":"validation_notes","label":"Validation Notes","type":"array"},
    {"key":"confidence","label":"Extraction Confidence","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Document Extraction'
),

-- ── GROUP 3: BENCHMARK EXTRACTION ────────────────────────────────────────────

(
  'benchmark_extraction',
  'Benchmark Extraction – v2',
  'Extracts benchmark statistics and industry percentile data from research reports, trade publications, and government sources.',
  E'You are a TBHI™ Benchmark Intelligence Agent. Extract industry benchmark statistics from the following source document.\n\nSOURCE TYPE: {{source_type}}\nSOURCE NAME: {{source_name}}\nPUBLICATION DATE: {{publication_date}}\nTRANSPORT MODE: {{transport_mode}}\n\nDOCUMENT CONTENT:\n{{document_text}}\n\nEXTRACTION TARGETS:\n1. Extract all statistical benchmarks (averages, medians, percentiles, ranges).\n2. Identify the metric name, value, unit, sample size (if stated), and geographic scope.\n3. Map each extracted metric to TBHI formula inputs where possible.\n4. Note recency and reliability of each statistic.\n5. Flag metrics that conflict with other known benchmarks.\n\nTBHI METRIC MAPPING KEYS:\noperating_ratio, net_profit_margin, ebitda_margin, current_ratio, debt_to_equity,\ndriver_turnover_rate, accident_rate_per_million_miles, otd_rate, fleet_avg_age,\nmaintenance_cost_per_mile, fuel_cost_percentage, driver_oos_rate, vehicle_oos_rate\n\nRESPOND WITH VALID JSON:\n{\n  "source_metadata": {"name": "string", "type": "string", "date": "string", "reliability": "high|medium|low"},\n  "benchmarks": [\n    {"metric_name": "string", "tbhi_key": "string|null", "value": number, "unit": "string",\n     "percentile_type": "mean|median|p25|p75|p90|range", "transport_mode": "string",\n     "sample_size": number|null, "geographic_scope": "string", "notes": "string"}\n  ],\n  "conflicts": [{"metric": "string", "extracted_value": number, "known_value": number, "resolution": "string"}],\n  "extraction_quality": "high|medium|low"\n}',
  ARRAY['source_type','source_name','publication_date','transport_mode','document_text'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"source_type","label":"Source Type (research_report|trade_pub|government|survey)","type":"string","required":true},
    {"key":"source_name","label":"Source Name/Title","type":"string","required":true},
    {"key":"publication_date","label":"Publication Date","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode Covered","type":"string","required":true},
    {"key":"document_text","label":"Source Document Text","type":"string","required":true}
  ]'::jsonb,
  '[
    {"key":"source_metadata","label":"Source Metadata and Reliability","type":"object"},
    {"key":"benchmarks","label":"Extracted Benchmark Statistics","type":"array"},
    {"key":"conflicts","label":"Conflicting Values Detected","type":"array"},
    {"key":"extraction_quality","label":"Overall Extraction Quality","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Benchmark Extraction'
),
(
  'benchmark_extraction',
  'FMCSA Data Extractor – v2',
  'Specialized extraction for FMCSA SMS, SaferSys, and DOT safety data.',
  E'You are a TBHI™ Regulatory Data Specialist. Extract FMCSA and DOT safety benchmark data from this source.\n\nDATA SOURCE: {{source_name}}\nDATA DATE: {{data_date}}\nTRANSPORT MODE: {{transport_mode}}\n\nCONTENT:\n{{document_text}}\n\nEXTRACT THE FOLLOWING:\n1. FMCSA SMS BASIC percentile thresholds (intervention, alert, pass) for all 7 BASICs:\n   - Unsafe Driving, Hours-of-Service Compliance, Driver Fitness, Controlled Substances/Alcohol,\n     Vehicle Maintenance, Hazardous Materials Compliance, Crash Indicator\n2. National carrier statistics: OOS rates (driver and vehicle), accident rates per million miles.\n3. Industry averages by carrier size (1-5, 6-20, 21-100, 100+ vehicles).\n4. Any updated enforcement thresholds or regulatory changes.\n\nRESPOND WITH VALID JSON:\n{\n  "sms_thresholds": {"basic_name": {"intervention": number, "alert": number}},\n  "national_oos_rates": {"driver_oos_pct": number, "vehicle_oos_pct": number},\n  "accident_rates_by_size": [{"size_bracket": "string", "rate_per_million_miles": number}],\n  "regulatory_updates": ["string"],\n  "data_period": "string",\n  "notes": "string"\n}',
  ARRAY['source_name','data_date','transport_mode','document_text'],
  2, false, true, 'active', NOW(),
  '[
    {"key":"source_name","label":"FMCSA Data Source Name","type":"string","required":true},
    {"key":"data_date","label":"Data Publication Date","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"document_text","label":"FMCSA Source Content","type":"string","required":true}
  ]'::jsonb,
  '[
    {"key":"sms_thresholds","label":"SMS BASIC Intervention Thresholds","type":"object"},
    {"key":"national_oos_rates","label":"National OOS Rate Benchmarks","type":"object"},
    {"key":"accident_rates_by_size","label":"Accident Rates by Carrier Size","type":"array"},
    {"key":"regulatory_updates","label":"Regulatory Changes Noted","type":"array"},
    {"key":"data_period","label":"Data Coverage Period","type":"string"}
  ]'::jsonb,
  ARRAY['trucking','flatbed','tanker','refrigerated','intermodal','ltl','dry_van']::text[],
  'Benchmark Extraction'
),

-- ── GROUP 4: BENCHMARK COMPARISON ────────────────────────────────────────────

(
  'benchmark_comparison',
  'Benchmark Comparison – v2',
  'Compares client metrics against industry benchmarks and produces percentile-ranked positioning report.',
  E'You are a TBHI™ Benchmarking Analyst. Compare this company''s performance against industry benchmarks.\n\nCOMPANY: {{company_name}}\nTRANSPORT MODE: {{transport_mode}}\nFLEET SIZE: {{fleet_size}}\n\nCOMPANY METRICS:\n{{company_metrics}}\n\nINDUSTRY BENCHMARKS (P25/P50/P75):\n{{benchmark_data}}\n\nANALYSIS INSTRUCTIONS:\n1. For each metric, calculate variance from P50 benchmark.\n2. Assign percentile bracket: Top Quartile (>P75), Above Average (P50-P75), Below Average (P25-P50), Bottom Quartile (<P25).\n3. Identify the 3 metrics where the company most outperforms peers.\n4. Identify the 3 metrics with the largest negative variance from benchmark.\n5. Calculate an overall peer comparison index (0-100) as weighted average of percentile positions.\n6. Provide strategic context: what the benchmark gaps mean for the business.\n\nRESPOND WITH VALID JSON:\n{\n  "comparison_results": [\n    {"metric": "string", "company_value": number, "benchmark_p50": number, "variance_pct": number,\n     "percentile_bracket": "top_quartile|above_average|below_average|bottom_quartile",\n     "unit": "string"}\n  ],\n  "outperformance": [{"metric": "string", "variance_pct": number, "context": "string"}],\n  "underperformance": [{"metric": "string", "variance_pct": number, "context": "string", "priority": "high|medium|low"}],\n  "peer_comparison_index": number,\n  "positioning_summary": "string",\n  "strategic_context": "string"\n}',
  ARRAY['company_name','transport_mode','fleet_size','company_metrics','benchmark_data'],
  2, true, true, 'active', NOW(),
  '[
    {"key":"company_name","label":"Company Name","type":"string","required":true},
    {"key":"transport_mode","label":"Transportation Mode","type":"string","required":true},
    {"key":"fleet_size","label":"Fleet Size","type":"number","required":true},
    {"key":"company_metrics","label":"Company KPI Values (JSON)","type":"object","required":true},
    {"key":"benchmark_data","label":"Industry Benchmark P25/P50/P75 (JSON)","type":"object","required":true}
  ]'::jsonb,
  '[
    {"key":"comparison_results","label":"Per-Metric Benchmark Comparison","type":"array"},
    {"key":"outperformance","label":"Top 3 Outperformance Areas","type":"array"},
    {"key":"underperformance","label":"Top 3 Underperformance Areas","type":"array"},
    {"key":"peer_comparison_index","label":"Overall Peer Comparison Index (0-100)","type":"number"},
    {"key":"positioning_summary","label":"Market Positioning Summary","type":"string"},
    {"key":"strategic_context","label":"Strategic Interpretation","type":"string"}
  ]'::jsonb,
  ARRAY['all']::text[],
  'Benchmark Comparison'
);
