import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, FileText, BarChart3, Shield, AlertTriangle, DollarSign, Truck,
  Download, FileDown, Table, Printer, RefreshCw, CheckCircle2, XCircle,
  AlertCircle, Info, TrendingUp, TrendingDown, Star, Target, Clock,
} from 'lucide-react';
import { exportPDF, exportWord, exportExcel } from '../../services/reportExporter';
import { useReportDetail } from '../../hooks/useReportingCenter';

// ── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_CFG = {
  health_check:     { label: 'TBHI Executive',    icon: FileText,      color: 'bg-primary-600' },
  benchmark_report: { label: 'Benchmark',          icon: BarChart3,     color: 'bg-blue-600' },
  compliance:       { label: 'Compliance',          icon: Shield,        color: 'bg-emerald-600' },
  safety:           { label: 'Safety',              icon: AlertTriangle, color: 'bg-amber-500' },
  financial:        { label: 'Financial',           icon: DollarSign,    color: 'bg-green-600' },
  fleet:            { label: 'Fleet',               icon: Truck,         color: 'bg-orange-500' },
} as const;

function tcfg(type: string) { return TYPE_CFG[type as keyof typeof TYPE_CFG] ?? TYPE_CFG.health_check; }

const SEV_CLS = {
  critical: 'text-red-700 bg-red-50 border-red-200',
  high:     'text-orange-700 bg-orange-50 border-orange-200',
  medium:   'text-amber-700 bg-amber-50 border-amber-200',
  low:      'text-green-700 bg-green-50 border-green-200',
  good:     'text-emerald-700 bg-emerald-50 border-emerald-200',
  warning:  'text-amber-700 bg-amber-50 border-amber-200',
  neutral:  'text-navy-600 bg-navy-50 border-navy-200',
} as const;

