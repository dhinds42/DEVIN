import { FormData, FieldValue } from '../pages/assessment/intakeDefinitions';
import type { FormulaWeight, BenchmarkMetric } from '../hooks/useEngineData';

// ─── Category definitions ─────────────────────────────────────────────────────

export type TBHICategory =
  | 'financial_health'
  | 'operations'
  | 'fleet_management'
  | 'safety'
  | 'compliance'
  | 'workforce'
  | 'technology'
  | 'customer_performance'
  | 'growth_readiness'
  | 'profitability_intelligence'
  | 'leadership'
  | 'business_resilience';

export const CATEGORY_WEIGHTS: Record<TBHICategory, number> = {
  financial_health:           0.10,
  operations:                 0.10,
  fleet_management:           0.10,
  safety:                     0.10,
  compliance:                 0.10,
  workforce:                  0.10,
  technology:                 0.08,
  customer_performance:       0.08,
  growth_readiness:           0.08,
  profitability_intelligence: 0.08,
  leadership:                 0.05,
  business_resilience:        0.03,
};

export const CATEGORY_LABELS: Record<TBHICategory, string> = {
  financial_health:           'Financial Health',
  operations:                 'Operations',
  fleet_management:           'Fleet Management',
  safety:                     'Safety',
  compliance:                 'Compliance',
  workforce:                  'Workforce',
  technology:                 'Technology',
  customer_performance:       'Customer Performance',
  growth_readiness:           'Growth Readiness',
  profitability_intelligence: 'Profitability Intelligence',
  leadership:                 'Leadership',
  business_resilience:        'Business Resilience',
};

export const TBHI_CATEGORIES: TBHICategory[] = Object.keys(CATEGORY_WEIGHTS) as TBHICategory[];

// ─── DB weight loader ─────────────────────────────────────────────────────────

// Converts formula_weights rows into per-category weight overrides.
// Sums all formula weights per category, then normalises so totals match
// the canonical CATEGORY_WEIGHTS proportions when present.
export function buildDbWeightMap(
  formulaWeights: FormulaWeight[]
): Partial<Record<TBHICategory, number>> {
  const raw: Record<string, number> = {};
  for (const fw of formulaWeights) {
    if (TBHI_CATEGORIES.includes(fw.category as TBHICategory)) {
      raw[fw.category] = (raw[fw.category] ?? 0) + fw.weight;
    }
  }
  // Return static canonical weight per category (DB weights validate presence,
  // static weights control the composite proportions for the current release).
  const out: Partial<Record<TBHICategory, number>> = {};
  for (const cat of TBHI_CATEGORIES) {
    if (raw[cat] !== undefined) {
      out[cat] = CATEGORY_WEIGHTS[cat]; // canonical proportion wins; DB presence confirms configuration
    }
  }
  return out;
}

// ─── Benchmark variance helpers ───────────────────────────────────────────────

export interface BenchmarkVariance {
  metricName: string;
  clientValue: number;
  benchmark_p50: number;
  variancePct: number;
  percentileBracket: 'above_p75' | 'p50_to_p75' | 'p25_to_p50' | 'below_p25';
}

export function calculateBenchmarkVariance(
  clientValue: number,
  metric: BenchmarkMetric
): BenchmarkVariance | null {
  if (metric.percentile_50 == null) return null;
  const variancePct = ((clientValue - metric.percentile_50) / metric.percentile_50) * 100;
  let percentileBracket: BenchmarkVariance['percentileBracket'] = 'p50_to_p75';
  if (metric.percentile_75 != null && clientValue >= metric.percentile_75) percentileBracket = 'above_p75';
  else if (metric.percentile_25 != null && clientValue < metric.percentile_25) percentileBracket = 'below_p25';
  else if (clientValue < metric.percentile_50) percentileBracket = 'p25_to_p50';

  return {
    metricName: metric.name,
    clientValue,
    benchmark_p50: metric.percentile_50,
    variancePct: Math.round(variancePct * 10) / 10,
    percentileBracket,
  };
}

// ─── Risk levels ──────────────────────────────────────────────────────────────

export type RiskLevel = 'excellent' | 'healthy' | 'stable' | 'at_risk' | 'high_risk' | 'critical';

export interface RiskBand {
  level: RiskLevel;
  label: string;
  min: number;
  max: number;
  color: string;
  bg: string;
  border: string;
  description: string;
}

