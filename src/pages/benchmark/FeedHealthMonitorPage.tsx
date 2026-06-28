import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, AlertTriangle, AlertOctagon, CheckCircle2, XCircle,
  Clock, RefreshCw, Zap, Database, BarChart3, Shield, Layers,
  ExternalLink, ChevronDown, ChevronUp, Plug, ArrowRight, Search,
  TrendingDown, PauseCircle, Play, Settings, Info, BookOpen,
} from 'lucide-react';
import { useFeedHealth, type FeedSource, type FeedSyncLog, type FeedType } from '../../hooks/useFeedHealth';

// ── Constants ────────────────────────────────────────────────────────────────

const FEED_TYPES: { value: FeedType; label: string; badge: string }[] = [
  { value: 'real_time',      label: 'Real-Time',       badge: 'bg-emerald-100 text-emerald-800' },
  { value: 'near_real_time', label: 'Near Real-Time',  badge: 'bg-green-100 text-green-800' },
  { value: 'daily',          label: 'Daily',           badge: 'bg-blue-100 text-blue-800' },
  { value: 'weekly',         label: 'Weekly',          badge: 'bg-sky-100 text-sky-800' },
  { value: 'monthly',        label: 'Monthly',         badge: 'bg-amber-100 text-amber-800' },
  { value: 'quarterly',      label: 'Quarterly',       badge: 'bg-orange-100 text-orange-800' },
  { value: 'annual',         label: 'Annual',          badge: 'bg-red-100 text-red-800' },
  { value: 'manual_upload',  label: 'Manual Upload',   badge: 'bg-slate-100 text-slate-700' },
];

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string; dot: string }> = {
  healthy:   { label: 'Healthy',   color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  degraded:  { label: 'Degraded',  color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200',   dot: 'bg-amber-500' },
  stale:     { label: 'Stale',     color: 'text-orange-700',  bg: 'bg-orange-50',  border: 'border-orange-200',  dot: 'bg-orange-500' },
  failed:    { label: 'Failed',    color: 'text-red-700',     bg: 'bg-red-50',     border: 'border-red-200',     dot: 'bg-red-500' },
  never_run: { label: 'Never Run', color: 'text-slate-600',   bg: 'bg-slate-100',  border: 'border-slate-200',   dot: 'bg-slate-400' },
  paused:    { label: 'Paused',    color: 'text-blue-700',    bg: 'bg-blue-50',    border: 'border-blue-200',    dot: 'bg-blue-400' },
};

const TIER_LABELS: Record<number, string> = { 1: 'Critical', 2: 'High', 3: 'Standard', 4: 'Low', 5: 'Archive' };
const TIER_COLORS: Record<number, string> = {
  1: 'bg-red-50 text-red-700 border-red-200',
  2: 'bg-amber-50 text-amber-700 border-amber-200',
  3: 'bg-blue-50 text-blue-700 border-blue-200',
  4: 'bg-slate-100 text-slate-600 border-slate-200',
  5: 'bg-slate-50 text-slate-400 border-slate-100',
};

type TabId = 'overview' | 'realtime' | 'batch' | 'failed' | 'stale' | 'issues' | 'sync_log';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview',  label: 'Feed Health Overview',      icon: Activity },
  { id: 'realtime',  label: 'Real-Time Feeds',            icon: Zap },
  { id: 'batch',     label: 'Batch Feed Status',          icon: Database },
  { id: 'failed',    label: 'Failed Syncs',               icon: XCircle },
  { id: 'stale',     label: 'Stale Sources',              icon: Clock },
  { id: 'issues',    label: 'High Priority Issues',       icon: AlertOctagon },
  { id: 'sync_log',  label: 'Sync Log',                   icon: BarChart3 },
];

// ── Shared helpers ───────────────────────────────────────────────────────────

function FeedTypeBadge({ feedType }: { feedType: FeedType | null }) {
  if (!feedType) return <span className="text-slate-300 text-xs">—</span>;
  const cfg = FEED_TYPES.find(f => f.value === feedType);
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg?.badge ?? 'bg-slate-100 text-slate-600'}`}>
      {cfg?.label ?? feedType}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const c = STATUS_CFG[status] ?? STATUS_CFG.never_run;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${c.color} ${c.bg} ${c.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

function TierBadge({ tier }: { tier: number }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${TIER_COLORS[tier] ?? TIER_COLORS[3]}`}>
      T{tier} · {TIER_LABELS[tier]}
    </span>
  );
}

