import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BarChart3, RefreshCw, AlertTriangle, ChevronDown, ChevronUp,
  ArrowLeft, Zap, Target, Clock, TrendingUp, TrendingDown, Minus,
  CheckCircle2, Info, BookOpen, Users,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend,
} from 'recharts';
import { useBenchmarkComparison } from '../../hooks/useBenchmarkComparison';
import type { CategoryComparison, PriorityRec } from '../../hooks/useBenchmarkComparison';

const RISK = {
  excellent: { label: 'Excellent', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', bar: '#059669' },
  healthy:   { label: 'Healthy',   cls: 'text-green-700 bg-green-50 border-green-200',       bar: '#16a34a' },
  stable:    { label: 'Stable',    cls: 'text-blue-700 bg-blue-50 border-blue-200',           bar: '#2563eb' },
  at_risk:   { label: 'At Risk',   cls: 'text-amber-700 bg-amber-50 border-amber-200',        bar: '#d97706' },
  high_risk: { label: 'High Risk', cls: 'text-orange-700 bg-orange-50 border-orange-200',     bar: '#ea580c' },
  critical:  { label: 'Critical',  cls: 'text-red-700 bg-red-50 border-red-200',              bar: '#dc2626' },
} as const;

const PRIORITY_CLS = {
  critical: 'text-red-700 bg-red-50 border-red-200',
  high:     'text-orange-700 bg-orange-50 border-orange-200',
  medium:   'text-amber-700 bg-amber-50 border-amber-200',
  low:      'text-green-700 bg-green-50 border-green-200',
};

const EFFORT_CLS = {
  low:    'text-green-700 bg-green-50',
  medium: 'text-amber-700 bg-amber-50',
  high:   'text-red-700 bg-red-50',
};

const TIMEFRAME_LABEL: Record<string,string> = {
  '30_days': '30 Days', '90_days': '90 Days', '6_months': '6 Mo', '12_months': '12 Mo',
};

function rcfg(level: string) { return RISK[level as keyof typeof RISK] ?? RISK.stable; }

function VChip({ v }: { v: number }) {
  const a = Math.abs(v).toFixed(1);
  if (v > 2) return <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full"><TrendingUp size={10}/>+{a}</span>;
  if (v < -2) return <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full"><TrendingDown size={10}/>−{a}</span>;
  return <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy-600 bg-navy-50 border border-navy-200 px-2 py-0.5 rounded-full"><Minus size={10}/>{a}</span>;
}

function CatRow({ cat, idx }: { cat: CategoryComparison; idx: number }) {
  const [open, setOpen] = useState(false);
  const cfg = rcfg(cat.risk_level);
  const pcls = PRIORITY_CLS[cat.gap_priority] ?? PRIORITY_CLS.low;

  return (
    <div className="card overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full text-left px-5 py-4 hover:bg-navy-50/50 transition-colors">
        <div className="flex items-center gap-4">
          <span className="w-5 text-xs font-bold text-navy-400 flex-shrink-0">{idx + 1}</span>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="font-semibold text-navy-900 text-sm">{cat.label}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${cfg.cls}`}>{cfg.label}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${pcls}`}>{cat.gap_priority} priority</span>
            </div>
            <div className="space-y-1">
              {[
                { label: 'Client', val: cat.client_score, color: cfg.bar },
                { label: (cat as unknown as Record<string,unknown>).benchmark_source === 'peer_group' ? 'Peer P50' : 'Industry', val: cat.benchmark_score, color: '#94a3b8' },
              ].map(r => (
                <div key={r.label} className="flex items-center gap-2">
                  <span className="text-xs text-navy-400 w-14 flex-shrink-0">{r.label}</span>
                  <div className="flex-1 bg-navy-100 rounded-full h-1.5">
                    <div className="h-1.5 rounded-full" style={{ width: `${r.val}%`, backgroundColor: r.color }} />
                  </div>
                  <span className="text-xs font-bold text-navy-700 w-7 text-right">{Math.round(r.val)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <VChip v={cat.variance} />
            <span className="text-xs text-navy-400 hidden sm:block">{cat.percentile}th pct</span>
            {open ? <ChevronUp size={14} className="text-navy-400"/> : <ChevronDown size={14} className="text-navy-400"/>}
          </div>
        </div>
      </button>

      {open && (
        <div className="border-t border-navy-100 px-5 pb-5 pt-4 space-y-4">
          <div className={`rounded-xl border px-4 py-3 text-sm ${
            cat.gap_priority === 'critical' ? 'bg-red-50 border-red-200 text-red-800' :
            cat.gap_priority === 'high'     ? 'bg-orange-50 border-orange-200 text-orange-800' :
            cat.gap_priority === 'medium'   ? 'bg-amber-50 border-amber-200 text-amber-800' :
                                              'bg-green-50 border-green-200 text-green-800'
          }`}>
            {cat.impact_description}
            {cat.revenue_impact_pct !== 0 && (
              <span className="font-semibold ml-2">({cat.revenue_impact_pct > 0 ? '+' : ''}{cat.revenue_impact_pct.toFixed(1)}% revenue impact)</span>
            )}
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-2 flex items-center gap-1"><Info size={11}/>Findings</p>
              <ul className="space-y-1.5">
                {cat.findings.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                    <span className="w-4 h-4 rounded-full bg-navy-100 text-navy-600 text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-semibold">{i+1}</span>{f}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-2 flex items-center gap-1"><Target size={11}/>Recommendations</p>
              <ul className="space-y-1.5">
                {cat.recommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                    <CheckCircle2 size={13} className="text-primary-500 flex-shrink-0 mt-0.5"/>{r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RecCard({ rec }: { rec: PriorityRec }) {
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">{rec.rank}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-navy-900 mb-1">{rec.action}</p>
        <p className="text-xs text-navy-500 mb-3">{rec.estimated_impact}</p>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-navy-600 bg-navy-100 px-2 py-0.5 rounded-full">
            <Clock size={10}/>{TIMEFRAME_LABEL[rec.timeframe] ?? rec.timeframe}
          </span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${EFFORT_CLS[rec.effort] ?? EFFORT_CLS.medium}`}>
            {rec.effort} effort
          </span>
          {rec.roi_estimate && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{rec.roi_estimate}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BenchmarkComparisonPage() {
  const { id: assessmentId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { comparison, loading, generating, error, generate } = useBenchmarkComparison(assessmentId ?? null);
  const [tab, setTab] = useState<'overview' | 'categories' | 'recommendations'>('overview');
  const [chartView, setChartView] = useState<'bar' | 'radar'>('bar');

  const d = comparison?.comparison_data;

  const barData = d?.categories.map(c => ({
    name: c.label.split(' ')[0],
    Client: Math.round(c.client_score),
    Benchmark: Math.round(c.benchmark_score),
  })) ?? [];

  const radarData = d?.categories.map(c => ({
    subject: c.label.split(' ')[0],
    Client: Math.round(c.client_score),
    Benchmark: Math.round(c.benchmark_score),
    fullMark: 100,
  })) ?? [];

  const benchmark = comparison?.overall_score != null && d
    ? Math.round(comparison.overall_score - d.overall_variance) : null;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(`/assessments/${assessmentId}/score`)} className="p-2 hover:bg-navy-100 rounded-lg transition-colors text-navy-500">
            <ArrowLeft size={18}/>
          </button>
          <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
            <BarChart3 size={22} className="text-white"/>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Benchmark Comparison</h1>
            <p className="text-navy-500 text-sm">
              {d ? `Generated ${new Date(comparison!.generated_at).toLocaleDateString()} · confidence ${d.confidence_score}%` : 'Compare scores against industry benchmarks'}
            </p>
          </div>
        </div>
        <button onClick={generate} disabled={generating} className="btn-primary gap-2 self-start sm:self-auto">
          {generating ? <><RefreshCw size={15} className="animate-spin"/>Generating…</> : <><Zap size={15}/>{d ? 'Regenerate' : 'Generate Analysis'}</>}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={16}/>{error}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center h-40 gap-3">
          <RefreshCw size={20} className="text-primary-500 animate-spin"/>
          <span className="text-navy-500">Loading…</span>
        </div>
      )}

      {generating && !d && (
        <div className="card p-12 text-center space-y-3">
          <RefreshCw size={32} className="text-primary-500 animate-spin mx-auto"/>
          <p className="font-semibold text-navy-800">Running Benchmark Analysis</p>
          <p className="text-sm text-navy-500">Claude Opus 4.7 is comparing your scores against industry benchmarks…</p>
        </div>
      )}

      {!loading && !generating && !d && !error && (
        <div className="card p-12 text-center space-y-4">
          <BarChart3 size={40} className="text-navy-300 mx-auto"/>
          <div>
            <p className="font-bold text-navy-800 text-lg">No Comparison Yet</p>
            <p className="text-sm text-navy-500 mt-1">Generate an AI-powered benchmark analysis for this assessment.</p>
          </div>
          <button onClick={generate} className="btn-primary gap-2 mx-auto"><Zap size={15}/>Generate Analysis</button>
        </div>
      )}

      {!loading && d && (
        <>
          {/* Score hero */}
          <div className="card p-6 sm:p-8">
            <div className="grid sm:grid-cols-3 gap-6">
              <div className="sm:col-span-2 flex items-center gap-8">
                <div className="text-center">
                  <div className={`text-5xl font-black mb-1 ${rcfg(comparison!.overall_risk_level ?? 'stable').cls.split(' ')[0]}`}>
                    {Math.round(comparison!.overall_score ?? 0)}
                  </div>
                  <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide">Your Score</p>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-xs text-navy-500 mb-1">
                    <span>{(d as unknown as Record<string,unknown>).peer_group_name ? 'Peer Group Median' : 'Industry Benchmark'}</span><span className="font-bold text-navy-700">{benchmark}</span>
                  </div>
                  <div className="w-full bg-navy-100 rounded-full h-3 relative mb-3">
                    <div className="h-3 rounded-full bg-navy-300 absolute top-0 left-0" style={{ width: `${benchmark ?? 0}%` }}/>
                    <div className="h-3 rounded-full absolute top-0 left-0 opacity-85" style={{ width: `${Math.round(comparison!.overall_score ?? 0)}%`, backgroundColor: rcfg(comparison!.overall_risk_level ?? 'stable').bar }}/>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${rcfg(comparison!.overall_risk_level ?? 'stable').cls}`}>
                      {rcfg(comparison!.overall_risk_level ?? 'stable').label}
                    </span>
                    <VChip v={d.overall_variance}/>
                  </div>
                </div>
              </div>
              <div className="border-l border-navy-100 pl-6 flex flex-col justify-center space-y-2">
                <div>
                  <p className="text-3xl font-black text-navy-800">{d.overall_percentile}<span className="text-base font-semibold text-navy-400">th</span></p>
                  <p className="text-xs text-navy-500">{(d as unknown as Record<string,unknown>).peer_group_name ? 'Peer Group Percentile' : 'Industry Percentile'}</p>
                </div>
                <p className="text-sm text-navy-600 italic leading-relaxed">{d.priority_impact_summary}</p>
              </div>
            </div>
          </div>

          {/* Peer Group Context Banner */}
          {(() => {
            const cd = d as unknown as Record<string, unknown>;
            const pgName = cd.peer_group_name as string | null;
            const pgCtx = cd.peer_group_context as string | null;
            if (pgName) {
              return (
                <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm">
                  <Users size={16} className="text-blue-600 flex-shrink-0 mt-0.5"/>
                  <div>
                    <p className="font-semibold text-blue-900">Peer Group: {pgName}</p>
                    {pgCtx && <p className="text-blue-700 mt-0.5 text-xs">{pgCtx}</p>}
                    <p className="text-blue-600 text-xs mt-0.5">Benchmarks reflect P25/P50/P75 values for this specific peer group, not general industry averages.</p>
                  </div>
                </div>
              );
            }
            return (
              <div className="flex items-start gap-3 p-3 bg-navy-50 border border-navy-100 rounded-xl text-xs text-navy-500">
                <Info size={13} className="flex-shrink-0 mt-0.5"/>
                <span>No peer group assigned — comparing against general industry benchmarks. Assign a peer group via the <strong>Peer Group Engine</strong> for more precise comparisons.</span>
              </div>
            );
          })()}

          {/* Tabs */}
          <div className="border-b border-navy-100">
            <div className="flex gap-1">
              {([['overview','Overview'], ['categories','Category Detail'], ['recommendations','Recommendations']] as const).map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab === key ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Overview */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Chart */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-bold text-navy-900">Score Comparison</h3>
                  <div className="flex gap-1 bg-navy-100 rounded-lg p-0.5">
                    {(['bar','radar'] as const).map(v => (
                      <button key={v} onClick={() => setChartView(v)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${chartView === v ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500'}`}>
                        {v === 'bar' ? 'Bar' : 'Radar'}
                      </button>
                    ))}
                  </div>
                </div>
                {chartView === 'bar' ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={barData} barGap={2} barCategoryGap="25%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }}/>
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }}/>
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}/>
                      <Legend wrapperStyle={{ fontSize: 12 }}/>
                      <Bar dataKey="Benchmark" fill="#cbd5e1" radius={[3,3,0,0]}/>
                      <Bar dataKey="Client"    fill="#2563eb" radius={[3,3,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                      <PolarGrid stroke="#e2e8f0"/>
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }}/>
                      <PolarRadiusAxis domain={[0,100]} tick={{ fontSize: 9 }} tickCount={4}/>
                      <Radar name="Benchmark" dataKey="Benchmark" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.25}/>
                      <Radar name="Client"    dataKey="Client"    stroke="#2563eb" fill="#2563eb" fillOpacity={0.35}/>
                      <Legend wrapperStyle={{ fontSize: 12 }}/>
                    </RadarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Findings */}
              <div className="card p-5">
                <h3 className="font-bold text-navy-900 mb-4 flex items-center gap-2"><Info size={16} className="text-primary-600"/>Key Findings</h3>
                <ul className="space-y-3">
                  {d.top_findings.map((f, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-navy-700">
                      <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">{i+1}</span>{f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Category grid */}
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {d.categories.map(c => {
                  const cfg = rcfg(c.risk_level);
                  return (
                    <div key={c.category} className={`rounded-xl border px-4 py-3 ${cfg.cls.split(' ').slice(1).join(' ')}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-navy-700">{c.label}</span>
                        <VChip v={c.variance}/>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xl font-black ${cfg.cls.split(' ')[0]}`}>{Math.round(c.client_score)}</span>
                        <span className="text-xs text-navy-400">vs {Math.round(c.benchmark_score)} benchmark</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-navy-50 border border-navy-100 rounded-xl px-4 py-3 text-xs text-navy-500 flex items-start gap-2">
                <BookOpen size={13} className="flex-shrink-0 mt-0.5"/>
                {d.benchmark_notes}
              </div>
            </div>
          )}

          {/* Categories */}
          {tab === 'categories' && (
            <div className="space-y-3">
              {[...d.categories]
                .sort((a, b) => (['critical','high','medium','low'].indexOf(a.gap_priority)) - (['critical','high','medium','low'].indexOf(b.gap_priority)))
                .map((cat, i) => <CatRow key={cat.category} cat={cat} idx={i}/>)}
            </div>
          )}

          {/* Recommendations */}
          {tab === 'recommendations' && (
            <div className="space-y-3">
              {d.priority_recommendations.map(r => <RecCard key={r.rank} rec={r}/>)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
