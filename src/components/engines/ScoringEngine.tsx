import { useMemo, useState } from 'react';
import {
  Activity, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Database, ChevronDown, ChevronUp, Play, RefreshCw, Tag,
} from 'lucide-react';
import { useFormulaLibrary, useRiskRules, type FormulaLibrary, type FormulaWeight, type RiskRule } from '../../hooks/useEngineData';

// ─── Types ────────────────────────────────────────────────────────────────────

interface CategoryScore { category: string; score: number; benchmark?: number; }

interface Props {
  modeId?: string;
  categoryScores?: CategoryScore[];
  overallScore?: number;
  showFormulas?: boolean;
}

interface FormulaParams {
  inputs?: { key: string; label: string; unit: string; type: string }[];
  output_unit?: string;
  higher_is_better?: boolean | null;
  benchmark_p50?: number;
  thresholds?: { min?: number; max?: number; score: number }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(s: number) {
  return s >= 80 ? 'text-success-600' : s >= 60 ? 'text-warning-600' : 'text-error-600';
}
function scoreBg(s: number) {
  return s >= 80 ? 'bg-success-500' : s >= 60 ? 'bg-warning-500' : 'bg-error-500';
}
function scoreLabel(s: number) {
  return s >= 90 ? 'Excellent' : s >= 80 ? 'Good' : s >= 70 ? 'Fair' : s >= 60 ? 'Needs Work' : 'Critical';
}

// Safe allowlisted expression evaluator — replaces new Function / eval.
// Supports: arithmetic (+,-,*,/,**), parentheses, numeric literals, and
// named variables from the inputs map. No strings, no identifiers that
// aren't in the allowlist, no side effects.
function evalExpression(expression: string, inputs: Record<string, number>): number | null {
  try {
    // Strip whitespace and validate character set before evaluation.
    const cleaned = expression.replace(/\s+/g, '');
    // Only digits, operators, parentheses, dots, and variable names (letters/underscore/digits).
    if (!/^[0-9a-zA-Z_+\-*/().%^]+$/.test(cleaned)) return null;

    type Token = { type: 'num'; v: number } | { type: 'op'; v: string } | { type: 'lparen' } | { type: 'rparen' };

    // Tokenize
    const tokens: Token[] = [];
    let i = 0;
    while (i < cleaned.length) {
      const ch = cleaned[i];
      if (/[0-9.]/.test(ch)) {
        let num = '';
        while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) num += cleaned[i++];
        tokens.push({ type: 'num', v: parseFloat(num) });
      } else if (/[a-zA-Z_]/.test(ch)) {
        let name = '';
        while (i < cleaned.length && /[a-zA-Z0-9_]/.test(cleaned[i])) name += cleaned[i++];
        if (!(name in inputs)) return null; // Unknown variable
        tokens.push({ type: 'num', v: inputs[name] });
      } else if (['+', '-', '*', '/', '^'].includes(ch)) {
        tokens.push({ type: 'op', v: ch }); i++;
      } else if (ch === '(') {
        tokens.push({ type: 'lparen' }); i++;
      } else if (ch === ')') {
        tokens.push({ type: 'rparen' }); i++;
      } else {
        return null; // Unexpected character
      }
    }

    // Recursive-descent parser (precedence: +/- < *// < ^ < unary - < atom)
    let pos = 0;
    const peek = () => tokens[pos];

    function parseExpr(): number {
      return parseAddSub();
    }
    function parseAddSub(): number {
      let left = parseMulDiv();
      while (pos < tokens.length) {
        const t = peek();
        if (t?.type !== 'op' || (t.v !== '+' && t.v !== '-')) break;
        pos++;
        const right = parseMulDiv();
        left = t.v === '+' ? left + right : left - right;
      }
      return left;
    }
    function parseMulDiv(): number {
      let left = parsePow();
      while (pos < tokens.length) {
        const t = peek();
        if (t?.type !== 'op' || (t.v !== '*' && t.v !== '/')) break;
        pos++;
        const right = parsePow();
        if (t.v === '/' && right === 0) return NaN;
        left = t.v === '*' ? left * right : left / right;
      }
      return left;
    }
    function parsePow(): number {
      const base = parseUnary();
      const t = peek();
      if (t?.type === 'op' && t.v === '^') {
        pos++;
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    }
    function parseUnary(): number {
      const t = peek();
      if (t?.type === 'op' && t.v === '-') { pos++; return -parseAtom(); }
      return parseAtom();
    }
    function parseAtom(): number {
      const t = peek();
      if (!t) throw new Error('Unexpected end');
      if (t.type === 'num') { pos++; return t.v; }
      if (t.type === 'lparen') {
        pos++;
        const v = parseExpr();
        if (peek()?.type !== 'rparen') throw new Error('Missing )');
        pos++;
        return v;
      }
      throw new Error('Unexpected token');
    }

    const result = parseExpr();
    if (pos !== tokens.length) return null; // Unconsumed tokens
    return typeof result === 'number' && isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

function scoreFromThresholds(
  value: number,
  thresholds: FormulaParams['thresholds'],
  higherIsBetter: boolean | null | undefined
): number | null {
  if (!thresholds?.length) return null;
  if (higherIsBetter === true) {
    const sorted = [...thresholds].sort((a, b) => (b.min ?? -Infinity) - (a.min ?? -Infinity));
    for (const t of sorted) {
      if (t.min !== undefined && value >= t.min) return t.score;
    }
    return sorted[sorted.length - 1]?.score ?? null;
  }
  if (higherIsBetter === false) {
    const sorted = [...thresholds].sort((a, b) => (a.max ?? Infinity) - (b.max ?? Infinity));
    for (const t of sorted) {
      if (t.max !== undefined && value <= t.max) return t.score;
    }
    return sorted[sorted.length - 1]?.score ?? null;
  }
  return null;
}

// ─── ScoreRing ────────────────────────────────────────────────────────────────

function ScoreRing({ score }: { score: number }) {
  const r = 44; const circ = 2 * Math.PI * r;
  const c = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <svg width="112" height="112" viewBox="0 0 112 112">
      <circle cx="56" cy="56" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
      <circle cx="56" cy="56" r={r} fill="none" stroke={c} strokeWidth="10"
        strokeDasharray={`${(score / 100) * circ} ${circ - (score / 100) * circ}`}
        strokeLinecap="round" transform="rotate(-90 56 56)"
        style={{ transition: 'stroke-dasharray 0.6s ease' }} />
      <text x="56" y="51" textAnchor="middle" fontSize="22" fontWeight="900" fill="#0f172a">{score}</text>
      <text x="56" y="66" textAnchor="middle" fontSize="10" fill="#94a3b8">{scoreLabel(score)}</text>
    </svg>
  );
}

// ─── Live formula evaluator card ──────────────────────────────────────────────

const CATEGORY_COLOR: Record<string, string> = {
  financial_health:           'bg-sky-50 text-sky-700',
  fleet_management:           'bg-orange-50 text-orange-700',
  operations:                 'bg-primary-50 text-primary-700',
  workforce:                  'bg-violet-50 text-violet-700',
  compliance:                 'bg-success-50 text-success-700',
  customer_performance:       'bg-warning-50 text-warning-700',
  profitability_intelligence: 'bg-rose-50 text-rose-700',
};

function FormulaEvaluatorCard({ formula, weights }: { formula: FormulaLibrary; weights: FormulaWeight[] }) {
  const params: FormulaParams = (formula.parameters as FormulaParams) ?? {};
  const inputs = params.inputs ?? [];
  const [values, setValues] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);

  const myWeights = weights.filter(w => w.formula_id === formula.id);

  const numericValues = useMemo(() => {
    const out: Record<string, number> = {};
    inputs.forEach(inp => {
      const v = parseFloat(values[inp.key] ?? '');
      if (!isNaN(v)) out[inp.key] = v;
    });
    return out;
  }, [values, inputs]);

  const allFilled = inputs.length > 0 && inputs.every(inp => numericValues[inp.key] !== undefined);

  const result = useMemo(() => {
    if (!allFilled || !formula.expression) return null;
    return evalExpression(formula.expression, numericValues);
  }, [allFilled, formula.expression, numericValues]);

  const score = useMemo(() => {
    if (result === null || result === undefined) return null;
    return scoreFromThresholds(result, params.thresholds, params.higher_is_better);
  }, [result, params]);

  const benchmarkDelta = useMemo(() => {
    if (result === null || params.benchmark_p50 === undefined) return null;
    return ((result - params.benchmark_p50) / params.benchmark_p50) * 100;
  }, [result, params.benchmark_p50]);

  const catCls = CATEGORY_COLOR[formula.category ?? ''] ?? 'bg-slate-100 text-slate-600';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        className="w-full flex items-start justify-between gap-3 p-4 text-left hover:bg-slate-50 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-slate-800">{formula.name}</p>
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium capitalize ${catCls}`}>
              {(formula.category ?? 'general').replace(/_/g, ' ')}
            </span>
            <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded capitalize">
              {formula.formula_type.replace(/_/g, ' ')}
            </span>
          </div>
          {formula.description && (
            <p className="text-xs text-slate-500 mt-0.5">{formula.description}</p>
          )}
          {formula.expression && (
            <code className="block text-xs text-slate-600 font-mono mt-1.5 bg-slate-50 px-2 py-1 rounded border border-slate-100 overflow-x-auto">
              {formula.expression}
            </code>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {score !== null && (
            <span className={`text-sm font-black ${scoreColor(score)}`}>{score}</span>
          )}
          {open ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-100 p-4 bg-slate-50 space-y-4">
          {inputs.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Enter Values to Evaluate</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {inputs.map(inp => (
                  <div key={inp.key}>
                    <label className="text-xs text-slate-600 font-medium">{inp.label}</label>
                    <div className="relative mt-0.5">
                      <input
                        type="number"
                        step="any"
                        placeholder="0"
                        value={values[inp.key] ?? ''}
                        onChange={e => setValues(prev => ({ ...prev, [inp.key]: e.target.value }))}
                        className="w-full text-xs border border-slate-200 rounded-lg px-2 py-1.5 pr-10 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300"
                      />
                      {inp.unit && (
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">{inp.unit}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Result</p>
            {result !== null ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">Calculated Value</span>
                  <span className="text-base font-black text-slate-800">
                    {result.toFixed(2)}{params.output_unit ? ` ${params.output_unit}` : ''}
                  </span>
                </div>
                {params.benchmark_p50 !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">vs. Median ({params.benchmark_p50}{params.output_unit ? ` ${params.output_unit}` : ''})</span>
                    {benchmarkDelta !== null && (
                      <span className={`text-xs font-bold flex items-center gap-1 ${benchmarkDelta >= 0 ? 'text-success-600' : 'text-error-600'}`}>
                        {benchmarkDelta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        {Math.abs(benchmarkDelta).toFixed(1)}% {benchmarkDelta >= 0 ? 'above' : 'below'}
                      </span>
                    )}
                  </div>
                )}
                {score !== null && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-500">TBHI Score</span>
                      <span className={`text-sm font-black ${scoreColor(score)}`}>{score} — {scoreLabel(score)}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${scoreBg(score)}`} style={{ width: `${score}%`, transition: 'width 0.4s ease' }} />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Play size={11} />
                {allFilled ? 'Division by zero or invalid expression' : 'Enter all values above to calculate'}
              </div>
            )}
          </div>

          {myWeights.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Category Weights</p>
              <div className="space-y-1.5">
                {myWeights.map(w => (
                  <div key={w.id} className="flex items-center gap-2">
                    <span className="text-xs text-slate-600 flex-1 capitalize">{w.category.replace(/_/g, ' ')}</span>
                    <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full" style={{ width: `${Math.min(w.weight * 100, 100)}%` }} />
                    </div>
                    <span className="text-xs font-bold text-slate-700 w-8 text-right">{(w.weight * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Risk rule card ───────────────────────────────────────────────────────────

const RISK_LEVEL_CFG: Record<string, { color: string; bg: string; border: string }> = {
  critical: { color: 'text-error-700',   bg: 'bg-error-50',   border: 'border-error-200' },
  high:     { color: 'text-warning-700', bg: 'bg-warning-50', border: 'border-warning-200' },
  medium:   { color: 'text-sky-700',     bg: 'bg-sky-50',     border: 'border-sky-200' },
  low:      { color: 'text-success-700', bg: 'bg-success-50', border: 'border-success-200' },
};

const ACTION_CFG: Record<string, string> = {
  block:  'bg-error-100 text-error-700',
  alert:  'bg-warning-100 text-warning-700',
  flag:   'bg-sky-100 text-sky-700',
  notify: 'bg-slate-100 text-slate-600',
};

function RiskRuleCard({ rule }: { rule: RiskRule }) {
  const lvl = RISK_LEVEL_CFG[rule.risk_level] ?? RISK_LEVEL_CFG.low;
  const cond = rule.conditions as Record<string, unknown>;
  return (
    <div className={`rounded-xl border p-3 ${lvl.bg} ${lvl.border}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs font-bold text-slate-800">{rule.name}</p>
            <span className={`text-xs px-1.5 py-0.5 rounded font-semibold capitalize ${lvl.color}`}>{rule.risk_level}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded font-semibold capitalize ${ACTION_CFG[rule.action] ?? ACTION_CFG.notify}`}>{rule.action}</span>
          </div>
          {rule.description && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{rule.description}</p>}
          {!!cond?.field && (
            <code className="block text-xs font-mono text-slate-600 mt-1 bg-white/60 px-1.5 py-0.5 rounded border border-white/80">
              {String(cond.field)} {String(cond.operator ?? '')} {cond.value !== undefined ? String(cond.value) : `${cond.min}–${cond.max}`}
            </code>
          )}
        </div>
        <Tag size={11} className={`shrink-0 mt-0.5 ${lvl.color}`} />
      </div>
    </div>
  );
}

// ─── Main ScoringEngine ───────────────────────────────────────────────────────

export function ScoringEngine({ modeId, categoryScores = [], overallScore, showFormulas = false }: Props) {
  const { formulas, weights, loading } = useFormulaLibrary(modeId);

  const computed = useMemo(() => {
    if (overallScore != null) return overallScore;
    if (categoryScores.length === 0) return null;
    return Math.round(categoryScores.reduce((sum, cs) => sum + cs.score, 0) / categoryScores.length);
  }, [overallScore, categoryScores]);

  if (loading) {
    return <div className="p-6 space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>;
  }

  return (
    <div className="space-y-6">
      {computed != null ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row items-center gap-6">
          <ScoreRing score={computed} />
          <div className="flex-1 space-y-3">
            <div>
              <p className="text-lg font-black text-slate-900">{scoreLabel(computed)}</p>
              <p className="text-sm text-slate-500">Overall TBHI Score — {computed}/100</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              {computed >= 60
                ? <><CheckCircle2 size={14} className="text-success-500" /><span className="text-success-700">Meets baseline threshold</span></>
                : <><AlertTriangle size={14} className="text-error-500" /><span className="text-error-700">Below baseline — action required</span></>}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 text-center">
          <Activity size={32} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold text-slate-600">No score data yet</p>
          <p className="text-xs text-slate-400 mt-1">Complete an assessment to generate scores.</p>
        </div>
      )}

      {categoryScores.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <p className="text-sm font-bold text-slate-800 mb-4">Category Breakdown</p>
          <div className="space-y-3">
            {categoryScores.map(cs => {
              const delta = cs.benchmark != null ? cs.score - cs.benchmark : null;
              return (
                <div key={cs.category}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-700 capitalize">{cs.category.replace(/_/g, ' ')}</span>
                    <div className="flex items-center gap-2">
                      {delta != null && (
                        <span className={`text-xs font-semibold flex items-center gap-0.5 ${delta >= 0 ? 'text-success-600' : 'text-error-600'}`}>
                          {delta >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                          {Math.abs(delta).toFixed(1)}
                        </span>
                      )}
                      <span className={`text-xs font-black ${scoreColor(cs.score)}`}>{cs.score}</span>
                    </div>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden relative">
                    <div className={`h-full rounded-full ${scoreBg(cs.score)}`} style={{ width: `${cs.score}%`, transition: 'width 0.5s ease' }} />
                    {cs.benchmark != null && (
                      <div className="absolute top-0 bottom-0 w-0.5 bg-slate-400" style={{ left: `${cs.benchmark}%` }} />
                    )}
                  </div>
                  {cs.benchmark != null && (
                    <div className="flex justify-end mt-0.5">
                      <span className="text-xs text-slate-400">Benchmark: {cs.benchmark}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showFormulas && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-slate-800">Scoring Formulas</p>
            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{formulas.length} configured</span>
          </div>
          {formulas.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <Database size={28} className="text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-600">No formulas configured</p>
              <p className="text-xs text-slate-400 mt-1">Add entries to the <code className="bg-slate-100 px-1 rounded">formula_library</code> table.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {formulas.map(f => <FormulaEvaluatorCard key={f.id} formula={f} weights={weights} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Standalone FormulaEvaluator ──────────────────────────────────────────────

export function FormulaEvaluator({ modeId }: { modeId?: string }) {
  const { formulas, weights, loading } = useFormulaLibrary(modeId);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(() => {
    const cats = [...new Set(formulas.map(f => f.category).filter(Boolean))];
    return (cats as string[]).sort();
  }, [formulas]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return formulas;
    return formulas.filter(f => f.category === categoryFilter);
  }, [formulas, categoryFilter]);

  if (loading) {
    return <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  }

  if (formulas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center bg-slate-50 rounded-2xl border border-slate-200">
        <Database size={28} className="text-slate-300 mb-2" />
        <p className="text-sm font-semibold text-slate-600">No formulas in formula_library</p>
        <p className="text-xs text-slate-400 mt-1">Add entries to the <code className="bg-slate-100 px-1 rounded">formula_library</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {categories.length > 1 && (
        <div className="flex items-center gap-2 flex-wrap">
          {['all', ...categories].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors capitalize ${
                categoryFilter === cat
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? `All (${formulas.length})` : cat.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {filtered.map(f => <FormulaEvaluatorCard key={f.id} formula={f} weights={weights} />)}
      </div>
    </div>
  );
}

// ─── Standalone RiskRulesViewer ───────────────────────────────────────────────

export function RiskRulesViewer({ modeId }: { modeId?: string }) {
  const { rules, loading } = useRiskRules(modeId);
  const [levelFilter, setLevelFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    if (levelFilter === 'all') return rules;
    return rules.filter(r => r.risk_level === levelFilter);
  }, [rules, levelFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    rules.forEach(r => { c[r.risk_level] = (c[r.risk_level] ?? 0) + 1; });
    return c;
  }, [rules]);

  if (loading) {
    return <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>;
  }

  if (rules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center bg-slate-50 rounded-2xl border border-slate-200">
        <Database size={28} className="text-slate-300 mb-2" />
        <p className="text-sm font-semibold text-slate-600">No risk rules configured</p>
        <p className="text-xs text-slate-400 mt-1">Add entries to the <code className="bg-slate-100 px-1 rounded">risk_rules</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {(['all','critical','high','medium','low'] as const).map(level => {
          const count = level === 'all' ? rules.length : (counts[level] ?? 0);
          if (count === 0 && level !== 'all') return null;
          const active = levelFilter === level;
          const colorMap: Record<string, string> = {
            critical: active ? 'bg-error-600 text-white' : 'bg-error-50 text-error-700',
            high:     active ? 'bg-warning-600 text-white' : 'bg-warning-50 text-warning-700',
            medium:   active ? 'bg-sky-600 text-white' : 'bg-sky-50 text-sky-700',
            low:      active ? 'bg-success-600 text-white' : 'bg-success-50 text-success-700',
            all:      active ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600',
          };
          return (
            <button key={level} onClick={() => setLevelFilter(level)}
              className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors capitalize ${colorMap[level] ?? colorMap.all}`}>
              {level === 'all' ? `All (${count})` : `${level} (${count})`}
            </button>
          );
        })}
        <span className="ml-auto flex items-center gap-1 text-xs text-slate-400">
          <RefreshCw size={10} />DB-driven
        </span>
      </div>
      <div className="space-y-2">
        {filtered.map(r => <RiskRuleCard key={r.id} rule={r} />)}
      </div>
    </div>
  );
}
