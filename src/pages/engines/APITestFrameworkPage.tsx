import { useState, useMemo } from 'react';
import type { ReactNode } from 'react';
import {
  FlaskConical, BarChart2, AlertTriangle, Bell,
  Play, RefreshCw, ChevronDown, ChevronRight,
  CheckCircle, XCircle, AlertCircle, Clock, X,
  TrendingUp, DollarSign, Zap, Eye,
  ArrowRight, ShieldAlert, Layers,
} from 'lucide-react';
import {
  PageWrapper, SearchInput,
} from '../../components/benchmark/BenchmarkShared';
import {
  useTestResults, useUsageTracking, useAPIErrorLog, useAPIAlerts,
  type TestResult,
} from '../../hooks/useAPITestFramework';
import { useAPIKeyManager } from '../../hooks/useAPIKeyManager';
import { Link } from 'react-router-dom';

// ── Local UI primitives ───────────────────────────────────────────────────────

type StatColor = 'primary' | 'success' | 'warning' | 'error';

function StatCard({ label, value, icon, color = 'primary' }: { label: string; value: string | number; icon: ReactNode; color?: StatColor }) {
  const cls: Record<StatColor, string> = {
    primary: 'bg-primary-100 text-primary-600',
    success: 'bg-success-100 text-success-600',
    warning: 'bg-warning-100 text-warning-600',
    error:   'bg-error-100 text-error-600',
  };
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-lg ${cls[color]}`}>{icon}</div>
        <div>
          <p className="text-2xl font-bold text-navy-900">{value}</p>
          <p className="text-sm font-medium text-navy-500">{label}</p>
        </div>
      </div>
    </div>
  );
}

interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
}

function DataTable<T>({ columns, rows, loading, empty }: { columns: Column<T>[]; rows: T[]; loading?: boolean; empty?: ReactNode }) {
  if (loading) return <div className="p-8 text-center text-navy-400 text-sm">Loading…</div>;
  if (rows.length === 0) return <>{empty}</>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-navy-50 border-b border-navy-100">
            {columns.map(c => (
              <th key={c.key} className="px-4 py-3 text-left text-xs font-semibold text-navy-500 uppercase tracking-wider">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-50 bg-white">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-navy-50/40 transition-colors">
              {columns.map(c => (
                <td key={c.key} className="px-4 py-3">
                  {c.render ? c.render(row) : ((row as Record<string, unknown>)[c.key] as ReactNode)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ icon, title, message }: { icon: ReactNode; title: string; message: string }) {
  return (
    <div className="text-center py-16">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-navy-100 text-navy-400 mb-4">{icon}</div>
      <h3 className="text-base font-semibold text-navy-800">{title}</h3>
      <p className="text-sm text-navy-500 mt-1 max-w-sm mx-auto">{message}</p>
    </div>
  );
}

function SectionHeader({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 mb-2">
      {icon && <div className="w-10 h-10 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">{icon}</div>}
      <div>
        <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
        {subtitle && <p className="text-navy-500 mt-1 text-sm">{subtitle}</p>}
      </div>
    </div>
  );
}

interface TabDef {
  id: string;
  label: string;
  icon?: ReactNode;
}

function TabNav({ tabs, activeTab, onTabChange }: { tabs: TabDef[]; activeTab: string; onTabChange: (id: string) => void }) {
  return (
    <div className="flex gap-1 bg-navy-100 p-1 rounded-lg w-fit">
      {tabs.map(t => (
        <button
          key={t.id}
          onClick={() => onTabChange(t.id)}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${activeTab === t.id ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500 hover:text-navy-700'}`}
        >
          {t.icon}{t.label}
        </button>
      ))}
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function timeAgo(iso: string | null) {
  if (!iso) return '—';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; icon: JSX.Element }> = {
    passed:  { cls: 'bg-success-100 text-success-700',  icon: <CheckCircle size={11} /> },
    failed:  { cls: 'bg-error-100 text-error-700',      icon: <XCircle size={11} /> },
    timeout: { cls: 'bg-warning-100 text-warning-700',  icon: <Clock size={11} /> },
    error:   { cls: 'bg-error-100 text-error-700',      icon: <AlertCircle size={11} /> },
  };
  const s = map[status] ?? { cls: 'bg-navy-100 text-navy-500', icon: <AlertCircle size={11} /> };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>
      {s.icon}{status}
    </span>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, string> = {
    info:     'bg-blue-50 text-blue-700',
    warning:  'bg-warning-100 text-warning-700',
    error:    'bg-error-100 text-error-700',
    critical: 'bg-error-600 text-white',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[severity] ?? 'bg-navy-100 text-navy-500'}`}>
      {severity}
    </span>
  );
}

function ResolvedBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    open:       'bg-error-100 text-error-700',
    resolved:   'bg-success-100 text-success-700',
    suppressed: 'bg-navy-100 text-navy-500',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {status}
    </span>
  );
}

function UsageBar({ used, limit, label }: { used: number; limit: number | null; label: string }) {
  if (!limit) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-navy-500">
          <span>{label}</span><span>{used.toLocaleString()}</span>
        </div>
        <div className="h-1.5 bg-navy-100 rounded-full"><div className="h-full bg-navy-300 rounded-full w-1/3" /></div>
      </div>
    );
  }
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const color = pct >= 90 ? 'bg-error-500' : pct >= 70 ? 'bg-warning-500' : 'bg-success-500';
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-navy-500">
        <span>{label}</span>
        <span>{used.toLocaleString()} / {limit.toLocaleString()} <span className="font-semibold">({pct}%)</span></span>
      </div>
      <div className="h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── Run Result Modal ──────────────────────────────────────────────────────────

function RunResultModal({ result, onClose }: { result: Record<string, unknown>; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
              <FlaskConical size={14} className="text-white" />
            </div>
            <h3 className="font-bold text-navy-900">Test Result — {String(result.source_name)}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Status', <StatusBadge key="s" status={String(result.test_status)} />],
              ['HTTP Code', result.http_status_code ?? '—'],
              ['Response Time', result.response_time_ms ? `${result.response_time_ms}ms` : '—'],
              ['Records Returned', result.records_returned ?? '—'],
              ['Tested At', fmt(String(result.tested_at))],
              ['Provider', result.provider_name ?? '—'],
            ].map(([label, val]) => (
              <div key={String(label)} className="p-3 bg-navy-50 rounded-lg">
                <div className="text-xs text-navy-500 mb-1">{String(label)}</div>
                <div className="text-sm font-medium text-navy-900">{val as React.ReactNode}</div>
              </div>
            ))}
          </div>
          {!!result.error_message && (
            <div className="p-3 bg-error-50 border border-error-200 rounded-lg">
              <div className="text-xs font-semibold text-error-700 mb-1">Error</div>
              <pre className="text-xs text-error-800 whitespace-pre-wrap font-mono">{String(result.error_message)}</pre>
            </div>
          )}
          {!!result.sample_response && (
            <div>
              <div className="text-xs font-semibold text-navy-600 mb-2">Sample Response</div>
              <pre className="text-xs bg-slate-900 text-green-300 p-4 rounded-xl overflow-auto max-h-64 font-mono leading-relaxed">
                {JSON.stringify(result.sample_response, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Tab 1: Test Runner ────────────────────────────────────────────────────────

function TestRunnerTab() {
  const { keys } = useAPIKeyManager();
  const { results, loading, running, stats, runTest, reload } = useTestResults();
  const [selectedKeyId, setSelectedKeyId] = useState('');
  const [endpointPath, setEndpointPath] = useState('');
  const [httpMethod, setHttpMethod] = useState('GET');
  const [search, setSearch] = useState('');
  const [runResult, setRunResult] = useState<Record<string, unknown> | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const activeKeys = keys.filter(k => k.status === 'active');

  const handleRun = async () => {
    if (!selectedKeyId) return;
    setRunError(null);
    try {
      const res = await runTest({
        api_key_id: selectedKeyId,
        endpoint_path: endpointPath || undefined,
        http_method: httpMethod,
      });
      setRunResult(res as unknown as Record<string, unknown>);
    } catch (e) {
      setRunError(e instanceof Error ? e.message : 'Test failed');
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return results.filter(r =>
      r.source_name.toLowerCase().includes(q) ||
      r.test_status.toLowerCase().includes(q)
    );
  }, [results, search]);

  return (
    <div className="space-y-6">
      {runResult && (
        <RunResultModal result={runResult} onClose={() => setRunResult(null)} />
      )}

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total Tests" value={stats.total} icon={<FlaskConical size={18} />} color="primary" />
        <StatCard label="Passed" value={stats.passed} icon={<CheckCircle size={18} />} color="success" />
        <StatCard label="Failed" value={stats.failed} icon={<XCircle size={18} />} color="error" />
        <StatCard label="Avg Response" value={stats.avgResponseMs ? `${stats.avgResponseMs}ms` : '—'} icon={<Zap size={18} />} color="warning" />
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-navy-50">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center">
              <Play size={13} className="text-white" />
            </div>
            <h3 className="font-bold text-navy-900">Run API Test</h3>
          </div>
          <div className="grid grid-cols-12 gap-3 items-end">
            <div className="col-span-4">
              <label className="input-label">API Key *</label>
              <select className="input-field" value={selectedKeyId} onChange={e => setSelectedKeyId(e.target.value)}>
                <option value="">Select an active key…</option>
                {activeKeys.map(k => (
                  <option key={k.id} value={k.id}>{k.source_name} ({k.provider_name})</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="input-label">Method</label>
              <select className="input-field" value={httpMethod} onChange={e => setHttpMethod(e.target.value)}>
                {['GET','POST','PUT','PATCH','DELETE'].map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="col-span-4">
              <label className="input-label">Endpoint Path <span className="text-navy-400">(optional)</span></label>
              <input
                className="input-field font-mono text-xs"
                placeholder="/v1/listings?limit=5"
                value={endpointPath}
                onChange={e => setEndpointPath(e.target.value)}
              />
            </div>
            <div className="col-span-2">
              <button
                onClick={handleRun}
                disabled={!selectedKeyId || running}
                className="w-full btn-primary flex items-center justify-center gap-2 py-2.5 disabled:opacity-50"
              >
                {running ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
                {running ? 'Testing…' : 'Run Test'}
              </button>
            </div>
          </div>
          {runError && (
            <div className="mt-3 p-3 bg-error-50 border border-error-200 rounded-lg text-xs text-error-700">{runError}</div>
          )}
          <p className="mt-3 text-xs text-navy-400">
            The key value is retrieved server-side via Edge Function — it is never sent to or from the browser.
          </p>
        </div>

        <div className="p-4 border-b border-navy-50 flex items-center justify-between gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Filter by source or status…" />
          <button onClick={reload} className="flex items-center gap-1.5 text-xs text-navy-500 hover:text-primary-600 px-3 py-2 rounded-lg hover:bg-navy-50">
            <RefreshCw size={13} /><span>Refresh</span>
          </button>
        </div>

        <DataTable<TestResult>
          loading={loading}
          rows={filtered}
          empty={<EmptyState icon={<FlaskConical size={24} />} title="No test results yet" message="Run your first test above." />}
          columns={[
            { key: 'source_name', label: 'Source', render: r => <span className="font-medium text-navy-900">{r.source_name}</span> },
            { key: 'test_status', label: 'Status', render: r => <StatusBadge status={r.test_status} /> },
            { key: 'response_time_ms', label: 'Response Time', render: r => r.response_time_ms ? <span className="font-mono text-xs">{r.response_time_ms}ms</span> : <span className="text-navy-400">—</span> },
            { key: 'records_returned', label: 'Records', render: r => r.records_returned ?? <span className="text-navy-400">—</span> },
            { key: 'tested_by', label: 'Tested By', render: r => <span className="text-navy-500 text-xs">{r.tested_by ?? '—'}</span> },
            { key: 'test_date', label: 'When', render: r => <span className="text-navy-500 text-xs">{timeAgo(r.test_date)}</span> },
            {
              key: 'actions', label: '', render: r => r.error_message ? (
                <span className="text-xs text-error-600 truncate max-w-[180px] block" title={r.error_message}>
                  {r.error_message.slice(0, 60)}{r.error_message.length > 60 ? '…' : ''}
                </span>
              ) : null,
            },
          ]}
        />
      </div>
    </div>
  );
}

// ── Tab 2: Usage Tracking ─────────────────────────────────────────────────────

function UsageTrackingTab() {
  const { usage, loading, totalCost, totalRequests, reload } = useUsageTracking();
  const { keys } = useAPIKeyManager();

  const enriched = useMemo(() => {
    return usage.map(u => {
      const key = keys.find(k => k.source_name === u.source_name);
      return {
        ...u,
        daily_limit: key?.daily_limit ?? null,
        monthly_limit: key?.monthly_limit ?? null,
      };
    });
  }, [usage, keys]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total Requests" value={totalRequests.toLocaleString()} icon={<BarChart2 size={18} />} color="primary" />
        <StatCard label="Estimated Cost" value={`$${totalCost.toFixed(2)}`} icon={<DollarSign size={18} />} color="success" />
        <StatCard label="APIs Tracked" value={[...new Set(usage.map(u => u.source_name))].length} icon={<Layers size={18} />} color="warning" />
        <StatCard
          label="Near Limit"
          value={enriched.filter(u => u.daily_limit && u.daily_count / u.daily_limit >= 0.8).length}
          icon={<AlertTriangle size={18} />}
          color="error"
        />
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm">
        <div className="p-4 border-b border-navy-50 flex items-center justify-between">
          <h3 className="font-bold text-navy-900">Usage by API — {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</h3>
          <button onClick={reload} className="flex items-center gap-1.5 text-xs text-navy-500 hover:text-primary-600 px-3 py-2 rounded-lg hover:bg-navy-50">
            <RefreshCw size={13} /><span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-navy-400 text-sm">Loading usage data…</div>
        ) : enriched.length === 0 ? (
          <EmptyState icon={<BarChart2 size={24} />} title="No usage data" message="Usage is tracked automatically when API tests run." />
        ) : (
          <div className="divide-y divide-navy-50">
            {enriched.map(u => (
              <div key={u.id} className="p-5 hover:bg-navy-50/40 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="font-semibold text-navy-900">{u.source_name}</div>
                    <div className="text-xs text-navy-500 mt-0.5">{u.usage_date}</div>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <div className="text-xs text-navy-500">Records Imported</div>
                      <div className="font-semibold text-navy-900">{u.records_imported.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-navy-500">Rate Limit Left</div>
                      <div className={`font-semibold ${u.rate_limit_remaining != null && u.rate_limit_remaining < 500 ? 'text-error-600' : 'text-navy-900'}`}>
                        {u.rate_limit_remaining?.toLocaleString() ?? '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-navy-500">Est. Cost</div>
                      <div className="font-semibold text-navy-900">${(u.cost_estimate ?? 0).toFixed(2)}</div>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <UsageBar used={u.daily_count} limit={u.daily_limit} label="Daily Requests" />
                  <UsageBar used={u.monthly_count} limit={u.monthly_limit} label="Monthly Requests" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab 3: Error Log ──────────────────────────────────────────────────────────

function ErrorLogTab() {
  const { errors, loading, saving, stats, resolve, suppress, reload } = useAPIErrorLog();
  const [search, setSearch] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('open');
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return errors.filter(e => {
      const matchQ = e.source_name.toLowerCase().includes(q) || e.error_type.toLowerCase().includes(q) || e.error_message.toLowerCase().includes(q);
      const matchSev = filterSeverity === 'all' || e.severity === filterSeverity;
      const matchSt = filterStatus === 'all' || e.resolved_status === filterStatus;
      return matchQ && matchSev && matchSt;
    });
  }, [errors, search, filterSeverity, filterStatus]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Open Errors" value={stats.open} icon={<AlertTriangle size={18} />} color="error" />
        <StatCard label="Critical Open" value={stats.critical} icon={<ShieldAlert size={18} />} color="error" />
        <StatCard label="Resolved" value={stats.resolved} icon={<CheckCircle size={18} />} color="success" />
        <StatCard label="Total Logged" value={errors.length} icon={<Layers size={18} />} color="primary" />
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-navy-50 flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search source, type, message…" />
          <select className="input-field py-1.5 text-xs w-auto" value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)}>
            <option value="all">All Severities</option>
            {['info','warning','error','critical'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="input-field py-1.5 text-xs w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            {['open','resolved','suppressed'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={reload} className="flex items-center gap-1.5 text-xs text-navy-500 hover:text-primary-600 px-3 py-2 rounded-lg hover:bg-navy-50 ml-auto">
            <RefreshCw size={13} /><span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-navy-400 text-sm">Loading errors…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<CheckCircle size={24} />} title="No errors match filters" message="Try adjusting severity or status filters." />
        ) : (
          <div className="divide-y divide-navy-50">
            {filtered.map(e => (
              <div key={e.id} className="p-4 hover:bg-navy-50/40 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <SeverityBadge severity={e.severity} />
                      <span className="font-semibold text-navy-900">{e.source_name}</span>
                      <span className="text-xs text-navy-500 font-mono bg-navy-50 px-1.5 py-0.5 rounded">{e.error_type}</span>
                      <ResolvedBadge status={e.resolved_status} />
                    </div>
                    <p className="text-sm text-navy-700 truncate">{e.error_message}</p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-navy-400">
                      <span>{timeAgo(e.created_at)}</span>
                      {e.retry_count > 0 && <span>{e.retry_count} retries</span>}
                      {e.resolved_at && <span>Resolved {timeAgo(e.resolved_at)}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setExpanded(expanded === e.id ? null : e.id)}
                      className="p-1.5 hover:bg-navy-100 rounded text-navy-400 hover:text-navy-700"
                    >
                      {expanded === e.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    {e.resolved_status === 'open' && (
                      <>
                        <button
                          onClick={() => resolve(e.id)}
                          disabled={saving}
                          className="px-2.5 py-1 text-xs bg-success-50 text-success-700 hover:bg-success-100 rounded-lg disabled:opacity-50"
                        >
                          Resolve
                        </button>
                        <button
                          onClick={() => suppress(e.id)}
                          disabled={saving}
                          className="px-2.5 py-1 text-xs bg-navy-100 text-navy-600 hover:bg-navy-200 rounded-lg disabled:opacity-50"
                        >
                          Suppress
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {expanded === e.id && (
                  <div className="mt-3 p-3 bg-slate-900 rounded-lg">
                    <pre className="text-xs text-green-300 font-mono whitespace-pre-wrap">{e.error_message}</pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab 4: Alert Center ───────────────────────────────────────────────────────

function AlertCenterTab() {
  const { keys } = useAPIKeyManager();
  const { results } = useTestResults();
  const { errors } = useAPIErrorLog();
  const { expiringKeys, staleAPIs } = useAPIAlerts(keys);

  // Consecutive failures: APIs with 2+ failed results in recent history
  const failingAPIs = useMemo(() => {
    const grouped: Record<string, TestResult[]> = {};
    results.forEach(r => {
      grouped[r.source_name] = grouped[r.source_name] ?? [];
      grouped[r.source_name].push(r);
    });
    return Object.entries(grouped)
      .filter(([, rows]) => {
        const recent = rows.slice(0, 3);
        return recent.length >= 2 && recent.every(r => r.test_status !== 'passed');
      })
      .map(([name, rows]) => ({ name, lastStatus: rows[0].test_status, lastRun: rows[0].test_date }));
  }, [results]);

  const openCritical = errors.filter(e => e.severity === 'critical' && e.resolved_status === 'open');

  const totalAlerts = expiringKeys.length + staleAPIs.length + failingAPIs.length + openCritical.length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total Alerts" value={totalAlerts} icon={<Bell size={18} />} color={totalAlerts > 0 ? 'error' : 'success'} />
        <StatCard label="Expiring Keys" value={expiringKeys.length} icon={<Clock size={18} />} color={expiringKeys.length > 0 ? 'warning' : 'success'} />
        <StatCard label="Stale APIs" value={staleAPIs.length} icon={<AlertCircle size={18} />} color={staleAPIs.length > 0 ? 'warning' : 'success'} />
        <StatCard label="Failing APIs" value={failingAPIs.length} icon={<XCircle size={18} />} color={failingAPIs.length > 0 ? 'error' : 'success'} />
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Expiring Keys */}
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-navy-50 flex items-center gap-2">
            <Clock size={14} className="text-warning-600" />
            <h3 className="font-bold text-navy-900">Expiring API Keys</h3>
            {expiringKeys.length > 0 && (
              <span className="ml-auto text-xs font-semibold bg-warning-100 text-warning-700 px-2 py-0.5 rounded-full">{expiringKeys.length}</span>
            )}
          </div>
          {expiringKeys.length === 0 ? (
            <div className="p-6 text-center text-navy-400 text-sm">No keys expiring within 30 days</div>
          ) : (
            <div className="divide-y divide-navy-50">
              {expiringKeys.map(k => (
                <div key={k.id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-navy-900">{k.source_name}</div>
                    <div className="text-xs text-navy-500">Expires {new Date(k.expiration_date!).toLocaleDateString()}</div>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-lg ${k.daysLeft <= 7 ? 'bg-error-100 text-error-700' : k.daysLeft <= 14 ? 'bg-warning-100 text-warning-700' : 'bg-navy-100 text-navy-600'}`}>
                    {k.daysLeft}d
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Failing APIs */}
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-navy-50 flex items-center gap-2">
            <XCircle size={14} className="text-error-600" />
            <h3 className="font-bold text-navy-900">Consecutively Failing APIs</h3>
            {failingAPIs.length > 0 && (
              <span className="ml-auto text-xs font-semibold bg-error-100 text-error-700 px-2 py-0.5 rounded-full">{failingAPIs.length}</span>
            )}
          </div>
          {failingAPIs.length === 0 ? (
            <div className="p-6 text-center text-navy-400 text-sm">No consecutively failing APIs</div>
          ) : (
            <div className="divide-y divide-navy-50">
              {failingAPIs.map(f => (
                <div key={f.name} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-navy-900">{f.name}</div>
                    <div className="text-xs text-navy-500">Last tested {timeAgo(f.lastRun)}</div>
                  </div>
                  <StatusBadge status={f.lastStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Stale APIs */}
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-navy-50 flex items-center gap-2">
            <AlertCircle size={14} className="text-warning-600" />
            <h3 className="font-bold text-navy-900">Stale APIs <span className="text-navy-400 font-normal text-xs">(not tested in 24h)</span></h3>
            {staleAPIs.length > 0 && (
              <span className="ml-auto text-xs font-semibold bg-warning-100 text-warning-700 px-2 py-0.5 rounded-full">{staleAPIs.length}</span>
            )}
          </div>
          {staleAPIs.length === 0 ? (
            <div className="p-6 text-center text-navy-400 text-sm">All active APIs tested recently</div>
          ) : (
            <div className="divide-y divide-navy-50">
              {staleAPIs.map(k => (
                <div key={k.id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-navy-900">{k.source_name}</div>
                    <div className="text-xs text-navy-500">
                      {k.last_tested ? `Last tested ${timeAgo(k.last_tested)}` : 'Never tested'}
                    </div>
                  </div>
                  <Link to="/engines/api-keys" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
                    Test now <ArrowRight size={11} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Critical Errors */}
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-navy-50 flex items-center gap-2">
            <ShieldAlert size={14} className="text-error-600" />
            <h3 className="font-bold text-navy-900">Open Critical Errors</h3>
            {openCritical.length > 0 && (
              <span className="ml-auto text-xs font-semibold bg-error-100 text-error-700 px-2 py-0.5 rounded-full">{openCritical.length}</span>
            )}
          </div>
          {openCritical.length === 0 ? (
            <div className="p-6 text-center text-navy-400 text-sm">No open critical errors</div>
          ) : (
            <div className="divide-y divide-navy-50">
              {openCritical.map(e => (
                <div key={e.id} className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-navy-900">{e.source_name}</span>
                    <span className="text-xs font-mono bg-error-50 text-error-700 px-1.5 py-0.5 rounded">{e.error_type}</span>
                  </div>
                  <p className="text-xs text-navy-600 truncate">{e.error_message}</p>
                  <div className="text-xs text-navy-400 mt-1">{timeAgo(e.created_at)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Page Shell ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'runner',  label: 'Test Runner',     icon: <FlaskConical size={14} /> },
  { id: 'usage',   label: 'Usage Tracking',  icon: <BarChart2 size={14} /> },
  { id: 'errors',  label: 'Error Log',       icon: <AlertTriangle size={14} /> },
  { id: 'alerts',  label: 'Alert Center',    icon: <Bell size={14} /> },
];

export default function APITestFrameworkPage() {
  const [tab, setTab] = useState('runner');
  const { errors } = useAPIErrorLog();
  const openErrors = errors.filter(e => e.resolved_status === 'open').length;

  return (
    <PageWrapper>
      <SectionHeader
        title="API Testing Framework"
        subtitle="Run live connection tests, track usage, log errors, and monitor alerts across all integrated APIs."
        icon={<FlaskConical size={18} />}
      />

      {/* Security note */}
      <div className="flex items-start gap-3 p-4 bg-slate-900 rounded-xl border border-slate-700 mb-2">
        <TrendingUp size={15} className="text-green-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300">
          <span className="text-white font-semibold">How it works: </span>
          Tests are executed via Supabase Edge Function. API keys are retrieved server-side using the service role — the key value is never sent to or from the browser.
          Results, usage, and errors are logged automatically.
        </div>
      </div>

      {/* Link to vault */}
      <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl mb-4">
        <Eye size={14} className="text-emerald-600 shrink-0" />
        <span className="text-xs text-emerald-800">Manage keys and rotation schedules in the</span>
        <Link to="/engines/api-keys" className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1">
          API Key Vault Module <ArrowRight size={11} />
        </Link>
        {openErrors > 0 && (
          <span className="ml-auto text-xs font-semibold bg-error-100 text-error-700 px-2 py-0.5 rounded-full">
            {openErrors} open error{openErrors !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      <TabNav
        tabs={TABS}
        activeTab={tab}
        onTabChange={setTab}
      />

      <div className="mt-5">
        {tab === 'runner'  && <TestRunnerTab />}
        {tab === 'usage'   && <UsageTrackingTab />}
        {tab === 'errors'  && <ErrorLogTab />}
        {tab === 'alerts'  && <AlertCenterTab />}
      </div>
    </PageWrapper>
  );
}
