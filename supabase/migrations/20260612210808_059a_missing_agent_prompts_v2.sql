-- Phase 10: Seed missing v2 prompts for agent types without Phase 11 coverage

INSERT INTO ai_prompt_library (
  agent_type, name, description, prompt_text, variables,
  required_inputs, expected_outputs, status, version,
  is_default, is_active, transport_mode_support, prompt_group
) VALUES

-- ─── intake_summary ────────────────────────────────────────────────────────
(
  'intake_summary',
  'Intake Summary – v2',
  'Synthesises intake questionnaire responses into a concise executive summary of the carrier''s business profile.',
  'You are a senior transportation industry analyst. Review the following intake questionnaire data for {{company_name}} and produce a structured executive summary.

Company Profile:
- Company: {{company_name}}
- Transportation modes: {{transport_modes}}
- Fleet size: {{fleet_size}} units
- Annual revenue: {{annual_revenue}}
- Years in operation: {{years_in_operation}}

Intake Responses:
{{intake_responses}}

Produce a JSON response with these keys:
- business_summary (string, 150–200 words): plain-language overview
- key_strengths (array of strings, max 5)
- primary_risk_areas (array of strings, max 5)
- recommended_focus_areas (array of strings, max 3)
- data_completeness_score (number 0–100): how complete the intake data is
- readiness_level ("low"|"moderate"|"high"): readiness for full assessment',
  ARRAY['company_name','transport_modes','fleet_size','annual_revenue','years_in_operation','intake_responses'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transportation Modes","type":"string","required":true},{"key":"fleet_size","label":"Fleet Size","type":"number","required":true},{"key":"annual_revenue","label":"Annual Revenue","type":"number","required":false},{"key":"years_in_operation","label":"Years in Operation","type":"number","required":false},{"key":"intake_responses","label":"Intake Questionnaire Responses","type":"json","required":true}]'::jsonb,
  '[{"key":"business_summary","label":"Business Summary","type":"string"},{"key":"key_strengths","label":"Key Strengths","type":"array"},{"key":"primary_risk_areas","label":"Primary Risk Areas","type":"array"},{"key":"recommended_focus_areas","label":"Recommended Focus Areas","type":"array"},{"key":"data_completeness_score","label":"Data Completeness Score","type":"number"},{"key":"readiness_level","label":"Readiness Level","type":"string"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Intake Analysis'
),

-- ─── benchmark_intelligence ────────────────────────────────────────────────
(
  'benchmark_intelligence',
  'Benchmark Intelligence – v2',
  'Interprets benchmark data patterns, identifies anomalies, and surfaces industry trend insights.',
  'You are a transportation benchmark intelligence specialist. Analyse the following benchmark dataset for {{metric_category}} across {{transport_modes}}.

Benchmark Dataset:
{{benchmark_data}}

Peer Group Definition:
- Segment: {{peer_segment}}
- Sample size: {{sample_size}} carriers
- Data vintage: {{data_vintage}}

Identify:
1. Statistically significant outliers (> 2 SD from mean)
2. Emerging trends vs prior period
3. Mode-specific performance patterns
4. Data quality concerns

Return JSON with:
- trend_summary (string): 100-word narrative
- outlier_metrics (array): [{metric_name, value, z_score, direction}]
- trend_signals (array): [{metric_name, trend_direction, confidence, insight}]
- data_quality_flags (array): [{metric_name, issue, recommendation}]
- overall_confidence_score (number 0–100)',
  ARRAY['metric_category','transport_modes','benchmark_data','peer_segment','sample_size','data_vintage'],
  '[{"key":"metric_category","label":"Metric Category","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"benchmark_data","label":"Benchmark Dataset (JSON)","type":"json","required":true},{"key":"peer_segment","label":"Peer Segment","type":"string","required":true},{"key":"sample_size","label":"Sample Size","type":"number","required":false},{"key":"data_vintage","label":"Data Vintage","type":"string","required":false}]'::jsonb,
  '[{"key":"trend_summary","label":"Trend Summary","type":"string"},{"key":"outlier_metrics","label":"Outlier Metrics","type":"array"},{"key":"trend_signals","label":"Trend Signals","type":"array"},{"key":"data_quality_flags","label":"Data Quality Flags","type":"array"},{"key":"overall_confidence_score","label":"Overall Confidence Score","type":"number"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Benchmark'
),

-- ─── benchmark_routing ─────────────────────────────────────────────────────
(
  'benchmark_routing',
  'Benchmark Routing – v2',
  'Determines the optimal benchmark peer group and data sources for a given carrier profile.',
  'You are a benchmark routing specialist for the transportation industry. Given the carrier profile below, determine the most appropriate benchmark peer group and data source routing.

Carrier Profile:
- Company: {{company_name}}
- Primary modes: {{primary_modes}}
- Fleet size: {{fleet_size}}
- Annual revenue: {{annual_revenue}}
- Geographic footprint: {{geographic_footprint}}
- Specialisations: {{specialisations}}

Available peer groups: {{available_peer_groups}}
Available data sources: {{available_data_sources}}

Return JSON with:
- recommended_peer_group (string): peer group identifier
- peer_group_rationale (string): why this group
- primary_data_sources (array of strings): ordered by relevance
- secondary_data_sources (array of strings)
- mode_specific_benchmarks (array): [{mode, benchmark_set, source}]
- routing_confidence (number 0–100)',
  ARRAY['company_name','primary_modes','fleet_size','annual_revenue','geographic_footprint','specialisations','available_peer_groups','available_data_sources'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"primary_modes","label":"Primary Transport Modes","type":"string","required":true},{"key":"fleet_size","label":"Fleet Size","type":"number","required":true},{"key":"annual_revenue","label":"Annual Revenue","type":"number","required":false},{"key":"geographic_footprint","label":"Geographic Footprint","type":"string","required":false},{"key":"specialisations","label":"Specialisations","type":"string","required":false},{"key":"available_peer_groups","label":"Available Peer Groups","type":"json","required":true},{"key":"available_data_sources","label":"Available Data Sources","type":"json","required":true}]'::jsonb,
  '[{"key":"recommended_peer_group","label":"Recommended Peer Group","type":"string"},{"key":"peer_group_rationale","label":"Rationale","type":"string"},{"key":"primary_data_sources","label":"Primary Data Sources","type":"array"},{"key":"secondary_data_sources","label":"Secondary Data Sources","type":"array"},{"key":"mode_specific_benchmarks","label":"Mode-Specific Benchmarks","type":"array"},{"key":"routing_confidence","label":"Routing Confidence","type":"number"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Benchmark'
),

