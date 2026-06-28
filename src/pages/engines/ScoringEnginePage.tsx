import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calculator, ChevronRight, Database, BarChart3, BookOpen, AlertTriangle,
  TrendingUp, TrendingDown, Layers, RefreshCw, Info, CheckCircle2,
  Activity, Target, Zap, Scale, FlaskConical, ArrowRight,
} from 'lucide-react';
import {
  useFormulaLibrary,
  useRiskRules,
  useBenchmarkMetrics,
  useIndicatorDictionary,
  useTransportationModes,
  type FormulaWeight,
  type BenchmarkMetric,
  type IndicatorEntry,
} from '../../hooks/useEngineData';
import { FormulaEvaluator, RiskRulesViewer } from '../../components/engines/ScoringEngine';
import { CATEGORY_WEIGHTS, CATEGORY_LABELS, TBHI_CATEGORIES, type TBHICategory } from '../../services/scoringEngine';
import { useNormalizedValues } from '../../hooks/useNormalizationEngine';

// ─── Category weight visualizer ───────────────────────────────────────────────

const CAT_COLOR: Record<string, string> = {
  financial_health:           'bg-sky-500',
  operations:                 'bg-blue-500',
  fleet_management:           'bg-orange-500',
  safety:                     'bg-red-500',
  compliance:                 'bg-amber-500',
  workforce:                  'bg-yellow-500',
  technology:                 'bg-cyan-500',
  customer_performance:       'bg-teal-500',
  growth_readiness:           'bg-lime-500',
  profitability_intelligence: 'bg-rose-500',
  leadership:                 'bg-violet-500',
  business_resilience:        'bg-slate-500',
};

const CAT_BADGE: Record<string, string> = {
  financial_health:           'bg-sky-50 text-sky-700',
  operations:                 'bg-blue-50 text-blue-700',
  fleet_management:           'bg-orange-50 text-orange-700',
  safety:                     'bg-red-50 text-red-700',
  compliance:                 'bg-amber-50 text-amber-700',
  workforce:                  'bg-yellow-50 text-yellow-700',
  technology:                 'bg-cyan-50 text-cyan-700',
  customer_performance:       'bg-teal-50 text-teal-700',
  growth_readiness:           'bg-lime-50 text-lime-700',
  profitability_intelligence: 'bg-rose-50 text-rose-700',
  leadership:                 'bg-violet-50 text-violet-700',
  business_resilience:        'bg-slate-100 text-slate-700',
};

// ─── Category Weights Tab ─────────────────────────────────────────────────────

