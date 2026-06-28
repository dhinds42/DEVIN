import { Link } from 'react-router-dom';
import {
  Database, GitBranch, BarChart2, Clock, CheckCircle2,
  ArrowRight, TrendingUp, AlertCircle, RefreshCw, Globe,
  FileText, Users, UploadCloud,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useBenchmarkSources } from '../../hooks/useBenchmarkSources';
import { useBenchmarkHistory, useBenchmarkCategories, useBenchmarkMetrics } from '../../hooks/useBenchmarkData';
import { StatCard, StatusBadge, PageWrapper, SectionHeader } from '../../components/benchmark/BenchmarkShared';

const COLORS = ['#1b6df5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function BenchmarkDashboardPage() {
  const { sources, loading: sourcesLoading } = useBenchmarkSources();
  const { history, loading: historyLoading } = useBenchmarkHistory();
  const { categories, loading: catsLoading } = useBenchmarkCategories();
  const { metrics, loading: metricsLoading } = useBenchmarkMetrics();

  const totalSources = sources.length;
  const activeSources = sources.filter(s => s.status === 'active').length;
  const totalHistory = history.length;
  const pendingApprovals = history.filter(h => h.status === 'draft').length;
  const lastUpdated = history.length > 0
    ? new Date(history[0].updated_at).toLocaleDateString()
    : '—';

  // Benchmarks by source pie data
  const bySource = sources.map(s => ({
    name: s.code,
    value: history.filter(h => h.source_id === s.id).length,
  })).filter(d => d.value > 0);

  // History count by year bar data
  const yearCounts: Record<number, number> = {};
  history.forEach(h => {
    yearCounts[h.period_year] = (yearCounts[h.period_year] ?? 0) + 1;
  });
  const byYear = Object.entries(yearCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .slice(-6)
    .map(([year, count]) => ({ year, count }));

  // Category breakdown
  const byCategoryMap: Record<string, number> = {};
  categories.forEach(c => {
    byCategoryMap[c.category] = (byCategoryMap[c.category] ?? 0) + 1;
  });
  const byCategory = Object.entries(byCategoryMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([cat, count]) => ({
      name: cat.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      count,
    }));

  const loading = sourcesLoading || historyLoading || catsLoading || metricsLoading;

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Management"
        description="Monitor data sources, manage benchmark records, and track import pipelines."
        action={
          <Link to="/benchmarks/import" className="btn-primary gap-2">
            <UploadCloud size={18} />
            Import Data
          </Link>
        }
      />

      {/* Quick nav cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { to: '/benchmarks/sources', icon: Globe, label: 'Sources', sub: `${activeSources} active`, iconBg: 'bg-primary-100', iconColor: 'text-primary-600' },
          { to: '/benchmarks/categories', icon: GitBranch, label: 'Categories', sub: `${categories.length} total`, iconBg: 'bg-accent-100', iconColor: 'text-accent-600' },
          { to: '/benchmarks/metrics', icon: BarChart2, label: 'Metrics', sub: `${metrics.length} defined`, iconBg: 'bg-success-100', iconColor: 'text-success-600' },
          { to: '/benchmarks/approval', icon: CheckCircle2, label: 'Approvals', sub: `${pendingApprovals} pending`, iconBg: pendingApprovals > 0 ? 'bg-warning-100' : 'bg-navy-100', iconColor: pendingApprovals > 0 ? 'text-warning-600' : 'text-navy-500' },
        ].map(item => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="card p-5 hover:border-primary-200 hover:shadow-md transition-all group">
              <div className={`p-2.5 rounded-lg ${item.iconBg} w-fit`}>
                <Icon size={20} className={item.iconColor} />
              </div>
              <p className="text-base font-semibold text-navy-900 mt-3 group-hover:text-primary-700 transition-colors">
                {item.label}
              </p>
              <p className="text-xs text-navy-500 mt-0.5">{item.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Stat Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Benchmark Records"
          value={loading ? '…' : totalHistory}
          subtitle="Across all sources and periods"
          icon={Database}
          iconBg="bg-primary-100"
          iconColor="text-primary-600"
          accent
        />
        <StatCard
          title="Active Sources"
          value={loading ? '…' : `${activeSources} / ${totalSources}`}
          subtitle="Data providers connected"
          icon={Globe}
          iconBg="bg-success-100"
          iconColor="text-success-600"
        />
        <StatCard
          title="Pending Approvals"
          value={loading ? '…' : pendingApprovals}
          subtitle="Draft records awaiting review"
          icon={AlertCircle}
          iconBg={pendingApprovals > 0 ? 'bg-warning-100' : 'bg-navy-100'}
          iconColor={pendingApprovals > 0 ? 'text-warning-600' : 'text-navy-400'}
        />
        <StatCard
          title="Last Updated"
          value={loading ? '…' : lastUpdated}
          subtitle="Most recent benchmark record"
          icon={Clock}
          iconBg="bg-navy-100"
          iconColor="text-navy-500"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Benchmarks by Year */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-navy-900">Records by Year</h2>
            <TrendingUp size={18} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="h-48 bg-navy-50 rounded animate-pulse" />
          ) : byYear.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-navy-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#627d98' }} />
                <YAxis tick={{ fontSize: 12, fill: '#627d98' }} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
                />
                <Bar dataKey="count" fill="#1b6df5" radius={[4, 4, 0, 0]} name="Records" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Benchmarks by Source */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-navy-900">Records by Source</h2>
            <RefreshCw size={18} className="text-navy-400" />
          </div>
          {loading ? (
            <div className="h-48 bg-navy-50 rounded animate-pulse" />
          ) : bySource.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-navy-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={bySource} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({ name }) => name}>
                  {bySource.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Category breakdown + recent sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category bar */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-navy-900">Benchmarks by Category</h2>
            <Link to="/benchmarks/categories" className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-5 bg-navy-50 rounded animate-pulse" />
              ))}
            </div>
          ) : byCategory.length === 0 ? (
            <p className="text-sm text-navy-400 text-center py-8">No categories yet</p>
          ) : (
            <div className="space-y-3">
              {byCategory.map(item => (
                <div key={item.name} className="flex items-center gap-3">
                  <span className="text-xs text-navy-600 w-36 truncate">{item.name}</span>
                  <div className="flex-1 h-2 bg-navy-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, (item.count / (byCategory[0]?.count || 1)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-navy-700 w-6 text-right">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sources status list */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-navy-900">Data Sources Status</h2>
            <Link to="/benchmarks/sources" className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              Manage <ArrowRight size={12} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-navy-50 rounded animate-pulse" />
              ))}
            </div>
          ) : sources.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-navy-400">No sources configured</p>
              <Link to="/benchmarks/sources" className="btn-primary mt-4 text-sm py-2 px-4">
                Add First Source
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {sources.slice(0, 6).map(source => (
                <div key={source.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-navy-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center">
                      <Globe size={15} className="text-primary-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-navy-900">{source.name}</p>
                      <p className="text-xs text-navy-400">{source.code}</p>
                    </div>
                  </div>
                  <StatusBadge status={source.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-navy-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { to: '/benchmarks/import', icon: UploadCloud, label: 'Import Benchmark Data', color: 'text-primary-600 bg-primary-50 hover:bg-primary-100' },
            { to: '/benchmarks/approval', icon: CheckCircle2, label: 'Review Approval Queue', color: 'text-warning-600 bg-warning-50 hover:bg-warning-100' },
            { to: '/benchmarks/history', icon: Clock, label: 'View History', color: 'text-navy-600 bg-navy-50 hover:bg-navy-100' },
            { to: '/benchmarks/analytics', icon: BarChart2, label: 'Benchmark Analytics', color: 'text-success-600 bg-success-50 hover:bg-success-100' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 p-4 rounded-xl ${item.color} transition-colors group`}
              >
                <Icon size={20} />
                <span className="text-sm font-medium">{item.label}</span>
                <ArrowRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Records Table */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-navy-900">Recent Benchmark Records</h2>
          <Link to="/benchmarks/history" className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
            View all <ArrowRight size={12} />
          </Link>
        </div>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-navy-50 rounded animate-pulse" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <p className="text-sm text-navy-400 text-center py-8">
            No benchmark records yet. <Link to="/benchmarks/import" className="text-primary-600 font-medium">Import some data</Link> to get started.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-navy-100">
                  {['Metric', 'Source', 'Period', 'P50', 'P75', 'P90', 'Status'].map(h => (
                    <th key={h} className="pb-3 pr-4 text-xs font-semibold text-navy-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {history.slice(0, 5).map(h => {
                  const src = sources.find(s => s.id === h.source_id);
                  return (
                    <tr key={h.id} className="hover:bg-navy-50/50 transition-colors">
                      <td className="py-3 pr-4 text-navy-800 font-medium max-w-[160px] truncate">
                        {(h as { metric?: { metric_name?: string } }).metric?.metric_name ?? h.metric_id.slice(0, 8)}
                      </td>
                      <td className="py-3 pr-4 text-navy-500">{src?.code ?? '—'}</td>
                      <td className="py-3 pr-4 text-navy-500">Q{h.period_quarter} {h.period_year}</td>
                      <td className="py-3 pr-4 font-semibold text-navy-700">{h.percentile_50}</td>
                      <td className="py-3 pr-4 text-navy-600">{h.percentile_75}</td>
                      <td className="py-3 pr-4 text-navy-600">{h.percentile_90}</td>
                      <td className="py-3">
                        <StatusBadge status={h.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: FileText, title: 'Research Reports', desc: 'Upload and parse PDF research reports to extract benchmark data automatically.', link: '/benchmarks/import', linkLabel: 'Import Report' },
          { icon: Users, title: 'Client Data Aggregation', desc: 'Aggregate anonymized client metrics to build proprietary benchmark pools.', link: '/benchmarks/analytics', linkLabel: 'View Analytics' },
          { icon: CheckCircle2, title: 'Approval Workflow', desc: 'All imported records enter a draft state and require approval before going live.', link: '/benchmarks/approval', linkLabel: 'Review Queue' },
        ].map(item => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="card p-5">
              <div className="p-2 bg-navy-100 rounded-lg w-fit mb-3">
                <Icon size={18} className="text-navy-600" />
              </div>
              <h3 className="text-sm font-semibold text-navy-900">{item.title}</h3>
              <p className="text-xs text-navy-500 mt-1.5 leading-relaxed">{item.desc}</p>
              <Link to={item.link} className="text-xs text-primary-600 font-medium mt-3 inline-flex items-center gap-1 hover:text-primary-700">
                {item.linkLabel} <ArrowRight size={12} />
              </Link>
            </div>
          );
        })}
      </div>
    </PageWrapper>
  );
}