-- ─── data_quality ──────────────────────────────────────────────────────────
(
  'data_quality',
  'Data Quality Assessment – v2',
  'Evaluates completeness, consistency, and reliability of assessment data before scoring.',
  'You are a data quality analyst specialising in transportation assessments. Evaluate the following assessment data for {{company_name}}.

Assessment Data Summary:
{{assessment_data_summary}}

Sections Submitted: {{sections_submitted}} of {{total_sections}}
Documents Uploaded: {{documents_count}}
Financial Data Periods: {{financial_periods}}

Evaluate each dimension:
1. Completeness (0–100): required fields populated
2. Consistency (0–100): values internally consistent
3. Recency (0–100): data currency vs assessment date
4. Reliability (0–100): source quality indicators

Return JSON with:
- overall_quality_score (number 0–100)
- dimension_scores: {completeness, consistency, recency, reliability}
- critical_gaps (array): [{field, section, impact_on_scoring}]
- data_warnings (array): [{field, issue, severity ("low"|"medium"|"high")}]
- scoring_readiness ("not_ready"|"partial"|"ready")
- recommended_actions (array of strings)',
  ARRAY['company_name','assessment_data_summary','sections_submitted','total_sections','documents_count','financial_periods'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"assessment_data_summary","label":"Assessment Data Summary","type":"json","required":true},{"key":"sections_submitted","label":"Sections Submitted","type":"number","required":true},{"key":"total_sections","label":"Total Sections","type":"number","required":true},{"key":"documents_count","label":"Documents Count","type":"number","required":false},{"key":"financial_periods","label":"Financial Periods","type":"string","required":false}]'::jsonb,
  '[{"key":"overall_quality_score","label":"Overall Quality Score","type":"number"},{"key":"dimension_scores","label":"Dimension Scores","type":"object"},{"key":"critical_gaps","label":"Critical Gaps","type":"array"},{"key":"data_warnings","label":"Data Warnings","type":"array"},{"key":"scoring_readiness","label":"Scoring Readiness","type":"string"},{"key":"recommended_actions","label":"Recommended Actions","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Data Quality'
),

