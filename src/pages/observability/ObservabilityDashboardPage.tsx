import { useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, XCircle, Clock, Shield,
  BarChart3, RefreshCw, ChevronDown, ChevronRight, Info,
} from 'lucide-react';
import {
  useObservabilityEvents, useSystemMetrics, useValidationResults, usePerformanceThresholds,
} from '../../hooks/useObservability';

const SEVERITY_STYLES: Record<string, { badge: string; dot: string }> = {
  critical: { badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
  warning:  { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  info:     { badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function PassFailBar({ pass, total }: { pass: number; total: number }) {
  const pct = total > 0 ? Math.round((pass / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-emerald-500' : pct >= 70 ? 'bg-amber-500' : 'bg-red-500'}`}
          style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-semibold ${pct >= 90 ? 'text-emerald-600' : pct >= 70 ? 'text-amber-600' : 'text-red-600'}`}>{pct}%</span>
    </div>
  );
}

export default function ObservabilityDashboardPage() {
  const { events, loading: evLoading, bySeverity, resolve, refresh: refreshEvents } = useObservabilityEvents(50);
  const { metrics, loading: mLoading, refresh: refreshMetrics } = useSystemMetrics(50);
  const { results: valResults, loading: vLoading, byGroup, overall, refresh: refreshVal } = useValidationResults();
  const { thresholds, loading: tLoading } = usePerformanceThresholds();

  const [tab, setTab] = useState<'events' | 'metrics' | 'validation' | 'thresholds'>('events');
  const [expandedGroup, setExpandedGroup] = useState<Set<string>>(new Set());
  const [resolvedFilter, setResolvedFilter] = useState(false);

  const toggleGroup = (g: string) =>
    setExpandedGroup(prev => { const s = new Set(prev); s.has(g) ? s.delete(g) : s.add(g); return s; });

  const refreshAll = () => { refreshEvents(); refreshMetrics(); refreshVal(); };

  const visibleEvents = events.filter(e => resolvedFilter || !e.resolved);

  const latestByMetric = metrics.reduce<Record<string, (typeof metrics)[0]>>((acc, m) => {
    if (!acc[m.metric_name] || new Date(m.recorded_at) > new Date(acc[m.metric_name].recorded_at)) {
      acc[m.metric_name] = m;
    }
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Observability Dashboard</h1>
          </div>
          <p className="text-slate-500 text-sm">Platform health, validation results, and performance thresholds — Phase 27</p>
        </div>
        <button onClick={refreshAll} className="btn-secondary flex items-center gap-2">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Top-level stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className={`border rounded-xl p-4 ${bySeverity.critical > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 mb-2"><AlertTriangle size={16} className="text-red-500" /></div>
          <p className={`text-3xl font-bold ${bySeverity.critical > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{bySeverity.critical}</p>
          <p className="text-xs text-slate-600 mt-0.5">Critical Events</p>
        </div>
        <div className={`border rounded-xl p-4 ${bySeverity.warning > 0 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 mb-2"><AlertTriangle size={16} className="text-amber-500" /></div>
          <p className={`text-3xl font-bold ${bySeverity.warning > 0 ? 'text-amber-600' : 'text-slate-400'}`}>{bySeverity.warning}</p>
          <p className="text-xs text-slate-600 mt-0.5">Warnings</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2"><CheckCircle2 size={16} className="text-emerald-500" /></div>
          <p className={`text-3xl font-bold ${overall.passRate >= 90 ? 'text-emerald-600' : overall.passRate >= 70 ? 'text-amber-600' : 'text-red-600'}`}>{overall.passRate}%</p>
          <p className="text-xs text-slate-600 mt-0.5">Validation Pass Rate</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2"><BarChart3 size={16} className="text-blue-500" /></div>
          <p className="text-3xl font-bold text-blue-600">{Object.keys(latestByMetric).length}</p>
          <p className="text-xs text-slate-600 mt-0.5">Tracked Metrics</p>
        </div>
      </div>

      {/* Tab nav */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-1 -mb-px">
          {([
            { key: 'events', label: 'Event Log', count: visibleEvents.length },
            { key: 'metrics', label: 'Performance Metrics', count: Object.keys(latestByMetric).length },
            { key: 'validation', label: 'Validation Results', count: overall.total },
            { key: 'thresholds', label: 'Thresholds', count: thresholds.length },
          ] as const).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === t.key ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}>
              {t.label}
              <span className="ml-1.5 text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{t.count}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Event Log tab */}
      {tab === 'events' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
              <input type="checkbox" checked={resolvedFilter} onChange={e => setResolvedFilter(e.target.checked)} className="rounded" />
              Show resolved events
            </label>
          </div>
          {evLoading ? (
            <div className="flex justify-center py-10"><div className="w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
          ) : visibleEvents.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CheckCircle2 size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium">No active events</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Severity</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Type</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Message</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Module</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Time</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleEvents.map(e => {
                    const s = SEVERITY_STYLES[e.severity] ?? SEVERITY_STYLES.info;
                    return (
                      <tr key={e.event_id} className={`transition-colors ${e.resolved ? 'opacity-50' : 'hover:bg-slate-50'}`}>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded border ${s.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                            {e.severity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-xs font-mono">{e.event_type}</td>
                        <td className="px-4 py-3 text-slate-800 max-w-xs truncate">{e.message}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs">{e.source_module ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs">{timeAgo(e.created_at)}</td>
                        <td className="px-4 py-3 text-right">
                          {!e.resolved && (
                            <button onClick={() => resolve(e.event_id)}
                              className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                              Resolve
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Performance Metrics tab */}
      {tab === 'metrics' && (
        <div className="space-y-3">
          {mLoading ? (
            <div className="flex justify-center py-10"><div className="w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
          ) : Object.keys(latestByMetric).length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <BarChart3 size={40} className="mx-auto mb-3 opacity-40" />
              <p>No metrics recorded yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(latestByMetric).map(([name, m]) => {
                const threshold = thresholds.find(t => t.metric_name === name);
                const isCritical = threshold?.critical_threshold != null && (
                  threshold.comparison_direction === 'lower_is_better'
                    ? m.metric_value > threshold.critical_threshold
                    : m.metric_value < threshold.critical_threshold
                );
                const isWarning = !isCritical && threshold?.warning_threshold != null && (
                  threshold.comparison_direction === 'lower_is_better'
                    ? m.metric_value > threshold.warning_threshold
                    : m.metric_value < threshold.warning_threshold
                );
                const statusColor = isCritical ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-emerald-600';
                const bg = isCritical ? 'border-red-200 bg-red-50' : isWarning ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white';

                return (
                  <div key={name} className={`border rounded-xl p-4 ${bg}`}>
                    <div className="flex items-start justify-between mb-2">
                      <p className="font-semibold text-slate-800 text-sm">{name}</p>
                      {isCritical && <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />}
                      {isWarning && <AlertTriangle size={14} className="text-amber-500 flex-shrink-0" />}
                    </div>
                    <p className={`text-3xl font-bold ${statusColor}`}>
                      {m.metric_value.toLocaleString()}<span className="text-sm font-medium ml-1">{m.unit ?? ''}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-1">{timeAgo(m.recorded_at)}</p>
                    {threshold && (
                      <div className="mt-2 text-xs text-slate-500">
                        {threshold.warning_threshold != null && <span className="mr-2">Warn: {threshold.warning_threshold}{threshold.unit ?? ''}</span>}
                        {threshold.critical_threshold != null && <span>Crit: {threshold.critical_threshold}{threshold.unit ?? ''}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Validation Results tab */}
      {tab === 'validation' && (
        <div className="space-y-3">
          {vLoading ? (
            <div className="flex justify-center py-10"><div className="w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500 mb-1">Total Validations</p>
                  <p className="text-2xl font-bold text-slate-800">{overall.total}</p>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500 mb-1">Pass</p>
                  <p className="text-2xl font-bold text-emerald-600">{overall.pass}</p>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500 mb-1">Fail</p>
                  <p className="text-2xl font-bold text-red-600">{overall.fail}</p>
                </div>
              </div>
              <div className="space-y-3">
                {byGroup.map(({ group, total, pass, fail }) => {
                  const isOpen = expandedGroup.has(group);
                  const groupResults = valResults.filter(r => r.validation_group === group);
                  return (
                    <div key={group} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <button onClick={() => toggleGroup(group)}
                        className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                        {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                        <span className="font-semibold text-slate-800 flex-1 text-left">{group}</span>
                        <div className="w-32 mr-3"><PassFailBar pass={pass} total={total} /></div>
                        <span className="text-xs text-slate-500">{pass}/{total}</span>
                      </button>
                      {isOpen && (
                        <div className="border-t border-slate-100">
                          <table className="w-full text-sm">
                            <tbody className="divide-y divide-slate-100">
                              {groupResults.map(r => (
                                <tr key={r.validation_id} className="hover:bg-slate-50">
                                  <td className="px-5 py-2.5">
                                    <div className="flex items-center gap-2">
                                      {r.pass_fail === 'pass'
                                        ? <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
                                        : <XCircle size={14} className="text-red-500 flex-shrink-0" />}
                                      <span className="font-medium text-slate-700">{r.rule_name}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 text-xs text-slate-500">{r.details ?? '—'}</td>
                                  <td className="px-4 py-2.5 text-xs text-slate-400 text-right">{timeAgo(r.validated_at)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
                {byGroup.length === 0 && (
                  <div className="text-center py-12 text-slate-400">
                    <Shield size={40} className="mx-auto mb-3 opacity-40" />
                    <p>No validation results yet</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Thresholds tab */}
      {tab === 'thresholds' && (
        <div className="space-y-3">
          {tLoading ? (
            <div className="flex justify-center py-10"><div className="w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Metric</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Warning</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Critical</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Unit</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Direction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {thresholds.map(t => (
                    <tr key={t.threshold_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{t.metric_name}</td>
                      <td className="px-4 py-3 text-amber-600 font-semibold">{t.warning_threshold ?? '—'}</td>
                      <td className="px-4 py-3 text-red-600 font-semibold">{t.critical_threshold ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{t.unit ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{t.comparison_direction.replace(/_/g, ' ')}</td>
                    </tr>
                  ))}
                  {thresholds.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No thresholds configured</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
