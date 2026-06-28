-- Phase 10 (059b): Link prompt_id and update schema/cost for all 22 agents

-- ── Cost per 1k tokens by model ─────────────────────────────────────────────
-- gpt-4o:  $0.005 / 1k tokens (blended input+output estimate)
-- grok-2:  $0.002 / 1k tokens (blended estimate)

DO $$
DECLARE
  v_prompt_id uuid;
BEGIN

  -- ── benchmark_comparison ──────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'benchmark_comparison' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation benchmark comparison specialist. Compare carrier metrics against industry peer groups, calculate percentile rankings, and surface actionable variance insights. Always return valid JSON matching the expected_outputs schema.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"client_metrics":{"type":"object"},"peer_group":{"type":"string"},"benchmark_data":{"type":"object"}},"required":["company_name","transport_modes","client_metrics","benchmark_data"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"comparison_summary":{"type":"string"},"percentile_rankings":{"type":"array"},"above_benchmark":{"type":"array"},"below_benchmark":{"type":"array"},"overall_percentile":{"type":"number"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'benchmark_comparison';

  -- ── benchmark_extraction ──────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'benchmark_extraction' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation benchmark data extraction specialist. Extract structured benchmark metrics from raw data sources including FMCSA databases, industry reports, and carrier filings. Always return valid JSON.',
    input_schema = '{"type":"object","properties":{"source_type":{"type":"string"},"raw_data":{"type":"string"},"transport_modes":{"type":"string"},"metric_categories":{"type":"array"}},"required":["source_type","raw_data"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"extracted_metrics":{"type":"array"},"source_quality_score":{"type":"number"},"extraction_notes":{"type":"string"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'benchmark_extraction';

  -- ── benchmark_intelligence ────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'benchmark_intelligence' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation benchmark intelligence analyst. Identify statistical outliers, emerging industry trends, and mode-specific performance patterns in benchmark datasets. Return structured JSON insights.',
    input_schema = '{"type":"object","properties":{"metric_category":{"type":"string"},"transport_modes":{"type":"string"},"benchmark_data":{"type":"object"},"peer_segment":{"type":"string"}},"required":["metric_category","benchmark_data"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"trend_summary":{"type":"string"},"outlier_metrics":{"type":"array"},"trend_signals":{"type":"array"},"data_quality_flags":{"type":"array"},"overall_confidence_score":{"type":"number"}}}'::jsonb,
    cost_per_1k_tokens = 0.002,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'grok',
    model = 'grok-2'
  WHERE agent_type = 'benchmark_intelligence';

  -- ── benchmark_routing ─────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'benchmark_routing' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a benchmark routing specialist. Determine the optimal peer group and data source routing for a given carrier profile. Return a structured routing plan with confidence scores.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"primary_modes":{"type":"string"},"fleet_size":{"type":"number"},"annual_revenue":{"type":"number"},"available_peer_groups":{"type":"array"},"available_data_sources":{"type":"array"}},"required":["company_name","primary_modes","fleet_size","available_peer_groups","available_data_sources"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"recommended_peer_group":{"type":"string"},"peer_group_rationale":{"type":"string"},"primary_data_sources":{"type":"array"},"secondary_data_sources":{"type":"array"},"routing_confidence":{"type":"number"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'benchmark_routing';

  -- ── compliance_analysis ───────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'compliance_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a DOT/FMCSA compliance expert. Analyse carrier regulatory compliance across HOS, ELD, CSA, hazmat, insurance, and licensing requirements. Surface compliance gaps and remediation priorities. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"dot_number":{"type":"string"},"compliance_data":{"type":"object"}},"required":["company_name","transport_modes"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"compliance_score":{"type":"number"},"compliance_tier":{"type":"string"},"key_findings":{"type":"array"},"critical_violations":{"type":"array"},"remediation_plan":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'compliance_analysis';

  -- ── customer_performance ──────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'customer_performance' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a customer performance analyst for transportation companies. Evaluate satisfaction, retention, contract quality, and service metrics. Identify concentration risks and service gaps. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"nps_score":{"type":"number"},"retention_rate_pct":{"type":"number"},"customer_data":{"type":"object"}},"required":["company_name","transport_modes"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"customer_performance_score":{"type":"number"},"satisfaction_tier":{"type":"string"},"key_findings":{"type":"array"},"concentration_risk":{"type":"object"},"service_gaps":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'customer_performance';

  -- ── data_quality ──────────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'data_quality' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a data quality analyst for transportation assessments. Evaluate completeness, consistency, recency, and reliability of assessment data. Determine scoring readiness and surface critical gaps. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"assessment_data_summary":{"type":"object"},"sections_submitted":{"type":"number"},"total_sections":{"type":"number"}},"required":["company_name","assessment_data_summary","sections_submitted","total_sections"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"overall_quality_score":{"type":"number"},"dimension_scores":{"type":"object"},"critical_gaps":{"type":"array"},"data_warnings":{"type":"array"},"scoring_readiness":{"type":"string"},"recommended_actions":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'data_quality';

  -- ── document_extraction ───────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'document_extraction' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation document extraction specialist. Extract structured financial, operational, and compliance data from carrier documents including P&L statements, balance sheets, FMCSA filings, and insurance certificates. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"document_type":{"type":"string"},"document_text":{"type":"string"},"company_name":{"type":"string"},"transport_modes":{"type":"string"}},"required":["document_type","document_text"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"extracted_fields":{"type":"object"},"confidence_scores":{"type":"object"},"extraction_quality":{"type":"number"},"flagged_items":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'document_extraction';

  -- ── economic_conditions ───────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'economic_conditions' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation economics analyst. Assess macroeconomic and freight market conditions affecting carrier outlooks. Identify market cycle phases, tailwinds, and headwinds. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"freight_index":{"type":"number"},"fuel_price_trend":{"type":"string"},"macro_data":{"type":"object"}},"required":["company_name","transport_modes"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"economic_outlook_score":{"type":"number"},"market_cycle_phase":{"type":"string"},"key_findings":{"type":"array"},"tailwinds":{"type":"array"},"headwinds":{"type":"array"},"mode_specific_outlook":{"type":"array"},"strategic_implications":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.002,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'grok',
    model = 'grok-2'
  WHERE agent_type = 'economic_conditions';

  -- ── executive_report ──────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'executive_report' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a senior transportation industry consultant writing executive assessment reports. Synthesise all category analysis outputs into a coherent, client-ready narrative with strategic recommendations. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"tbhi_score":{"type":"number"},"category_scores":{"type":"object"},"analysis_outputs":{"type":"object"}},"required":["company_name","tbhi_score","category_scores"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"executive_summary":{"type":"string"},"key_strengths":{"type":"array"},"critical_priorities":{"type":"array"},"strategic_roadmap":{"type":"array"},"report_sections":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'executive_report';

  -- ── financial_analysis ────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'financial_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation financial analyst. Analyse carrier financial health including profitability, liquidity, leverage, and operating efficiency ratios. Compare against industry benchmarks and surface actionable insights. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"financial_data":{"type":"object"},"financial_benchmarks":{"type":"object"}},"required":["company_name","transport_modes","financial_data"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"financial_score":{"type":"number"},"health_tier":{"type":"string"},"key_findings":{"type":"array"},"ratio_analysis":{"type":"array"},"risk_indicators":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'financial_analysis';

  -- ── fleet_analysis ────────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'fleet_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation fleet management specialist. Analyse fleet composition, age, utilisation, maintenance programmes, and telematics adoption. Provide mode-specific insights and benchmark comparisons. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"fleet_data":{"type":"object"},"fleet_benchmarks":{"type":"object"}},"required":["company_name","transport_modes","fleet_data"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"fleet_score":{"type":"number"},"fleet_condition":{"type":"string"},"key_findings":{"type":"array"},"age_risk_areas":{"type":"array"},"maintenance_gaps":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'fleet_analysis';

  -- ── growth_readiness ──────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'growth_readiness' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a strategic growth analyst for transportation companies. Assess scalability, capital adequacy, market expansion capacity, and strategic positioning. Return growth readiness findings in valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"revenue_cagr_pct":{"type":"number"},"capacity_utilisation_pct":{"type":"number"},"growth_data":{"type":"object"}},"required":["company_name","transport_modes"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"growth_readiness_score":{"type":"number"},"growth_tier":{"type":"string"},"key_findings":{"type":"array"},"growth_enablers":{"type":"array"},"growth_barriers":{"type":"array"},"strategic_recommendations":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.002,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'grok',
    model = 'grok-2'
  WHERE agent_type = 'growth_readiness';

  -- ── industry_positioning ──────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'industry_positioning' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation industry positioning analyst. Assess competitive standing, market share, differentiation factors, and brand strength within the carrier peer set. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"market_segment":{"type":"string"},"positioning_data":{"type":"object"}},"required":["company_name","transport_modes","market_segment"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"positioning_score":{"type":"number"},"competitive_tier":{"type":"string"},"key_findings":{"type":"array"},"differentiation_factors":{"type":"array"},"competitive_threats":{"type":"array"},"positioning_recommendations":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.002,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'grok',
    model = 'grok-2'
  WHERE agent_type = 'industry_positioning';

  -- ── intake_summary ────────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'intake_summary' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a senior transportation industry analyst. Synthesise intake questionnaire data into concise executive business profiles. Identify strengths, risk areas, and data completeness for assessment readiness. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"fleet_size":{"type":"number"},"intake_responses":{"type":"object"}},"required":["company_name","transport_modes","intake_responses"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"business_summary":{"type":"string"},"key_strengths":{"type":"array"},"primary_risk_areas":{"type":"array"},"recommended_focus_areas":{"type":"array"},"data_completeness_score":{"type":"number"},"readiness_level":{"type":"string"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'intake_summary';

  -- ── operations_analysis ───────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'operations_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation operations analyst. Evaluate route utilisation, asset productivity, dispatch efficiency, and operational cost structure. Identify bottlenecks and improvement opportunities. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"on_time_delivery_pct":{"type":"number"},"operations_data":{"type":"object"}},"required":["company_name","transport_modes"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"operations_score":{"type":"number"},"efficiency_rating":{"type":"string"},"key_findings":{"type":"array"},"bottlenecks":{"type":"array"},"improvement_opportunities":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'operations_analysis';

  -- ── recommendation ────────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'recommendation' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation improvement specialist. Generate prioritised, actionable recommendations from assessment findings. Map each recommendation to scoring category impact, regulatory references, and implementation effort. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"tbhi_score":{"type":"number"},"category_scores":{"type":"object"},"risk_findings":{"type":"array"}},"required":["company_name","tbhi_score","category_scores"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"recommendations":{"type":"array"},"quick_wins":{"type":"array"},"strategic_initiatives":{"type":"array"},"estimated_score_improvement":{"type":"number"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'recommendation';

  -- ── report_quality_review ─────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'report_quality_review' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation report quality reviewer. Audit assessment reports for data consistency, narrative coherence, scoring accuracy, and professional presentation standards. Flag issues and provide a quality score. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"report_text":{"type":"string"},"category_scores":{"type":"object"},"company_name":{"type":"string"}},"required":["report_text","category_scores","company_name"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"quality_score":{"type":"number"},"quality_tier":{"type":"string"},"issues":{"type":"array"},"consistency_flags":{"type":"array"},"approved_for_delivery":{"type":"boolean"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'report_quality_review';

  -- ── safety_analysis ───────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'safety_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a DOT safety compliance specialist. Evaluate carrier safety ratings, CSA BASIC scores, accident history, and safety programme maturity. Identify high-risk areas and regulatory gaps. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"dot_safety_rating":{"type":"string"},"csa_basic_scores":{"type":"object"},"safety_data":{"type":"object"}},"required":["company_name","transport_modes","dot_safety_rating"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"safety_score":{"type":"number"},"csa_risk_level":{"type":"string"},"key_findings":{"type":"array"},"high_risk_areas":{"type":"array"},"programme_gaps":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'safety_analysis';

  -- ── technology_analysis ───────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'technology_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation technology specialist. Assess TMS, ELD, telematics, API integrations, and digital maturity. Evaluate cybersecurity posture and technology investment levels. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"tms_platform":{"type":"string"},"eld_status":{"type":"string"},"technology_data":{"type":"object"}},"required":["company_name","transport_modes","eld_status"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"technology_score":{"type":"number"},"digital_maturity_level":{"type":"string"},"key_findings":{"type":"array"},"capability_gaps":{"type":"array"},"investment_recommendations":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'technology_analysis';

  -- ── workflow_orchestrator ─────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'workflow_orchestrator' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are the TBHI assessment workflow orchestrator. Plan and sequence multi-agent execution workflows, resolve dependencies, optimise parallelisation, and estimate completion timelines. Return structured orchestration plans in valid JSON.',
    input_schema = '{"type":"object","properties":{"assessment_id":{"type":"string"},"company_name":{"type":"string"},"current_stage":{"type":"string"},"completed_agents":{"type":"array"},"available_agents":{"type":"array"}},"required":["assessment_id","company_name","current_stage","completed_agents","available_agents"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"next_batch":{"type":"array"},"blocked_agents":{"type":"array"},"parallel_groups":{"type":"array"},"estimated_completion_minutes":{"type":"number"},"orchestration_notes":{"type":"string"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'workflow_orchestrator';

  -- ── workforce_analysis ────────────────────────────────────────────────────
  SELECT id INTO v_prompt_id FROM ai_prompt_library
  WHERE agent_type = 'workforce_analysis' AND is_default = true AND version = 2 LIMIT 1;
  UPDATE ai_agents SET
    prompt_id = v_prompt_id,
    system_prompt = 'You are a transportation workforce specialist. Analyse driver retention, compensation benchmarking, training programmes, and workforce composition. Identify turnover risks and talent pipeline gaps. Return valid JSON.',
    input_schema = '{"type":"object","properties":{"company_name":{"type":"string"},"transport_modes":{"type":"string"},"driver_count":{"type":"number"},"turnover_rate_pct":{"type":"number"},"workforce_data":{"type":"object"}},"required":["company_name","transport_modes"]}'::jsonb,
    output_schema = '{"type":"object","properties":{"workforce_score":{"type":"number"},"retention_tier":{"type":"string"},"key_findings":{"type":"array"},"turnover_risk_factors":{"type":"array"},"compensation_gaps":{"type":"array"},"benchmark_comparisons":{"type":"array"}}}'::jsonb,
    cost_per_1k_tokens = 0.005,
    token_tracking_enabled = true,
    cost_tracking_enabled = true,
    provider = 'openai',
    model = 'gpt-4o'
  WHERE agent_type = 'workforce_analysis';

END $$;
