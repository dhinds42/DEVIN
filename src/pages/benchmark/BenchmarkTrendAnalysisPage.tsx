import { useState } from 'react';
import { TrendingUp, RefreshCw, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { PageWrapper, SectionHeader, StatCard, EmptyState } from '../../components/benchmark/BenchmarkShared';
import { useTrendAnalysis, useBenchmarkMetricList } from '../../hooks/useBenchmarkTrend';

function DeltaBadge({ value }: { value: string | null }) {
  if (!value) return <span className="text-navy-400 text-xs">—</span>;
  const n = parseFloat(value);
  const up = n > 0; const flat = n === 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${flat ? 'bg-navy-100 text-navy-600' : up ? 'bg-success-100 text-success-700' : 'bg-error-100 text-error-700'}`}>
      {flat ? <Minus size={10} /> : up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
      {up ? '+' : ''}{value}%
    </span>
  );
}

export default function BenchmarkTrendAnalysisPage() {
  const { metrics, loading: metricsLoading } = useBenchmarkMetricList();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { points, meta, loading, yoy, qoq, latest, refresh } = useTrendAnalysis(selectedId);

  return (
    <PageWrapper>
      <SectionHeader
        title="Trend Analysis"
        description="Time-series benchmark trends with year-over-year and quarter-over-quarter comparison across all TBHI metrics."
        action={<button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>}
      />
      <div className="card p-5">
        <label className="input-label mb-2">Select Metric to Analyze</label>
        <select className="input-field max-w-md" value={selectedId ?? ''} onChange={e => setSelectedId(e.target.value || null)} disabled={metricsLoading}>
          <option value="">— choose a metric —</option>
          {metrics.map(m => <option key={m.id} value={m.id}>{m.metric_name}{m.category ? ` (${m.category.replace(/_/g, ' ')})` : ''}</option>)}
        </select>
      </div>
      {!selectedId ? (
        <EmptyState icon={TrendingUp} title="Select a metric" description="Choose a TBHI metric above to view its historical benchmark trend." />
      ) : loading ? (
        <div className="card p-8 animate-pulse flex items-center justify-center min-h-64"><div className="text-navy-400 text-sm">Loading trend data…</div></div>
      ) : points.length === 0 ? (
        <EmptyState icon={TrendingUp} title="No trend data" description="No historical benchmark data exists for this metric yet." />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard title="Latest Median" value={latest ? latest.percentile_50.toFixed(2) : '—'} subtitle={meta?.unit ?? ''} icon={TrendingUp} />
            <StatCard title="YoY Change" value={yoy ? `${parseFloat(yoy) > 0 ? '+' : ''}${yoy}%` : '—'} subtitle="Year-over-year" icon={TrendingUp}
              iconBg={yoy ? (parseFloat(yoy) >= 0 ? 'bg-success-100' : 'bg-error-100') : 'bg-navy-100'}
              iconColor={yoy ? (parseFloat(yoy) >= 0 ? 'text-success-600' : 'text-error-600') : 'text-navy-400'} />
            <StatCard title="QoQ Change" value={qoq ? `${parseFloat(qoq) > 0 ? '+' : ''}${qoq}%` : '—'} subtitle="Quarter-over-quarter" icon={TrendingUp}
              iconBg={qoq ? (parseFloat(qoq) >= 0 ? 'bg-success-100' : 'bg-error-100') : 'bg-navy-100'}
              iconColor={qoq ? (parseFloat(qoq) >= 0 ? 'text-success-600' : 'text-error-600') : 'text-navy-400'} />
            <StatCard title="Data Points" value={points.length} subtitle="Quarters of history" icon={TrendingUp} iconBg="bg-accent-100" iconColor="text-accent-600" />
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-navy-900">{meta?.metricName}</h3>
                <p className="text-xs text-navy-400 capitalize mt-0.5">{meta?.category?.replace(/_/g, ' ')}{meta?.unit ? ` · ${meta.unit}` : ''}</p>
              </div>
              <div className="flex items-center gap-2">
                <DeltaBadge value={qoq} /><span className="text-xs text-navy-400">QoQ</span>
                <DeltaBadge value={yoy} /><span className="text-xs text-navy-400">YoY</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={points} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f5" />
                <XAxis dataKey="period_date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v: number) => [`${v.toFixed(2)} ${meta?.unit ?? ''}`, '']} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="percentile_25" name="P25"         stroke="#94a3b8" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                <Line type="monotone" dataKey="percentile_50" name="P50 (Median)" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="percentile_75" name="P75"         stroke="#16a34a" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                <Line type="monotone" dataKey="percentile_90" name="P90"         stroke="#d97706" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto rounded-xl border border-navy-100">
            <table className="w-full text-sm">
              <thead><tr className="bg-navy-50 border-b border-navy-100">
                {['Period','P25','P50 (Median)','P75','P90','Sample Size'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-navy-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr></thead>
              <tbody className="divide-y divide-navy-50 bg-white">
                {[...points].reverse().map((p, i) => (
                  <tr key={i} className="hover:bg-navy-50/50">
                    <td className="px-6 py-3 font-medium text-navy-900 text-sm">{p.period_date}</td>
                    <td className="px-6 py-3 font-mono text-navy-600 text-xs">{p.percentile_25.toFixed(2)}</td>
                    <td className="px-6 py-3 font-mono font-bold text-primary-700 text-xs">{p.percentile_50.toFixed(2)}</td>
                    <td className="px-6 py-3 font-mono text-navy-600 text-xs">{p.percentile_75.toFixed(2)}</td>
                    <td className="px-6 py-3 font-mono text-navy-600 text-xs">{p.percentile_90.toFixed(2)}</td>
                    <td className="px-6 py-3 text-navy-500 text-xs">{p.sample_size ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PageWrapper>
  );
}
