import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, CheckCircle, XCircle,
  Clock, RefreshCw, ArrowRight, Wifi, WifiOff,
  TrendingUp, TrendingDown, Shield, Database, Zap,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { PageWrapper, SectionHeader } from '../../components/benchmark/BenchmarkShared';
import { useFeedHealth } from '../../hooks/useFeedHealth';
import { useAPIIntegrations } from '../../hooks/useAPIIntegrations';

function timeAgo(iso: string | null) {
  if (!iso) return 'Never';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function ReliabilityBar({ score }: { score: number | null }) {
  const pct = score ?? 0;
  const color = pct >= 80 ? 'bg-success-500' : pct >= 50 ? 'bg-amber-400' : 'bg-error-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-semibold ${pct >= 80 ? 'text-success-700' : pct >= 50 ? 'text-amber-700' : 'text-error-700'}`}>{pct}</span>
    </div>
  );
}

function RefreshStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string; dot: string }> = {
    healthy:    { label: 'Healthy',    cls: 'bg-success-100 text-success-700', dot: 'bg-success-500' },
    degraded:   { label: 'Degraded',   cls: 'bg-amber-100 text-amber-700',     dot: 'bg-amber-400 animate-pulse' },
    stale:      { label: 'Stale',      cls: 'bg-orange-100 text-orange-700',   dot: 'bg-orange-400' },
    failed:     { label: 'Failed',     cls: 'bg-error-100 text-error-700',     dot: 'bg-error-500' },
    never_run:  { label: 'Never Run',  cls: 'bg-navy-100 text-navy-500',       dot: 'bg-navy-300' },
    paused:     { label: 'Paused',     cls: 'bg-navy-100 text-navy-600',       dot: 'bg-navy-400' },
  };
  const meta = map[status] ?? { label: status, cls: 'bg-navy-100 text-navy-500', dot: 'bg-navy-300' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${meta.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function APIStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:       'bg-success-100 text-success-700',
    inactive:     'bg-navy-100 text-navy-500',
    error:        'bg-error-100 text-error-700',
    rate_limited: 'bg-amber-100 text-amber-700',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export default function SourceHealthDashboardPage() {
  const { sources, stats, staleSources, highPriorityIssues, syncLogs, loading: feedLoading, reload } = useFeedHealth();
  const { integrations, loading: apiLoading } = useAPIIntegrations();

  const loading = feedLoading || apiLoading;

  // API status breakdown
  const apiStats = useMemo(() => ({
    active:      integrations.filter(i => i.status === 'active').length,
    error:       integrations.filter(i => i.status === 'error').length,
    inactive:    integrations.filter(i => i.status === 'inactive').length,
    rateLimited: integrations.filter(i => i.status === 'rate_limited').length,
  }), [integrations]);

  // Reliability distribution for bar chart
  const reliabilityBands = useMemo(() => {
    const bands = [
      { label: '90-100', min: 90, max: 100, count: 0 },
      { label: '70-89',  min: 70, max: 89,  count: 0 },
      { label: '50-69',  min: 50, max: 69,  count: 0 },
      { label: '< 50',   min: 0,  max: 49,  count: 0 },
    ];
    sources.forEach(s => {
      const r = s.source_reliability_score ?? 0;
      const band = bands.find(b => r >= b.min && r <= b.max);
      if (band) band.count++;
    });
    return bands;
  }, [sources]);

  // Source health radar
  const radarData = useMemo(() => [
    { metric: 'Healthy',    value: stats.total > 0 ? Math.round((stats.healthy / stats.total) * 100) : 0 },
    { metric: 'Reliability', value: stats.avgReliability },
    { metric: 'Real-Time',  value: stats.total > 0 ? Math.round((stats.realTime / stats.total) * 100) : 0 },
    { metric: 'High Priority', value: stats.total > 0 ? Math.round((stats.highPriority / stats.total) * 100) : 0 },
    { metric: 'No Failures', value: stats.total > 0 ? Math.round(((stats.total - stats.failed) / stats.total) * 100) : 0 },
  ], [stats]);

  // Recent sync activity
  const recentLogs = syncLogs.slice(0, 8);

  return (
    <PageWrapper>
      <SectionHeader
        title="Source Health Dashboard"
        description="Monitor data source reliability, API status, feed refresh cycles, and stale sources."
        action={
          <div className="flex items-center gap-2">
            <button onClick={reload} className="btn-ghost text-sm flex items-center gap-2">
              <RefreshCw size={14} />Refresh
            </button>
            <Link to="/benchmarks/feed-health" className="btn-primary text-sm flex items-center gap-2">
              Feed Monitor <ArrowRight size={14} />
            </Link>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-success-100 shrink-0"><CheckCircle size={22} className="text-success-600" /></div>
          <div>
            <p className="text-2xl font-bold text-navy-900">{stats.avgReliability}<span className="text-base text-navy-400 font-normal ml-0.5">/ 100</span></p>
            <p className="text-sm text-navy-600 font-medium">Source Reliability</p>
            <p className="text-xs text-navy-400 mt-0.5">Avg across {stats.total} active sources</p>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 shrink-0"><RefreshCw size={22} className="text-blue-600" /></div>
          <div>
            <p className="text-2xl font-bold text-navy-900">{stats.healthy}</p>
            <p className="text-sm text-navy-600 font-medium">Last Refresh OK</p>
            <p className="text-xs text-navy-400 mt-0.5">{stats.failed} failed · {stats.degraded} degraded</p>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className={`p-3 rounded-xl shrink-0 ${apiStats.error > 0 ? 'bg-error-100' : 'bg-success-100'}`}>
            <Wifi size={22} className={apiStats.error > 0 ? 'text-error-600' : 'text-success-600'} />
          </div>
          <div>
            <p className="text-2xl font-bold text-navy-900">{apiStats.active}</p>
            <p className="text-sm text-navy-600 font-medium">API Status</p>
            <p className="text-xs text-navy-400 mt-0.5">{apiStats.error} errors · {apiStats.rateLimited} rate limited</p>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className={`p-3 rounded-xl shrink-0 ${staleSources.length > 0 ? 'bg-amber-100' : 'bg-success-100'}`}>
            <Clock size={22} className={staleSources.length > 0 ? 'text-amber-600' : 'text-success-600'} />
          </div>
          <div>
            <p className="text-2xl font-bold text-navy-900">{staleSources.length}</p>
            <p className="text-sm text-navy-600 font-medium">Stale Sources</p>
            <p className="text-xs text-navy-400 mt-0.5">{stats.neverRun} never synced</p>
          </div>
        </div>
      </div>

      {/* High priority issues alert */}
      {highPriorityIssues.length > 0 && (
        <div className="flex items-start gap-3 p-4 bg-error-50 border border-error-200 rounded-xl">
          <AlertTriangle size={16} className="text-error-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-error-800">{highPriorityIssues.length} high-priority source{highPriorityIssues.length > 1 ? 's' : ''} need attention</p>
            <p className="text-xs text-error-600 mt-0.5">
              {highPriorityIssues.map(s => s.source_name).join(', ')}
            </p>
          </div>
          <Link to="/benchmarks/feed-health" className="text-xs text-error-700 font-semibold flex items-center gap-1 hover:text-error-800">
            View <ArrowRight size={11} />
          </Link>
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-5">
        {/* Status breakdown bar */}
        <div className="col-span-2 card p-5">
          <h3 className="font-bold text-navy-900 mb-4">Source Reliability Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={reliabilityBands} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
              <Bar dataKey="count" name="Sources" radius={[4,4,0,0]}
                fill="#1b6df5"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Health radar */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-2">Health Profile</h3>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#64748b' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
              <Radar name="Health" dataKey="value" stroke="#1b6df5" fill="#1b6df5" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status grid + API status */}
      <div className="grid grid-cols-2 gap-5">
        {/* Feed refresh statuses */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Activity size={15} className="text-primary-600" />Feed Refresh Status
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Healthy',   count: stats.healthy,   color: 'bg-success-500' },
              { label: 'Degraded',  count: stats.degraded,  color: 'bg-amber-400' },
              { label: 'Stale',     count: staleSources.length, color: 'bg-orange-400' },
              { label: 'Failed',    count: stats.failed,    color: 'bg-error-500' },
              { label: 'Never Run', count: stats.neverRun,  color: 'bg-navy-300' },
              { label: 'Paused',    count: stats.paused,    color: 'bg-navy-200' },
            ].map(s => {
              const pct = stats.total > 0 ? Math.round((s.count / stats.total) * 100) : 0;
              return (
                <div key={s.label} className="space-y-1">
                  <div className="flex justify-between text-xs text-navy-600">
                    <span>{s.label}</span>
                    <span className="font-semibold">{s.count} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-navy-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${s.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* API integrations status */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900 flex items-center gap-2">
              <Zap size={15} className="text-accent-600" />API Integrations
            </h3>
            <Link to="/benchmarks/api-ingestion" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              Manage <ArrowRight size={11} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { label: 'Active',       count: apiStats.active,      color: 'text-success-700', bg: 'bg-success-50' },
              { label: 'Error',        count: apiStats.error,       color: 'text-error-700',   bg: 'bg-error-50' },
              { label: 'Rate Limited', count: apiStats.rateLimited, color: 'text-amber-700',   bg: 'bg-amber-50' },
              { label: 'Inactive',     count: apiStats.inactive,    color: 'text-navy-600',    bg: 'bg-navy-50' },
            ].map(s => (
              <div key={s.label} className={`rounded-xl p-3 text-center ${s.bg}`}>
                <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
                <p className="text-xs text-navy-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* API list */}
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {integrations.slice(0, 6).map(api => (
              <div key={api.id} className="flex items-center justify-between py-1.5 border-b border-navy-50 last:border-0">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-navy-800 truncate">{api.display_name}</p>
                  <p className="text-[11px] text-navy-400">{api.last_synced_at ? `Last sync: ${timeAgo(api.last_synced_at)}` : 'Never synced'}</p>
                </div>
                <APIStatusBadge status={api.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stale sources */}
      {staleSources.length > 0 && (
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-navy-50 flex items-center justify-between">
            <h3 className="font-bold text-navy-900 flex items-center gap-2">
              <Clock size={15} className="text-amber-600" />Stale Sources ({staleSources.length})
            </h3>
            <Link to="/benchmarks/feed-health" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Feed Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Last Sync</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Reliability</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {staleSources.slice(0, 6).map(s => (
                <tr key={s.id} className="hover:bg-navy-50/40 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{s.source_name}</p>
                    {s.publisher && <p className="text-xs text-navy-400">{s.publisher}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-500 font-mono">{s.feed_type ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-amber-700 font-medium">{timeAgo(s.last_successful_sync)}</td>
                  <td className="px-4 py-3 w-32"><ReliabilityBar score={s.source_reliability_score} /></td>
                  <td className="px-4 py-3"><RefreshStatusBadge status={s.refresh_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* All sources health table */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-navy-50 flex items-center justify-between">
          <h3 className="font-bold text-navy-900">Source Directory</h3>
          <Link to="/benchmarks/feed-health" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
            Full monitor <ArrowRight size={11} />
          </Link>
        </div>
        {loading ? (
          <div className="p-10 text-center text-navy-400 text-sm">Loading sources…</div>
        ) : sources.length === 0 ? (
          <div className="p-10 text-center">
            <Database size={28} className="text-navy-300 mx-auto mb-2" />
            <p className="text-sm text-navy-500">No sources configured</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Last Refresh</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Reliability</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Failures</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {sources.slice(0, 12).map(s => (
                <tr key={s.id} className="hover:bg-navy-50/40 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900">{s.source_name}</p>
                    <p className="text-xs text-navy-400">{s.publisher ?? s.source_type}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-500 font-mono">{s.feed_type?.replace(/_/g, ' ') ?? s.source_type}</td>
                  <td className="px-4 py-3 text-xs text-navy-500">{timeAgo(s.last_successful_sync)}</td>
                  <td className="px-4 py-3 w-36"><ReliabilityBar score={s.source_reliability_score} /></td>
                  <td className="px-4 py-3">
                    {s.consecutive_failures > 0 ? (
                      <span className="text-xs text-error-700 bg-error-50 px-1.5 py-0.5 rounded font-medium">{s.consecutive_failures} in a row</span>
                    ) : (
                      <span className="text-xs text-success-600">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><RefreshStatusBadge status={s.refresh_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { to: '/benchmarks/feed-health',  icon: Activity,  label: 'Feed Health Monitor',  desc: 'Real-time feed status' },
          { to: '/benchmarks/api-ingestion', icon: Wifi,      label: 'API Ingestion',        desc: 'API source management' },
          { to: '/benchmarks/source-audit',  icon: Shield,    label: 'Source Audit',         desc: 'Audit & compliance' },
          { to: '/benchmarks/data-sources',  icon: Database,  label: 'Data Source Catalog',  desc: 'All source definitions' },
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
