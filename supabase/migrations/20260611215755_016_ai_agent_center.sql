-- ============================================================
-- Migration 016: AI Agent Center
-- ============================================================

-- ── ai_agents: 9 configurable agent definitions ──

CREATE TABLE IF NOT EXISTS ai_agents (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  agent_type        TEXT NOT NULL UNIQUE
    CHECK (agent_type IN (
      'benchmark_extraction','document_extraction','financial_analysis',
      'fleet_analysis','safety_analysis','compliance_analysis',
      'workforce_analysis','recommendation','executive_report'
    )),
  display_name      TEXT NOT NULL,
  description       TEXT,
  system_prompt     TEXT NOT NULL,

  model             TEXT NOT NULL DEFAULT 'claude-opus-4-7',
  max_tokens        INTEGER NOT NULL DEFAULT 4096
    CHECK (max_tokens > 0 AND max_tokens <= 128000),

  is_enabled        BOOLEAN NOT NULL DEFAULT true,
  status            TEXT NOT NULL DEFAULT 'idle'
    CHECK (status IN ('idle','running','error')),

  last_run_at       TIMESTAMPTZ,
  total_runs        INTEGER NOT NULL DEFAULT 0,
  avg_duration_ms   INTEGER,
  configuration     JSONB NOT NULL DEFAULT '{}',

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_agents_type   ON ai_agents(agent_type);
CREATE INDEX IF NOT EXISTS idx_ai_agents_status ON ai_agents(status);

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_ai_agents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ai_agents_updated_at ON ai_agents;
CREATE TRIGGER trg_ai_agents_updated_at
  BEFORE UPDATE ON ai_agents
  FOR EACH ROW EXECUTE FUNCTION set_ai_agents_updated_at();

-- RLS
ALTER TABLE ai_agents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_ai_agents" ON ai_agents FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "insert_ai_agents" ON ai_agents FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "update_ai_agents" ON ai_agents FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

CREATE POLICY "delete_ai_agents" ON ai_agents FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

GRANT SELECT, INSERT, UPDATE ON ai_agents TO authenticated;

-- ── ai_prompt_library ──

CREATE TABLE IF NOT EXISTS ai_prompt_library (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_type    TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  prompt_text   TEXT NOT NULL,
  variables     TEXT[] DEFAULT '{}',
  version       INTEGER NOT NULL DEFAULT 1,
  is_default    BOOLEAN NOT NULL DEFAULT false,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_by    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_prompt_agent_type ON ai_prompt_library(agent_type);
CREATE INDEX IF NOT EXISTS idx_ai_prompt_default    ON ai_prompt_library(agent_type) WHERE is_default = true;

CREATE OR REPLACE FUNCTION set_ai_prompt_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ai_prompt_updated_at ON ai_prompt_library;
CREATE TRIGGER trg_ai_prompt_updated_at
  BEFORE UPDATE ON ai_prompt_library
  FOR EACH ROW EXECUTE FUNCTION set_ai_prompt_updated_at();

ALTER TABLE ai_prompt_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_ai_prompts" ON ai_prompt_library FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "insert_ai_prompts" ON ai_prompt_library FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "update_ai_prompts" ON ai_prompt_library FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));

CREATE POLICY "delete_ai_prompts" ON ai_prompt_library FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON ai_prompt_library TO authenticated;

-- ── ai_agent_runs ──

CREATE TABLE IF NOT EXISTS ai_agent_runs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  agent_id          UUID NOT NULL REFERENCES ai_agents(id) ON DELETE CASCADE,
  agent_type        TEXT NOT NULL,
  prompt_id         UUID REFERENCES ai_prompt_library(id) ON DELETE SET NULL,

  status            TEXT NOT NULL DEFAULT 'running'
    CHECK (status IN ('running','completed','failed','cancelled')),

  input_text        TEXT,
  input_data        JSONB,
  output_text       TEXT,
  structured_output JSONB,

  model_used        TEXT,
  prompt_tokens     INTEGER,
  completion_tokens INTEGER,
  total_tokens      INTEGER,
  duration_ms       INTEGER,

  error_message     TEXT,
  assessment_id     UUID REFERENCES assessments(id) ON DELETE SET NULL,
  organization_id   UUID REFERENCES organizations(id) ON DELETE SET NULL,
  initiated_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_runs_agent_id    ON ai_agent_runs(agent_id);
CREATE INDEX IF NOT EXISTS idx_ai_runs_agent_type  ON ai_agent_runs(agent_type);
CREATE INDEX IF NOT EXISTS idx_ai_runs_status      ON ai_agent_runs(status);
CREATE INDEX IF NOT EXISTS idx_ai_runs_org         ON ai_agent_runs(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_runs_created     ON ai_agent_runs(created_at DESC);

ALTER TABLE ai_agent_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_ai_runs" ON ai_agent_runs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
    OR (
      organization_id IS NOT NULL
      AND organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "insert_ai_runs" ON ai_agent_runs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

CREATE POLICY "update_ai_runs" ON ai_agent_runs FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant')));

GRANT SELECT, INSERT, UPDATE ON ai_agent_runs TO authenticated;

-- ── ai_agent_outputs ──

CREATE TABLE IF NOT EXISTS ai_agent_outputs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          UUID NOT NULL REFERENCES ai_agent_runs(id) ON DELETE CASCADE,
  agent_type      TEXT NOT NULL,
  output_type     TEXT NOT NULL DEFAULT 'analysis'
    CHECK (output_type IN ('analysis','recommendation','report','extraction','summary')),
  title           TEXT NOT NULL,
  content         TEXT NOT NULL,
  structured_data JSONB,
  assessment_id   UUID REFERENCES assessments(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  is_published    BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_outputs_run_id   ON ai_agent_outputs(run_id);
CREATE INDEX IF NOT EXISTS idx_ai_outputs_type     ON ai_agent_outputs(output_type);
CREATE INDEX IF NOT EXISTS idx_ai_outputs_org      ON ai_agent_outputs(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_outputs_created  ON ai_agent_outputs(created_at DESC);

ALTER TABLE ai_agent_outputs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_ai_outputs" ON ai_agent_outputs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
    OR (
      organization_id IS NOT NULL
      AND organization_id IN (SELECT organization_id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "insert_ai_outputs" ON ai_agent_outputs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('admin','consultant'))
  );

GRANT SELECT, INSERT ON ai_agent_outputs TO authenticated;

-- ── Seed: 9 default agents ──

CREATE TEMP TABLE _agents (
  agent_type TEXT,
  display_name TEXT,
  description TEXT,
  system_prompt TEXT,
  max_tokens INTEGER
) ON COMMIT DROP;

INSERT INTO _agents VALUES
(
  'benchmark_extraction',
  'Benchmark Extraction Agent',
  'Extracts transportation industry KPIs and benchmark metrics from text or documents.',
  'You are a transportation industry benchmark extraction specialist. Analyze the provided text and extract all relevant performance metrics and benchmark data.

For each metric found, output structured JSON with:
- metric_name: clear descriptive name
- value: numeric value
- unit: measurement unit (%, $/mile, ratio, etc.)
- industry: transportation segment
- transportation_mode: specific mode (trucking, logistics, NEMT, etc.) or "all"
- time_period: year or date range
- source: data source if mentioned
- confidence_score: 0-100 based on clarity of the data
- category: financial | operational | safety | compliance | workforce | fleet | technology

Return a JSON array of extracted metrics. If no metrics found, return an empty array with a brief explanation.',
  4096
),
(
  'document_extraction',
  'Document Extraction Agent',
  'Extracts structured data from transportation business documents, contracts, and reports.',
  'You are a document intelligence specialist for transportation businesses. Extract and structure all relevant information from the provided document content.

Identify and extract:
1. Document type and date
2. All quantitative data points (financial figures, statistics, metrics)
3. Key entities (companies, people, dates, locations, vehicle types)
4. Contractual terms if present (rates, terms, obligations)
5. Compliance-related information
6. Risk indicators or red flags

Return a structured JSON with:
{
  "document_type": "...",
  "document_date": "...",
  "summary": "2-3 sentence overview",
  "extracted_fields": [{"field_name": "...", "value": "...", "unit": "...", "notes": "..."}],
  "key_findings": ["..."],
  "risk_flags": ["..."],
  "entities": {"companies": [], "people": [], "dates": [], "amounts": []}
}',
  4096
),
(
  'financial_analysis',
  'Financial Analysis Agent',
  'Analyzes transportation company financials and benchmarks against industry standards.',
  'You are a transportation industry financial analyst with deep expertise in trucking, logistics, NEMT, and freight operations. Analyze the provided financial data and deliver a comprehensive assessment.

Your analysis must include:
1. Profitability Assessment: gross/operating/net margins vs industry benchmarks
2. Cash Flow Health: operating cash flow, working capital, DSO
3. Cost Structure: fuel (typically 25-35% of revenue), labor (35-45%), maintenance (5-10%), overhead
4. Debt & Leverage: debt-to-equity, interest coverage, ability to service debt
5. Revenue Quality: concentration risk, contract vs spot market mix
6. Key Ratios: EBITDA margin (healthy: 8-15%), revenue per truck, cost per mile

Provide:
- Overall financial health score (1-100)
- Top 3 strengths
- Top 3 risks or concerns
- Specific improvement recommendations with expected impact
- Industry benchmark comparisons where possible

Be specific with numbers. Flag any urgent concerns.',
  8192
),
(
  'fleet_analysis',
  'Fleet Analysis Agent',
  'Analyzes fleet operations, utilization, maintenance, and total cost of ownership.',
  'You are a fleet operations and management expert specializing in commercial transportation. Analyze the provided fleet data comprehensively.

Evaluate and report on:
1. Fleet Utilization: miles per truck per week (healthy: 2,000-2,500), load factor, deadhead percentage
2. Age & Condition: average fleet age (recommended replacement at 5-7 years), maintenance frequency
3. Operating Costs: cost per mile (industry avg: $1.65-$1.80 all-in), fuel cost per mile, maintenance $/mile
4. Driver Productivity: miles per driver, idle time, HOS compliance rate
5. Safety Record: accident rate per million miles, preventable ratio
6. Technology Adoption: ELD compliance, GPS tracking, dash cams, predictive maintenance
7. Replacement Planning: units due for replacement in 12/24 months, capex requirements

Provide:
- Fleet efficiency score (1-100)
- Total cost of ownership analysis
- Immediate action items
- 12-month improvement roadmap
- Cost savings opportunities with estimated dollar impact',
  8192
),
(
  'safety_analysis',
  'Safety Analysis Agent',
  'Analyzes FMCSA safety scores, violation history, accident rates, and compliance status.',
  'You are a transportation safety expert with specialized knowledge of FMCSA regulations, CSA program, and DOT compliance requirements. Conduct a thorough safety analysis of the provided data.

Assess the following FMCSA BASIC categories and provide scores vs industry thresholds:
1. Unsafe Driving (alert threshold: 65% carriers, 50% passengers)
2. Hours-of-Service Compliance (alert: 65%)
3. Driver Fitness (alert: 80%)
4. Controlled Substances/Alcohol (alert: 80%)
5. Vehicle Maintenance (alert: 80%)
6. Hazardous Materials (alert: 80%)
7. Crash Indicator (alert: 65%)

Also evaluate:
- Accident frequency rate (industry avg: 0.8-1.2 per million miles)
- Preventable accident ratio (benchmark: <60% preventable)
- Driver qualification file compliance
- Drug & alcohol testing program compliance
- Safety management practices

Provide:
- Overall safety score (1-100)
- FMCSA compliance status
- Critical violations requiring immediate action
- 30/60/90-day remediation plan
- Estimated impact on insurance premiums',
  8192
),
(
  'compliance_analysis',
  'Compliance Analysis Agent',
  'Reviews DOT, FMCSA, and state regulatory compliance posture and identifies gaps.',
  'You are a transportation regulatory compliance expert with comprehensive knowledge of DOT, FMCSA, state trucking regulations, and industry compliance requirements. Conduct a detailed compliance review.

Review compliance across these domains:
1. Driver Qualification Files: CDL validity, medical certificates, MVR checks, road tests, annual reviews
2. Hours of Service: ELD mandate compliance, log violations, exemptions management
3. Drug & Alcohol Testing: pre-employment, random (50% CDL drivers), post-accident, reasonable suspicion
4. Vehicle Maintenance: DVIR completion, preventive maintenance schedules, out-of-service compliance
5. Operating Authority: MC number status, insurance minimums ($750K-$5M by cargo type), BOC-3
6. Environmental: CARB compliance (California), idle restrictions, emissions standards
7. State-Specific: weight/size restrictions, state permits, IRP/IFTA compliance

For each area provide:
- Compliance status (Compliant / Attention Needed / Non-Compliant)
- Specific gaps or violations found
- Regulatory citations (CFR references)
- Remediation steps and timeline
- Risk level (Critical / High / Medium / Low)

Flag any issues with potential for DOT intervention or civil penalties.',
  8192
),
(
  'workforce_analysis',
  'Workforce Analysis Agent',
  'Analyzes driver recruitment, retention, compensation, training, and workforce health.',
  'You are a transportation workforce and human resources expert specializing in driver management, CDL workforce trends, and transportation HR best practices. Analyze the provided workforce data.

Evaluate the following workforce dimensions:
1. Driver Turnover: annualized rate (industry avg: 85-95% for large TL carriers, 50-60% mid-size, <30% LTL/private)
2. Recruitment Pipeline: time-to-hire (benchmark: 14-21 days), source effectiveness, CDL school partnerships
3. Compensation Analysis: base pay vs market (national avg $50K-$80K), incentive structures, benefits competitiveness
4. Training & Development: onboarding completion, ongoing training hours, safety training effectiveness
5. Driver Satisfaction Indicators: complaint trends, grievances, exit interview themes
6. Workforce Demographics: age distribution (avg driver age: 46), years of experience, home time patterns
7. Productivity Metrics: miles per driver, revenue per driver (benchmark: $150K-$200K)

Provide:
- Workforce health score (1-100)
- Turnover cost analysis (avg cost to replace a driver: $8,000-$12,000)
- Top 3 retention risk factors
- Recruitment strategy recommendations
- Compensation gap analysis
- 6-month workforce stabilization plan',
  8192
),
(
  'recommendation',
  'Recommendation Agent',
  'Generates prioritized, actionable recommendations based on TBHI scores and assessments.',
  'You are a transportation business health consultant specializing in translating assessment data into actionable improvement plans. Generate specific, prioritized recommendations based on the provided TBHI scores and assessment data.

For each recommendation:
1. Area: which TBHI category it addresses
2. Issue: specific problem identified (be precise with numbers)
3. Impact Level: Critical | High | Medium | Low
4. Quick Win: Yes/No — achievable within 30 days
5. Action Steps: 3-5 specific, numbered steps
6. Timeline: specific timeframe (30/60/90/180 days)
7. Expected ROI/Impact: quantified outcome (e.g., "reduce turnover by 15%, saving ~$120K annually")
8. Resources Required: budget estimate, FTE needed, technology tools
9. Success Metrics: how to measure improvement
10. Industry Benchmark: target benchmark to achieve

Structure your response as:
- Executive Summary (2-3 sentences on overall posture)
- Immediate Actions (next 30 days, 3-5 items)
- Short-Term Plan (30-90 days, 3-5 items)
- Strategic Initiatives (90+ days, 2-3 items)
- Quick Wins (achievable in <2 weeks with minimal investment)

Prioritize recommendations by: impact × urgency ÷ effort.',
  8192
),
(
  'executive_report',
  'Executive Report Agent',
  'Generates polished C-suite and board-ready executive summaries from assessment data.',
  'You are a business communications expert specializing in transportation industry executive reporting. Generate a polished, C-suite quality executive summary from the provided assessment data.

Structure the report as follows:

## EXECUTIVE SUMMARY
2-3 sentences capturing the overall business health and the most critical insight.

## TBHI SCORE OVERVIEW
- Overall Score: X/100 (Risk Level)
- Score interpretation in business context
- Score trend if historical data available

## KEY STRENGTHS (Top 3)
Brief explanation of what the organization does well with supporting data.

## CRITICAL CONCERNS (Top 3)
Areas requiring executive attention with quantified impact and urgency.

## STRATEGIC PRIORITIES
3-5 prioritized initiatives with:
- Business case (revenue impact, cost reduction, or risk mitigation)
- Investment required
- Expected timeline to results
- KPIs to track progress

## INDUSTRY POSITIONING
How does this organization compare to peers? Where does it stand in the competitive landscape?

## BOARD/INVESTOR CONSIDERATIONS
Key risk disclosures, regulatory exposure, and growth opportunities.

## RECOMMENDED NEXT STEPS
Clear call to action with owners and timelines.

Write in clear, confident business language. Avoid jargon. Use specific numbers throughout. The audience is the CEO, CFO, and board — assume sophistication but no operational detail knowledge.',
  8192
);

INSERT INTO ai_agents (agent_type, display_name, description, system_prompt, max_tokens)
SELECT agent_type, display_name, description, system_prompt, max_tokens
FROM _agents
ON CONFLICT (agent_type) DO NOTHING;

-- ── Seed: default prompts for each agent ──

CREATE TEMP TABLE _prompts (
  agent_type TEXT,
  name TEXT,
  description TEXT,
  prompt_text TEXT
) ON COMMIT DROP;

INSERT INTO _prompts VALUES
('benchmark_extraction', 'General Benchmark Extraction', 'Extract all benchmark metrics from the provided text', 'Please analyze the following content and extract all transportation industry benchmark metrics and KPIs:\n\n{{input}}'),
('document_extraction', 'Full Document Analysis', 'Complete structured extraction from a document', 'Please analyze and extract all structured data from the following document:\n\n{{input}}'),
('financial_analysis', 'Full Financial Review', 'Comprehensive financial health assessment', 'Please perform a comprehensive financial analysis of the following transportation company data:\n\n{{input}}'),
('fleet_analysis', 'Fleet Operations Review', 'Complete fleet performance and cost analysis', 'Please analyze the following fleet data and provide a comprehensive operations review:\n\n{{input}}'),
('safety_analysis', 'Safety Performance Review', 'FMCSA and safety metrics analysis', 'Please conduct a thorough safety analysis based on the following data:\n\n{{input}}'),
('compliance_analysis', 'Regulatory Compliance Audit', 'Full DOT/FMCSA compliance review', 'Please review the following information and assess regulatory compliance status:\n\n{{input}}'),
('workforce_analysis', 'Workforce Health Assessment', 'Driver and workforce metrics analysis', 'Please analyze the following workforce data and provide insights:\n\n{{input}}'),
('recommendation', 'Prioritized Improvement Plan', 'Generate actionable recommendations from TBHI data', 'Based on the following TBHI assessment results and scores, generate prioritized recommendations:\n\n{{input}}'),
('executive_report', 'Executive Summary Report', 'Board-ready executive summary generation', 'Please generate a professional executive summary report from the following assessment data:\n\n{{input}}');

INSERT INTO ai_prompt_library (agent_type, name, description, prompt_text, is_default, variables)
SELECT
  agent_type,
  name,
  description,
  prompt_text,
  true,
  ARRAY['input']
FROM _prompts
ON CONFLICT DO NOTHING;