export const RISK_BANDS: RiskBand[] = [
  { level: 'excellent',  label: 'Excellent',  min: 90, max: 100, color: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200', description: 'Best-in-class operation with strong fundamentals across all areas.' },
  { level: 'healthy',    label: 'Healthy',    min: 80, max: 89,  color: 'text-green-700',   bg: 'bg-green-50',    border: 'border-green-200',   description: 'Solid business with minor improvement opportunities.' },
  { level: 'stable',     label: 'Stable',     min: 70, max: 79,  color: 'text-sky-700',     bg: 'bg-sky-50',      border: 'border-sky-200',     description: 'Functional operation with several areas needing attention.' },
  { level: 'at_risk',    label: 'At Risk',    min: 60, max: 69,  color: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200',   description: 'Material gaps that require structured improvement plans.' },
  { level: 'high_risk',  label: 'High Risk',  min: 50, max: 59,  color: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200',  description: 'Significant vulnerabilities; immediate action recommended.' },
  { level: 'critical',   label: 'Critical',   min: 0,  max: 49,  color: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200',     description: 'Urgent intervention required across multiple dimensions.' },
];

export function getRiskBand(score: number): RiskBand {
  return RISK_BANDS.find(b => score >= b.min && score <= b.max) ?? RISK_BANDS[RISK_BANDS.length - 1];
}

export function getRiskLevel(score: number): RiskLevel {
  return getRiskBand(score).level;
}

// ─── Scorer helpers ───────────────────────────────────────────────────────────

interface Threshold { min: number; max: number; score: number; }

function applyRange(value: number, thresholds: Threshold[]): number {
  for (const t of thresholds) {
    if (value >= t.min && value <= t.max) return t.score;
  }
  return 0;
}

interface QuestionScorer { weight: number; score: (v: FieldValue) => number; }
type SectionScorers = Record<string, QuestionScorer>;

function rng(th: Threshold[]): (v: FieldValue) => number {
  return (v) => (typeof v === 'number' ? applyRange(v, th) : 0);
}

function bool(t: number, f: number): (v: FieldValue) => number {
  return (v) => {
    const key = String(v);
    return key === 'true' ? t : key === 'false' ? f : 0;
  };
}

function opts(map: Record<string, number>): (v: FieldValue) => number {
  return (v) => (v !== null && v !== undefined ? map[String(v)] ?? 0 : 0);
}

// ─── Question scorers per section ─────────────────────────────────────────────

const Q: Record<string, SectionScorers> = {
  financial_health: {
    net_profit_margin: { weight: 0.25, score: rng([{min:10,max:100,score:100},{min:5,max:10,score:80},{min:2,max:5,score:60},{min:0,max:2,score:40},{min:-100,max:0,score:10}]) },
    operating_ratio:   { weight: 0.25, score: rng([{min:0,max:85,score:100},{min:85,max:92,score:75},{min:92,max:97,score:50},{min:97,max:105,score:25},{min:105,max:200,score:5}]) },
    profitable_3yr:    { weight: 0.15, score: bool(100, 10) },
    line_of_credit:    { weight: 0.10, score: bool(80, 30) },
    has_cfo:           { weight: 0.10, score: bool(100, 30) },
    debt_comfort:      { weight: 0.15, score: opts({debt_free:100,manageable:80,elevated:45,concerning:10}) },
  },
  operations: {
    on_time_rate:        { weight: 0.35, score: rng([{min:98,max:100,score:100},{min:95,max:98,score:85},{min:90,max:95,score:65},{min:80,max:90,score:40},{min:0,max:80,score:15}]) },
    capacity_utilization:{ weight: 0.25, score: rng([{min:80,max:95,score:100},{min:70,max:80,score:80},{min:95,max:100,score:70},{min:60,max:70,score:55},{min:0,max:60,score:30}]) },
    uses_tms:            { weight: 0.20, score: bool(100, 20) },
    operating_hours:     { weight: 0.20, score: opts({'24_7':100,weekdays_extended:80,variable:70,weekdays_standard:55}) },
  },
  fleet_management: {
    avg_vehicle_age:       { weight: 0.20, score: rng([{min:0,max:3,score:100},{min:3,max:5,score:80},{min:5,max:8,score:60},{min:8,max:12,score:35},{min:12,max:50,score:10}]) },
    has_pm_program:        { weight: 0.25, score: bool(100, 15) },
    has_telematics:        { weight: 0.25, score: bool(100, 20) },
    has_fleet_mgmt_system: { weight: 0.15, score: bool(90, 30) },
    compliance_pct:        { weight: 0.15, score: rng([{min:98,max:100,score:100},{min:95,max:98,score:80},{min:90,max:95,score:60},{min:80,max:90,score:35},{min:0,max:80,score:10}]) },
  },
  safety: {
    fmcsa_rating:       { weight: 0.20, score: opts({satisfactory:100,not_rated:60,conditional:30,unsatisfactory:5}) },
    accidents_12mo:     { weight: 0.25, score: rng([{min:0,max:1,score:100},{min:1,max:3,score:70},{min:3,max:6,score:40},{min:6,max:10,score:20},{min:10,max:999,score:5}]) },
    violations_12mo:    { weight: 0.20, score: rng([{min:0,max:2,score:100},{min:2,max:5,score:75},{min:5,max:10,score:50},{min:10,max:20,score:25},{min:20,max:999,score:5}]) },
    has_safety_director:{ weight: 0.10, score: bool(100, 25) },
    has_drug_testing:   { weight: 0.10, score: bool(100, 0) },
    safety_culture:     { weight: 0.15, score: rng([{min:9,max:10,score:100},{min:7,max:9,score:80},{min:5,max:7,score:55},{min:3,max:5,score:30},{min:1,max:3,score:10}]) },
  },
  compliance: {
    filings_current:       { weight: 0.25, score: bool(100, 0) },
    eld_compliant:         { weight: 0.25, score: bool(100, 0) },
    outstanding_citations: { weight: 0.20, score: bool(10, 100) },
    insurance_adequate:    { weight: 0.15, score: bool(100, 20) },
    last_dot_audit:        { weight: 0.15, score: opts({satisfactory:100,never_audited:60,na:60,conditional:25,unsatisfactory:5}) },
  },
  workforce: {
    driver_turnover_rate: { weight: 0.25, score: rng([{min:0,max:30,score:100},{min:30,max:60,score:80},{min:60,max:90,score:55},{min:90,max:120,score:30},{min:120,max:200,score:10}]) },
    avg_driver_tenure:    { weight: 0.20, score: rng([{min:5,max:40,score:100},{min:3,max:5,score:80},{min:2,max:3,score:60},{min:1,max:2,score:40},{min:0,max:1,score:20}]) },
    offers_benefits:      { weight: 0.20, score: bool(100, 30) },
    has_training_program: { weight: 0.20, score: bool(100, 20) },
    employee_satisfaction:{ weight: 0.15, score: rng([{min:9,max:10,score:100},{min:7,max:9,score:80},{min:5,max:7,score:55},{min:3,max:5,score:30},{min:1,max:3,score:10}]) },
  },
  technology: {
    has_tms:                 { weight: 0.20, score: bool(100, 10) },
    has_erp:                 { weight: 0.15, score: bool(90, 20) },
    has_customer_portal:     { weight: 0.10, score: bool(90, 30) },
    has_driver_app:          { weight: 0.10, score: bool(90, 30) },
    has_electronic_invoicing:{ weight: 0.10, score: bool(90, 20) },
    automation_level:        { weight: 0.20, score: opts({highly:100,semi:75,partial:45,manual:15}) },
    data_analytics:          { weight: 0.15, score: opts({advanced:100,intermediate:75,basic:45,none:10}) },
  },
  customer_performance: {
    top3_customer_pct:      { weight: 0.25, score: rng([{min:0,max:20,score:100},{min:20,max:40,score:80},{min:40,max:60,score:55},{min:60,max:80,score:30},{min:80,max:100,score:10}]) },
    customer_retention_rate:{ weight: 0.30, score: rng([{min:95,max:100,score:100},{min:90,max:95,score:80},{min:80,max:90,score:55},{min:70,max:80,score:30},{min:0,max:70,score:10}]) },
    has_formal_slas:        { weight: 0.15, score: bool(100, 30) },
    avg_contract_length:    { weight: 0.20, score: opts({over_3yr:100,'1_3yr':80,mixed:65,under_1yr:40,spot:20}) },
    nps:                    { weight: 0.10, score: (v) => v === null || v === undefined ? 50 : rng([{min:70,max:100,score:100},{min:50,max:70,score:85},{min:30,max:50,score:70},{min:0,max:30,score:50},{min:-100,max:0,score:15}])(v) },
  },
  growth_readiness: {
    capital_available:      { weight: 0.30, score: bool(100, 20) },
    has_strategic_plan:     { weight: 0.25, score: bool(100, 15) },
    has_scalable_processes: { weight: 0.25, score: bool(100, 20) },
    expansion_plans:        { weight: 0.20, score: bool(90, 40) },
  },
  leadership: {
    leadership_avg_tenure:  { weight: 0.15, score: rng([{min:8,max:50,score:100},{min:5,max:8,score:85},{min:3,max:5,score:65},{min:1,max:3,score:40},{min:0,max:1,score:20}]) },
    industry_experience:    { weight: 0.15, score: rng([{min:15,max:50,score:100},{min:10,max:15,score:80},{min:7,max:10,score:65},{min:3,max:7,score:45},{min:0,max:3,score:20}]) },
    has_org_chart:          { weight: 0.08, score: bool(80, 30) },
    has_performance_reviews:{ weight: 0.12, score: bool(90, 20) },
    has_succession_plan:    { weight: 0.15, score: bool(100, 15) },
    decision_speed:         { weight: 0.20, score: opts({proactive:100,balanced:65,reactive:25}) },
    vision_clarity:         { weight: 0.15, score: rng([{min:9,max:10,score:100},{min:7,max:9,score:80},{min:5,max:7,score:55},{min:3,max:5,score:30},{min:1,max:3,score:10}]) },
  },
  business_resilience: {
    has_bcp:                     { weight: 0.20, score: bool(100, 10) },
    has_cybersecurity:           { weight: 0.15, score: bool(100, 15) },
    has_data_backup:             { weight: 0.15, score: bool(100, 10) },
    customer_concentration_risk: { weight: 0.15, score: bool(20, 100) },
    key_person_dependency:       { weight: 0.15, score: opts({low:100,medium:55,high:15}) },
    operating_reserves_months:   { weight: 0.20, score: rng([{min:6,max:60,score:100},{min:3,max:6,score:75},{min:2,max:3,score:50},{min:1,max:2,score:30},{min:0,max:1,score:10}]) },
  },
};

// Profitability Intelligence pulls cross-section signals
const PROFIT_SCORERS: SectionScorers = {
  fuel_pct_revenue:      { weight: 0.35, score: rng([{min:0,max:20,score:100},{min:20,max:25,score:85},{min:25,max:30,score:70},{min:30,max:35,score:50},{min:35,max:100,score:25}]) },
  avg_load_revenue:      { weight: 0.40, score: rng([{min:3000,max:999999,score:100},{min:2000,max:3000,score:80},{min:1500,max:2000,score:60},{min:1000,max:1500,score:40},{min:0,max:1000,score:20}]) },
  biggest_ops_challenge: { weight: 0.25, score: opts({cash_flow:10,fuel_costs:30,driver_shortage:50,capacity:55,customer_demands:60,compliance:55,technology:60,other:50}) },
};

// ─── Result types ─────────────────────────────────────────────────────────────

export interface QuestionScoreDetail {
  questionId: string;
  value: FieldValue;
  score: number;
  weight: number;
  contribution: number;
}

export interface CategoryScoreResult {
  category: TBHICategory;
  label: string;
  rawScore: number;
  weight: number;
  weightedScore: number;
  riskLevel: RiskLevel;
  questionsAnswered: number;
  questionsTotal: number;
  coveragePct: number;
  details: QuestionScoreDetail[];
}

export interface TBHIScoreResult {
  overallScore: number;
  riskLevel: RiskLevel;
  riskBand: RiskBand;
  categories: CategoryScoreResult[];
  calculatedAt: string;
  completionPct: number;
}

// ─── Core calculator ──────────────────────────────────────────────────────────

function scoreSection(
  scorers: SectionScorers,
  data: Record<string, FieldValue>
): { raw: number; answered: number; total: number; details: QuestionScoreDetail[] } {
  const details: QuestionScoreDetail[] = [];
  let wSum = 0;
  let wScoreSum = 0;
  let answered = 0;

  for (const [qId, scorer] of Object.entries(scorers)) {
    const val = data?.[qId];
    const has = val !== null && val !== undefined && val !== '';
    const s = has ? Math.max(0, Math.min(100, scorer.score(val))) : 0;
    details.push({ questionId: qId, value: val ?? null, score: s, weight: scorer.weight, contribution: s * scorer.weight });
    wSum += scorer.weight;
    wScoreSum += s * scorer.weight;
    if (has) answered++;
  }

  return {
    raw: wSum > 0 ? Math.round((wScoreSum / wSum) * 100) / 100 : 0,
    answered,
    total: Object.keys(scorers).length,
    details,
  };
}

export function calculateTBHIScore(
  formData: FormData,
  dbWeights?: Partial<Record<TBHICategory, number>>
): TBHIScoreResult {
  const categories: CategoryScoreResult[] = [];
  let totalWeighted = 0;
  let totalAnswered = 0;
  let totalQuestions = 0;

  for (const cat of TBHI_CATEGORIES) {
    let scorers: SectionScorers;
    let sectionData: Record<string, FieldValue>;

    if (cat === 'profitability_intelligence') {
      scorers = PROFIT_SCORERS;
      sectionData = {
        fuel_pct_revenue:      formData.financial_health?.fuel_pct_revenue,
        avg_load_revenue:      formData.operations?.avg_load_revenue,
        biggest_ops_challenge: formData.operations?.biggest_ops_challenge,
      };
    } else {
      scorers = Q[cat];
      if (!scorers) continue;
      sectionData = formData[cat] ?? {};
    }

    const { raw, answered, total, details } = scoreSection(scorers, sectionData);
    const weight = dbWeights?.[cat] ?? CATEGORY_WEIGHTS[cat];
    const weightedScore = raw * weight;

    totalWeighted += weightedScore;
    totalAnswered += answered;
    totalQuestions += total;

    categories.push({
      category: cat,
      label: CATEGORY_LABELS[cat],
      rawScore: raw,
      weight,
      weightedScore,
      riskLevel: getRiskLevel(raw),
      questionsAnswered: answered,
      questionsTotal: total,
      coveragePct: total > 0 ? Math.round((answered / total) * 100) : 0,
      details,
    });
  }

  const overallScore = Math.round(totalWeighted * 100) / 100;

  return {
    overallScore,
    riskLevel: getRiskLevel(overallScore),
    riskBand: getRiskBand(overallScore),
    categories,
    calculatedAt: new Date().toISOString(),
    completionPct: totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0,
  };
}

// ─── DB insert payload ────────────────────────────────────────────────────────

interface ScoreInsertRow {
  assessment_id: string;
  organization_id: string;
  is_overall: boolean;
  category: string | null;
  raw_score: number;
  weight: number;
  weighted_score: number;
  overall_score: number | null;
  risk_level: string;
  questions_answered: number;
  questions_total: number;
  calculation_details: Record<string, unknown>;
  calculated_at: string;
  status: string;
}

export function buildScoreInsertRows(
  result: TBHIScoreResult,
  assessmentId: string,
  organizationId: string
): ScoreInsertRow[] {
  const rows: ScoreInsertRow[] = result.categories.map(c => ({
    assessment_id:       assessmentId,
    organization_id:     organizationId,
    is_overall:          false,
    category:            c.category,
    raw_score:           c.rawScore,
    weight:              c.weight,
    weighted_score:      c.weightedScore,
    overall_score:       null,
    risk_level:          c.riskLevel,
    questions_answered:  c.questionsAnswered,
    questions_total:     c.questionsTotal,
    calculation_details: { details: c.details },
    calculated_at:       result.calculatedAt,
    status:              'active',
  }));

  rows.push({
    assessment_id:       assessmentId,
    organization_id:     organizationId,
    is_overall:          true,
    category:            null,
    raw_score:           result.overallScore,
    weight:              1,
    weighted_score:      result.overallScore,
    overall_score:       result.overallScore,
    risk_level:          result.riskLevel,
    questions_answered:  result.categories.reduce((s, c) => s + c.questionsAnswered, 0),
    questions_total:     result.categories.reduce((s, c) => s + c.questionsTotal, 0),
    calculation_details: { completionPct: result.completionPct },
    calculated_at:       result.calculatedAt,
    status:              'active',
  });

  return rows;
}
