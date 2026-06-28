import React, { useState, useMemo } from 'react';
import {
  Server, Search, RefreshCw, AlertTriangle, Info, AlertCircle,
  Zap, ChevronDown, ChevronRight, Filter, Activity, Shield,
  Cpu, Receipt, BarChart3, GitBranch, Archive, CheckCircle2,
  XCircle, Clock,
} from 'lucide-react';
import {
  useServerLogs,
  LOG_VIEW_LABELS, LOG_VIEW_FILTERS, ALL_MODULES,
  type LogSeverity, type ServerLog, type ServerLogFilters, type LogView,
} from '../../hooks/useServerLogs';

// ── Constants ─────────────────────────────────────────────────────────────────

const SEVERITIES: LogSeverity[] = ['debug', 'info', 'warning', 'error', 'critical'];

const SEVERITY_META: Record<LogSeverity, { label: string; color: string; bg: string; border: string; icon: typeof Info }> = {
  debug:   { label: 'Debug',    color: 'text-slate-500',  bg: 'bg-slate-50',   border: 'border-slate-200',  icon: Activity },
  info:    { label: 'Info',     color: 'text-blue-700',   bg: 'bg-blue-50',    border: 'border-blue-200',   icon: Info },
  warning: { label: 'Warning',  color: 'text-amber-700',  bg: 'bg-amber-50',   border: 'border-amber-200',  icon: AlertTriangle },
  error:   { label: 'Error',    color: 'text-red-700',    bg: 'bg-red-50',     border: 'border-red-200',    icon: AlertCircle },
  critical:{ label: 'Critical', color: 'text-rose-800',   bg: 'bg-rose-100',   border: 'border-rose-300',   icon: Zap },
};