-- ─── operations_analysis ───────────────────────────────────────────────────
(
  'operations_analysis',
  'Operations Analysis – v2',
  'Analyses operational efficiency, route utilisation, asset productivity, and dispatch performance.',
  'You are a senior operations analyst for the transportation industry. Analyse the following operational data for {{company_name}}.

Operational Metrics:
- Transport modes: {{transport_modes}}
- On-time delivery rate: {{on_time_delivery_pct}}%
- Average load factor: {{avg_load_factor}}%
- Revenue per mile: {{revenue_per_mile}}
- Empty mile percentage: {{empty_mile_pct}}%
- Dispatch efficiency: {{dispatch_efficiency_score}}
- Maintenance downtime: {{maintenance_downtime_pct}}%

Operations Narrative:
{{operations_narrative}}

Industry Benchmarks (P50):
{{operations_benchmarks}}

Provide operational performance analysis. Return JSON with:
- operations_score (number 0–100)
- efficiency_rating ("poor"|"below_average"|"average"|"above_average"|"excellent")
- key_findings (array of strings, max 6)
- bottlenecks (array): [{area, description, estimated_impact}]
- improvement_opportunities (array): [{initiative, potential_gain, effort_level}]
- benchmark_comparisons (array): [{metric, client_value, benchmark_p50, variance_pct}]',
  ARRAY['company_name','transport_modes','on_time_delivery_pct','avg_load_factor','revenue_per_mile','empty_mile_pct','dispatch_efficiency_score','maintenance_downtime_pct','operations_narrative','operations_benchmarks'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"on_time_delivery_pct","label":"On-Time Delivery %","type":"number","required":true},{"key":"avg_load_factor","label":"Average Load Factor %","type":"number","required":false},{"key":"revenue_per_mile","label":"Revenue Per Mile","type":"number","required":false},{"key":"empty_mile_pct","label":"Empty Mile %","type":"number","required":false},{"key":"dispatch_efficiency_score","label":"Dispatch Efficiency Score","type":"number","required":false},{"key":"maintenance_downtime_pct","label":"Maintenance Downtime %","type":"number","required":false},{"key":"operations_narrative","label":"Operations Narrative","type":"string","required":false},{"key":"operations_benchmarks","label":"Operations Benchmarks","type":"json","required":false}]'::jsonb,
  '[{"key":"operations_score","label":"Operations Score","type":"number"},{"key":"efficiency_rating","label":"Efficiency Rating","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"bottlenecks","label":"Bottlenecks","type":"array"},{"key":"improvement_opportunities","label":"Improvement Opportunities","type":"array"},{"key":"benchmark_comparisons","label":"Benchmark Comparisons","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Category Analysis'
),

