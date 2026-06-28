/*
# TBHI Scoring Engine Tables

Creates tbhi_scores (per-category and overall TBHI scores per assessment)
and scoring_rules (per-question scoring configuration), plus seeds all
question scoring rules for all 12 TBHI categories.

## New Tables

### tbhi_scores
- assessment_id, organization_id FKs
- is_overall: true = composite row, false = category row
- category: 'financial_health' | 'operations' | etc.
- raw_score: 0-100 unweighted category score
- weight: category weight (0.03-0.10)
- weighted_score: raw_score * weight
- overall_score: final composite (only on is_overall rows)
- risk_level: excellent/healthy/stable/at_risk/high_risk/critical
- calculation_details: JSONB per-question snapshot

### scoring_rules
- section_key + question_id (unique)
- question_weight: relative weight within category
- scoring_type: range | inverse_range | option_map | boolean
- score_map: JSONB for option/boolean types
- range_config: JSONB thresholds for range types

## Category Weights
Financial Health 10%, Operations 10%, Fleet 10%, Safety 10%, Compliance 10%,
Workforce 10%, Technology 8%, Customer 8%, Growth Readiness 8%,
Profitability Intelligence 8%, Leadership 5%, Business Resilience 3%
*/

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ─── tbhi_scores ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS tbhi_scores (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id       uuid NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  organization_id     uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  is_overall          boolean NOT NULL DEFAULT false,
  category            text,
  raw_score           numeric(6,2) CHECK (raw_score >= 0 AND raw_score <= 100),
  weight              numeric(5,4) NOT NULL DEFAULT 0,
  weighted_score      numeric(8,4),
  overall_score       numeric(6,2) CHECK (overall_score >= 0 AND overall_score <= 100),
  risk_level          text CHECK (risk_level IN ('excellent','healthy','stable','at_risk','high_risk','critical')),
  questions_answered  integer NOT NULL DEFAULT 0,
  questions_total     integer NOT NULL DEFAULT 0,
  calculation_details jsonb,
  calculated_at       timestamptz NOT NULL DEFAULT now(),
  status              text NOT NULL DEFAULT 'active' CHECK (status IN ('active','superseded','archived')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE tbhi_scores ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_tbhi_scores_assessment ON tbhi_scores(assessment_id);
CREATE INDEX IF NOT EXISTS idx_tbhi_scores_org        ON tbhi_scores(organization_id);

DROP POLICY IF EXISTS "select_tbhi_scores" ON tbhi_scores;
CREATE POLICY "select_tbhi_scores" ON tbhi_scores FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_tbhi_scores" ON tbhi_scores;
CREATE POLICY "insert_tbhi_scores" ON tbhi_scores FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_tbhi_scores" ON tbhi_scores;
CREATE POLICY "update_tbhi_scores" ON tbhi_scores FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP TRIGGER IF EXISTS tbhi_scores_set_updated_at ON tbhi_scores;
CREATE TRIGGER tbhi_scores_set_updated_at
  BEFORE UPDATE ON tbhi_scores
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── scoring_rules ────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS scoring_rules (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key     text NOT NULL,
  question_id     text NOT NULL,
  question_weight numeric(6,4) NOT NULL DEFAULT 0,
  scoring_type    text NOT NULL CHECK (scoring_type IN ('range','option_map','boolean','inverse_range','boolean_bonus')),
  score_map       jsonb,
  range_config    jsonb,
  description     text,
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (section_key, question_id)
);

ALTER TABLE scoring_rules ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_scoring_rules_section ON scoring_rules(section_key);

DROP POLICY IF EXISTS "select_scoring_rules" ON scoring_rules;
CREATE POLICY "select_scoring_rules" ON scoring_rules FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "insert_scoring_rules" ON scoring_rules;
CREATE POLICY "insert_scoring_rules" ON scoring_rules FOR INSERT TO authenticated WITH CHECK (true);

DROP TRIGGER IF EXISTS scoring_rules_set_updated_at ON scoring_rules;
CREATE TRIGGER scoring_rules_set_updated_at
  BEFORE UPDATE ON scoring_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── Seed scoring rules ───────────────────────────────────────────────────────

CREATE TEMP TABLE _sr (
  section_key text, question_id text, question_weight numeric,
  scoring_type text, score_map jsonb, range_config jsonb, description text
) ON COMMIT DROP;

INSERT INTO _sr VALUES
('financial_health','net_profit_margin',0.25,'range',NULL,'{"thresholds":[{"min":10,"max":100,"score":100},{"min":5,"max":10,"score":80},{"min":2,"max":5,"score":60},{"min":0,"max":2,"score":40},{"min":-100,"max":0,"score":10}]}','Net profit margin'),
('financial_health','operating_ratio',0.25,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":85,"score":100},{"min":85,"max":92,"score":75},{"min":92,"max":97,"score":50},{"min":97,"max":105,"score":25},{"min":105,"max":200,"score":5}]}','Operating ratio (lower is better)'),
('financial_health','profitable_3yr',0.15,'boolean','{"true":100,"false":10}',NULL,'3-year profitability'),
('financial_health','line_of_credit',0.10,'boolean','{"true":80,"false":30}',NULL,'Access to credit'),
('financial_health','has_cfo',0.10,'boolean','{"true":100,"false":30}',NULL,'Financial management leadership'),
('financial_health','debt_comfort',0.15,'option_map','{"debt_free":100,"manageable":80,"elevated":45,"concerning":10}',NULL,'Debt load'),
('operations','on_time_rate',0.35,'range',NULL,'{"thresholds":[{"min":98,"max":100,"score":100},{"min":95,"max":98,"score":85},{"min":90,"max":95,"score":65},{"min":80,"max":90,"score":40},{"min":0,"max":80,"score":15}]}','On-time delivery rate'),
('operations','capacity_utilization',0.25,'range',NULL,'{"thresholds":[{"min":80,"max":95,"score":100},{"min":70,"max":80,"score":80},{"min":95,"max":100,"score":70},{"min":60,"max":70,"score":55},{"min":0,"max":60,"score":30}]}','Capacity utilization'),
('operations','uses_tms',0.20,'boolean','{"true":100,"false":20}',NULL,'TMS adoption'),
('operations','operating_hours',0.20,'option_map','{"24_7":100,"weekdays_extended":80,"variable":70,"weekdays_standard":55}',NULL,'Operational availability'),
('fleet_management','avg_vehicle_age',0.20,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":3,"score":100},{"min":3,"max":5,"score":80},{"min":5,"max":8,"score":60},{"min":8,"max":12,"score":35},{"min":12,"max":50,"score":10}]}','Average vehicle age'),
('fleet_management','has_pm_program',0.25,'boolean','{"true":100,"false":15}',NULL,'Preventive maintenance program'),
('fleet_management','has_telematics',0.25,'boolean','{"true":100,"false":20}',NULL,'Telematics on all vehicles'),
('fleet_management','has_fleet_mgmt_system',0.15,'boolean','{"true":90,"false":30}',NULL,'Fleet management software'),
('fleet_management','compliance_pct',0.15,'range',NULL,'{"thresholds":[{"min":98,"max":100,"score":100},{"min":95,"max":98,"score":80},{"min":90,"max":95,"score":60},{"min":80,"max":90,"score":35},{"min":0,"max":80,"score":10}]}','Fleet compliance rate'),
('safety','fmcsa_rating',0.20,'option_map','{"satisfactory":100,"not_rated":60,"conditional":30,"unsatisfactory":5}',NULL,'FMCSA safety rating'),
('safety','accidents_12mo',0.25,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":1,"score":100},{"min":1,"max":3,"score":70},{"min":3,"max":6,"score":40},{"min":6,"max":10,"score":20},{"min":10,"max":999,"score":5}]}','Accidents last 12 months'),
('safety','violations_12mo',0.20,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":2,"score":100},{"min":2,"max":5,"score":75},{"min":5,"max":10,"score":50},{"min":10,"max":20,"score":25},{"min":20,"max":999,"score":5}]}','DOT violations'),
('safety','has_safety_director',0.10,'boolean','{"true":100,"false":25}',NULL,'Safety director'),
('safety','has_drug_testing',0.10,'boolean','{"true":100,"false":0}',NULL,'Drug & alcohol testing'),
('safety','safety_culture',0.15,'range',NULL,'{"thresholds":[{"min":9,"max":10,"score":100},{"min":7,"max":9,"score":80},{"min":5,"max":7,"score":55},{"min":3,"max":5,"score":30},{"min":1,"max":3,"score":10}]}','Safety culture 1-10'),
('compliance','filings_current',0.25,'boolean','{"true":100,"false":0}',NULL,'Filings current'),
('compliance','eld_compliant',0.25,'boolean','{"true":100,"false":0}',NULL,'ELD compliance'),
('compliance','outstanding_citations',0.20,'boolean','{"false":100,"true":10}',NULL,'No outstanding citations (inverted)'),
('compliance','insurance_adequate',0.15,'boolean','{"true":100,"false":20}',NULL,'Insurance reviewed'),
('compliance','last_dot_audit',0.15,'option_map','{"satisfactory":100,"never_audited":60,"na":60,"conditional":25,"unsatisfactory":5}',NULL,'DOT audit result'),
('workforce','driver_turnover_rate',0.25,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":30,"score":100},{"min":30,"max":60,"score":80},{"min":60,"max":90,"score":55},{"min":90,"max":120,"score":30},{"min":120,"max":200,"score":10}]}','Driver turnover'),
('workforce','avg_driver_tenure',0.20,'range',NULL,'{"thresholds":[{"min":5,"max":40,"score":100},{"min":3,"max":5,"score":80},{"min":2,"max":3,"score":60},{"min":1,"max":2,"score":40},{"min":0,"max":1,"score":20}]}','Driver tenure'),
('workforce','offers_benefits',0.20,'boolean','{"true":100,"false":30}',NULL,'Health benefits'),
('workforce','has_training_program',0.20,'boolean','{"true":100,"false":20}',NULL,'Training program'),
('workforce','employee_satisfaction',0.15,'range',NULL,'{"thresholds":[{"min":9,"max":10,"score":100},{"min":7,"max":9,"score":80},{"min":5,"max":7,"score":55},{"min":3,"max":5,"score":30},{"min":1,"max":3,"score":10}]}','Employee satisfaction 1-10'),
('technology','has_tms',0.20,'boolean','{"true":100,"false":10}',NULL,'TMS'),
('technology','has_erp',0.15,'boolean','{"true":90,"false":20}',NULL,'ERP'),
('technology','has_customer_portal',0.10,'boolean','{"true":90,"false":30}',NULL,'Customer portal'),
('technology','has_driver_app',0.10,'boolean','{"true":90,"false":30}',NULL,'Driver app'),
('technology','has_electronic_invoicing',0.10,'boolean','{"true":90,"false":20}',NULL,'E-invoicing'),
('technology','automation_level',0.20,'option_map','{"highly":100,"semi":75,"partial":45,"manual":15}',NULL,'Automation level'),
('technology','data_analytics',0.15,'option_map','{"advanced":100,"intermediate":75,"basic":45,"none":10}',NULL,'Data analytics'),
('customer_performance','top3_customer_pct',0.25,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":20,"score":100},{"min":20,"max":40,"score":80},{"min":40,"max":60,"score":55},{"min":60,"max":80,"score":30},{"min":80,"max":100,"score":10}]}','Customer concentration'),
('customer_performance','customer_retention_rate',0.30,'range',NULL,'{"thresholds":[{"min":95,"max":100,"score":100},{"min":90,"max":95,"score":80},{"min":80,"max":90,"score":55},{"min":70,"max":80,"score":30},{"min":0,"max":70,"score":10}]}','Customer retention'),
('customer_performance','has_formal_slas',0.15,'boolean','{"true":100,"false":30}',NULL,'Formal SLAs'),
('customer_performance','avg_contract_length',0.20,'option_map','{"over_3yr":100,"1_3yr":80,"mixed":65,"under_1yr":40,"spot":20}',NULL,'Contract length'),
('customer_performance','nps',0.10,'range',NULL,'{"thresholds":[{"min":70,"max":100,"score":100},{"min":50,"max":70,"score":85},{"min":30,"max":50,"score":70},{"min":0,"max":30,"score":50},{"min":-100,"max":0,"score":15}]}','NPS'),
('growth_readiness','capital_available',0.30,'boolean','{"true":100,"false":20}',NULL,'Capital available'),
('growth_readiness','has_strategic_plan',0.25,'boolean','{"true":100,"false":15}',NULL,'Strategic plan'),
('growth_readiness','has_scalable_processes',0.25,'boolean','{"true":100,"false":20}',NULL,'Scalable processes'),
('growth_readiness','expansion_plans',0.20,'boolean','{"true":90,"false":40}',NULL,'Expansion plans'),
('financial_health','fuel_pct_revenue',0.00,'inverse_range',NULL,'{"thresholds":[{"min":0,"max":20,"score":100},{"min":20,"max":25,"score":85},{"min":25,"max":30,"score":70},{"min":30,"max":35,"score":50},{"min":35,"max":100,"score":25}]}','Fuel % revenue (profitability signal)'),
('operations','avg_load_revenue',0.00,'range',NULL,'{"thresholds":[{"min":3000,"max":999999,"score":100},{"min":2000,"max":3000,"score":80},{"min":1500,"max":2000,"score":60},{"min":1000,"max":1500,"score":40},{"min":0,"max":1000,"score":20}]}','Avg load revenue (profitability signal)'),
('operations','biggest_ops_challenge',0.00,'option_map','{"cash_flow":10,"fuel_costs":30,"driver_shortage":50,"capacity":55,"customer_demands":60,"compliance":55,"technology":60,"other":50}',NULL,'Ops challenge (profitability proxy)'),
('leadership','leadership_avg_tenure',0.15,'range',NULL,'{"thresholds":[{"min":8,"max":50,"score":100},{"min":5,"max":8,"score":85},{"min":3,"max":5,"score":65},{"min":1,"max":3,"score":40},{"min":0,"max":1,"score":20}]}','Leadership tenure'),
('leadership','industry_experience',0.15,'range',NULL,'{"thresholds":[{"min":15,"max":50,"score":100},{"min":10,"max":15,"score":80},{"min":7,"max":10,"score":65},{"min":3,"max":7,"score":45},{"min":0,"max":3,"score":20}]}','Industry experience'),
('leadership','has_org_chart',0.08,'boolean','{"true":80,"false":30}',NULL,'Org chart'),
('leadership','has_performance_reviews',0.12,'boolean','{"true":90,"false":20}',NULL,'Performance reviews'),
('leadership','has_succession_plan',0.15,'boolean','{"true":100,"false":15}',NULL,'Succession plan'),
('leadership','decision_speed',0.20,'option_map','{"proactive":100,"balanced":65,"reactive":25}',NULL,'Decision-making style'),
('leadership','vision_clarity',0.15,'range',NULL,'{"thresholds":[{"min":9,"max":10,"score":100},{"min":7,"max":9,"score":80},{"min":5,"max":7,"score":55},{"min":3,"max":5,"score":30},{"min":1,"max":3,"score":10}]}','Vision clarity 1-10'),
('business_resilience','has_bcp',0.20,'boolean','{"true":100,"false":10}',NULL,'BCP'),
('business_resilience','has_cybersecurity',0.15,'boolean','{"true":100,"false":15}',NULL,'Cybersecurity'),
('business_resilience','has_data_backup',0.15,'boolean','{"true":100,"false":10}',NULL,'Data backup'),
('business_resilience','customer_concentration_risk',0.15,'boolean','{"false":100,"true":20}',NULL,'No >30% customer (inverted)'),
('business_resilience','key_person_dependency',0.15,'option_map','{"low":100,"medium":55,"high":15}',NULL,'Key person risk'),
('business_resilience','operating_reserves_months',0.20,'range',NULL,'{"thresholds":[{"min":6,"max":60,"score":100},{"min":3,"max":6,"score":75},{"min":2,"max":3,"score":50},{"min":1,"max":2,"score":30},{"min":0,"max":1,"score":10}]}','Operating reserves (months)');

INSERT INTO scoring_rules (section_key, question_id, question_weight, scoring_type, score_map, range_config, description)
SELECT section_key, question_id, question_weight, scoring_type, score_map, range_config, description FROM _sr
ON CONFLICT (section_key, question_id) DO UPDATE SET
  question_weight = EXCLUDED.question_weight,
  scoring_type    = EXCLUDED.scoring_type,
  score_map       = EXCLUDED.score_map,
  range_config    = EXCLUDED.range_config,
  description     = EXCLUDED.description,
  updated_at      = now();