function ReliabilityBar({ score }: { score: number | null }) {
  if (score == null) return <span className="text-slate-300 text-xs">—</span>;
  const pct = score * 10;
  const color = score >= 8 ? 'bg-emerald-500' : score >= 6 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-slate-700">{score.toFixed(1)}</span>
    </div>
  );
}

function timeSince(iso: string | null): string {
  if (!iso) return 'Never';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function StatCard({ icon: Icon, label, value, sub, color = 'text-blue-600', bg = 'bg-blue-50', alert }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string;
  color?: string; bg?: string; alert?: boolean;
}) {
  return (
    <div className={`bg-white rounded-xl border ${alert ? 'border-red-200' : 'border-slate-200'} p-4 flex items-center gap-3 relative overflow-hidden`}>
      {alert && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
      <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
        <Icon size={18} className={color} />
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-xl font-bold text-slate-900">{value}</p>
        {sub && <p className="text-[10px] text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

// ── Source row for most tables ───────────────────────────────────────────────

function SourceRow({ src, onPause, onMarkHealthy, expanded, onToggle }: {
  src: FeedSource; onPause: (id: string) => void;
  onMarkHealthy: (id: string) => void;
  expanded: boolean; onToggle: () => void;
}) {
  return (
    <>
      <tr className="hover:bg-slate-50 transition-colors cursor-pointer group" onClick={onToggle}>
        <td className="px-4 py-3">
          <p className="text-xs font-semibold text-slate-800">{src.source_name}</p>
          <p className="text-[10px] text-slate-400">{src.publisher ?? '—'}</p>
        </td>
        <td className="px-4 py-3"><FeedTypeBadge feedType={src.feed_type} /></td>
        <td className="px-4 py-3"><StatusPill status={src.refresh_status} /></td>
        <td className="px-4 py-3"><TierBadge tier={src.priority_tier} /></td>
        <td className="px-4 py-3"><ReliabilityBar score={src.source_reliability_score} /></td>
        <td className="px-4 py-3 text-xs text-slate-600">{timeSince(src.last_successful_sync)}</td>
        <td className="px-4 py-3 text-xs text-slate-500">
          {src.consecutive_failures > 0 && (
            <span className="text-red-600 font-bold">{src.consecutive_failures}✕</span>
          )}
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
            {src.refresh_status !== 'paused' ? (
              <button onClick={() => onPause(src.id)} title="Pause sync"
                className="p-1.5 hover:bg-amber-50 rounded text-slate-400 hover:text-amber-600 transition-colors">
                <PauseCircle size={13} />
              </button>
            ) : (
              <button onClick={() => onMarkHealthy(src.id)} title="Resume"
                className="p-1.5 hover:bg-emerald-50 rounded text-slate-400 hover:text-emerald-600 transition-colors">
                <Play size={13} />
              </button>
            )}
            {src.refresh_status === 'failed' && (
              <button onClick={() => onMarkHealthy(src.id)} title="Clear failure state"
                className="p-1.5 hover:bg-blue-50 rounded text-slate-400 hover:text-blue-600 transition-colors">
                <RefreshCw size={13} />
              </button>
            )}
            {src.website_url && (
              <a href={src.website_url} target="_blank" rel="noopener noreferrer"
                className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition-colors">
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </td>
        <td className="px-2 py-3 text-slate-300">
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </td>
      </tr>
      {expanded && (
        <tr className="bg-slate-50/50">
          <td colSpan={9} className="px-6 pb-4 pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                ['Feed Type', src.feed_type ?? '—'],
                ['Real-Time', src.real_time_enabled ? 'Yes' : 'No'],
                ['Batch', src.batch_enabled ? 'Yes' : 'No'],
                ['Schema Risk', src.schema_change_risk],
                ['Failure Count', String(src.failure_count)],
                ['Avg Duration', src.avg_sync_duration_ms != null ? `${src.avg_sync_duration_ms}ms` : '—'],
                ['Records (last)', src.records_last_sync != null ? src.records_last_sync.toLocaleString() : '—'],
                ['Last Failed', timeSince(src.last_failed_sync)],
              ].map(([k, v]) => (
                <div key={k} className="bg-white rounded-lg px-3 py-2 border border-slate-200">
                  <p className="text-[10px] text-slate-400">{k}</p>
                  <p className="font-semibold text-slate-700 capitalize">{v}</p>
                </div>
              ))}
            </div>
            {src.health_notes && (
              <p className="mt-2 text-xs text-slate-500 bg-white rounded-lg px-3 py-2 border border-slate-200">{src.health_notes}</p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ── Generic source table wrapper ─────────────────────────────────────────────

function SourceTable({ sources, onPause, onMarkHealthy, emptyMsg = 'No sources' }: {
  sources: FeedSource[];
  onPause: (id: string) => void;
  onMarkHealthy: (id: string) => void;
  emptyMsg?: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {['Source', 'Feed Type', 'Status', 'Priority', 'Reliability', 'Last Sync', 'Failures', '', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sources.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400 text-sm">{emptyMsg}</td></tr>
            ) : sources.map(src => (
              <SourceRow
                key={src.id} src={src}
                onPause={onPause} onMarkHealthy={onMarkHealthy}
                expanded={expandedId === src.id}
                onToggle={() => setExpandedId(expandedId === src.id ? null : src.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Widget 1: Real-Time Feed Health ──────────────────────────────────────────

function RealTimeFeedHealth({ sources, onPause, onMarkHealthy }: {
  sources: FeedSource[]; onPause: (id: string) => void; onMarkHealthy: (id: string) => void;
}) {
  const rtSources = sources.filter(s => s.real_time_enabled || s.feed_type === 'real_time' || s.feed_type === 'near_real_time');
  const healthy = rtSources.filter(s => s.refresh_status === 'healthy').length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Zap}         label="Real-Time Sources" value={rtSources.length} color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={CheckCircle2} label="Healthy"           value={healthy}          color="text-green-600"   bg="bg-green-50" />
        <StatCard icon={AlertTriangle} label="Degraded/Failed"  value={rtSources.filter(s => ['degraded','failed'].includes(s.refresh_status)).length} color="text-red-600" bg="bg-red-50" alert={rtSources.some(s => s.refresh_status === 'failed')} />
        <StatCard icon={Clock}        label="Stale RT Feeds"    value={rtSources.filter(s => s.refresh_status === 'stale').length} color="text-amber-600" bg="bg-amber-50" />
      </div>
      <SourceTable sources={rtSources} onPause={onPause} onMarkHealthy={onMarkHealthy} emptyMsg="No real-time feeds configured" />
    </div>
  );
}

// ── Widget 2: Batch Feed Status ──────────────────────────────────────────────

function BatchFeedStatus({ sources, onPause, onMarkHealthy }: {
  sources: FeedSource[]; onPause: (id: string) => void; onMarkHealthy: (id: string) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<string>('');
  const batchTypes: FeedType[] = ['daily', 'weekly', 'monthly', 'quarterly', 'annual', 'manual_upload'];
  const batchSources = sources.filter(s => s.batch_enabled || (s.feed_type && batchTypes.includes(s.feed_type)));
  const filtered = typeFilter ? batchSources.filter(s => s.feed_type === typeFilter) : batchSources;

  const countByType = batchTypes.map(t => ({
    type: t, count: batchSources.filter(s => s.feed_type === t).length,
    failing: batchSources.filter(s => s.feed_type === t && s.refresh_status === 'failed').length,
  }));

  return (
    <div className="space-y-4">
      {/* Type breakdown */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {countByType.map(({ type, count, failing }) => {
          const cfg = FEED_TYPES.find(f => f.value === type);
          return (
            <button key={type} onClick={() => setTypeFilter(typeFilter === type ? '' : type)}
              className={`p-3 rounded-xl border text-center transition-all ${typeFilter === type ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
              <p className={`text-xs font-semibold ${cfg?.badge.split(' ')[1] ?? 'text-slate-700'}`}>{cfg?.label ?? type}</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">{count}</p>
              {failing > 0 && <p className="text-[10px] text-red-600">{failing} failing</p>}
            </button>
          );
        })}
      </div>
      <SourceTable sources={filtered} onPause={onPause} onMarkHealthy={onMarkHealthy} emptyMsg="No batch feeds matching filter" />
    </div>
  );
}

// ── Widget 3: Failed Syncs ───────────────────────────────────────────────────

function FailedSyncs({ sources, syncLogs, onMarkHealthy }: {
  sources: FeedSource[]; syncLogs: FeedSyncLog[]; onMarkHealthy: (id: string) => void;
}) {
  const failedSources = sources.filter(s => s.refresh_status === 'failed');
  const recentFailedLogs = syncLogs.filter(l => l.status === 'failed' || l.status === 'timeout').slice(0, 25);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={XCircle}      label="Failed Sources"    value={failedSources.length}    color="text-red-600"    bg="bg-red-50"    alert={failedSources.length > 0} />
        <StatCard icon={AlertOctagon} label="Recent Failures"   value={recentFailedLogs.length} color="text-red-700"    bg="bg-red-100"   alert={recentFailedLogs.length > 0} />
        <StatCard icon={TrendingDown} label="Consec. Failures"  value={sources.filter(s => s.consecutive_failures >= 3).length} color="text-orange-700" bg="bg-orange-50" />
        <StatCard icon={RefreshCw}    label="Need Attention"    value={sources.filter(s => s.consecutive_failures > 0).length} color="text-amber-700" bg="bg-amber-50" />
      </div>

      {failedSources.length > 0 && (
        <div className="bg-white rounded-2xl border border-red-200 overflow-hidden">
          <div className="px-5 py-3 bg-red-50 border-b border-red-200">
            <p className="text-sm font-bold text-red-800">Sources in Failed State</p>
          </div>
          <SourceTable sources={failedSources} onPause={() => {}} onMarkHealthy={onMarkHealthy} emptyMsg="No failed sources" />
        </div>
      )}

      {/* Recent failed sync log entries */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <p className="text-sm font-bold text-slate-800">Recent Sync Failures</p>
        </div>
        {recentFailedLogs.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle2 size={28} className="mx-auto text-emerald-400 mb-2" />
            <p className="text-sm text-slate-400">No recent sync failures</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentFailedLogs.map(log => {
              const src = sources.find(s => s.id === log.source_id);
              return (
                <div key={log.sync_id} className="px-5 py-3 flex items-start gap-4 hover:bg-slate-50">
                  <XCircle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800">{src?.source_name ?? log.source_id}</p>
                    {log.error_message && (
                      <p className="text-[11px] text-red-600 mt-0.5 line-clamp-1">{log.error_message}</p>
                    )}
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {timeSince(log.sync_started_at)} · {log.status} · triggered by {log.triggered_by}
                    </p>
                  </div>
                  <FeedTypeBadge feedType={(log.feed_type as FeedType) ?? null} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Widget 4: Stale Sources ──────────────────────────────────────────────────

function StaleSources({ staleSources, onPause, onMarkHealthy }: {
  staleSources: FeedSource[]; onPause: (id: string) => void; onMarkHealthy: (id: string) => void;
}) {
  const criticalStale = staleSources.filter(s => s.priority_tier <= 2);
  const standardStale = staleSources.filter(s => s.priority_tier > 2);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard icon={Clock}        label="Total Stale"       value={staleSources.length}   color="text-orange-600" bg="bg-orange-50" alert={staleSources.length > 0} />
        <StatCard icon={AlertOctagon} label="Critical Priority" value={criticalStale.length}  color="text-red-700"    bg="bg-red-50" />
        <StatCard icon={AlertTriangle} label="Standard Stale"   value={standardStale.length} color="text-amber-600"  bg="bg-amber-50" />
      </div>

      {criticalStale.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-red-700 flex items-center gap-2"><AlertOctagon size={12} />Critical & High Priority Stale Sources</p>
          <SourceTable sources={criticalStale} onPause={onPause} onMarkHealthy={onMarkHealthy} />
        </div>
      )}

      {standardStale.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600">Standard Priority Stale Sources</p>
          <SourceTable sources={standardStale} onPause={onPause} onMarkHealthy={onMarkHealthy} />
        </div>
      )}

      {staleSources.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <CheckCircle2 size={32} className="mx-auto text-emerald-400 mb-3" />
          <p className="text-slate-400 text-sm">All sources are within their expected refresh windows</p>
        </div>
      )}
    </div>
  );
}

// ── Widget 5: High Priority Issues ──────────────────────────────────────────

function HighPriorityIssues({ issues, onPause, onMarkHealthy }: {
  issues: FeedSource[]; onPause: (id: string) => void; onMarkHealthy: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-3 p-4 rounded-xl border ${issues.length > 0 ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
        {issues.length > 0
          ? <AlertOctagon size={18} className="text-red-600 flex-shrink-0" />
          : <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
        }
        <div>
          <p className={`text-sm font-bold ${issues.length > 0 ? 'text-red-800' : 'text-emerald-800'}`}>
            {issues.length > 0 ? `${issues.length} high-priority source issue${issues.length > 1 ? 's' : ''} require attention` : 'No high-priority issues — all critical sources healthy'}
          </p>
          <p className={`text-xs mt-0.5 ${issues.length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {issues.length > 0
              ? 'These Tier 1 and Tier 2 sources are failing, stale, or experiencing repeated sync failures.'
              : 'All Tier 1 and Tier 2 sources are syncing within expected windows.'
            }
          </p>
        </div>
      </div>

      {issues.length > 0 && (
        <SourceTable sources={issues} onPause={onPause} onMarkHealthy={onMarkHealthy} />
      )}
    </div>
  );
}

// ── Sync Log tab ─────────────────────────────────────────────────────────────

function SyncLogTab({ syncLogs, sources }: { syncLogs: FeedSyncLog[]; sources: FeedSource[] }) {
  const [statusFilter, setStatusFilter] = useState('');
  const filtered = statusFilter ? syncLogs.filter(l => l.status === statusFilter) : syncLogs;

  const logColor: Record<string, string> = {
    success: 'text-emerald-600', partial: 'text-amber-600',
    failed: 'text-red-600', timeout: 'text-red-700', skipped: 'text-slate-400',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All statuses</option>
          {['success', 'partial', 'failed', 'timeout', 'skipped'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="text-xs text-slate-400">{filtered.length} entries</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Source', 'Status', 'Started', 'Duration', 'Records', 'Failures', 'Trigger', 'Error'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400 text-sm">No sync logs</td></tr>
              )}
              {filtered.slice(0, 100).map(log => {
                const src = sources.find(s => s.id === log.source_id);
                return (
                  <tr key={log.sync_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-slate-800">{src?.source_name ?? 'Unknown'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold capitalize ${logColor[log.status] ?? 'text-slate-600'}`}>{log.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{timeSince(log.sync_started_at)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{log.duration_ms != null ? `${log.duration_ms}ms` : '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{log.records_synced.toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs text-red-600">{log.records_failed > 0 ? log.records_failed : '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-400 capitalize">{log.triggered_by}</td>
                    <td className="px-4 py-3 text-xs text-red-600 max-w-xs truncate">{log.error_message ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Overview tab ─────────────────────────────────────────────────────────────

function OverviewTab({ stats, sources, syncLogs }: {
  stats: ReturnType<typeof useFeedHealth>['stats'];
  sources: FeedSource[];
  syncLogs: FeedSyncLog[];
}) {
  const byFeedType = FEED_TYPES.map(ft => ({
    ...ft,
    count: sources.filter(s => s.feed_type === ft.value).length,
    healthy: sources.filter(s => s.feed_type === ft.value && s.refresh_status === 'healthy').length,
    failed: sources.filter(s => s.feed_type === ft.value && s.refresh_status === 'failed').length,
  })).filter(ft => ft.count > 0);

  const recentActivity = syncLogs.slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Primary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <StatCard icon={Database}     label="Total Sources"  value={stats.total}       color="text-slate-600"   bg="bg-slate-100" />
        <StatCard icon={CheckCircle2} label="Healthy"        value={stats.healthy}     color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={AlertTriangle} label="Degraded"      value={stats.degraded}    color="text-amber-600"   bg="bg-amber-50" />
        <StatCard icon={Clock}        label="Stale"          value={stats.stale}       color="text-orange-600"  bg="bg-orange-50" alert={stats.stale > 0} />
        <StatCard icon={XCircle}      label="Failed"         value={stats.failed}      color="text-red-600"     bg="bg-red-50"    alert={stats.failed > 0} />
        <StatCard icon={Zap}          label="Real-Time"      value={stats.realTime}    color="text-emerald-600" bg="bg-emerald-50" />
      </div>

      {/* Feed type grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Feed Type Breakdown</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {byFeedType.map(ft => (
            <div key={ft.value} className="bg-slate-50 rounded-xl p-3">
              <FeedTypeBadge feedType={ft.value} />
              <p className="text-xl font-bold text-slate-900 mt-2">{ft.count}</p>
              <div className="flex gap-3 mt-1 text-[11px]">
                <span className="text-emerald-600">{ft.healthy} ok</span>
                {ft.failed > 0 && <span className="text-red-600 font-semibold">{ft.failed} failed</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Status distribution + recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Health status summary */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Health Status Distribution</p>
          <div className="space-y-2">
            {Object.entries(STATUS_CFG).map(([key, cfg]) => {
              const count = sources.filter(s => s.refresh_status === key).length;
              const pct = sources.length ? (count / sources.length) * 100 : 0;
              return (
                <div key={key} className="flex items-center gap-3">
                  <span className="w-20 text-xs text-slate-500 text-right">{cfg.label}</span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${cfg.dot}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-xs font-bold text-slate-700 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent sync activity */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Recent Sync Activity</p>
          </div>
          {recentActivity.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm">No sync history yet</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivity.map(log => {
                const src = sources.find(s => s.id === log.source_id);
                const isOk = log.status === 'success' || log.status === 'partial';
                return (
                  <div key={log.sync_id} className="px-5 py-3 flex items-center gap-3">
                    {isOk
                      ? <CheckCircle2 size={13} className="text-emerald-500 flex-shrink-0" />
                      : <XCircle size={13} className="text-red-500 flex-shrink-0" />
                    }
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-700 truncate">{src?.source_name ?? 'Unknown'}</p>
                      <p className="text-[10px] text-slate-400">{timeSince(log.sync_started_at)} · {log.records_synced} records</p>
                    </div>
                    <span className={`text-[10px] font-bold capitalize ${isOk ? 'text-emerald-600' : 'text-red-600'}`}>{log.status}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function FeedHealthMonitorPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>('overview');

  const {
    sources, activeSources, syncLogs, loading, error, stats,
    staleSources, highPriorityIssues, markPaused, markHealthy, reload,
  } = useFeedHealth();

  const tabCounts: Partial<Record<TabId, number>> = {
    failed:  stats.failed,
    stale:   staleSources.length,
    issues:  highPriorityIssues.length,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center flex-shrink-0">
              <Activity size={17} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-bold text-slate-900">Feed Classification & Source Health Monitor</h1>
                {(stats.failed > 0 || highPriorityIssues.length > 0) && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 bg-red-600 text-white text-xs font-bold rounded-full animate-pulse">
                    <AlertOctagon size={11} />{stats.failed} failed
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {stats.total} sources · {stats.healthy} healthy · {stats.realTime} real-time · {stats.batchEnabled} batch
              </p>
            </div>

            {/* Engine links */}
            <div className="flex items-center gap-2">
              <button onClick={() => navigate('/api-integrations')}
                className="flex items-center gap-1.5 text-xs px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors">
                <Plug size={12} />API Gateway
              </button>
              <button onClick={() => navigate('/benchmarks/data-sources')}
                className="flex items-center gap-1.5 text-xs px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors">
                <Database size={12} />Data Catalog
              </button>
              <button onClick={() => reload()} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
                <RefreshCw size={15} />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-3 overflow-x-auto">
            {TABS.map(t => {
              const count = tabCounts[t.id];
              return (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors relative ${
                    tab === t.id ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-100'
                  }`}>
                  <t.icon size={14} />{t.label}
                  {count != null && count > 0 && (
                    <span className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                      tab === t.id ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700'
                    }`}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {error && <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="h-20 bg-white rounded-xl border border-slate-200 animate-pulse" />)}
          </div>
        ) : (
          <>
            {tab === 'overview'  && <OverviewTab stats={stats} sources={activeSources} syncLogs={syncLogs} />}
            {tab === 'realtime'  && <RealTimeFeedHealth sources={activeSources} onPause={markPaused} onMarkHealthy={markHealthy} />}
            {tab === 'batch'     && <BatchFeedStatus    sources={activeSources} onPause={markPaused} onMarkHealthy={markHealthy} />}
            {tab === 'failed'    && <FailedSyncs sources={activeSources} syncLogs={syncLogs} onMarkHealthy={markHealthy} />}
            {tab === 'stale'     && <StaleSources staleSources={staleSources} onPause={markPaused} onMarkHealthy={markHealthy} />}
            {tab === 'issues'    && <HighPriorityIssues issues={highPriorityIssues} onPause={markPaused} onMarkHealthy={markHealthy} />}
            {tab === 'sync_log'  && <SyncLogTab syncLogs={syncLogs} sources={sources} />}
          </>
        )}
      </div>
    </div>
  );
}