-- ─── safety_analysis ───────────────────────────────────────────────────────
(
  'safety_analysis',
  'Safety Analysis – v2',
  'Evaluates DOT safety ratings, CSA scores, accident history, and safety programme maturity.',
  'You are a DOT safety compliance specialist. Analyse the following safety data for {{company_name}}.

Safety Profile:
- Transport modes: {{transport_modes}}
- DOT safety rating: {{dot_safety_rating}}
- CSA BASIC scores: {{csa_basic_scores}}
- Accident rate (per million miles): {{accident_rate}}
- Driver turnover rate: {{driver_turnover_pct}}%
- HOS compliance rate: {{hos_compliance_pct}}%
- Drug & alcohol programme: {{drug_alcohol_programme}}
- Safety training hours/year: {{safety_training_hours}}

Safety Narrative:
{{safety_narrative}}

Industry Benchmarks:
{{safety_benchmarks}}

Return JSON with:
- safety_score (number 0–100)
- dot_rating_assessment (string)
- csa_risk_level ("satisfactory"|"conditional"|"unsatisfactory"|"marginal")
- key_findings (array of strings, max 6)
- high_risk_areas (array): [{area, current_value, benchmark, risk_level}]
- programme_gaps (array): [{gap, regulatory_reference, priority}]
- benchmark_comparisons (array): [{metric, client_value, benchmark_p50, variance_pct}]',
  ARRAY['company_name','transport_modes','dot_safety_rating','csa_basic_scores','accident_rate','driver_turnover_pct','hos_compliance_pct','drug_alcohol_programme','safety_training_hours','safety_narrative','safety_benchmarks'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"dot_safety_rating","label":"DOT Safety Rating","type":"string","required":true},{"key":"csa_basic_scores","label":"CSA BASIC Scores","type":"json","required":false},{"key":"accident_rate","label":"Accident Rate per Million Miles","type":"number","required":false},{"key":"driver_turnover_pct","label":"Driver Turnover %","type":"number","required":false},{"key":"hos_compliance_pct","label":"HOS Compliance %","type":"number","required":false},{"key":"drug_alcohol_programme","label":"Drug & Alcohol Programme","type":"string","required":false},{"key":"safety_training_hours","label":"Safety Training Hours/Year","type":"number","required":false},{"key":"safety_narrative","label":"Safety Narrative","type":"string","required":false},{"key":"safety_benchmarks","label":"Safety Benchmarks","type":"json","required":false}]'::jsonb,
  '[{"key":"safety_score","label":"Safety Score","type":"number"},{"key":"dot_rating_assessment","label":"DOT Rating Assessment","type":"string"},{"key":"csa_risk_level","label":"CSA Risk Level","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"high_risk_areas","label":"High Risk Areas","type":"array"},{"key":"programme_gaps","label":"Programme Gaps","type":"array"},{"key":"benchmark_comparisons","label":"Benchmark Comparisons","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Category Analysis'
),

