import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileText, RefreshCw, AlertTriangle, ArrowLeft, Zap, CheckCircle2,
  TrendingUp, TrendingDown, Shield, Target, Calendar, Clock,
  ChevronRight, Award, BarChart3, Printer, AlertCircle, Star,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { useHealthReport } from '../../hooks/useHealthReport';
import type { TopRisk, TopOpportunity, PlanItem, RoadmapQuarter, RiskHeatMapEntry } from '../../hooks/useHealthReport';

// ── Design tokens ─────────────────────────────────────────────

const RISK = {
  excellent: { label: 'Excellent', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', bar: '#059669' },
  healthy:   { label: 'Healthy',   cls: 'text-green-700 bg-green-50 border-green-200',       bar: '#16a34a' },
  stable:    { label: 'Stable',    cls: 'text-blue-700 bg-blue-50 border-blue-200',           bar: '#2563eb' },
  at_risk:   { label: 'At Risk',   cls: 'text-amber-700 bg-amber-50 border-amber-200',        bar: '#d97706' },
  high_risk: { label: 'High Risk', cls: 'text-orange-700 bg-orange-50 border-orange-200',     bar: '#ea580c' },
  critical:  { label: 'Critical',  cls: 'text-red-700 bg-red-50 border-red-200',              bar: '#dc2626' },
} as const;

const SEV = {
  critical: 'bg-red-500',
  high:     'bg-orange-500',
  medium:   'bg-amber-500',
  low:      'bg-green-500',
} as const;

const EFFORT = {
  low:    'text-green-700 bg-green-50',
  medium: 'text-amber-700 bg-amber-50',
  high:   'text-red-700 bg-red-50',
} as const;

function rcfg(l: string) { return RISK[l as keyof typeof RISK] ?? RISK.stable; }

function Badge({ label, cls }: { label: string; cls: string }) {
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${cls}`}>{label}</span>;
}

// ── Section wrapper ───────────────────────────────────────────

function Section({ id, title, icon: Icon, children }: {
  id: string; title: string; icon: React.ElementType; children: React.ReactNode;
}) {
  return (
    <section id={id} className="space-y-4">
      <div className="flex items-center gap-3 pb-2 border-b-2 border-navy-100">
        <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
          <Icon size={18} className="text-white" />
        </div>
        <h2 className="text-xl font-bold text-navy-900">{title}</h2>
      </div>
      {children}
    </section>
  );
}

// ── Executive Summary ─────────────────────────────────────────

function ExecSummary({ d }: { d: NonNullable<ReturnType<typeof useHealthReport>['report']>['report_data']['executive_summary'] }) {
  return (
    <div className="space-y-4">
      <div className="card p-6 border-l-4 border-l-primary-500">
        <p className="text-xl font-bold text-navy-900 mb-2">{d.headline}</p>
        <p className="text-navy-600 leading-relaxed">{d.overall_health_statement}</p>
        {d.financial_impact_estimate && (
          <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
            <TrendingUp size={14} />{d.financial_impact_estimate}
          </div>
        )}
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Star size={12} className="text-emerald-500" />Key Strengths
          </p>
          <ul className="space-y-2">
            {d.key_strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0 mt-0.5" />{s}
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <AlertCircle size={12} className="text-red-500" />Critical Concerns
          </p>
          <ul className="space-y-2">
            {d.critical_concerns.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                <AlertTriangle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />{c}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="card p-4 bg-primary-50 border-primary-100">
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wide mb-1 flex items-center gap-1"><Target size={11} />Primary Opportunity</p>
        <p className="text-sm font-semibold text-primary-800">{d.primary_opportunity}</p>
      </div>
    </div>
  );
}

// ── Category Scores ───────────────────────────────────────────

function CategoryScores({ cats }: { cats: NonNullable<ReturnType<typeof useHealthReport>['report']>['report_data']['category_scores'] }) {
  const barData = [...cats].sort((a, b) => b.score - a.score).map(c => ({
    name: c.label.split(' ')[0],
    score: Math.round(c.score),
    fill: rcfg(c.risk_level).bar,
  }));

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
          <Bar dataKey="score" radius={[4, 4, 0, 0]}>
            {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {cats.map(c => {
          const cfg = rcfg(c.risk_level);
          return (
            <div key={c.category} className={`rounded-xl border p-4 ${cfg.cls.split(' ').slice(1).join(' ')}`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-navy-700">{c.label}</span>
                <Badge label={cfg.label} cls={cfg.cls} />
              </div>
              <div className="flex items-end gap-2 mb-1">
                <span className={`text-2xl font-black ${cfg.cls.split(' ')[0]}`}>{Math.round(c.score)}</span>
                <span className="text-xs text-navy-400 pb-1">{c.weight_pct}% weight</span>
              </div>
              <p className="text-xs text-navy-600 leading-relaxed">{c.summary}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Risk Heat Map ─────────────────────────────────────────────

function RiskHeatMap({ items }: { items: RiskHeatMapEntry[] }) {
  const levels = ['high', 'medium', 'low'] as const;
  const cellCls = (imp: string, lik: string) => {
    const hi = imp === 'high' && lik === 'high';
    const mid = (imp === 'high' && lik === 'medium') || (imp === 'medium' && lik === 'high');
    const lo = imp === 'low' && lik === 'low';
    if (hi) return 'bg-red-100 border-red-200';
    if (mid) return 'bg-orange-50 border-orange-200';
    if (lo) return 'bg-green-50 border-green-200';
    return 'bg-amber-50 border-amber-200';
  };

  return (
    <div className="card p-5 overflow-x-auto">
      <div className="min-w-[480px]">
        <div className="flex items-center mb-2">
          <div className="w-20 flex-shrink-0" />
          <div className="flex-1 grid grid-cols-3 gap-1 text-center">
            {levels.map(l => <div key={l} className="text-xs font-semibold text-navy-500 uppercase">{l} likelihood</div>)}
          </div>
        </div>
        {levels.map(imp => (
          <div key={imp} className="flex items-stretch gap-1 mb-1">
            <div className="w-20 flex-shrink-0 flex items-center justify-end pr-2">
              <span className="text-xs font-semibold text-navy-500 uppercase text-right">{imp}<br/>impact</span>
            </div>
            <div className="flex-1 grid grid-cols-3 gap-1">
              {levels.map(lik => {
                const cell = items.filter(i => i.impact === imp && i.likelihood === lik);
                return (
                  <div key={lik} className={`rounded-lg border p-2 min-h-[72px] ${cellCls(imp, lik)}`}>
                    {cell.map(item => (
                      <div key={item.category} className="mb-1">
                        <div className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${SEV[item.risk_level as keyof typeof SEV] ?? 'bg-navy-300'}`} />
                          <span className="text-xs font-semibold text-navy-800 leading-tight">{item.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div className="flex gap-3 mt-3 flex-wrap">
          {(['critical','high','medium','low'] as const).map(l => (
            <div key={l} className="flex items-center gap-1.5 text-xs text-navy-600">
              <span className={`w-2.5 h-2.5 rounded-full ${SEV[l]}`} />
              <span className="capitalize">{l}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Benchmark Comparison ──────────────────────────────────────

function BenchmarkSection({ d }: { d: NonNullable<ReturnType<typeof useHealthReport>['report']>['report_data']['benchmark_comparison'] }) {
  return (
    <div className="space-y-4">
      <div className="card p-5 border-l-4 border-l-blue-500">
        <p className="text-sm text-navy-700 leading-relaxed">{d.summary}</p>
        <div className="flex gap-6 mt-3">
          <div><p className="text-2xl font-black text-navy-800">{d.percentile}<span className="text-sm font-semibold text-navy-400">th</span></p><p className="text-xs text-navy-500">Industry Percentile</p></div>
          <div>
            <p className={`text-2xl font-black ${d.overall_variance >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              {d.overall_variance >= 0 ? '+' : ''}{d.overall_variance?.toFixed(1)}
            </p>
            <p className="text-xs text-navy-500">vs. Benchmark</p>
          </div>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-4">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-2">Above Benchmark</p>
          <ul className="space-y-1">{d.above_benchmark.map((s, i) => <li key={i} className="flex items-center gap-2 text-sm text-navy-700"><TrendingUp size={12} className="text-emerald-500 flex-shrink-0" />{s}</li>)}</ul>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-2">Below Benchmark</p>
          <ul className="space-y-1">{d.below_benchmark.map((s, i) => <li key={i} className="flex items-center gap-2 text-sm text-navy-700"><TrendingDown size={12} className="text-red-400 flex-shrink-0" />{s}</li>)}</ul>
        </div>
      </div>
      <div className="card p-4 overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead><tr className="text-left text-xs text-navy-400 uppercase tracking-wide border-b border-navy-100">
            <th className="pb-2 font-semibold">Category</th>
            <th className="pb-2 font-semibold text-right">Client</th>
            <th className="pb-2 font-semibold text-right">Benchmark</th>
            <th className="pb-2 font-semibold text-right">Variance</th>
            <th className="pb-2 font-semibold text-right">Priority</th>
          </tr></thead>
          <tbody>
            {d.categories.map(c => (
              <tr key={c.category} className="border-b border-navy-50 last:border-0">
                <td className="py-2 font-medium text-navy-800">{c.label}</td>
                <td className="py-2 text-right font-bold text-navy-900">{Math.round(c.client_score)}</td>
                <td className="py-2 text-right text-navy-500">{Math.round(c.benchmark_score)}</td>
                <td className={`py-2 text-right font-semibold ${c.variance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {c.variance >= 0 ? '+' : ''}{c.variance?.toFixed(1)}
                </td>
                <td className="py-2 text-right">
                  <Badge label={c.gap_priority} cls={
                    c.gap_priority === 'critical' ? 'text-red-700 bg-red-50 border-red-200' :
                    c.gap_priority === 'high' ? 'text-orange-700 bg-orange-50 border-orange-200' :
                    c.gap_priority === 'medium' ? 'text-amber-700 bg-amber-50 border-amber-200' :
                    'text-green-700 bg-green-50 border-green-200'
                  } />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Top Risks & Opportunities ─────────────────────────────────

function RiskCard({ r }: { r: TopRisk }) {
  const sevCls = r.severity === 'critical' ? 'bg-red-50 border-red-200' : r.severity === 'high' ? 'bg-orange-50 border-orange-200' : 'bg-amber-50 border-amber-200';
  return (
    <div className={`rounded-xl border p-5 ${sevCls}`}>
      <div className="flex items-start gap-3 mb-2">
        <span className="w-7 h-7 rounded-full bg-white border flex items-center justify-center text-xs font-bold text-navy-600 flex-shrink-0">{r.rank}</span>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-semibold text-navy-900 text-sm">{r.title}</span>
            <Badge label={r.severity} cls={r.severity === 'critical' ? 'text-red-700 bg-white border-red-300' : r.severity === 'high' ? 'text-orange-700 bg-white border-orange-300' : 'text-amber-700 bg-white border-amber-300'} />
          </div>
          <p className="text-sm text-navy-700 mb-2">{r.description}</p>
          <p className="text-xs text-navy-600 italic mb-2"><span className="font-semibold">Impact: </span>{r.potential_impact}</p>
          <p className="text-xs font-medium text-navy-700 flex items-start gap-1.5"><Shield size={11} className="flex-shrink-0 mt-0.5 text-primary-500" />{r.mitigation}</p>
        </div>
      </div>
    </div>
  );
}

function OpportunityCard({ o }: { o: TopOpportunity }) {
  return (
    <div className="card p-5">
      <div className="flex items-start gap-3">
        <span className="w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">{o.rank}</span>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-semibold text-navy-900 text-sm">{o.title}</span>
            {o.quick_win && <Badge label="Quick Win" cls="text-emerald-700 bg-emerald-50 border-emerald-200" />}
          </div>
          <p className="text-sm text-navy-700 mb-2">{o.description}</p>
          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{o.potential_value}</span>
            <span className="text-xs text-navy-500 bg-navy-50 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} />{o.timeframe?.replace('_', ' ')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Action Plan ───────────────────────────────────────────────

function PlanCard({ item }: { item: PlanItem }) {
  return (
    <div className="card p-4 flex items-start gap-3">
      <span className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0">{item.priority}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-navy-900 mb-0.5">{item.action}</p>
        <p className="text-xs text-navy-500 mb-2">{item.expected_outcome}</p>
        <div className="flex flex-wrap gap-2">
          {item.owner && <span className="text-xs text-navy-600 bg-navy-50 px-2 py-0.5 rounded-full">{item.owner}</span>}
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${EFFORT[item.effort] ?? EFFORT.medium}`}>{item.effort} effort</span>
          {item.kpi && <span className="text-xs text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full">KPI: {item.kpi}</span>}
        </div>
      </div>
    </div>
  );
}

// ── 12-Month Roadmap ──────────────────────────────────────────

function Roadmap({ quarters }: { quarters: RoadmapQuarter[] }) {
  const qColors = ['bg-blue-50 border-blue-200', 'bg-emerald-50 border-emerald-200', 'bg-amber-50 border-amber-200', 'bg-purple-50 border-purple-200'];
  const qText   = ['text-blue-700', 'text-emerald-700', 'text-amber-700', 'text-purple-700'];
  return (
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {quarters.map((q, qi) => (
        <div key={q.quarter} className={`rounded-xl border p-4 ${qColors[qi] ?? qColors[0]}`}>
          <div className="mb-3">
            <p className={`text-lg font-black ${qText[qi] ?? qText[0]}`}>{q.quarter}</p>
            <p className="text-xs font-semibold text-navy-600 mt-0.5">{q.theme}</p>
          </div>
          <div className="space-y-2">
            {q.initiatives.map((init, i) => (
              <div key={i} className="bg-white rounded-lg border border-white/80 p-3">
                <p className="text-xs font-semibold text-navy-800 mb-0.5 flex items-start gap-1.5">
                  <ChevronRight size={11} className="flex-shrink-0 mt-0.5" />{init.title}
                </p>
                <p className="text-xs text-navy-500">{init.expected_outcome}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────

const TABS = [
  { key: 'executive',    label: 'Executive Summary', icon: FileText },
  { key: 'scores',       label: 'TBHI Scores',       icon: BarChart3 },
  { key: 'heatmap',      label: 'Risk Heat Map',     icon: Shield },
  { key: 'benchmark',    label: 'Benchmarks',        icon: TrendingUp },
  { key: 'risks',        label: 'Risks & Opps',      icon: AlertTriangle },
  { key: 'plans',        label: 'Action Plans',      icon: Calendar },
] as const;

export default function HealthReportPage() {
  const { id: assessmentId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { report, loading, generating, error, generate } = useHealthReport(assessmentId ?? null);
  const [tab, setTab] = useState<typeof TABS[number]['key']>('executive');
  const [planTab, setPlanTab] = useState<'30' | '90' | '12'>('30');

  const d = report?.report_data;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(`/assessments/${assessmentId}/score`)} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500">
            <ArrowLeft size={18} />
          </button>
          <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
            <FileText size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Health Check Report</h1>
            <p className="text-navy-500 text-sm">
              {d ? `${d.organization_name} · ${new Date(d.generated_at).toLocaleDateString()}` : 'Transportation Business Health Check'}
            </p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap self-start sm:self-auto">
          {d && (
            <button onClick={() => window.print()} className="btn-secondary gap-2">
              <Printer size={15} />Print
            </button>
          )}
          <button onClick={generate} disabled={generating} className="btn-primary gap-2">
            {generating ? <><RefreshCw size={15} className="animate-spin" />Generating…</> : <><Zap size={15} />{d ? 'Regenerate' : 'Generate Report'}</>}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={16} />{error}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center h-40 gap-3">
          <RefreshCw size={20} className="text-primary-500 animate-spin" />
          <span className="text-navy-500">Loading…</span>
        </div>
      )}

      {generating && !d && (
        <div className="card p-12 text-center space-y-4">
          <RefreshCw size={36} className="text-primary-500 animate-spin mx-auto" />
          <p className="font-bold text-navy-800 text-lg">Generating Health Check Report</p>
          <p className="text-sm text-navy-500 max-w-md mx-auto">
            Claude Opus 4.7 is analyzing your TBHI scores and benchmark data to produce a comprehensive 9-section report…
          </p>
        </div>
      )}

      {!loading && !generating && !d && !error && (
        <div className="card p-12 text-center space-y-4">
          <FileText size={44} className="text-navy-300 mx-auto" />
          <div>
            <p className="font-bold text-navy-800 text-lg">No Report Yet</p>
            <p className="text-sm text-navy-500 mt-1 max-w-md mx-auto">
              Generate an AI-powered Transportation Business Health Check report including Executive Summary, Risk Heat Map, Benchmark Comparison, and 12-Month Roadmap.
            </p>
          </div>
          <button onClick={generate} className="btn-primary gap-2 mx-auto"><Zap size={15} />Generate Report</button>
        </div>
      )}

      {!loading && d && (
        <>
          {/* Score banner */}
          <div className={`card p-5 flex flex-wrap items-center gap-6 border-l-4 ${rcfg(d.tbhi_score.risk_level).cls.split(' ').filter(c => c.startsWith('border')).join(' ')}`}>
            <div className="text-center">
              <p className={`text-4xl font-black ${rcfg(d.tbhi_score.risk_level).cls.split(' ')[0]}`}>{Math.round(d.tbhi_score.overall_score)}</p>
              <p className="text-xs text-navy-400 font-medium">TBHI Score</p>
            </div>
            <div className="h-10 w-px bg-navy-100 hidden sm:block" />
            <div><p className="text-lg font-bold text-navy-800">{d.tbhi_score.percentile}th</p><p className="text-xs text-navy-400">Percentile</p></div>
            <div className="h-10 w-px bg-navy-100 hidden sm:block" />
            <div><Badge label={rcfg(d.tbhi_score.risk_level).label} cls={rcfg(d.tbhi_score.risk_level).cls} /></div>
            <div className="flex-1 text-sm text-navy-600 italic">{d.tbhi_score.score_interpretation}</div>
            <div className="flex items-center gap-2">
              <Award size={14} className="text-navy-400" />
              <span className="text-xs text-navy-500">{d.tbhi_score.completion_pct}% completion</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-navy-100 overflow-x-auto">
            <div className="flex gap-1 min-w-max">
              {TABS.map(t => {
                const Icon = t.icon;
                return (
                  <button key={t.key} onClick={() => setTab(t.key)}
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                      tab === t.key ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'
                    }`}>
                    <Icon size={14} />{t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section content */}
          <div className="space-y-6">
            {tab === 'executive' && (
              <Section id="exec" title="Executive Summary" icon={FileText}>
                <ExecSummary d={d.executive_summary} />
              </Section>
            )}

            {tab === 'scores' && (
              <Section id="scores" title="TBHI Score & Category Breakdown" icon={BarChart3}>
                <CategoryScores cats={d.category_scores} />
              </Section>
            )}

            {tab === 'heatmap' && (
              <Section id="heatmap" title="Risk Heat Map" icon={Shield}>
                <RiskHeatMap items={d.risk_heat_map} />
              </Section>
            )}

            {tab === 'benchmark' && (
              <Section id="benchmark" title="Benchmark Comparison" icon={TrendingUp}>
                <BenchmarkSection d={d.benchmark_comparison} />
              </Section>
            )}

            {tab === 'risks' && (
              <Section id="risks" title="Top Risks & Opportunities" icon={AlertTriangle}>
                <div className="grid xl:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <p className="font-semibold text-navy-700 flex items-center gap-2"><AlertTriangle size={15} className="text-red-500" />Top Risks</p>
                    {d.top_risks.map(r => <RiskCard key={r.rank} r={r} />)}
                  </div>
                  <div className="space-y-3">
                    <p className="font-semibold text-navy-700 flex items-center gap-2"><Star size={15} className="text-emerald-500" />Top Opportunities</p>
                    {d.top_opportunities.map(o => <OpportunityCard key={o.rank} o={o} />)}
                  </div>
                </div>
              </Section>
            )}

            {tab === 'plans' && (
              <Section id="plans" title="Action Plans" icon={Calendar}>
                <div className="flex gap-1 bg-navy-100 rounded-xl p-1 w-fit mb-5">
                  {([['30', '30-Day Plan'], ['90', '90-Day Plan'], ['12', '12-Month Roadmap']] as const).map(([k, l]) => (
                    <button key={k} onClick={() => setPlanTab(k)}
                      className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${planTab === k ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500 hover:text-navy-700'}`}>
                      {l}
                    </button>
                  ))}
                </div>
                {planTab === '30' && <div className="space-y-3">{d.plan_30_day.map(item => <PlanCard key={item.priority} item={item} />)}</div>}
                {planTab === '90' && <div className="space-y-3">{d.plan_90_day.map(item => <PlanCard key={item.priority} item={item} />)}</div>}
                {planTab === '12' && <Roadmap quarters={d.roadmap_12_month} />}
              </Section>
            )}
          </div>

          <p className="text-xs text-navy-400 text-center pt-2">
            Report generated {new Date(d.generated_at).toLocaleString()} · Confidence {d.confidence_score}% · Powered by Claude Opus 4.7
          </p>
        </>
      )}
    </div>
  );
}