function SevBadge({ s }: { s: string }) {
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border capitalize ${SEV_CLS[s as keyof typeof SEV_CLS] ?? SEV_CLS.neutral}`}>{s}</span>;
}

const ITEM_ICON = {
  pass:    <CheckCircle2 size={13} className="text-emerald-500 flex-shrink-0 mt-0.5" />,
  fail:    <XCircle     size={13} className="text-red-500 flex-shrink-0 mt-0.5" />,
  warning: <AlertCircle size={13} className="text-amber-500 flex-shrink-0 mt-0.5" />,
  info:    <Info        size={13} className="text-blue-500 flex-shrink-0 mt-0.5" />,
  finding: <Info        size={13} className="text-blue-500 flex-shrink-0 mt-0.5" />,
  recommendation: <Target size={13} className="text-primary-500 flex-shrink-0 mt-0.5" />,
  action:  <Target      size={13} className="text-primary-500 flex-shrink-0 mt-0.5" />,
  checklist: <CheckCircle2 size={13} className="text-emerald-500 flex-shrink-0 mt-0.5" />,
} as const;

function itemIcon(type: string, status?: string) {
  if (status && ITEM_ICON[status as keyof typeof ITEM_ICON]) return ITEM_ICON[status as keyof typeof ITEM_ICON];
  return ITEM_ICON[type as keyof typeof ITEM_ICON] ?? ITEM_ICON.info;
}

// ── Generic section data types ────────────────────────────────────────────────

type RD = Record<string, unknown>;

// ── Sub-renderers ─────────────────────────────────────────────────────────────

function MetricsBar({ metrics }: { metrics: { label: string; value: string; context?: string; status?: string }[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
      {metrics.map((m, i) => (
        <div key={i} className={`card p-4 text-center border-t-2 ${
          m.status === 'good' ? 'border-t-emerald-400' :
          m.status === 'critical' ? 'border-t-red-400' :
          m.status === 'warning' ? 'border-t-amber-400' : 'border-t-navy-200'
        }`}>
          <p className="text-xl font-black text-navy-900 mb-0.5">{m.value}</p>
          <p className="text-xs font-semibold text-navy-600">{m.label}</p>
          {m.context && <p className="text-xs text-navy-400 mt-1 leading-tight">{m.context}</p>}
        </div>
      ))}
    </div>
  );
}

function SectionsView({ sections }: { sections: { id: string; title: string; summary: string; items: { type: string; text: string; status?: string; detail?: string }[] }[] }) {
  return (
    <div className="space-y-4">
      {sections.map(s => (
        <div key={s.id} className="card p-5">
          <h3 className="font-bold text-navy-900 mb-1">{s.title}</h3>
          <p className="text-sm text-navy-600 mb-4">{s.summary}</p>
          {s.items?.length > 0 && (
            <ul className="space-y-2">
              {s.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                  {itemIcon(item.type, item.status)}
                  <span>
                    {item.text}
                    {item.detail && <span className="text-navy-400 italic ml-1">— {item.detail}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function RisksView({ risks }: { risks: RD[] }) {
  return (
    <div className="space-y-3">
      {risks.map((r, i) => (
        <div key={i} className={`rounded-xl border p-5 ${SEV_CLS[(r.severity as string) ?? 'neutral'] ?? SEV_CLS.neutral}`}>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="w-6 h-6 rounded-full bg-white/60 border border-current/20 flex items-center justify-center text-xs font-bold">{(r.rank as number) ?? i + 1}</span>
            <span className="font-semibold text-sm">{r.title as string}</span>
            <SevBadge s={r.severity as string} />
          </div>
          <p className="text-sm mb-2">{r.description as string}</p>
          {r.potential_impact && <p className="text-xs italic mb-2"><strong>Impact:</strong> {r.potential_impact as string}</p>}
          {r.mitigation && (
            <p className="text-xs font-medium flex items-start gap-1.5">
              <Shield size={11} className="flex-shrink-0 mt-0.5" />{r.mitigation as string}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function RecsView({ recs }: { recs: RD[] }) {
  const EFFORT = { low: 'text-green-700 bg-green-50', medium: 'text-amber-700 bg-amber-50', high: 'text-red-700 bg-red-50' };
  return (
    <div className="space-y-3">
      {recs.map((r, i) => (
        <div key={i} className="card p-5 flex items-start gap-4">
          <span className="w-8 h-8 rounded-xl bg-primary-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
            {(r.rank as number) ?? i + 1}
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-navy-900 text-sm mb-0.5">{r.action as string}</p>
            {(r.expected_impact ?? r.estimated_impact) && (
              <p className="text-xs text-navy-500 mb-2">{(r.expected_impact ?? r.estimated_impact) as string}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {(r.timeline ?? r.timeframe) && (
                <span className="text-xs text-navy-600 bg-navy-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Clock size={10} />{String(r.timeline ?? r.timeframe).replace('_', ' ')} days
                </span>
              )}
              {r.effort && (
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${EFFORT[r.effort as keyof typeof EFFORT] ?? EFFORT.medium}`}>
                  {r.effort as string} effort
                </span>
              )}
              {r.owner && (
                <span className="text-xs text-navy-500 bg-navy-50 px-2 py-0.5 rounded-full">{r.owner as string}</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function BenchmarkTableView({ cats }: { cats: RD[] }) {
  return (
    <div className="card p-4 overflow-x-auto">
      <table className="w-full text-sm min-w-[460px]">
        <thead>
          <tr className="text-xs text-navy-400 uppercase tracking-wide border-b border-navy-100">
            <th className="pb-2 text-left font-semibold">Category</th>
            <th className="pb-2 text-right font-semibold">Client</th>
            <th className="pb-2 text-right font-semibold">Benchmark</th>
            <th className="pb-2 text-right font-semibold">Variance</th>
            <th className="pb-2 text-right font-semibold">Priority</th>
          </tr>
        </thead>
        <tbody>
          {cats.map((c, i) => {
            const v = Number(c.variance ?? 0);
            return (
              <tr key={i} className="border-b border-navy-50 last:border-0">
                <td className="py-2 font-medium text-navy-800">{c.label as string}</td>
                <td className="py-2 text-right font-bold text-navy-900">{Math.round(Number(c.client_score))}</td>
                <td className="py-2 text-right text-navy-500">{Math.round(Number(c.benchmark_score))}</td>
                <td className={`py-2 text-right font-semibold ${v >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {v >= 0 ? '+' : ''}{v.toFixed(1)}
                </td>
                <td className="py-2 text-right"><SevBadge s={c.gap_priority as string} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Tabs for health_check (full 9-section) vs generic ─────────────────────────

function HealthCheckView({ d }: { d: RD }) {
  const [tab, setTab] = useState<'exec'|'scores'|'heatmap'|'benchmark'|'risks'|'plans'>('exec');
  const exec = d.executive_summary as RD;
  const tbhi = d.tbhi_score as RD;
  const cats = (d.category_scores as RD[]) ?? [];
  const hm = (d.risk_heat_map as RD[]) ?? [];
  const bc = d.benchmark_comparison as RD;
  const risks = (d.top_risks as RD[]) ?? [];
  const opps = (d.top_opportunities as RD[]) ?? [];
  const p30 = (d.plan_30_day as RD[]) ?? [];
  const p90 = (d.plan_90_day as RD[]) ?? [];
  const rm = (d.roadmap_12_month as RD[]) ?? [];

  const TABS = [['exec','Executive'],['scores','Scores'],['heatmap','Heat Map'],['benchmark','Benchmarks'],['risks','Risks & Opps'],['plans','Plans']] as const;
  const [planTab, setPlanTab] = useState<'30'|'90'|'12'>('30');

  const SEV_DOT: Record<string,string> = { critical:'bg-red-500', high:'bg-orange-500', medium:'bg-amber-500', low:'bg-green-500' };
  const IMP_COLS: Record<string,string> = { high:'bg-red-50 border-red-200', medium:'bg-amber-50 border-amber-200', low:'bg-green-50 border-green-200' };

  return (
    <>
      <div className="border-b border-navy-100 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k as typeof tab)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${tab === k ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {tab === 'exec' && exec && (
        <div className="space-y-4">
          <div className="card p-6 border-l-4 border-l-primary-500">
            <p className="text-xl font-bold text-navy-900 mb-2">{exec.headline as string}</p>
            <p className="text-navy-600">{(exec.overall_health_statement ?? exec.statement) as string}</p>
            {(exec.financial_impact_estimate ?? exec.financial_impact) && (
              <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <TrendingUp size={14} />{(exec.financial_impact_estimate ?? exec.financial_impact) as string}
              </div>
            )}
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {(exec.key_strengths as string[])?.length > 0 && (
              <div className="card p-5">
                <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-3 flex items-center gap-1.5"><Star size={11} className="text-emerald-500" />Key Strengths</p>
                <ul className="space-y-2">{(exec.key_strengths as string[]).map((s, i) => <li key={i} className="flex items-start gap-2 text-sm text-navy-700"><CheckCircle2 size={13} className="text-emerald-500 flex-shrink-0 mt-0.5" />{s}</li>)}</ul>
              </div>
            )}
            {(exec.critical_concerns as string[])?.length > 0 && (
              <div className="card p-5">
                <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-3 flex items-center gap-1.5"><AlertCircle size={11} className="text-red-500" />Critical Concerns</p>
                <ul className="space-y-2">{(exec.critical_concerns as string[]).map((c, i) => <li key={i} className="flex items-start gap-2 text-sm text-navy-700"><AlertTriangle size={13} className="text-red-400 flex-shrink-0 mt-0.5" />{c}</li>)}</ul>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'scores' && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {cats.map(c => (
            <div key={c.category as string} className={`card p-4 border-l-4 ${c.risk_level === 'excellent' || c.risk_level === 'healthy' ? 'border-l-emerald-400' : c.risk_level === 'stable' ? 'border-l-blue-400' : c.risk_level === 'at_risk' ? 'border-l-amber-400' : 'border-l-red-400'}`}>
              <div className="flex items-center justify-between mb-1"><span className="text-xs font-semibold text-navy-700">{c.label as string}</span><SevBadge s={c.risk_level as string} /></div>
              <p className="text-3xl font-black text-navy-900 mb-1">{Math.round(Number(c.score))}</p>
              <p className="text-xs text-navy-500">{c.summary as string}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'heatmap' && hm.length > 0 && (
        <div className="card p-5 overflow-x-auto">
          <div className="min-w-[480px]">
            {(['high','medium','low'] as const).map(imp => (
              <div key={imp} className="flex items-stretch gap-1 mb-1">
                <div className="w-20 flex-shrink-0 flex items-center justify-end pr-2">
                  <span className="text-xs font-semibold text-navy-500 uppercase text-right">{imp}<br/>impact</span>
                </div>
                <div className="flex-1 grid grid-cols-3 gap-1">
                  {(['high','medium','low'] as const).map(lik => {
                    const cells = hm.filter(i => i.impact === imp && i.likelihood === lik);
                    return (
                      <div key={lik} className={`rounded-lg border p-2 min-h-[68px] ${IMP_COLS[imp] ?? 'bg-navy-50 border-navy-100'}`}>
                        {cells.map(item => (
                          <div key={item.category as string} className="flex items-center gap-1 mb-1">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${SEV_DOT[item.risk_level as string] ?? 'bg-navy-300'}`} />
                            <span className="text-xs font-semibold text-navy-800">{item.label as string}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-1 mt-1 ml-20 text-xs text-navy-400">
              <span className="w-1/3 text-center">High likelihood</span>
              <span className="w-1/3 text-center">Medium</span>
              <span className="w-1/3 text-center">Low</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'benchmark' && bc && (
        <div className="space-y-4">
          <div className="card p-5">
            <p className="text-sm text-navy-700 mb-3">{bc.summary as string}</p>
            <div className="flex gap-6">
              <div><p className="text-2xl font-black text-navy-800">{bc.percentile as number}<span className="text-sm font-semibold text-navy-400">th</span></p><p className="text-xs text-navy-500">Percentile</p></div>
              <div><p className={`text-2xl font-black ${Number(bc.overall_variance) >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{Number(bc.overall_variance) >= 0 ? '+' : ''}{Number(bc.overall_variance).toFixed(1)}</p><p className="text-xs text-navy-500">vs Benchmark</p></div>
            </div>
          </div>
          {(bc.categories as RD[])?.length > 0 && <BenchmarkTableView cats={bc.categories as RD[]} />}
        </div>
      )}

      {tab === 'risks' && (
        <div className="grid xl:grid-cols-2 gap-6">
          <div className="space-y-3">
            <p className="font-semibold text-navy-700 flex items-center gap-2"><AlertTriangle size={14} className="text-red-500" />Top Risks</p>
            <RisksView risks={risks} />
          </div>
          <div className="space-y-3">
            <p className="font-semibold text-navy-700 flex items-center gap-2"><Star size={14} className="text-emerald-500" />Opportunities</p>
            <div className="space-y-3">
              {opps.map((o, i) => (
                <div key={i} className="card p-4 flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">{(o.rank as number) ?? i + 1}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1"><span className="font-semibold text-navy-900 text-sm">{o.title as string}</span>{o.quick_win && <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">Quick Win</span>}</div>
                    <p className="text-xs text-navy-500">{o.description as string}</p>
                    <p className="text-xs font-semibold text-emerald-700 mt-1">{o.potential_value as string}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'plans' && (
        <>
          <div className="flex gap-1 bg-navy-100 rounded-xl p-1 w-fit mb-5">
            {([['30','30-Day'], ['90','90-Day'], ['12','12-Month']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setPlanTab(k)}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${planTab === k ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500'}`}>{l}</button>
            ))}
          </div>
          {planTab === '30' && <RecsView recs={p30} />}
          {planTab === '90' && <RecsView recs={p90} />}
          {planTab === '12' && (
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {rm.map((q, qi) => {
                const qColors = ['bg-blue-50 border-blue-200 text-blue-700','bg-emerald-50 border-emerald-200 text-emerald-700','bg-amber-50 border-amber-200 text-amber-700','bg-purple-50 border-purple-200 text-purple-700'];
                return (
                  <div key={qi} className={`rounded-xl border p-4 ${qColors[qi] ?? qColors[0]}`}>
                    <p className="text-lg font-black mb-0.5">{q.quarter as string}</p>
                    <p className="text-xs font-semibold text-navy-600 mb-3">{q.theme as string}</p>
                    <div className="space-y-2">
                      {(q.initiatives as RD[])?.map((init, i) => (
                        <div key={i} className="bg-white rounded-lg p-3">
                          <p className="text-xs font-semibold text-navy-800 mb-0.5">{init.title as string}</p>
                          <p className="text-xs text-navy-500">{init.expected_outcome as string}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}

function GenericView({ d }: { d: RD }) {
  const [tab, setTab] = useState<'exec'|'sections'|'risks'|'recs'>('exec');
  const exec = d.executive_summary as RD;
  const metrics = (d.key_metrics as RD[]) ?? [];
  const sections = (d.sections as RD[]) ?? [];
  const risks = (d.risk_items as RD[]) ?? [];
  const recs = (d.recommendations as RD[]) ?? [];

  return (
    <>
      {metrics.length > 0 && (
        <MetricsBar metrics={metrics as { label: string; value: string; context?: string; status?: string }[]} />
      )}
      <div className="border-b border-navy-100">
        <div className="flex gap-1">
          {[['exec','Summary'],['sections','Detail'],['risks','Risks'],['recs','Recommendations']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k as typeof tab)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === k ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {tab === 'exec' && exec && (
        <div className="space-y-4">
          <div className="card p-6 border-l-4 border-l-primary-500">
            <p className="text-xl font-bold text-navy-900 mb-2">{exec.headline as string}</p>
            <p className="text-navy-600">{exec.statement as string}</p>
            {exec.financial_impact && (
              <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <TrendingUp size={14} />{exec.financial_impact as string}
              </div>
            )}
          </div>
          {(exec.key_findings as string[])?.length > 0 && (
            <div className="card p-5">
              <p className="text-xs font-semibold text-navy-500 uppercase tracking-wide mb-3">Key Findings</p>
              <ul className="space-y-2">{(exec.key_findings as string[]).map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                  <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center flex-shrink-0 font-bold">{i+1}</span>{f}
                </li>
              ))}</ul>
            </div>
          )}
        </div>
      )}

      {tab === 'sections' && <SectionsView sections={sections as Parameters<typeof SectionsView>[0]['sections']} />}
      {tab === 'risks' && <RisksView risks={risks} />}
      {tab === 'recs' && <RecsView recs={recs} />}
    </>
  );
}

// ── Main viewer ───────────────────────────────────────────────────────────────

export default function ReportViewerPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const { report, loading } = useReportDetail(reportId ?? null);

  const d = report?.report_data as RD | null;
  const cfg = tcfg(report?.report_type ?? '');
  const TypeIcon = cfg.icon;

  const title = report?.title ?? 'Report';

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 print:p-0 print:space-y-4">

      {/* Header — hidden on print */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/reports')} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500">
            <ArrowLeft size={18} />
          </button>
          <div className={`w-11 h-11 rounded-xl ${cfg.color} flex items-center justify-center flex-shrink-0`}>
            <TypeIcon size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900">{title}</h1>
            <p className="text-navy-500 text-sm">
              {cfg.label} · {d?.transportation_mode as string ?? ''} · {d?.generated_at ? new Date(d.generated_at as string).toLocaleDateString() : ''}
            </p>
          </div>
        </div>

        {/* Export buttons */}
        {d && (
          <div className="flex gap-2 flex-wrap self-start sm:self-auto">
            <button onClick={() => exportPDF(title)} className="btn-secondary gap-2 text-sm">
              <Printer size={14} />PDF
            </button>
            <button onClick={() => exportWord(d as Parameters<typeof exportWord>[0], title)} className="btn-secondary gap-2 text-sm">
              <FileDown size={14} />Word
            </button>
            <button onClick={() => exportExcel(d as Parameters<typeof exportExcel>[0], title)} className="btn-secondary gap-2 text-sm">
              <Table size={14} />Excel
            </button>
          </div>
        )}
      </div>

      {/* Print header */}
      <div className="hidden print:block">
        <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
        <p className="text-sm text-navy-500">{d?.organization_name as string} · {d?.transportation_mode as string} · {d?.generated_at ? new Date(d.generated_at as string).toLocaleDateString() : ''}</p>
      </div>

      {loading && (
        <div className="flex items-center justify-center h-48 gap-3">
          <RefreshCw size={20} className="animate-spin text-primary-500" />
          <span className="text-navy-500">Loading report…</span>
        </div>
      )}

      {!loading && !d && (
        <div className="card p-12 text-center">
          <FileText size={40} className="text-navy-300 mx-auto mb-4" />
          <p className="font-bold text-navy-700">Report not found</p>
          <button onClick={() => navigate('/reports')} className="btn-secondary mt-4 text-sm">Back to Reports</button>
        </div>
      )}

      {!loading && d && (
        <div className="space-y-6">
          {report?.report_type === 'health_check' ? <HealthCheckView d={d} /> : <GenericView d={d} />}

          <p className="text-xs text-navy-400 text-center pt-2 print:pt-4">
            Confidence {d?.confidence_score as number ?? 'N/A'}% · Generated {d?.generated_at ? new Date(d.generated_at as string).toLocaleString() : ''} · Powered by Claude Opus 4.7
            {d?.benchmark_comparison && <span> · Includes benchmark data</span>}
          </p>
        </div>
      )}
    </div>
  );
}