function CategoryWeightsTab({ weights }: { weights: FormulaWeight[] }) {
  // Derive effective category weights from DB (sum per category) or fallback to static
  const dbCategoryWeights = useMemo(() => {
    const map: Record<string, number> = {};
    weights.forEach(w => {
      if (TBHI_CATEGORIES.includes(w.category as TBHICategory)) {
        map[w.category] = (map[w.category] ?? 0) + w.weight;
      }
    });
    return map;
  }, [weights]);

  const totalStaticWeight = Object.values(CATEGORY_WEIGHTS).reduce((s, v) => s + v, 0);

  // formulas per category
  const formulaCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    weights.forEach(w => { map[w.category] = (map[w.category] ?? 0) + 1; });
    return map;
  }, [weights]);

  return (
    <div className="space-y-6">
      {/* Architecture callout */}
      <div className="bg-slate-900 rounded-2xl p-5 text-white">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center shrink-0">
            <Scale size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold">DB-Driven Weight Architecture</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Category weights are stored in <code className="bg-white/10 px-1 rounded">formula_weights</code> and loaded at runtime.
              <code className="bg-white/10 px-1 rounded ml-1">calculateTBHIScore(formData, dbWeights)</code> accepts an override map —
              all formula weight assignments feed directly into composite scoring.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { label: 'Total Weight', value: `${(totalStaticWeight * 100).toFixed(0)}%`, icon: Scale },
            { label: 'Categories', value: TBHI_CATEGORIES.length, icon: Layers },
            { label: 'Formula Links', value: weights.length, icon: Database },
            { label: 'DB Source', value: 'formula_weights', icon: Database },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3">
              <Icon size={12} className="text-primary-400 mb-1" />
              <p className="text-lg font-black text-white">{value}</p>
              <p className="text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Per-category weight rows */}
      <div className="space-y-3">
        {TBHI_CATEGORIES.map(cat => {
          const staticW = CATEGORY_WEIGHTS[cat];
          const pct = Math.round(staticW * 100);
          const dbW = dbCategoryWeights[cat];
          const formulaCount = formulaCountByCategory[cat] ?? 0;
          const bar = CAT_COLOR[cat] ?? 'bg-slate-400';
          const badge = CAT_BADGE[cat] ?? 'bg-slate-100 text-slate-600';

          return (
            <div key={cat} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-slate-800">{CATEGORY_LABELS[cat]}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${badge}`}>
                    {cat.replace(/_/g, ' ')}
                  </span>
                  {formulaCount > 0 && (
                    <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-medium">
                      {formulaCount} formula{formulaCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {dbW !== undefined && (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Database size={9} />
                      DB: {dbW.toFixed(2)}
                    </span>
                  )}
                  <span className="text-xl font-black text-slate-900">{pct}%</span>
                </div>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%`, transition: 'width 0.5s ease' }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Weight distribution chart */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <p className="text-sm font-bold text-slate-800 mb-4">Weight Distribution</p>
        <div className="flex h-32 items-end gap-1.5">
          {TBHI_CATEGORIES.map(cat => {
            const pct = Math.round(CATEGORY_WEIGHTS[cat] * 100);
            const bar = CAT_COLOR[cat] ?? 'bg-slate-400';
            return (
              <div key={cat} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[9px] font-bold text-slate-700">{pct}%</span>
                <div className="w-full flex items-end" style={{ height: '88px' }}>
                  <div className={`w-full rounded-t-sm ${bar}`} style={{ height: `${(pct / 10) * 88}px`, transition: 'height 0.5s ease' }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between mt-2">
          {TBHI_CATEGORIES.map(cat => (
            <div key={cat} className="flex-1 flex justify-center">
              <span className="text-[7px] text-slate-400 text-center capitalize leading-tight" style={{ maxWidth: '40px' }}>
                {CATEGORY_LABELS[cat].split(' ')[0]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Benchmark Context Tab ────────────────────────────────────────────────────

function BenchmarkContextTab({ metrics }: { metrics: BenchmarkMetric[] }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return metrics;
    const q = search.toLowerCase();
    return metrics.filter(m =>
      m.name.toLowerCase().includes(q) ||
      (m.transportation_mode ?? '').toLowerCase().includes(q)
    );
  }, [metrics, search]);

  if (metrics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center bg-slate-50 rounded-2xl border border-slate-200">
        <BarChart3 size={32} className="text-slate-300 mb-2" />
        <p className="text-sm font-semibold text-slate-600">No benchmark metrics loaded</p>
        <p className="text-xs text-slate-400 mt-1">
          Metrics from <code className="bg-slate-100 px-1 rounded">benchmark_metrics</code> will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-bold text-slate-800">Benchmark Metrics</p>
          <p className="text-xs text-slate-400">{metrics.length} metrics from <code>benchmark_metrics</code> — used for percentile ranking and peer comparison</p>
        </div>
        <input
          type="search"
          placeholder="Search metrics..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-48"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(m => {
          const hasPercentiles = m.percentile_25 != null || m.percentile_50 != null || m.percentile_75 != null;
          return (
            <div key={m.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold text-slate-800 leading-snug">{m.name}</p>
                {m.transportation_mode && (
                  <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded shrink-0 font-medium">
                    {m.transportation_mode}
                  </span>
                )}
              </div>
              <div className="flex items-end gap-3">
                {m.value != null && (
                  <div>
                    <p className="text-[10px] text-slate-400">Median</p>
                    <p className="text-lg font-black text-slate-900">
                      {m.value.toFixed(1)}{m.unit ? ` ${m.unit}` : ''}
                    </p>
                  </div>
                )}
                {m.period && (
                  <p className="text-[10px] text-slate-400 mb-0.5">{m.period}</p>
                )}
              </div>
              {hasPercentiles && (
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {[
                    { label: 'P25', val: m.percentile_25 },
                    { label: 'P50', val: m.percentile_50 },
                    { label: 'P75', val: m.percentile_75 },
                  ].map(({ label, val }) => (
                    <div key={label} className="bg-slate-50 rounded-lg py-1.5">
                      <p className="text-[10px] text-slate-400">{label}</p>
                      <p className="text-xs font-bold text-slate-700">
                        {val != null ? `${val.toFixed(1)}${m.unit ? m.unit : ''}` : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && search && (
        <div className="text-center py-8 text-xs text-slate-400">No metrics match "{search}"</div>
      )}
    </div>
  );
}

// ─── Indicator Dictionary Tab ─────────────────────────────────────────────────

const INDICATOR_BADGE: Record<string, string> = {
  financial_health: 'bg-sky-50 text-sky-700',
  safety: 'bg-red-50 text-red-700',
  operations: 'bg-blue-50 text-blue-700',
  compliance: 'bg-amber-50 text-amber-700',
  fleet: 'bg-orange-50 text-orange-700',
  workforce: 'bg-yellow-50 text-yellow-700',
  technology: 'bg-cyan-50 text-cyan-700',
};

function IndicatorDictionaryTab({ indicators }: { indicators: IndicatorEntry[] }) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const cats = useMemo(() => {
    const set = new Set(indicators.map(i => i.category).filter(Boolean) as string[]);
    return [...set].sort();
  }, [indicators]);

  const filtered = useMemo(() => {
    let list = indicators;
    if (catFilter !== 'all') list = list.filter(i => i.category === catFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        (i.description ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [indicators, search, catFilter]);

  if (indicators.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center bg-slate-50 rounded-2xl border border-slate-200">
        <BookOpen size={32} className="text-slate-300 mb-2" />
        <p className="text-sm font-semibold text-slate-600">No indicators loaded</p>
        <p className="text-xs text-slate-400 mt-1">
          KPIs from <code className="bg-slate-100 px-1 rounded">indicator_dictionary</code> appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-bold text-slate-800">Indicator Dictionary</p>
          <p className="text-xs text-slate-400">{indicators.length} KPIs from <code>indicator_dictionary</code> — scoring input definitions</p>
        </div>
        <input
          type="search"
          placeholder="Search indicators..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-48"
        />
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {['all', ...cats].map(c => (
          <button
            key={c}
            onClick={() => setCatFilter(c)}
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors capitalize ${
              catFilter === c ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {c === 'all' ? `All (${indicators.length})` : c.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(ind => {
          const badge = INDICATOR_BADGE[ind.category ?? ''] ?? 'bg-slate-100 text-slate-600';
          return (
            <div key={ind.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800">{ind.name}</p>
                  <code className="text-[10px] text-slate-400 font-mono">{ind.code}</code>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {ind.category && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold capitalize ${badge}`}>
                      {ind.category.replace(/_/g, ' ')}
                    </span>
                  )}
                  {ind.unit && (
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{ind.unit}</span>
                  )}
                </div>
              </div>
              {ind.description && (
                <p className="text-[11px] text-slate-500 leading-relaxed">{ind.description}</p>
              )}
              {ind.formula && (
                <code className="block text-[10px] font-mono text-slate-600 bg-slate-50 border border-slate-100 rounded px-2 py-1">
                  {ind.formula}
                </code>
              )}
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {ind.higher_is_better && (
                  <span className="flex items-center gap-0.5 text-[10px] text-success-600 font-semibold">
                    <TrendingUp size={9} />Higher is better
                  </span>
                )}
                {!ind.higher_is_better && (
                  <span className="flex items-center gap-0.5 text-[10px] text-warning-600 font-semibold">
                    <TrendingDown size={9} />Lower is better
                  </span>
                )}
                {ind.benchmark_available && (
                  <span className="flex items-center gap-0.5 text-[10px] text-primary-600 font-semibold">
                    <BarChart3 size={9} />Benchmark linked
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-8 text-xs text-slate-400">No indicators match your filters</div>
      )}
    </div>
  );
}

// ─── Scoring Architecture Tab ─────────────────────────────────────────────────

function ArchitectureTab({ formulaCount, ruleCount, weightCount, indicatorCount, metricCount }: {
  formulaCount: number; ruleCount: number; weightCount: number; indicatorCount: number; metricCount: number;
}) {
  const tables = [
    { name: 'formula_library', count: formulaCount, icon: Calculator, desc: 'Expression-based formulas for every scoring dimension. Live-evaluated via FormulaEvaluator using new Function()', color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { name: 'formula_weights', count: weightCount, icon: Scale, desc: 'Per-formula category weight assignments. Feeds dbWeights into calculateTBHIScore() as runtime override', color: 'text-sky-600', bg: 'bg-sky-50' },
    { name: 'risk_rules', count: ruleCount, icon: AlertTriangle, desc: 'Threshold-based risk triggers with block/alert/flag/notify actions. Evaluated against formula outputs', color: 'text-red-600', bg: 'bg-red-50' },
    { name: 'benchmark_metrics', count: metricCount, icon: BarChart3, desc: 'Industry P25/P50/P75 percentile data. Provides benchmark variance and peer comparison context per formula', color: 'text-amber-600', bg: 'bg-amber-50' },
    { name: 'indicator_dictionary', count: indicatorCount, icon: BookOpen, desc: 'KPI definitions with units, formulas, and benchmark linkage. Input reference for FormulaEvaluator fields', color: 'text-violet-600', bg: 'bg-violet-50' },
  ];

  const flowSteps = [
    { step: 1, title: 'Load Formulas', desc: 'formula_library + formula_weights fetched via useFormulaLibrary()', icon: Database },
    { step: 2, title: 'Evaluate Expression', desc: 'evalExpression() runs formula.expression through new Function() sandbox', icon: Zap },
    { step: 3, title: 'Apply Thresholds', desc: 'scoreFromThresholds() maps raw output to 0–100 TBHI score points', icon: Target },
    { step: 4, title: 'Benchmark Variance', desc: 'Compare result vs benchmark_p50 — show delta% above/below peer median', icon: BarChart3 },
    { step: 5, title: 'Risk Rule Check', desc: 'risk_rules evaluated — triggers block/alert/flag/notify based on conditions', icon: AlertTriangle },
    { step: 6, title: 'Composite Score', desc: 'dbWeights applied per category → calculateTBHIScore() → overall TBHI', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      {/* Data tables */}
      <div>
        <p className="text-sm font-bold text-slate-800 mb-3">Scoring Data Sources</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map(t => {
            const Icon = t.icon;
            return (
              <div key={t.name} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-8 h-8 rounded-xl ${t.bg} flex items-center justify-center shrink-0`}>
                    <Icon size={14} className={t.color} />
                  </div>
                  <div>
                    <code className="text-xs font-bold text-slate-800">{t.name}</code>
                    <p className={`text-lg font-black ${t.color}`}>{t.count}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{t.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Execution flow */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <p className="text-sm font-bold text-slate-800 mb-4">Scoring Execution Flow</p>
        <div className="space-y-3">
          {flowSteps.map((s, i) => {
            const Icon = s.icon;
            const isLast = i === flowSteps.length - 1;
            return (
              <div key={s.step} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center shrink-0">
                    <span className="text-[10px] font-black text-white">{s.step}</span>
                  </div>
                  {!isLast && <div className="w-px flex-1 bg-slate-200 mt-1" />}
                </div>
                <div className={`flex-1 ${!isLast ? 'pb-3' : ''}`}>
                  <div className="flex items-center gap-2 mb-0.5">
                    <Icon size={12} className="text-primary-500" />
                    <p className="text-xs font-bold text-slate-800">{s.title}</p>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature grid */}
      <div className="bg-slate-900 rounded-2xl p-5 text-white">
        <p className="text-sm font-bold mb-4">Scoring Capabilities</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-slate-300">
          {[
            { icon: Calculator, label: 'Formula Evaluation', desc: 'JS expression sandbox via new Function() — live calculator for any formula in the library' },
            { icon: BarChart3, label: 'Benchmark Variance', desc: 'Every formula compares its output against P50 benchmark — shows % above/below peer median' },
            { icon: Target, label: 'Percentile Ranking', desc: 'P25/P50/P75 stored per formula — client position mapped to industry percentile bracket' },
            { icon: Activity, label: 'Peer Comparison', desc: 'peer_comparison_index formula aggregates cross-metric variance for industry positioning score' },
            { icon: Scale, label: 'Composite Scoring', desc: 'tbhi_composite formula — weighted sum of all category scores into single TBHI index' },
            { icon: AlertTriangle, label: 'Risk Scoring', desc: 'risk_rules table drives automatic block/alert/flag/notify triggers against formula outputs' },
            { icon: Layers, label: 'Mode Scoring', desc: 'mode_score formula + transportation_mode_id filters — per-mode formula library subsets' },
            { icon: Zap, label: 'Risk-Adjusted Score', desc: 'risk_adjusted_tbhi formula applies a multiplier based on composite risk rule trigger count' },
            { icon: CheckCircle2, label: 'Zero Hardcoding', desc: 'All formulas, weights, thresholds, and rules live in Supabase — update tables, scoring adapts' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1.5">
                <Icon size={12} className="text-primary-400 shrink-0" />
                <p className="font-semibold text-white">{label}</p>
              </div>
              <p className="leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab definitions ──────────────────────────────────────────────────────────

// ─── Normalization Tab ────────────────────────────────────────────────────────

function NormalizationTab() {
  const navigate = useNavigate();
  const { domainRollup, loading } = useNormalizedValues({ limit: 500 });

  const DOMAIN_COLORS: Record<string, string> = {
    financial_health: 'bg-sky-500', operations: 'bg-blue-500',
    fleet_asset_management: 'bg-orange-500', safety: 'bg-red-500',
    compliance: 'bg-amber-500', workforce: 'bg-yellow-500',
    technology: 'bg-cyan-500', customer_performance: 'bg-teal-500',
    growth_readiness: 'bg-lime-500',
  };

  const DOMAIN_LABEL_COLORS: Record<string, string> = {
    financial_health: 'text-sky-600', operations: 'text-blue-600',
    fleet_asset_management: 'text-orange-600', safety: 'text-red-600',
    compliance: 'text-amber-600', workforce: 'text-yellow-600',
    technology: 'text-cyan-600', customer_performance: 'text-teal-600',
    growth_readiness: 'text-lime-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4 p-5 bg-emerald-50 border border-emerald-200 rounded-xl">
        <FlaskConical size={20} className="text-emerald-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-emerald-900 text-sm">Normalization Engine Connected</p>
          <p className="text-xs text-emerald-700 mt-0.5">
            The Normalization Engine converts raw KPI values into 0–100 scores using z-score, percentile rank, winsorization, exposure rates, rolling averages, and missing-data penalties. Domain rollup scores feed directly into the Scoring Engine.
          </p>
          <button onClick={() => navigate('/engines/normalization')}
            className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 transition-colors">
            Open Normalization Engine <ArrowRight size={12} />
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-slate-800 mb-3">Normalized Domain Scores</h3>
        {loading ? (
          <div className="space-y-2">
            {[1,2,3].map(i => <div key={i} className="h-10 animate-pulse bg-slate-100 rounded-xl" />)}
          </div>
        ) : domainRollup.length === 0 ? (
          <div className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500">
            <Info size={14} className="flex-shrink-0 mt-0.5" />
            <span>No normalized values yet. Ingest raw KPI data in the Normalization Engine and run a normalization pass to see domain scores here.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {domainRollup.map(d => {
              const bar = DOMAIN_COLORS[d.domain] ?? 'bg-slate-400';
              const labelColor = DOMAIN_LABEL_COLORS[d.domain] ?? 'text-slate-600';
              const score = d.score;
              const pctWidth = Math.min(100, score);
              return (
                <div key={d.domain} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl">
                  <span className={`text-xs font-semibold w-44 flex-shrink-0 capitalize ${labelColor}`}>
                    {d.domain.replace(/_/g, ' ')}
                  </span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                    <div className={`h-2 rounded-full ${bar} transition-all`} style={{ width: `${pctWidth}%` }} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 w-8 text-right">{score.toFixed(0)}</span>
                  <span className="text-[10px] text-slate-400 w-14 text-right">{d.record_count} KPIs</span>
                  {d.flagged_count > 0 && (
                    <span className="text-[10px] text-amber-600">⚑ {d.flagged_count}</span>
                  )}
                  {d.avg_percentile != null && (
                    <span className="text-[10px] text-slate-400 w-16 text-right">~{d.avg_percentile.toFixed(0)}th pct</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-3 text-xs">
        {[
          { title: 'Scoring Engine',   desc: 'domain_rollup scores supplement formula-based category scores for enriched TBHI calculation.' },
          { title: 'Benchmark Engine', desc: 'peer-adjusted percentile_rank values replace general industry averages in benchmark comparisons.' },
          { title: 'Report Engine',    desc: 'final_kpi_score and rolling_3m/6m/12m values populate confidence-adjusted report sections.' },
        ].map(c => (
          <div key={c.title} className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="font-semibold text-slate-700 mb-1">{c.title}</p>
            <p className="text-slate-500 leading-relaxed">{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

type TabId = 'formulas' | 'weights' | 'risk' | 'benchmark' | 'indicators' | 'normalization' | 'architecture';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'formulas',       label: 'Formula Evaluator',   icon: Calculator },
  { id: 'weights',        label: 'Category Weights',    icon: Scale },
  { id: 'risk',           label: 'Risk Rules',           icon: AlertTriangle },
  { id: 'benchmark',      label: 'Benchmark Context',   icon: BarChart3 },
  { id: 'indicators',     label: 'Indicators',           icon: BookOpen },
  { id: 'normalization',  label: 'Normalization',        icon: FlaskConical },
  { id: 'architecture',   label: 'Architecture',         icon: Layers },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ScoringEnginePage() {
  const [tab, setTab] = useState<TabId>('formulas');
  const [modeId, setModeId] = useState<string | undefined>(undefined);

  const { formulas, weights, loading: formulasLoading } = useFormulaLibrary(modeId);
  const { rules, loading: rulesLoading } = useRiskRules(modeId);
  const { metrics, loading: metricsLoading } = useBenchmarkMetrics();
  const { indicators, loading: indicatorsLoading } = useIndicatorDictionary(modeId);
  const { data: modes } = useTransportationModes();

  const totalLoading = formulasLoading || rulesLoading || metricsLoading || indicatorsLoading;

  const stats = useMemo(() => ({
    formulas: formulas.length,
    weights: weights.length,
    rules: rules.length,
    metrics: metrics.length,
    indicators: indicators.length,
  }), [formulas, weights, rules, metrics, indicators]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
          <span>Platform</span>
          <ChevronRight size={11} />
          <span>Engines</span>
          <ChevronRight size={11} />
          <span className="text-slate-600 font-medium">Scoring Engine</span>
        </div>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Dynamic Scoring Engine</h1>
            <p className="text-sm text-slate-500 mt-1">
              Formula-driven scoring across 12 TBHI categories — all weights, expressions, and risk rules loaded from Supabase.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {totalLoading && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <RefreshCw size={12} className="animate-spin" />
                Loading...
              </div>
            )}
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              <CheckCircle2 size={14} className="text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">DB-Driven Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Formulas',   value: stats.formulas,   color: 'text-emerald-600', icon: Calculator },
          { label: 'Weights',    value: stats.weights,    color: 'text-sky-600',     icon: Scale },
          { label: 'Risk Rules', value: stats.rules,      color: 'text-red-600',     icon: AlertTriangle },
          { label: 'Benchmarks', value: stats.metrics,    color: 'text-amber-600',   icon: BarChart3 },
          { label: 'Indicators', value: stats.indicators, color: 'text-violet-600',  icon: BookOpen },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm">
            <Icon size={16} className={`mx-auto mb-1 ${color}`} />
            <p className={`text-2xl font-black ${color}`}>{value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Mode filter */}
      {modes.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Info size={11} />Transport Mode:
          </span>
          <button
            onClick={() => setModeId(undefined)}
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors ${
              modeId === undefined ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Modes
          </button>
          {modes.slice(0, 8).map(m => (
            <button
              key={m.id}
              onClick={() => setModeId(m.id)}
              className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors capitalize ${
                modeId === m.id ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex gap-0.5 overflow-x-auto">
          {TABS.map(t => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-primary-600 text-primary-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                <Icon size={12} />
                {t.label}
                {t.id === 'formulas' && stats.formulas > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${active ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-slate-500'}`}>
                    {stats.formulas}
                  </span>
                )}
                {t.id === 'risk' && stats.rules > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${active ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-slate-500'}`}>
                    {stats.rules}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="min-h-64">
        {tab === 'formulas'     && <FormulaEvaluator modeId={modeId} />}
        {tab === 'weights'      && <CategoryWeightsTab weights={weights} />}
        {tab === 'risk'          && <RiskRulesViewer modeId={modeId} />}
        {tab === 'benchmark'     && <BenchmarkContextTab metrics={metrics} />}
        {tab === 'indicators'    && <IndicatorDictionaryTab indicators={indicators} />}
        {tab === 'normalization' && <NormalizationTab />}
        {tab === 'architecture'  && (
          <ArchitectureTab
            formulaCount={stats.formulas}
            ruleCount={stats.rules}
            weightCount={stats.weights}
            indicatorCount={stats.indicators}
            metricCount={stats.metrics}
          />
        )}
      </div>
    </div>
  );
}
