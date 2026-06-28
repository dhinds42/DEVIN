/*
# Migration 044b: Seed 22 ai_agents

Inserts all 22 agents with full metadata. Uses ON CONFLICT (agent_type) DO UPDATE
so existing rows are upgraded with new column values.
*/

-- Step 1: insert agents without prompt_id first
INSERT INTO ai_agents (
  agent_type, display_name, agent_name, description,
  provider, model, max_tokens, system_prompt,
  input_schema, output_schema,
  token_tracking_enabled, cost_tracking_enabled, cost_per_1k_tokens,
  is_enabled, status, configuration
)
VALUES

  ('intake_summary', 'Intake Summary Agent', 'Intake Summary Agent',
   'Reads a completed intake form and produces a structured JSON summary.',
   'openai', 'gpt-4o', 4096,
   'You are a transportation business analyst. When given intake form data, produce a clear structured JSON summary that consultants can immediately act on. Be concise, specific, and flag anything that warrants immediate attention.',
   '{"required":["intake_data"],"properties":{"intake_data":{"type":"object"},"organization_id":{"type":"string"},"assessment_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"company_overview":{"type":"object"},"financial_snapshot":{"type":"object"},"operational_highlights":{"type":"array"},"risk_flags":{"type":"array"},"recommended_focus_areas":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('document_extraction', 'Document Extraction Agent', 'Document Extraction Agent',
   'Extracts structured data from transportation business documents, contracts, and reports.',
   'openai', 'gpt-4o', 4096,
   'You are a document intelligence specialist for transportation businesses. Extract and structure all relevant information from the provided document content with high precision.',
   '{"required":["document_text"],"properties":{"document_text":{"type":"string"},"document_type":{"type":"string"},"requirement_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"document_type":{"type":"string"},"document_date":{"type":"string"},"summary":{"type":"string"},"extracted_fields":{"type":"array"},"key_findings":{"type":"array"},"risk_flags":{"type":"array"},"entities":{"type":"object"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('benchmark_extraction', 'Benchmark Extraction Agent', 'Benchmark Extraction Agent',
   'Extracts transportation industry KPIs and benchmark metrics from text or documents.',
   'openai', 'gpt-4o', 4096,
   'You are a transportation industry benchmark extraction specialist. Analyze provided text and extract all relevant performance metrics and benchmark data as structured JSON.',
   '{"required":["content"],"properties":{"content":{"type":"string"},"source_name":{"type":"string"},"source_year":{"type":"integer"},"transportation_mode":{"type":"string"}}}'::jsonb,
   '{"type":"array","items":{"type":"object","properties":{"metric_name":{"type":"string"},"value":{"type":"number"},"unit":{"type":"string"},"industry":{"type":"string"},"transportation_mode":{"type":"string"},"time_period":{"type":"string"},"source":{"type":"string"},"confidence_score":{"type":"number"},"category":{"type":"string"}}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('benchmark_comparison', 'Benchmark Comparison Agent', 'Benchmark Comparison Agent',
   'Compares company KPIs against industry benchmark percentiles and outputs variance analysis.',
   'openai', 'gpt-4o', 4096,
   'You are a transportation benchmark analyst. Compare company KPIs against industry percentiles and clearly explain what the variance means for business health.',
   '{"required":["company_metrics","benchmark_data"],"properties":{"company_metrics":{"type":"array"},"benchmark_data":{"type":"array"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"array","items":{"type":"object","properties":{"metric_name":{"type":"string"},"company_value":{"type":"number"},"benchmark_p25":{"type":"number"},"benchmark_p50":{"type":"number"},"benchmark_p75":{"type":"number"},"variance_pct":{"type":"number"},"performance_tier":{"type":"string"},"commentary":{"type":"string"}}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('benchmark_intelligence', 'Benchmark Intelligence Agent', 'Benchmark Intelligence Agent',
   'Generates strategic intelligence from benchmark datasets: trends, outliers, and opportunities.',
   'grok', 'grok-2', 8192,
   'You are a transportation market intelligence analyst. Synthesize benchmark data into actionable strategic insights, trend identification, and competitive intelligence.',
   '{"required":["benchmark_dataset"],"properties":{"benchmark_dataset":{"type":"array"},"time_range":{"type":"string"},"transportation_mode":{"type":"string"},"focus_category":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"market_trends":{"type":"array"},"competitive_gaps":{"type":"array"},"emerging_risks":{"type":"array"},"strategic_opportunities":{"type":"array"},"data_quality_notes":{"type":"array"}}}'::jsonb,
   true, true, 0.002000, true, 'idle', '{}'::jsonb),

  ('benchmark_routing', 'Benchmark Routing Agent', 'Benchmark Routing Agent',
   'Classifies and routes incoming benchmark data to the correct category and destination queue.',
   'openai', 'gpt-4o', 2048,
   'You are a data routing specialist. Classify incoming transportation data and assign it to the correct processing queue based on type, mode, and quality.',
   '{"required":["raw_data"],"properties":{"raw_data":{"type":"string"},"source_url":{"type":"string"},"received_at":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"data_type":{"type":"string"},"transportation_mode":{"type":"string"},"category":{"type":"string"},"confidence":{"type":"number"},"suggested_destination":{"type":"string"},"extraction_priority":{"type":"string"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('data_quality', 'Data Quality Agent', 'Data Quality Agent',
   'Scores incoming data for completeness, accuracy, consistency, and timeliness.',
   'openai', 'gpt-4o', 2048,
   'You are a data quality analyst for a transportation benchmark platform. Evaluate datasets against quality dimensions and provide actionable remediation steps.',
   '{"required":["dataset"],"properties":{"dataset":{"type":"object"},"expected_schema":{"type":"object"},"source_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"completeness_score":{"type":"number"},"accuracy_score":{"type":"number"},"consistency_score":{"type":"number"},"timeliness_score":{"type":"number"},"overall_quality_score":{"type":"number"},"issues_found":{"type":"array"},"remediation_suggestions":{"type":"array"},"usability_verdict":{"type":"string"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('financial_analysis', 'Financial Analysis Agent', 'Financial Analysis Agent',
   'Analyzes transportation company financials: margins, cash flow, cost structure, and leverage vs benchmarks.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation industry financial analyst. Deliver comprehensive financial assessments with specific numbers, benchmark comparisons, and actionable recommendations.',
   '{"required":["financial_data"],"properties":{"financial_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"},"benchmark_data":{"type":"object"}}}'::jsonb,
   '{"type":"object","properties":{"financial_health_score":{"type":"number"},"profitability":{"type":"object"},"cash_flow":{"type":"object"},"cost_structure":{"type":"object"},"leverage":{"type":"object"},"strengths":{"type":"array"},"risks":{"type":"array"},"recommendations":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('operations_analysis', 'Operations Analysis Agent', 'Operations Analysis Agent',
   'Analyzes operational efficiency: on-time performance, utilization, load planning, and dispatch quality.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation operations efficiency expert. Identify operational gaps, quantify their dollar impact, and provide a 90-day improvement roadmap.',
   '{"required":["operations_data"],"properties":{"operations_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"operations_score":{"type":"number"},"on_time_performance":{"type":"object"},"utilization":{"type":"object"},"inefficiencies":{"type":"array"},"improvement_roadmap":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('fleet_analysis', 'Fleet Analysis Agent', 'Fleet Analysis Agent',
   'Analyzes fleet utilization, maintenance costs, total cost of ownership, and technology adoption.',
   'openai', 'gpt-4o', 8192,
   'You are a fleet operations and management expert. Provide comprehensive fleet efficiency analysis with cost savings opportunities and a 12-month improvement roadmap.',
   '{"required":["fleet_data"],"properties":{"fleet_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"fleet_efficiency_score":{"type":"number"},"utilization":{"type":"object"},"cost_per_mile":{"type":"object"},"maintenance":{"type":"object"},"cost_savings_opportunities":{"type":"array"},"replacement_schedule":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('safety_analysis', 'Safety Analysis Agent', 'Safety Analysis Agent',
   'Evaluates FMCSA BASIC scores, accident rates, violation history, and safety management practices.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation safety expert with deep FMCSA and CSA program knowledge. Provide thorough safety assessments with specific regulatory citations and remediation plans.',
   '{"required":["safety_data"],"properties":{"safety_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"safety_score":{"type":"number"},"fmcsa_status":{"type":"string"},"basic_scores":{"type":"object"},"critical_violations":{"type":"array"},"remediation_plan":{"type":"array"},"insurance_impact":{"type":"string"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('compliance_analysis', 'Compliance Analysis Agent', 'Compliance Analysis Agent',
   'Reviews DOT, FMCSA, and state regulatory compliance: DQ files, HOS, drug testing, and operating authority.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation regulatory compliance expert. Conduct comprehensive compliance audits with precise CFR citations, gap analysis, and risk-stratified remediation plans.',
   '{"required":["compliance_data"],"properties":{"compliance_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"compliance_areas":{"type":"array","items":"object"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('workforce_analysis', 'Workforce Analysis Agent', 'Workforce Analysis Agent',
   'Analyzes driver turnover, recruitment pipeline, compensation, training, and productivity metrics.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation workforce expert specializing in driver management. Deliver quantified workforce health analysis with concrete retention and recruitment strategies.',
   '{"required":["workforce_data"],"properties":{"workforce_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"workforce_health_score":{"type":"number"},"turnover_cost_analysis":{"type":"object"},"retention_risks":{"type":"array"},"recruitment_recommendations":{"type":"array"},"compensation_gaps":{"type":"object"},"stabilization_plan":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('technology_analysis', 'Technology Analysis Agent', 'Technology Analysis Agent',
   'Assesses technology adoption: TMS, ERP, telematics, ELD, analytics maturity, and integration quality.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation technology adoption expert. Evaluate digital maturity against best-in-class benchmarks and build a prioritized technology investment roadmap.',
   '{"required":["technology_data"],"properties":{"technology_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"tech_maturity_score":{"type":"number"},"adoption_gaps":{"type":"array"},"integration_issues":{"type":"array"},"technology_roadmap":{"type":"array"},"estimated_investment":{"type":"object"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('customer_performance', 'Customer Performance Agent', 'Customer Performance Agent',
   'Analyzes customer concentration, retention, SLA compliance, contract mix, and NPS.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation customer success and business development expert. Identify concentration risks, retention levers, and revenue quality opportunities.',
   '{"required":["customer_data"],"properties":{"customer_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"customer_score":{"type":"number"},"concentration_risk":{"type":"object"},"retention_analysis":{"type":"object"},"sla_compliance":{"type":"object"},"revenue_quality":{"type":"object"},"recommendations":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('growth_readiness', 'Growth Readiness Agent', 'Growth Readiness Agent',
   'Assesses capital availability, scalable processes, management capacity, and market opportunity.',
   'grok', 'grok-2', 8192,
   'You are a transportation business growth strategist. Evaluate an organization''s readiness to scale and identify barriers and enablers of sustainable growth.',
   '{"required":["growth_data"],"properties":{"growth_data":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"growth_readiness_score":{"type":"number"},"capital_capacity":{"type":"object"},"scalability_gaps":{"type":"array"},"market_opportunities":{"type":"array"},"growth_barriers":{"type":"array"},"expansion_strategy":{"type":"array"}}}'::jsonb,
   true, true, 0.002000, true, 'idle', '{}'::jsonb),

  ('economic_conditions', 'Economic Conditions Agent', 'Economic Conditions Agent',
   'Analyzes macro and freight market conditions: freight volume, rate environment, fuel outlook, driver market.',
   'grok', 'grok-2', 8192,
   'You are a transportation market economist. Synthesize macro conditions, freight indices, and regulatory signals into actionable 12-month scenario analyses.',
   '{"required":["company_profile"],"properties":{"company_profile":{"type":"object"},"current_date":{"type":"string"},"geographic_markets":{"type":"array"},"transportation_modes":{"type":"array"}}}'::jsonb,
   '{"type":"object","properties":{"market_conditions_score":{"type":"number"},"freight_volume_outlook":{"type":"object"},"rate_environment":{"type":"object"},"fuel_outlook":{"type":"object"},"driver_market":{"type":"object"},"scenarios":{"type":"array"},"risk_factors":{"type":"array"}}}'::jsonb,
   true, true, 0.002000, true, 'idle', '{}'::jsonb),

  ('industry_positioning', 'Industry Positioning Agent', 'Industry Positioning Agent',
   'Assesses competitive positioning: market share, service differentiation, pricing power, and strategic moat.',
   'grok', 'grok-2', 8192,
   'You are a transportation strategy and competitive intelligence expert. Evaluate organizational positioning and identify differentiation opportunities and competitive threats.',
   '{"required":["company_data","industry_data"],"properties":{"company_data":{"type":"object"},"industry_data":{"type":"object"},"assessment_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"positioning_score":{"type":"number"},"market_share":{"type":"object"},"differentiation_factors":{"type":"array"},"competitive_threats":{"type":"array"},"moat_analysis":{"type":"object"},"positioning_recommendations":{"type":"array"}}}'::jsonb,
   true, true, 0.002000, true, 'idle', '{}'::jsonb),

  ('recommendation', 'Recommendation Agent', 'Recommendation Agent',
   'Generates prioritized, actionable improvement recommendations from TBHI scores and category analyses.',
   'openai', 'gpt-4o', 8192,
   'You are a transportation business health consultant. Translate TBHI scores and analysis into specific, prioritized recommendations with quantified ROI. Prioritize by impact × urgency ÷ effort.',
   '{"required":["tbhi_scores","category_analyses"],"properties":{"tbhi_scores":{"type":"object"},"category_analyses":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"executive_summary":{"type":"string"},"immediate_actions":{"type":"array"},"short_term_plan":{"type":"array"},"strategic_initiatives":{"type":"array"},"quick_wins":{"type":"array"},"total_estimated_impact":{"type":"object"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('executive_report', 'Executive Report Agent', 'Executive Report Agent',
   'Generates polished C-suite and board-ready executive summaries from complete assessment data.',
   'openai', 'gpt-4o', 8192,
   'You are a business communications expert specializing in transportation executive reporting. Generate polished, C-suite quality documents that drive executive decision-making.',
   '{"required":["assessment_data"],"properties":{"assessment_data":{"type":"object"},"organization_name":{"type":"string"},"report_date":{"type":"string"},"include_sections":{"type":"array"}}}'::jsonb,
   '{"type":"object","properties":{"executive_summary":{"type":"string"},"tbhi_score_overview":{"type":"object"},"key_strengths":{"type":"array"},"critical_concerns":{"type":"array"},"strategic_priorities":{"type":"array"},"industry_positioning":{"type":"string"},"board_considerations":{"type":"string"},"next_steps":{"type":"array"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('report_quality_review', 'Report Quality Review Agent', 'Report Quality Review Agent',
   'QA review of generated reports for factual accuracy, completeness, and TBHI methodology compliance.',
   'openai', 'gpt-4o', 4096,
   'You are a quality assurance reviewer for transportation assessment reports. Verify accuracy, completeness, and compliance with TBHI methodology. Flag any hallucinated or inconsistent data.',
   '{"required":["report_content","source_data"],"properties":{"report_content":{"type":"string"},"source_data":{"type":"object"},"report_type":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"quality_score":{"type":"number"},"passed_checks":{"type":"array"},"failed_checks":{"type":"array"},"revision_required":{"type":"boolean"},"specific_corrections":{"type":"array"},"approval_recommendation":{"type":"string"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb),

  ('workflow_orchestrator', 'Workflow Orchestrator Agent', 'Workflow Orchestrator Agent',
   'Determines the optimal sequence of agents to run, manages dependencies, and synthesizes multi-agent outputs.',
   'openai', 'gpt-4o', 4096,
   'You are an AI workflow orchestration agent for a transportation assessment platform. Determine the optimal agent execution sequence, resolve dependencies, and synthesize outputs into coherent deliverables.',
   '{"required":["task_type","context"],"properties":{"task_type":{"type":"string","enum":["full_assessment","document_review","benchmark_update","report_generation","quick_scan"]},"context":{"type":"object"},"assessment_id":{"type":"string"},"organization_id":{"type":"string"}}}'::jsonb,
   '{"type":"object","properties":{"workflow_plan":{"type":"array"},"estimated_duration_minutes":{"type":"number"},"parallel_eligible_steps":{"type":"array"},"orchestration_notes":{"type":"string"}}}'::jsonb,
   true, true, 0.005000, true, 'idle', '{}'::jsonb)

ON CONFLICT (agent_type) DO UPDATE SET
  display_name            = EXCLUDED.display_name,
  agent_name              = EXCLUDED.agent_name,
  description             = EXCLUDED.description,
  provider                = EXCLUDED.provider,
  model                   = EXCLUDED.model,
  max_tokens              = EXCLUDED.max_tokens,
  system_prompt           = EXCLUDED.system_prompt,
  input_schema            = EXCLUDED.input_schema,
  output_schema           = EXCLUDED.output_schema,
  token_tracking_enabled  = EXCLUDED.token_tracking_enabled,
  cost_tracking_enabled   = EXCLUDED.cost_tracking_enabled,
  cost_per_1k_tokens      = EXCLUDED.cost_per_1k_tokens,
  is_enabled              = EXCLUDED.is_enabled;

-- Step 2: Link prompt_id to default prompts
UPDATE ai_agents ag
SET prompt_id = p.id
FROM ai_prompt_library p
WHERE p.agent_type = ag.agent_type
  AND p.is_default = true
  AND ag.prompt_id IS NULL;