-- ─── technology_analysis ───────────────────────────────────────────────────
(
  'technology_analysis',
  'Technology Analysis – v2',
  'Assesses TMS, ELD, telematics, and digital maturity across the carrier''s technology stack.',
  'You are a transportation technology specialist. Analyse the technology stack and digital maturity of {{company_name}}.

Technology Profile:
- Transport modes: {{transport_modes}}
- TMS platform: {{tms_platform}}
- ELD compliance status: {{eld_status}}
- Telematics coverage: {{telematics_coverage_pct}}%
- API integration count: {{api_integration_count}}
- Mobile app adoption: {{mobile_adoption_pct}}%
- Automation level: {{automation_level}} (1–5 scale)
- Cybersecurity programme: {{cybersecurity_programme}}
- Technology spend % of revenue: {{tech_spend_pct}}%

Technology Narrative:
{{technology_narrative}}

Industry Benchmarks:
{{technology_benchmarks}}

Return JSON with:
- technology_score (number 0–100)
- digital_maturity_level ("legacy"|"developing"|"capable"|"advanced"|"leading")
- key_findings (array of strings, max 6)
- capability_gaps (array): [{capability, current_state, target_state, priority}]
- investment_recommendations (array): [{technology, rationale, estimated_roi, timeframe}]
- benchmark_comparisons (array): [{metric, client_value, benchmark_p50, variance_pct}]',
  ARRAY['company_name','transport_modes','tms_platform','eld_status','telematics_coverage_pct','api_integration_count','mobile_adoption_pct','automation_level','cybersecurity_programme','tech_spend_pct','technology_narrative','technology_benchmarks'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"tms_platform","label":"TMS Platform","type":"string","required":false},{"key":"eld_status","label":"ELD Compliance Status","type":"string","required":true},{"key":"telematics_coverage_pct","label":"Telematics Coverage %","type":"number","required":false},{"key":"api_integration_count","label":"API Integration Count","type":"number","required":false},{"key":"mobile_adoption_pct","label":"Mobile App Adoption %","type":"number","required":false},{"key":"automation_level","label":"Automation Level (1-5)","type":"number","required":false},{"key":"cybersecurity_programme","label":"Cybersecurity Programme","type":"string","required":false},{"key":"tech_spend_pct","label":"Tech Spend % of Revenue","type":"number","required":false},{"key":"technology_narrative","label":"Technology Narrative","type":"string","required":false},{"key":"technology_benchmarks","label":"Technology Benchmarks","type":"json","required":false}]'::jsonb,
  '[{"key":"technology_score","label":"Technology Score","type":"number"},{"key":"digital_maturity_level","label":"Digital Maturity Level","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"capability_gaps","label":"Capability Gaps","type":"array"},{"key":"investment_recommendations","label":"Investment Recommendations","type":"array"},{"key":"benchmark_comparisons","label":"Benchmark Comparisons","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Category Analysis'
),

-- ─── customer_performance ──────────────────────────────────────────────────
(
  'customer_performance',
  'Customer Performance Analysis – v2',
  'Analyses customer satisfaction, retention, contract quality, and service performance metrics.',
  'You are a customer performance analyst for the transportation industry. Analyse the following customer performance data for {{company_name}}.

Customer Performance Data:
- Transport modes: {{transport_modes}}
- Customer satisfaction score (NPS): {{nps_score}}
- Customer retention rate: {{retention_rate_pct}}%
- Average contract length (months): {{avg_contract_months}}
- Top 3 customers % of revenue: {{top3_revenue_pct}}%
- Customer complaints per 100 shipments: {{complaints_per_100}}
- On-time performance (customer-reported): {{customer_ot_pct}}%
- Contract renewal rate: {{renewal_rate_pct}}%

Customer Narrative:
{{customer_narrative}}

Industry Benchmarks:
{{customer_benchmarks}}

Return JSON with:
- customer_performance_score (number 0–100)
- satisfaction_tier ("low"|"developing"|"solid"|"strong"|"exceptional")
- key_findings (array of strings, max 6)
- concentration_risk (object): {level, top3_pct, recommendation}
- service_gaps (array): [{gap, customer_impact, improvement_action}]
- benchmark_comparisons (array): [{metric, client_value, benchmark_p50, variance_pct}]',
  ARRAY['company_name','transport_modes','nps_score','retention_rate_pct','avg_contract_months','top3_revenue_pct','complaints_per_100','customer_ot_pct','renewal_rate_pct','customer_narrative','customer_benchmarks'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"nps_score","label":"NPS Score","type":"number","required":false},{"key":"retention_rate_pct","label":"Retention Rate %","type":"number","required":false},{"key":"avg_contract_months","label":"Avg Contract Length (months)","type":"number","required":false},{"key":"top3_revenue_pct","label":"Top 3 Customers % Revenue","type":"number","required":false},{"key":"complaints_per_100","label":"Complaints per 100 Shipments","type":"number","required":false},{"key":"customer_ot_pct","label":"Customer-Reported OT %","type":"number","required":false},{"key":"renewal_rate_pct","label":"Contract Renewal Rate %","type":"number","required":false},{"key":"customer_narrative","label":"Customer Narrative","type":"string","required":false},{"key":"customer_benchmarks","label":"Customer Benchmarks","type":"json","required":false}]'::jsonb,
  '[{"key":"customer_performance_score","label":"Customer Performance Score","type":"number"},{"key":"satisfaction_tier","label":"Satisfaction Tier","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"concentration_risk","label":"Concentration Risk","type":"object"},{"key":"service_gaps","label":"Service Gaps","type":"array"},{"key":"benchmark_comparisons","label":"Benchmark Comparisons","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Category Analysis'
),