const VIEW_ICONS: Record<LogView, React.ElementType> = {
  all:                Server,
  critical_errors:    Zap,
  api_failures:       Activity,
  ai_failures:        Cpu,
  security_events:    Shield,
  billing_events:     Receipt,
  benchmark_failures: BarChart3,
  workflow_failures:  GitBranch,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function applyViewFilter(logs: ServerLog[], view: LogView): ServerLog[] {
  const preset = LOG_VIEW_FILTERS[view];
  return logs.filter(l => {
    if ('module_names' in preset && preset.module_names) {
      if (!preset.module_names.includes(l.module_name)) return false;
    }
    if ('severities' in preset && preset.severities) {
      if (!preset.severities.includes(l.severity)) return false;
    }
    return true;
  });
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, color = 'text-slate-800', bg = 'bg-white', border = 'border-slate-200',
  icon: Icon, onClick, active,
}: {
  label: string;
  value: number | string;
  color?: string;
  bg?: string;
  border?: string;
  icon?: React.ElementType;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border p-4 transition-all ${bg} ${border} ${
        onClick ? 'cursor-pointer hover:shadow-sm' : ''
      } ${active ? 'ring-2 ring-blue-400 ring-offset-1' : ''}`}
    >
      <div className="flex items-center gap-2 mb-1">
        {Icon && <Icon size={14} className={color} />}
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

// ── Log Row ───────────────────────────────────────────────────────────────────

function LogRow({ log, onArchive }: { log: ServerLog; onArchive: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const meta = SEVERITY_META[log.severity] ?? SEVERITY_META.info;
  const Icon = meta.icon;
  const hasMetadata = Object.keys(log.metadata_json ?? {}).length > 0;

  return (
    <div className={`hover:bg-slate-50/50 transition-colors ${log.archived_status ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-3 px-5 py-3 cursor-pointer" onClick={() => setExpanded(e => !e)}>
        <Icon size={14} className={`${meta.color} flex-shrink-0`} />

        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold min-w-[60px] justify-center ${meta.bg} ${meta.color} border ${meta.border}`}>
          {meta.label}
        </span>

        <span className="text-[11px] font-medium text-slate-500 min-w-[120px] bg-slate-100 px-2 py-0.5 rounded-full truncate">
          {log.module_name}
        </span>

        <span className="text-xs font-mono text-slate-600 min-w-[160px] truncate">
          {log.event_name}
        </span>

        <span className="text-xs text-slate-600 flex-1 truncate">{log.message}</span>

        <span className="text-xs text-slate-400 min-w-[72px] text-right flex-shrink-0">{timeAgo(log.created_at)}</span>

        {log.archived_status && <Archive size={12} className="text-slate-400 flex-shrink-0" />}

        {hasMetadata
          ? (expanded ? <ChevronDown size={13} className="text-slate-400 flex-shrink-0" /> : <ChevronRight size={13} className="text-slate-400 flex-shrink-0" />)
          : <span className="w-4 flex-shrink-0" />}
      </div>

      {expanded && (
        <div className="px-5 pb-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Event Details</p>
            <div className="bg-slate-50 rounded-lg p-3 space-y-1.5 text-xs">
              <div className="flex gap-2"><span className="text-slate-400 w-28">Log ID</span><span className="font-mono text-slate-600 truncate">{log.log_id}</span></div>
              <div className="flex gap-2"><span className="text-slate-400 w-28">Timestamp</span><span className="text-slate-600">{formatDate(log.created_at)}</span></div>
              <div className="flex gap-2"><span className="text-slate-400 w-28">Environment</span><span className="text-slate-600">{log.environment}</span></div>
              {log.user_id && <div className="flex gap-2"><span className="text-slate-400 w-28">User ID</span><span className="font-mono text-slate-600 truncate">{log.user_id}</span></div>}
              {log.organization_id && <div className="flex gap-2"><span className="text-slate-400 w-28">Org ID</span><span className="font-mono text-slate-600 truncate">{log.organization_id}</span></div>}
              {log.tenant_id && <div className="flex gap-2"><span className="text-slate-400 w-28">Tenant ID</span><span className="font-mono text-slate-600 truncate">{log.tenant_id}</span></div>}
              {log.request_id && <div className="flex gap-2"><span className="text-slate-400 w-28">Request ID</span><span className="font-mono text-slate-600 truncate">{log.request_id}</span></div>}
              {log.related_entity_type && <div className="flex gap-2"><span className="text-slate-400 w-28">Entity Type</span><span className="text-slate-600">{log.related_entity_type}</span></div>}
              {log.related_entity_id && <div className="flex gap-2"><span className="text-slate-400 w-28">Entity ID</span><span className="font-mono text-slate-600 truncate">{log.related_entity_id}</span></div>}
            </div>
            {!log.archived_status && (
              <button
                onClick={e => { e.stopPropagation(); onArchive(log.log_id); }}
                className="mt-2 flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 hover:bg-slate-100 px-2 py-1 rounded transition-colors">
                <Archive size={11} /> Archive this event
              </button>
            )}
          </div>
          {hasMetadata && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Metadata (Redacted)</p>
              <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 overflow-auto max-h-48 leading-relaxed">
                {JSON.stringify(log.metadata_json, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ServerLogsPage() {
  const [baseFilters, setBaseFilters] = useState<ServerLogFilters>({ archived_status: false });
  const [activeView, setActiveView] = useState<LogView>('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const queryFilters: ServerLogFilters = {
    ...baseFilters,
    archived_status: showArchived ? true : undefined,
    from: fromDate || undefined,
    to:   toDate   || undefined,
  };

  const { logs, loading, error, stats, archive, refetch } = useServerLogs(queryFilters, 500);

  // Apply view preset + text search client-side (no extra DB round-trip)
  const viewFiltered = useMemo(() => applyViewFilter(logs, activeView), [logs, activeView]);

  const displayed = useMemo(() => {
    if (!search) return viewFiltered;
    const q = search.toLowerCase();
    return viewFiltered.filter(l =>
      l.message.toLowerCase().includes(q) ||
      l.event_name.toLowerCase().includes(q) ||
      l.module_name.toLowerCase().includes(q) ||
      (l.user_id ?? '').includes(q) ||
      (l.request_id ?? '').toLowerCase().includes(q)
    );
  }, [viewFiltered, search]);

  const viewCounts = useMemo(() => {
    const counts: Partial<Record<LogView, number>> = {};
    (Object.keys(LOG_VIEW_FILTERS) as LogView[]).forEach(v => {
      counts[v] = applyViewFilter(logs, v).length;
    });
    return counts;
  }, [logs]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Server size={22} className="text-slate-700" />
            <h1 className="text-2xl font-bold text-slate-900">Server Logs</h1>
          </div>
          <p className="text-slate-500 text-sm">Production diagnostic events · Secrets always redacted before storage</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowArchived(a => !a)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
              showArchived ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}>
            <Archive size={13} />
            {showArchived ? 'Archived' : 'Show Archived'}
          </button>
          <button onClick={refetch} disabled={loading}
            className="p-2 text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <KpiCard label="Errors Today" value={stats.errorsToday}
          color={stats.errorsToday > 0 ? 'text-red-700' : 'text-emerald-700'}
          bg={stats.errorsToday > 0 ? 'bg-red-50' : 'bg-emerald-50'}
          border={stats.errorsToday > 0 ? 'border-red-200' : 'border-emerald-200'}
          icon={AlertCircle} />
        <KpiCard label="Critical Events" value={stats.criticalToday}
          color={stats.criticalToday > 0 ? 'text-rose-800' : 'text-emerald-700'}
          bg={stats.criticalToday > 0 ? 'bg-rose-100' : 'bg-emerald-50'}
          border={stats.criticalToday > 0 ? 'border-rose-300' : 'border-emerald-200'}
          icon={Zap} />
        <KpiCard label="Failed API Syncs" value={stats.failedApi}
          color={stats.failedApi > 0 ? 'text-orange-700' : 'text-slate-600'}
          bg={stats.failedApi > 0 ? 'bg-orange-50' : 'bg-white'}
          border={stats.failedApi > 0 ? 'border-orange-200' : 'border-slate-200'}
          icon={Activity} />
        <KpiCard label="Failed AI Runs" value={stats.failedAi}
          color={stats.failedAi > 0 ? 'text-purple-700' : 'text-slate-600'}
          bg={stats.failedAi > 0 ? 'bg-purple-50' : 'bg-white'}
          border={stats.failedAi > 0 ? 'border-purple-200' : 'border-slate-200'}
          icon={Cpu} />
        <KpiCard label="Failed Reports" value={stats.failedReports}
          color={stats.failedReports > 0 ? 'text-amber-700' : 'text-slate-600'}
          bg={stats.failedReports > 0 ? 'bg-amber-50' : 'bg-white'}
          border={stats.failedReports > 0 ? 'border-amber-200' : 'border-slate-200'}
          icon={BarChart3} />
        <KpiCard label="Unauthorized Access" value={stats.unauthorizedAccess}
          color={stats.unauthorizedAccess > 0 ? 'text-red-700' : 'text-slate-600'}
          bg={stats.unauthorizedAccess > 0 ? 'bg-red-50' : 'bg-white'}
          border={stats.unauthorizedAccess > 0 ? 'border-red-200' : 'border-slate-200'}
          icon={Shield} />
        <KpiCard label="Payment Failures" value={stats.paymentFailures}
          color={stats.paymentFailures > 0 ? 'text-red-700' : 'text-slate-600'}
          bg={stats.paymentFailures > 0 ? 'bg-red-50' : 'bg-white'}
          border={stats.paymentFailures > 0 ? 'border-red-200' : 'border-slate-200'}
          icon={Receipt} />
      </div>

      {/* Severity quick-filter pills */}
      <div className="flex flex-wrap gap-2">
        {SEVERITIES.map(s => {
          const meta = SEVERITY_META[s];
          const Icon = meta.icon;
          const active = baseFilters.severity === s;
          return (
            <button key={s}
              onClick={() => setBaseFilters(f => ({ ...f, severity: active ? undefined : s }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                active ? `${meta.bg} ${meta.color} ${meta.border} ring-2 ring-slate-300 ring-offset-1` : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}>
              <Icon size={12} />
              {meta.label}
              <span className="opacity-60">({stats.bySeverity[s] ?? 0})</span>
            </button>
          );
        })}
        {baseFilters.severity && (
          <button onClick={() => setBaseFilters(f => ({ ...f, severity: undefined }))}
            className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-600 border border-slate-200 hover:border-slate-400">
            Clear
          </button>
        )}
      </div>

      {/* View tabs */}
      <div className="flex gap-1 flex-wrap bg-slate-100 p-1 rounded-xl">
        {(Object.keys(LOG_VIEW_LABELS) as LogView[]).map(view => {
          const Icon = VIEW_ICONS[view];
          const count = viewCounts[view] ?? 0;
          const isActive = activeView === view;
          const hasIssues = view !== 'all' && count > 0;
          return (
            <button key={view} onClick={() => setActiveView(view)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-800 hover:bg-white/50'
              }`}>
              <Icon size={12} className={hasIssues && !isActive ? 'text-red-500' : ''} />
              {LOG_VIEW_LABELS[view]}
              {count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-slate-200 text-slate-700' :
                  hasIssues ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-600'
                }`}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-xl border border-slate-200">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-100 flex-wrap">
          <Filter size={14} className="text-slate-400 flex-shrink-0" />

          <div className="relative flex-1 min-w-44">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search message, event, module, request ID…"
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>

          <select
            value={baseFilters.module_name ?? ''}
            onChange={e => setBaseFilters(f => ({ ...f, module_name: e.target.value || undefined }))}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none bg-white"
          >
            <option value="">All Modules</option>
            {ALL_MODULES.map(m => <option key={m} value={m}>{m}</option>)}
          </select>

          <select
            value={baseFilters.environment ?? ''}
            onChange={e => setBaseFilters(f => ({ ...f, environment: e.target.value || undefined }))}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none bg-white"
          >
            <option value="">All Environments</option>
            <option value="production">production</option>
            <option value="development">development</option>
            <option value="staging">staging</option>
          </select>

          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none text-slate-600"
            title="From date" />
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none text-slate-600"
            title="To date" />

          <button
            onClick={() => { setBaseFilters({ archived_status: false }); setFromDate(''); setToDate(''); setSearch(''); setActiveView('all'); }}
            className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors">
            Clear All
          </button>
        </div>

        {/* Result count */}
        {!loading && (
          <div className="px-5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing <strong className="text-slate-700">{displayed.length}</strong> of <strong className="text-slate-700">{logs.length}</strong> events
              {activeView !== 'all' && <span className="ml-1 text-blue-600">— {LOG_VIEW_LABELS[activeView]}</span>}
            </p>
            <div className="flex gap-3 text-xs text-slate-500">
              {(Object.entries(stats.bySeverity) as [LogSeverity, number][])
                .filter(([, c]) => c > 0)
                .map(([s, c]) => {
                  const meta = SEVERITY_META[s];
                  return (
                    <span key={s} className={`${meta.color} font-medium`}>{c} {meta.label}</span>
                  );
                })}
            </div>
          </div>
        )}

        {/* Log rows */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw size={18} className="animate-spin text-slate-400" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-14 px-6">
            <AlertTriangle size={22} className="text-red-500 mb-3" />
            <p className="text-sm font-semibold text-slate-700">Failed to load logs</p>
            <p className="text-xs text-slate-500 mt-1">{error}</p>
            <button onClick={refetch} className="mt-4 px-4 py-2 bg-slate-900 text-white text-sm rounded-lg hover:bg-slate-800">Retry</button>
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <CheckCircle2 size={32} className="mb-3 text-emerald-400" />
            <p className="text-sm font-medium text-slate-600">
              {activeView === 'all' ? 'No log events found' : `No ${LOG_VIEW_LABELS[activeView].toLowerCase()}`}
            </p>
            <p className="text-xs mt-1">
              {activeView !== 'all' ? 'No events match this view for the current filters' : 'Events appear here when errors or warnings occur in production'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {displayed.map(log => (
              <LogRow key={log.log_id} log={log} onArchive={archive} />
            ))}
          </div>
        )}
      </div>

      {/* Retention policy notice */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
        <Clock size={14} className="text-slate-400 mt-0.5 flex-shrink-0" />
        <div className="text-xs text-slate-500 leading-relaxed">
          <span className="font-semibold text-slate-700">Retention policy:</span> Critical logs retained permanently until manually archived · Error logs 365 days · Warning/Info/Debug 90–180 days · Archived logs excluded from default view · Secrets are redacted before insert and never retrievable
        </div>
      </div>
    </div>
  );
}
