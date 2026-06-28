import { useState } from 'react';
import {
  BarChart2, TrendingUp, TrendingDown, Activity, Award,
  ArrowRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend,
} from 'recharts';
import { useBenchmarkHistory } from '../../hooks/useBenchmarkData';
import { useBenchmarkSources } from '../../hooks/useBenchmarkSources';
import { useBenchmarkMetrics } from '../../hooks/useBenchmarkData';
import {
  StatCard, SectionHeader, PageWrapper, TabNav,
} from '../../components/benchmark/BenchmarkShared';

const COLORS = ['#1b6df5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function BenchmarkAnalyticsPage() {
  const { history, loading } = useBenchmarkHistory();
  const { sources } = useBenchmarkSources();
  const { metrics } = useBenchmarkMetrics();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMetricId, setSelectedMetricId] = useState<string>('');

  // ── Overview calculations ──────────────────────────────
  const activeRecords = history.filter(h => h.status === 'active');
  const draftRecords = history.filter(h => h.status === 'draft');
  const totalSampleSize = activeRecords.reduce((sum, h) => sum + (h.sample_size ?? 0), 0);
  const avgP50 = activeRecords.length > 0
    ? (activeRecords.reduce((s, h) => s + h.percentile_50, 0) / activeRecords.length).toFixed(1)
    : '—';

  // P50 trend by quarter for all active records
  const trendByQuarter: Record<string, { period: string; avg_p50: number; count: number }> = {};
  activeRecords.forEach(h => {
    const key = `Q${h.period_quarter} ${h.period_year}`;
    if (!trendByQuarter[key]) trendByQuarter[key] = { period: key, avg_p50: 0, count: 0 };
    trendByQuarter[key].avg_p50 += h.percentile_50;
    trendByQuarter[key].count++;
  });
  const trendData = Object.values(trendByQuarter)
    .map(d => ({ period: d.period, avg_p50: parseFloat((d.avg_p50 / d.count).toFixed(1)) }))
    .sort((a, b) => a.period.localeCompare(b.period))
    .slice(-8);

  // Coverage by source
  const coverageBySource = sources.map(s => ({
    name: s.code,
    active: activeRecords.filter(h => h.source_id === s.id).length,
    draft: draftRecords.filter(h => h.source_id === s.id).length,
  })).filter(d => d.active + d.draft > 0);

  // Percentile spread for selected metric
  const metricHistory = selectedMetricId
    ? history.filter(h => h.metric_id === selectedMetricId && h.status === 'active')
        .sort((a, b) => a.period_year !== b.period_year ? a.period_year - b.period_year : a.period_quarter - b.period_quarter)
    : [];

  const spreadData = metricHistory.map(h => ({
    period: `Q${h.period_quarter} ${h.period_year}`,
    p25: h.percentile_25,
    p50: h.percentile_50,
    p75: h.percentile_75,
    p90: h.percentile_90,
  }));

  // Top metrics by sample size
  const metricSamples = metrics.map(m => {
    const records = activeRecords.filter(h => h.metric_id === m.id);
    const totalSample = records.reduce((s, h) => s + (h.sample_size ?? 0), 0);
    const latestP50 = records.length > 0 ? records[records.length - 1].percentile_50 : null;
    return { name: m.metric_name.slice(0, 25), sample: totalSample, p50: latestP50, count: records.length };
  }).filter(m => m.count > 0).sort((a, b) => b.sample - a.sample).slice(0, 8);

  const TABS = [
    { key: 'overview', label: 'Overview' },
    { key: 'trends', label: 'Trends' },
    { key: 'coverage', label: 'Source Coverage' },
    { key: 'metric_deep', label: 'Metric Deep Dive' },
  ];

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Analytics"
        description="Data quality, coverage, and trend analytics across the benchmark library."
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Records" value={activeRecords.length} icon={BarChart2} iconBg="bg-primary-100" iconColor="text-primary-600" accent />
        <StatCard title="Avg P50" value={avgP50} subtitle="Across active records" icon={Activity} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Total Sample Size" value={totalSampleSize.toLocaleString()} subtitle="Respondents represented" icon={Award} iconBg="bg-accent-100" iconColor="text-accent-600" />
        <StatCard title="Metrics Tracked" value={metrics.filter(m => m.status === 'active').length} icon={TrendingUp} iconBg="bg-navy-100" iconColor="text-navy-500" />
      </div>

      {/* Tabs */}
      <TabNav tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {/* ── Overview Tab ── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* P50 trend */}
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-navy-900 mb-4">Average P50 by Quarter</h3>
              {loading ? (
                <div className="h-48 bg-navy-50 rounded animate-pulse" />
              ) : trendData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-navy-400 text-sm">No active records yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#627d98' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Line type="monotone" dataKey="avg_p50" stroke="#1b6df5" strokeWidth={2} dot={{ fill: '#1b6df5', r: 4 }} name="Avg P50" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Source coverage */}
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-navy-900 mb-4">Records by Source</h3>
              {loading ? (
                <div className="h-48 bg-navy-50 rounded animate-pulse" />
              ) : coverageBySource.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-navy-400 text-sm">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={coverageBySource}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#627d98' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Bar dataKey="active" fill="#22c55e" radius={[4, 4, 0, 0]} name="Active" stackId="a" />
                    <Bar dataKey="draft" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Draft" stackId="a" />
                    <Legend />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Top metrics by sample */}
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-navy-900 mb-4">Top Metrics by Sample Size</h3>
            {metricSamples.length === 0 ? (
              <p className="text-sm text-navy-400 text-center py-8">No metric data yet</p>
            ) : (
              <div className="space-y-3">
                {metricSamples.map((m, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-xs font-semibold text-navy-400 w-5">{i + 1}</span>
                    <span className="text-sm text-navy-700 w-48 truncate">{m.name}</span>
                    <div className="flex-1 h-2 bg-navy-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${metricSamples[0].sample > 0 ? (m.sample / metricSamples[0].sample) * 100 : 0}%`,
                          background: COLORS[i % COLORS.length],
                        }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-navy-700 w-20 text-right">
                      {m.sample.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Trends Tab ── */}
      {activeTab === 'trends' && (
        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-sm font-semibold text-navy-900 mb-4">Benchmark P50 Trend Over Time</h3>
            {trendData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-navy-400">No trend data available yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#627d98' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Line type="monotone" dataKey="avg_p50" stroke="#1b6df5" strokeWidth={2.5} dot={{ fill: '#1b6df5', r: 5 }} name="Avg P50" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Highest P50 Period', value: trendData.length > 0 ? trendData.reduce((a, b) => a.avg_p50 > b.avg_p50 ? a : b).period : '—', icon: TrendingUp, color: 'text-success-600' },
              { label: 'Lowest P50 Period', value: trendData.length > 0 ? trendData.reduce((a, b) => a.avg_p50 < b.avg_p50 ? a : b).period : '—', icon: TrendingDown, color: 'text-error-600' },
              { label: 'Latest Period', value: trendData.length > 0 ? trendData[trendData.length - 1].period : '—', icon: Activity, color: 'text-primary-600' },
            ].map(item => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="card p-5">
                  <Icon size={18} className={item.color} />
                  <p className="text-xl font-bold text-navy-900 mt-2">{item.value}</p>
                  <p className="text-xs text-navy-500 mt-0.5">{item.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Source Coverage Tab ── */}
      {activeTab === 'coverage' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sources.map((source, i) => {
              const sourceRecords = activeRecords.filter(h => h.source_id === source.id);
              const draftRecs = draftRecords.filter(h => h.source_id === source.id);
              const sampleTotal = sourceRecords.reduce((s, h) => s + (h.sample_size ?? 0), 0);
              const pct = history.length > 0 ? Math.round((sourceRecords.length / history.length) * 100) : 0;

              return (
                <div key={source.id} className="card p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="font-mono text-xs font-bold bg-navy-100 text-navy-700 px-2 py-0.5 rounded">
                        {source.code}
                      </span>
                      <p className="text-sm font-semibold text-navy-900 mt-2">{source.name}</p>
                    </div>
                    <div className={`w-3 h-3 rounded-full mt-1 ${source.status === 'active' ? 'bg-success-500' : 'bg-navy-300'}`} />
                  </div>
                  <div className="space-y-1.5 text-xs text-navy-600">
                    <div className="flex justify-between">
                      <span>Active records</span>
                      <span className="font-semibold text-navy-900">{sourceRecords.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Draft records</span>
                      <span className="font-semibold text-warning-600">{draftRecs.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total sample size</span>
                      <span className="font-semibold text-navy-900">{sampleTotal.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 bg-navy-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }} />
                  </div>
                  <p className="text-xs text-navy-400 mt-1">{pct}% of total records</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Metric Deep Dive Tab ── */}
      {activeTab === 'metric_deep' && (
        <div className="space-y-6">
          <div className="card p-4 flex items-center gap-4">
            <label className="text-sm font-medium text-navy-700 shrink-0">Select Metric</label>
            <select
              className="input-field max-w-xs py-2"
              value={selectedMetricId}
              onChange={e => setSelectedMetricId(e.target.value)}
            >
              <option value="">— Choose a metric —</option>
              {metrics.filter(m => m.status === 'active').map(m => (
                <option key={m.id} value={m.id}>{m.metric_name}</option>
              ))}
            </select>
          </div>

          {selectedMetricId && spreadData.length === 0 && (
            <div className="card p-8 text-center">
              <p className="text-sm text-navy-500">No active records for this metric yet.</p>
              <a href="/benchmarks/import" className="text-primary-600 text-sm font-medium mt-2 inline-flex items-center gap-1 hover:text-primary-700">
                Import data <ArrowRight size={14} />
              </a>
            </div>
          )}

          {spreadData.length > 0 && (
            <>
              <div className="card p-6">
                <h3 className="text-sm font-semibold text-navy-900 mb-4">Percentile Spread Over Time</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={spreadData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#627d98' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#627d98' }} />
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="p25" stroke="#9fb3c8" strokeWidth={1.5} dot={false} name="P25" strokeDasharray="4 2" />
                    <Line type="monotone" dataKey="p50" stroke="#1b6df5" strokeWidth={2.5} dot={{ fill: '#1b6df5', r: 4 }} name="P50 (Median)" />
                    <Line type="monotone" dataKey="p75" stroke="#22c55e" strokeWidth={1.5} dot={false} name="P75" strokeDasharray="4 2" />
                    <Line type="monotone" dataKey="p90" stroke="#f59e0b" strokeWidth={1.5} dot={false} name="P90" strokeDasharray="4 2" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Latest P50', value: spreadData[spreadData.length - 1]?.p50 },
                  { label: 'Latest P75', value: spreadData[spreadData.length - 1]?.p75 },
                  { label: 'Latest P90', value: spreadData[spreadData.length - 1]?.p90 },
                  { label: 'Records Count', value: spreadData.length },
                ].map(stat => (
                  <div key={stat.label} className="card p-5">
                    <p className="text-2xl font-bold text-navy-900">{stat.value ?? '—'}</p>
                    <p className="text-xs text-navy-500 mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {!selectedMetricId && (
            <div className="card p-12 text-center">
              <BarChart2 size={36} className="mx-auto text-navy-300 mb-3" />
              <p className="text-sm text-navy-500">Select a metric above to see its detailed analytics.</p>
            </div>
          )}
        </div>
      )}
    </PageWrapper>
  );
}