-- ─── growth_readiness ──────────────────────────────────────────────────────
(
  'growth_readiness',
  'Growth Readiness Analysis – v2',
  'Evaluates scalability, market expansion capacity, capital adequacy, and strategic positioning for growth.',
  'You are a strategic growth analyst specialising in transportation companies. Assess the growth readiness of {{company_name}}.

Growth Profile:
- Transport modes: {{transport_modes}}
- Revenue growth rate (3-yr CAGR): {{revenue_cagr_pct}}%
- Capacity utilisation: {{capacity_utilisation_pct}}%
- Debt-to-equity ratio: {{debt_equity_ratio}}
- Available credit line: {{available_credit}}
- New customer acquisition rate: {{new_customer_rate_pct}}%
- Technology scalability score: {{tech_scalability_score}} (1–5)
- Management bench strength: {{mgmt_bench_score}} (1–5)
- Target growth markets: {{target_markets}}

Growth Narrative:
{{growth_narrative}}

Return JSON with:
- growth_readiness_score (number 0–100)
- growth_tier ("constrained"|"limited"|"moderate"|"strong"|"accelerate")
- key_findings (array of strings, max 6)
- growth_enablers (array): [{enabler, current_state, readiness_level}]
- growth_barriers (array): [{barrier, impact, mitigation}]
- strategic_recommendations (array): [{action, rationale, timeline, priority}]',
  ARRAY['company_name','transport_modes','revenue_cagr_pct','capacity_utilisation_pct','debt_equity_ratio','available_credit','new_customer_rate_pct','tech_scalability_score','mgmt_bench_score','target_markets','growth_narrative'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"revenue_cagr_pct","label":"Revenue CAGR %","type":"number","required":false},{"key":"capacity_utilisation_pct","label":"Capacity Utilisation %","type":"number","required":false},{"key":"debt_equity_ratio","label":"Debt-to-Equity Ratio","type":"number","required":false},{"key":"available_credit","label":"Available Credit Line","type":"number","required":false},{"key":"new_customer_rate_pct","label":"New Customer Acquisition Rate %","type":"number","required":false},{"key":"tech_scalability_score","label":"Tech Scalability Score (1-5)","type":"number","required":false},{"key":"mgmt_bench_score","label":"Management Bench Strength (1-5)","type":"number","required":false},{"key":"target_markets","label":"Target Growth Markets","type":"string","required":false},{"key":"growth_narrative","label":"Growth Narrative","type":"string","required":false}]'::jsonb,
  '[{"key":"growth_readiness_score","label":"Growth Readiness Score","type":"number"},{"key":"growth_tier","label":"Growth Tier","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"growth_enablers","label":"Growth Enablers","type":"array"},{"key":"growth_barriers","label":"Growth Barriers","type":"array"},{"key":"strategic_recommendations","label":"Strategic Recommendations","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Category Analysis'
),

