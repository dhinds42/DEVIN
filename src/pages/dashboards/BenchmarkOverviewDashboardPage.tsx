import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart2, TrendingUp, Database, Globe,
  CheckCircle, Clock, Plus, ArrowRight,
  BookOpen, Layers, RefreshCw, Trophy,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { PageWrapper, SectionHeader } from '../../components/benchmark/BenchmarkShared';
import { useBenchmarkSources } from '../../hooks/useBenchmarkSources';
import {
  useBenchmarkHistory, useBenchmarkCategories, useBenchmarkMetrics,
} from '../../hooks/useBenchmarkData';

const COLORS = ['#1b6df5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16'];
const MODES = ['bus', 'rail', 'ferry', 'light_rail', 'commuter_rail', 'subway', 'demand_response', 'paratransit'];

function StatCard({ icon: Icon, label, value, sub, color, bg, to }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  bg: string;
  to?: string;
}) {
  const inner = (
    <div className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`p-3 rounded-xl ${bg} shrink-0`}>
        <Icon size={22} className={color} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-navy-900 leading-tight">{value}</p>
        <p className="text-sm text-navy-600 font-medium">{label}</p>
        {sub && <p className="text-xs text-navy-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : <div>{inner}</div>;
}

export default function BenchmarkOverviewDashboardPage() {
  const { sources, loading: sourcesLoading } = useBenchmarkSources();
  const { history, loading: historyLoading } = useBenchmarkHistory();
  const { categories, loading: catsLoading } = useBenchmarkCategories();
  const { metrics, loading: metricsLoading } = useBenchmarkMetrics();

  const loading = sourcesLoading || historyLoading || catsLoading || metricsLoading;

  // Benchmark counts
  const totalBenchmarks = history.length;
  const activeBenchmarks = history.filter(h => h.status === 'active').length;
  const draftBenchmarks  = history.filter(h => h.status === 'draft').length;

  // New metrics added this month
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const newMetricsThisMonth = metrics.filter(m => new Date(m.created_at) >= monthStart).length;
  const newHistoryThisMonth = history.filter(h => new Date(h.created_at) >= monthStart).length;

  // Transportation mode coverage
  const modeCoverage = useMemo(() => {
    const modeSet = new Set<string>();
    history.forEach(h => { if (h.transportation_mode) modeSet.add(h.transportation_mode); });
    categories.forEach(c => {
      const mode = (c as Record<string, unknown>)?.transportation_mode as string | undefined;
      if (mode) modeSet.add(mode);
    });
    return MODES.map(mode => ({
      mode: mode.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      count: history.filter(h => h.transportation_mode === mode).length,
      covered: modeSet.has(mode),
    })).filter(m => m.count > 0 || true);
  }, [history, categories]);

  const modesCovered = modeCoverage.filter(m => m.covered).length;

  // Benchmarks by year (last 5 years)
  const byYear = useMemo(() => {
    const yearCounts: Record<number, { active: number; draft: number }> = {};
    history.forEach(h => {
      yearCounts[h.period_year] = yearCounts[h.period_year] ?? { active: 0, draft: 0 };
      if (h.status === 'active') yearCounts[h.period_year].active++;
      else yearCounts[h.period_year].draft++;
    });
    return Object.entries(yearCounts)
      .sort(([a], [b]) => Number(a) - Number(b))
      .slice(-6)
      .map(([year, counts]) => ({ year, ...counts }));
  }, [history]);

  // Category breakdown for pie
  const byCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    categories.forEach(c => {
      const cat = c.category ?? 'Other';
      counts[cat] = (counts[cat] ?? 0) + 1;
    });
    return Object.entries(counts)
      .sort(([,a],[,b]) => b - a)
      .slice(0, 6)
      .map(([name, value]) => ({ name: name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), value }));
  }, [categories]);

  // Benchmark trends by month (last 6 months)
  const trendData = useMemo(() => {
    const months: { month: string; new: number; total: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
      const next = new Date(d); next.setMonth(next.getMonth() + 1);
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      months.push({
        month: label,
        new: history.filter(h => { const t = new Date(h.created_at); return t >= d && t < next; }).length,
        total: history.filter(h => new Date(h.created_at) < next).length,
      });
    }
    return months;
  }, [history]);

  // Most active sources
  const topSources = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    history.forEach(h => {
      if (h.source_id) {
        const src = sources.find(s => s.id === h.source_id);
        const name = src?.name ?? h.source_id;
        counts[h.source_id] = counts[h.source_id] ?? { name, count: 0 };
        counts[h.source_id].count++;
      }
    });
    return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [history, sources]);

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Overview Dashboard"
        description="Benchmark counts, transportation mode coverage, new metrics added this month, and trend analysis."
        action={
          <div className="flex items-center gap-2">
            <Link to="/benchmarks/metrics" className="btn-ghost text-sm flex items-center gap-2">
              <Plus size={14} />Add Metric
            </Link>
            <Link to="/benchmarks/analytics" className="btn-primary text-sm flex items-center gap-2">
              Analytics <ArrowRight size={14} />
            </Link>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Database}   label="Total Benchmarks"     value={totalBenchmarks}    sub={`${activeBenchmarks} active · ${draftBenchmarks} draft`} color="text-primary-600" bg="bg-primary-100" to="/benchmarks/history" />
        <StatCard icon={Globe}      label="Modes Covered"        value={modesCovered}       sub={`of ${MODES.length} transportation modes`}                 color="text-success-600" bg="bg-success-100" />
        <StatCard icon={Plus}       label="New Metrics (Month)"  value={newMetricsThisMonth} sub={`${newHistoryThisMonth} new records`}                    color="text-accent-600"  bg="bg-accent-100" to="/benchmarks/metrics" />
        <StatCard icon={BarChart2}  label="Total Metrics"        value={metrics.length}     sub={`${categories.length} categories`}                        color="text-purple-600"  bg="bg-purple-100" to="/benchmarks/metrics" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-5">
        {/* Year trend bar */}
        <div className="col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900">Benchmarks by Year</h3>
            <span className="text-xs text-navy-400">Active vs. Draft</span>
          </div>
          {loading ? (
            <div className="h-48 flex items-center justify-center text-navy-400 text-sm">Loading…</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byYear} barSize={20} barGap={3}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                <Bar dataKey="active" name="Active" fill="#22c55e" radius={[4,4,0,0]} stackId="a" />
                <Bar dataKey="draft"  name="Draft"  fill="#94a3b8" radius={[4,4,0,0]} stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category pie */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4">By Category</h3>
          {byCategory.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-navy-400 text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byCategory} cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3} dataKey="value">
                  {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Trend line + mode coverage */}
      <div className="grid grid-cols-2 gap-5">
        {/* Benchmark trends */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4 flex items-center gap-2">
            <TrendingUp size={15} className="text-primary-600" />Benchmark Trends (6 Months)
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
              <Line type="monotone" dataKey="new"   name="New Entries" stroke="#1b6df5" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="total" name="Cumulative"   stroke="#22c55e" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Mode coverage grid */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Globe size={15} className="text-success-600" />Transportation Mode Coverage
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {modeCoverage.map(m => (
              <div key={m.mode} className={`rounded-xl p-3 flex items-center gap-2.5 border ${
                m.count > 0 ? 'bg-success-50 border-success-200' : 'bg-navy-50 border-navy-100'
              }`}>
                <div className={`w-2 h-2 rounded-full shrink-0 ${m.count > 0 ? 'bg-success-500' : 'bg-navy-300'}`} />
                <div className="min-w-0">
                  <p className={`text-xs font-semibold truncate ${m.count > 0 ? 'text-success-800' : 'text-navy-500'}`}>{m.mode}</p>
                  <p className="text-[11px] text-navy-400">{m.count} records</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top sources + recent activity */}
      <div className="grid grid-cols-2 gap-5">
        {/* Top data sources */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900 flex items-center gap-2">
              <Trophy size={15} className="text-amber-500" />Top Data Sources
            </h3>
            <Link to="/benchmarks/sources" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {topSources.length === 0 ? (
            <p className="text-sm text-navy-400 py-4">No benchmark records linked to sources yet.</p>
          ) : (
            <div className="space-y-3">
              {topSources.map((s, idx) => {
                const maxCount = topSources[0].count || 1;
                const pct = Math.round((s.count / maxCount) * 100);
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-navy-700">
                      <span className="font-medium">{s.name}</span>
                      <span className="text-navy-500">{s.count} records</span>
                    </div>
                    <div className="h-2 bg-navy-100 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent benchmark records */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-navy-50 flex items-center justify-between">
            <h3 className="font-bold text-navy-900">Recent Benchmark Records</h3>
            <Link to="/benchmarks/history" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          <div className="divide-y divide-navy-50">
            {history.slice(0, 6).map(h => (
              <div key={h.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-navy-800 truncate">
                    {h.metric?.metric_name ?? 'Unknown Metric'}
                  </p>
                  <p className="text-xs text-navy-400">
                    {h.metric?.benchmark_category?.name ?? '—'} · {h.period_year}
                    {h.transportation_mode ? ` · ${h.transportation_mode}` : ''}
                  </p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                  h.status === 'active'      ? 'bg-success-100 text-success-700' :
                  h.status === 'draft'       ? 'bg-amber-100 text-amber-700' :
                  h.status === 'deprecated'  ? 'bg-navy-100 text-navy-500' :
                  'bg-navy-100 text-navy-500'
                }`}>{h.status}</span>
              </div>
            ))}
            {history.length === 0 && (
              <div className="p-8 text-center text-navy-400 text-sm">No benchmark records yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Quick nav */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { to: '/benchmarks/history',    icon: Database,   label: 'Benchmark History',     desc: 'All historical records' },
          { to: '/benchmarks/metrics',    icon: BarChart2,  label: 'Metrics Library',       desc: 'Define & manage metrics' },
          { to: '/benchmarks/categories', icon: Layers,     label: 'Categories',            desc: 'Metric categorization' },
          { to: '/benchmarks/trends',     icon: TrendingUp, label: 'Trend Analysis',        desc: 'Multi-year trend charts' },
        ].map(l => {
          const Icon = l.icon;
          return (
            <Link key={l.to} to={l.to} className="card p-4 flex items-center gap-3 hover:shadow-md transition-shadow group">
              <div className="p-2.5 rounded-xl bg-navy-100 group-hover:bg-primary-100 transition-colors">
                <Icon size={18} className="text-navy-500 group-hover:text-primary-600 transition-colors" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-navy-900 text-sm">{l.label}</p>
                <p className="text-xs text-navy-400 leading-tight">{l.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </PageWrapper>
  );
}