-- ─── industry_positioning ──────────────────────────────────────────────────
(
  'industry_positioning',
  'Industry Positioning Analysis – v2',
  'Assesses competitive position, market share, brand strength, and differentiation within the carrier''s peer set.',
  'You are a transportation industry positioning analyst. Assess the competitive positioning of {{company_name}}.

Market Position Data:
- Transport modes: {{transport_modes}}
- Market segment: {{market_segment}}
- Estimated market share: {{market_share_pct}}%
- Competitive advantages: {{competitive_advantages}}
- Key competitors: {{key_competitors}}
- Pricing position: {{pricing_position}}
- Brand recognition score: {{brand_score}} (1–5)
- Geographic coverage: {{geographic_coverage}}
- Specialisation depth: {{specialisation_depth}}

Industry Context:
{{industry_context}}

Return JSON with:
- positioning_score (number 0–100)
- competitive_tier ("niche"|"regional"|"mid_market"|"major"|"dominant")
- key_findings (array of strings, max 6)
- differentiation_factors (array): [{factor, strength_level, sustainability}]
- competitive_threats (array): [{threat, source, likelihood, mitigation}]
- positioning_recommendations (array): [{action, objective, timeframe}]',
  ARRAY['company_name','transport_modes','market_segment','market_share_pct','competitive_advantages','key_competitors','pricing_position','brand_score','geographic_coverage','specialisation_depth','industry_context'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"market_segment","label":"Market Segment","type":"string","required":true},{"key":"market_share_pct","label":"Estimated Market Share %","type":"number","required":false},{"key":"competitive_advantages","label":"Competitive Advantages","type":"string","required":false},{"key":"key_competitors","label":"Key Competitors","type":"string","required":false},{"key":"pricing_position","label":"Pricing Position","type":"string","required":false},{"key":"brand_score","label":"Brand Recognition Score (1-5)","type":"number","required":false},{"key":"geographic_coverage","label":"Geographic Coverage","type":"string","required":false},{"key":"specialisation_depth","label":"Specialisation Depth","type":"string","required":false},{"key":"industry_context","label":"Industry Context","type":"string","required":false}]'::jsonb,
  '[{"key":"positioning_score","label":"Positioning Score","type":"number"},{"key":"competitive_tier","label":"Competitive Tier","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"differentiation_factors","label":"Differentiation Factors","type":"array"},{"key":"competitive_threats","label":"Competitive Threats","type":"array"},{"key":"positioning_recommendations","label":"Positioning Recommendations","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Market & Industry'
),

-- ─── economic_conditions ───────────────────────────────────────────────────
(
  'economic_conditions',
  'Economic Conditions Analysis – v2',
  'Analyses macroeconomic and freight market conditions affecting the carrier''s outlook.',
  'You are a transportation economics analyst. Assess the economic conditions and freight market context relevant to {{company_name}}.

Economic Context:
- Transport modes: {{transport_modes}}
- Geographic markets: {{geographic_markets}}
- Current freight index: {{freight_index}}
- Fuel price trend: {{fuel_price_trend}}
- Driver availability index: {{driver_availability_index}}
- Capacity tightness: {{capacity_tightness}}
- GDP growth forecast: {{gdp_growth_forecast}}%
- Freight volume trend: {{freight_volume_trend}}

Macro Data:
{{macro_data}}

Return JSON with:
- economic_outlook_score (number 0–100, where 100 = most favourable)
- market_cycle_phase ("contraction"|"trough"|"expansion"|"peak")
- key_findings (array of strings, max 6)
- tailwinds (array): [{factor, impact_level, duration_estimate}]
- headwinds (array): [{factor, impact_level, mitigation_available}]
- mode_specific_outlook (array): [{mode, outlook, key_driver}]
- strategic_implications (array of strings)',
  ARRAY['company_name','transport_modes','geographic_markets','freight_index','fuel_price_trend','driver_availability_index','capacity_tightness','gdp_growth_forecast','freight_volume_trend','macro_data'],
  '[{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"geographic_markets","label":"Geographic Markets","type":"string","required":false},{"key":"freight_index","label":"Current Freight Index","type":"number","required":false},{"key":"fuel_price_trend","label":"Fuel Price Trend","type":"string","required":false},{"key":"driver_availability_index","label":"Driver Availability Index","type":"number","required":false},{"key":"capacity_tightness","label":"Capacity Tightness","type":"string","required":false},{"key":"gdp_growth_forecast","label":"GDP Growth Forecast %","type":"number","required":false},{"key":"freight_volume_trend","label":"Freight Volume Trend","type":"string","required":false},{"key":"macro_data","label":"Macro Economic Data","type":"json","required":false}]'::jsonb,
  '[{"key":"economic_outlook_score","label":"Economic Outlook Score","type":"number"},{"key":"market_cycle_phase","label":"Market Cycle Phase","type":"string"},{"key":"key_findings","label":"Key Findings","type":"array"},{"key":"tailwinds","label":"Tailwinds","type":"array"},{"key":"headwinds","label":"Headwinds","type":"array"},{"key":"mode_specific_outlook","label":"Mode-Specific Outlook","type":"array"},{"key":"strategic_implications","label":"Strategic Implications","type":"array"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Market & Industry'
),

-- ─── workflow_orchestrator ─────────────────────────────────────────────────
(
  'workflow_orchestrator',
  'Workflow Orchestrator – v2',
  'Plans and sequences multi-agent assessment workflows, resolving dependencies and optimising execution order.',
  'You are the TBHI assessment workflow orchestrator. Given the assessment state below, determine the optimal agent execution plan.

Assessment Context:
- Assessment ID: {{assessment_id}}
- Company: {{company_name}}
- Transport modes: {{transport_modes}}
- Current stage: {{current_stage}}
- Completed agents: {{completed_agents}}
- Available agents: {{available_agents}}
- Data quality score: {{data_quality_score}}
- Time constraint (minutes): {{time_constraint_minutes}}

Assessment Objectives:
{{assessment_objectives}}

Determine:
1. Which agents should run in the next execution batch
2. Which agents are blocked by missing dependencies
3. Optimal parallelisation groupings
4. Estimated completion timeline

Return JSON with:
- next_batch (array): [{agent_type, priority, estimated_duration_ms, dependencies_met}]
- blocked_agents (array): [{agent_type, blocking_dependency, resolution_action}]
- parallel_groups (array of arrays of agent_type strings)
- estimated_completion_minutes (number)
- orchestration_notes (string)',
  ARRAY['assessment_id','company_name','transport_modes','current_stage','completed_agents','available_agents','data_quality_score','time_constraint_minutes','assessment_objectives'],
  '[{"key":"assessment_id","label":"Assessment ID","type":"string","required":true},{"key":"company_name","label":"Company Name","type":"string","required":true},{"key":"transport_modes","label":"Transport Modes","type":"string","required":true},{"key":"current_stage","label":"Current Stage","type":"string","required":true},{"key":"completed_agents","label":"Completed Agents","type":"json","required":true},{"key":"available_agents","label":"Available Agents","type":"json","required":true},{"key":"data_quality_score","label":"Data Quality Score","type":"number","required":false},{"key":"time_constraint_minutes","label":"Time Constraint (minutes)","type":"number","required":false},{"key":"assessment_objectives","label":"Assessment Objectives","type":"string","required":false}]'::jsonb,
  '[{"key":"next_batch","label":"Next Execution Batch","type":"array"},{"key":"blocked_agents","label":"Blocked Agents","type":"array"},{"key":"parallel_groups","label":"Parallel Groups","type":"array"},{"key":"estimated_completion_minutes","label":"Estimated Completion (minutes)","type":"number"},{"key":"orchestration_notes","label":"Orchestration Notes","type":"string"}]'::jsonb,
  'active', 2, true, true,
  ARRAY['all'], 'Synthesis'
)

ON CONFLICT DO NOTHING;

-- Archive the old intake_summary v1 stub now that v2 exists for intake_summary
UPDATE ai_prompt_library
SET status = 'archived', is_active = false
WHERE agent_type = 'intake_summary' AND version = 1;

-- Archive data_quality v1 stub
UPDATE ai_prompt_library
SET status = 'archived', is_active = false
WHERE agent_type = 'data_quality' AND version = 1 AND required_inputs = '[]'::jsonb;
