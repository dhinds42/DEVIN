import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plug, RefreshCw, CheckCircle2, XCircle, AlertTriangle,
  Clock, Settings, ExternalLink, Activity, Database, Zap,
  Calendar, List, X, Key, GitBranch, ChevronDown, ChevronUp,
  Globe, Shield, Tag, RotateCcw, ArrowRight, Layers, BookOpen,
} from 'lucide-react';
import {
  useAPIIntegrations,
  type APIIntegration,
  type SyncLog,
  type APIKeyEntry,
  type APISchedule,
  type Endpoint,
} from '../../hooks/useAPIIntegrations';

// ── Source colors ──────────────────────────────────────────────

const SOURCE_COLORS: Record<string, string> = {
  FMCSA:  'bg-blue-50 text-blue-700 border-blue-200',
  BLS:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  FRED:   'bg-amber-50 text-amber-700 border-amber-200',
  CENSUS: 'bg-violet-50 text-violet-700 border-violet-200',
  BEA:    'bg-rose-50 text-rose-700 border-rose-200',
  NHTSA:  'bg-cyan-50 text-cyan-700 border-cyan-200',
  BTS:    'bg-sky-50 text-sky-700 border-sky-200',
  FAA:    'bg-orange-50 text-orange-700 border-orange-200',
  FHWA:   'bg-teal-50 text-teal-700 border-teal-200',
  MARAD:  'bg-indigo-50 text-indigo-700 border-indigo-200',
  PHMSA:  'bg-red-50 text-red-700 border-red-200',
  STB:    'bg-slate-50 text-slate-700 border-slate-200',
};

const CATEGORY_COLORS: Record<string, string> = {
  'Safety & Regulatory':   'bg-red-50 text-red-700',
  'Labor & Workforce':     'bg-emerald-50 text-emerald-700',
  'Economic & Macro':      'bg-amber-50 text-amber-700',
  'Transport Statistics':  'bg-sky-50 text-sky-700',
};

// ── Status badge ──────────────────────────────────────────────

function StatusBadge({ status }: { status: APIIntegration['status'] }) {
  const map = {
    active:       'bg-success-100 text-success-800 border-success-200',
    inactive:     'bg-navy-100 text-navy-600 border-navy-200',
    error:        'bg-red-100 text-red-800 border-red-200',
    rate_limited: 'bg-amber-100 text-amber-800 border-amber-200',
  };
  const labels = { active: 'Active', inactive: 'Inactive', error: 'Error', rate_limited: 'Rate Limited' };
  const dotColors = { active: 'bg-success-500', inactive: 'bg-navy-400', error: 'bg-red-500', rate_limited: 'bg-amber-500' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${map[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColors[status]}`} />
      {labels[status]}
    </span>
  );
}

function KeyStatusBadge({ status }: { status: APIKeyEntry['status'] }) {
  const map: Record<string, string> = {
    active:  'bg-success-50 text-success-700 border-success-200',
    expired: 'bg-amber-50 text-amber-700 border-amber-200',
    revoked: 'bg-red-50 text-red-700 border-red-200',
    pending: 'bg-navy-50 text-navy-600 border-navy-200',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border capitalize ${map[status] ?? map.pending}`}>
      {status}
    </span>
  );
}

// ── Configure modal ───────────────────────────────────────────

interface ConfigModalProps {
  integration: APIIntegration;
  onClose: () => void;
  onSave: (id: string, updates: Parameters<ReturnType<typeof useAPIIntegrations>['saveConfig']>[1]) => Promise<void>;
}

function ConfigModal({ integration, onClose, onSave }: ConfigModalProps) {
  const [scheduleEnabled, setScheduleEnabled] = useState(integration.schedule_enabled);
  const [intervalHours, setIntervalHours] = useState(integration.schedule_interval_hours);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(integration.id, {
        schedule_enabled: scheduleEnabled,
        schedule_interval_hours: intervalHours,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100">
          <div>
            <h3 className="font-bold text-navy-900">{integration.display_name}</h3>
            <p className="text-xs text-navy-500 mt-0.5">Configure sync schedule</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg transition-colors">
            <X size={18} className="text-navy-500" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Key info */}
          {integration.requires_api_key && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2">
              <Key size={14} className="text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-amber-800">API Key Required</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Add secret <code className="font-mono bg-amber-100 px-1 rounded">{integration.source_code}_API_KEY</code> to Supabase Edge Function secrets.
                </p>
                {integration.documentation_url && (
                  <a href={integration.documentation_url} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 mt-1.5 text-xs text-amber-700 font-semibold hover:underline">
                    <ExternalLink size={11} /> Get API key
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-navy-700">Scheduled Sync</p>
                <p className="text-xs text-navy-500">Automatically pull data on a schedule</p>
              </div>
              <button
                onClick={() => setScheduleEnabled(p => !p)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${scheduleEnabled ? 'bg-primary-500' : 'bg-navy-200'}`}
              >
                <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${scheduleEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            {scheduleEnabled && (
              <div>
                <label className="block text-sm font-semibold text-navy-700 mb-1.5">Sync interval</label>
                <select value={intervalHours} onChange={e => setIntervalHours(Number(e.target.value))} className="input w-full">
                  <option value={1}>Every hour</option>
                  <option value={6}>Every 6 hours</option>
                  <option value={12}>Every 12 hours</option>
                  <option value={24}>Daily</option>
                  <option value={168}>Weekly</option>
                  <option value={720}>Monthly</option>
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-navy-100 flex gap-3 justify-end">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary gap-2">
            {saving ? <RefreshCw size={14} className="animate-spin" /> : null}
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Integration card ──────────────────────────────────────────

interface CardProps {
  integration: APIIntegration;
  logs: SyncLog[];
  schedule: APISchedule | null;
  isTestRunning: boolean;
  isSyncRunning: boolean;
  onTest: () => void;
  onSync: () => void;
  onConfigure: () => void;
}

function IntegrationCard({ integration: int, logs, schedule, isTestRunning, isSyncRunning, onTest, onSync, onConfigure }: CardProps) {
  const [logsOpen, setLogsOpen] = useState(false);
  const recentLogs = logs.slice(0, 5);
  const colorClass = SOURCE_COLORS[int.source_code] ?? 'bg-navy-50 text-navy-700 border-navy-200';
  const catColor = CATEGORY_COLORS[int.category ?? ''] ?? 'bg-navy-50 text-navy-600';

  const borderColor = int.status === 'active' ? 'border-l-success-400'
    : int.status === 'error' ? 'border-l-red-400'
    : 'border-l-navy-200';

  return (
    <div className={`card overflow-hidden border-l-4 ${borderColor}`}>
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className={`flex-shrink-0 w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-bold ${colorClass}`}>
              {int.source_code.slice(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-navy-900 text-sm">{int.display_name}</h3>
                <StatusBadge status={int.status} />
              </div>
              {int.category && (
                <span className={`inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${catColor}`}>
                  {int.category}
                </span>
              )}
              <p className="text-xs text-navy-500 mt-1 line-clamp-2">{int.description}</p>
            </div>
          </div>
          <button onClick={onConfigure} className="flex-shrink-0 p-1.5 hover:bg-navy-50 rounded-lg transition-colors text-navy-400 hover:text-navy-700">
            <Settings size={15} />
          </button>
        </div>

        {/* Meta tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {int.auth_type && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-500 px-1.5 py-0.5 rounded">
              <Shield size={9} /> {int.auth_type}
            </span>
          )}
          {int.data_format && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-500 px-1.5 py-0.5 rounded">
              {int.data_format}
            </span>
          )}
          {int.update_frequency && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-500 px-1.5 py-0.5 rounded">
              <Calendar size={9} /> {int.update_frequency}
            </span>
          )}
          {int.rate_limit_per_day != null && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-500 px-1.5 py-0.5 rounded">
              {int.rate_limit_per_day.toLocaleString()}/day
            </span>
          )}
          {int.benchmark_route && (
            <span className="inline-flex items-center gap-1 text-[10px] bg-primary-50 border border-primary-200 text-primary-700 px-1.5 py-0.5 rounded font-semibold">
              <ArrowRight size={9} /> Benchmark Acquisition
            </span>
          )}
        </div>

        {/* Endpoints count */}
        {int.endpoints && int.endpoints.length > 0 && (
          <p className="mt-2 text-[10px] text-navy-400 flex items-center gap-1">
            <Globe size={9} /> {int.endpoints.length} endpoint{int.endpoints.length !== 1 ? 's' : ''} configured
          </p>
        )}

        {/* Stats row */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="bg-navy-50 rounded-lg px-2 py-1.5 text-center">
            <p className="text-sm font-bold text-navy-900">{int.total_records_synced.toLocaleString()}</p>
            <p className="text-[10px] text-navy-500">Synced</p>
          </div>
          <div className="bg-navy-50 rounded-lg px-2 py-1.5 text-center">
            <p className="text-xs font-semibold text-navy-700 truncate">
              {int.last_synced_at ? new Date(int.last_synced_at).toLocaleDateString() : '—'}
            </p>
            <p className="text-[10px] text-navy-500">Last sync</p>
          </div>
          <div className="bg-navy-50 rounded-lg px-2 py-1.5 text-center">
            <div className="flex items-center justify-center gap-1">
              {int.last_test_status === 'success'
                ? <CheckCircle2 size={12} className="text-success-500" />
                : int.last_test_status === 'failed'
                ? <XCircle size={12} className="text-red-500" />
                : <Clock size={12} className="text-navy-400" />}
              <p className="text-xs font-semibold text-navy-700 capitalize">{int.last_test_status ?? 'Never'}</p>
            </div>
            <p className="text-[10px] text-navy-500">Test</p>
          </div>
        </div>

        {/* Error / failure tracking */}
        {(int.error_message || int.consecutive_failures > 0) && (
          <div className="mt-2 flex items-start gap-2 p-2 bg-red-50 border border-red-100 rounded-lg">
            <AlertTriangle size={12} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              {int.consecutive_failures > 0 && (
                <p className="text-[10px] font-semibold text-red-700">{int.consecutive_failures} consecutive failure{int.consecutive_failures !== 1 ? 's' : ''}</p>
              )}
              {int.error_message && (
                <p className="text-[10px] text-red-600 truncate">{int.error_message}</p>
              )}
            </div>
          </div>
        )}

        {/* Schedule from api_schedules */}
        {schedule && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-primary-600">
            <Calendar size={10} />
            <span className="font-semibold capitalize">{schedule.run_frequency}</span>
            <span className="font-mono text-navy-400">{schedule.cron_expression}</span>
            {schedule.next_run && (
              <span className="text-navy-400 ml-auto">next {new Date(schedule.next_run).toLocaleDateString()}</span>
            )}
          </div>
        )}

        {!int.requires_api_key && (
          <p className="mt-1.5 text-[10px] text-success-600 flex items-center gap-1">
            <CheckCircle2 size={9} /> No API key required
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="px-5 pb-4 flex items-center gap-2">
        <button onClick={onTest} disabled={isTestRunning || isSyncRunning}
          className="btn-secondary text-xs gap-1.5 flex-1 disabled:opacity-50">
          {isTestRunning
            ? <><RefreshCw size={12} className="animate-spin" /> Testing…</>
            : <><Zap size={12} /> Test</>}
        </button>
        <button onClick={onSync} disabled={isTestRunning || isSyncRunning}
          className="btn-primary text-xs gap-1.5 flex-1 disabled:opacity-50">
          {isSyncRunning
            ? <><RefreshCw size={12} className="animate-spin" /> Syncing…</>
            : <><RefreshCw size={12} /> Sync Now</>}
        </button>
        <button onClick={() => setLogsOpen(p => !p)} className="btn-ghost text-xs gap-1 px-2.5">
          <List size={12} />
          {recentLogs.length}
          {logsOpen ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
        </button>
      </div>

      {logsOpen && (
        <div className="border-t border-navy-100 px-5 pb-4 pt-3">
          <p className="text-xs font-semibold text-navy-600 mb-2">Recent Activity</p>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-navy-400 italic">No activity yet</p>
          ) : (
            <div className="space-y-1.5">
              {recentLogs.map(log => {
                const c = log.status === 'success' ? 'text-success-600' : log.status === 'failed' ? 'text-red-600' : log.status === 'running' ? 'text-blue-600' : 'text-amber-600';
                const Icon = log.status === 'success' ? CheckCircle2 : log.status === 'failed' ? XCircle : log.status === 'running' ? RefreshCw : AlertTriangle;
                return (
                  <div key={log.id} className="flex items-center justify-between text-xs py-1 border-b border-navy-50 last:border-0">
                    <div className="flex items-center gap-2">
                      <Icon size={11} className={`${c} ${log.status === 'running' ? 'animate-spin' : ''}`} />
                      <span className="text-navy-600 capitalize">{log.operation.replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center gap-3 text-navy-400">
                      {log.records_fetched > 0 && <span>{log.records_fetched} records</span>}
                      {log.duration_ms != null && <span>{(log.duration_ms / 1000).toFixed(1)}s</span>}
                      <span>{new Date(log.created_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Endpoint Browser tab ──────────────────────────────────────

function EndpointBrowserTab({ integrations }: { integrations: APIIntegration[] }) {
  const [selected, setSelected] = useState<string | null>(
    integrations.find(i => i.endpoints && i.endpoints.length > 0)?.id ?? null,
  );
  const int = integrations.find(i => i.id === selected);
  const withEndpoints = integrations.filter(i => i.endpoints && i.endpoints.length > 0);
  const totalEndpoints = integrations.reduce((s, i) => s + (i.endpoints?.length ?? 0), 0);

  return (
    <div className="grid lg:grid-cols-3 gap-5">
      {/* Source list */}
      <div className="card p-1 overflow-hidden">
        <div className="px-4 py-3 border-b border-navy-100">
          <p className="text-xs font-semibold text-navy-600 uppercase tracking-wide">{withEndpoints.length} sources · {totalEndpoints} endpoints</p>
        </div>
        <div className="divide-y divide-navy-50 max-h-[500px] overflow-y-auto">
          {integrations.map(i => {
            const count = i.endpoints?.length ?? 0;
            const colorClass = SOURCE_COLORS[i.source_code] ?? 'bg-navy-50 text-navy-700 border-navy-200';
            return (
              <button key={i.id} onClick={() => setSelected(i.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${selected === i.id ? 'bg-primary-50' : 'hover:bg-navy-50'}`}>
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${colorClass}`}>
                  {i.source_code.slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-navy-800 truncate">{i.display_name}</p>
                  <p className="text-[10px] text-navy-500">{count} endpoint{count !== 1 ? 's' : ''}</p>
                </div>
                {selected === i.id && <div className="w-1.5 h-1.5 rounded-full bg-primary-500 flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Endpoint detail */}
      <div className="lg:col-span-2 space-y-3">
        {int ? (
          <>
            <div className="card p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold ${SOURCE_COLORS[int.source_code] ?? 'bg-navy-50 text-navy-700 border-navy-200'}`}>
                  {int.source_code.slice(0, 2)}
                </div>
                <div>
                  <h3 className="font-bold text-navy-900 text-sm">{int.display_name}</h3>
                  <p className="text-xs text-navy-500">{int.api_base_url}</p>
                </div>
                {int.documentation_url && (
                  <a href={int.documentation_url} target="_blank" rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1.5 text-xs text-primary-600 hover:underline font-medium">
                    <ExternalLink size={12} /> Docs
                  </a>
                )}
              </div>
              {int.benchmark_categories && int.benchmark_categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {int.benchmark_categories.map(c => (
                    <span key={c} className="text-[10px] bg-primary-50 text-primary-700 border border-primary-100 px-1.5 py-0.5 rounded-full font-medium">
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {int.endpoints && int.endpoints.length > 0 ? (
              <div className="space-y-2">
                {(int.endpoints as Endpoint[]).map((ep, idx) => (
                  <div key={idx} className="card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold bg-navy-900 text-white px-1.5 py-0.5 rounded font-mono">
                            {ep.method ?? 'GET'}
                          </span>
                          <span className="text-xs font-bold text-navy-800">{ep.name}</span>
                        </div>
                        <code className="text-[10px] font-mono text-primary-600 bg-primary-50 px-2 py-0.5 rounded block truncate">
                          {int.api_base_url}{ep.path}
                        </code>
                        {ep.description && (
                          <p className="text-[10px] text-navy-500 mt-1.5">{ep.description}</p>
                        )}
                      </div>
                    </div>
                    {ep.params && Object.keys(ep.params).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {Object.entries(ep.params).map(([k, v]) => (
                          <span key={k} className="text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-600 px-1.5 py-0.5 rounded">
                            {k}: <span className="text-navy-400">{v}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="card p-8 text-center text-navy-400">
                <Globe size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No endpoints configured for this source.</p>
              </div>
            )}
          </>
        ) : (
          <div className="card p-12 text-center text-navy-400">
            <Globe size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">Select a source to browse its endpoints.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Key Manager tab ───────────────────────────────────────────

function KeyManagerTab({ keyManager, integrations }: { keyManager: APIKeyEntry[]; integrations: APIIntegration[] }) {
  const intMap = Object.fromEntries(integrations.map(i => [i.id, i]));

  const pendingCount = keyManager.filter(k => k.status === 'pending').length;
  const activeCount  = keyManager.filter(k => k.status === 'active').length;
  const noKeyRequired = integrations.filter(i => !i.requires_api_key).length;

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Active Keys',      value: activeCount,  color: 'text-success-600', bg: 'bg-success-50' },
          { label: 'Pending Config',   value: pendingCount, color: 'text-amber-600',   bg: 'bg-amber-50' },
          { label: 'No Key Required',  value: noKeyRequired, color: 'text-navy-600',   bg: 'bg-navy-50' },
        ].map(s => (
          <div key={s.label} className="card px-4 py-3 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.bg}`}>
              <Key size={15} className={s.color} />
            </div>
            <div>
              <p className="text-xl font-bold text-navy-900">{s.value}</p>
              <p className="text-xs text-navy-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Setup instructions */}
      <div className="card p-4 bg-amber-50 border-amber-200">
        <div className="flex items-start gap-3">
          <Shield size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-900">API Keys are stored as Supabase Edge Function Secrets</p>
            <p className="text-xs text-amber-700 mt-1">
              Never store raw API keys in the database. Add each key to your Supabase project under
              Project Settings → Edge Functions → Secrets using the secret name shown below.
            </p>
          </div>
        </div>
      </div>

      {/* Key table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-navy-50 border-b border-navy-100 text-left">
                {['Source', 'Provider', 'Secret Name', 'Auth Type', 'Status', 'Last Tested', 'Notes'].map(h => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-navy-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {keyManager.map(k => {
                const int = intMap[k.source_id];
                const colorClass = SOURCE_COLORS[int?.source_code ?? ''] ?? 'bg-navy-50 text-navy-700 border-navy-200';
                return (
                  <tr key={k.id} className="hover:bg-navy-50/50 transition-colors">
                    <td className="px-4 py-3">
                      {int && (
                        <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-bold ${colorClass}`}>
                          {int.source_code}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-700 max-w-[180px]">
                      <p className="font-medium truncate">{k.provider_name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-[11px] font-mono bg-navy-50 border border-navy-200 text-navy-700 px-2 py-0.5 rounded">
                        {k.secret_name ?? '—'}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-500">
                      {int?.auth_type ?? '—'}
                    </td>
                    <td className="px-4 py-3">
                      <KeyStatusBadge status={k.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-500">
                      {k.last_tested ? new Date(k.last_tested).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-500 max-w-[220px]">
                      <p className="truncate" title={k.notes ?? ''}>{k.notes ?? '—'}</p>
                    </td>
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

// ── Schedules tab ─────────────────────────────────────────────

function SchedulesTab({ schedules, integrations }: { schedules: APISchedule[]; integrations: APIIntegration[] }) {
  const intMap = Object.fromEntries(integrations.map(i => [i.id, i]));

  const activeCount  = schedules.filter(s => s.status === 'active').length;
  const totalRuns    = schedules.reduce((sum, s) => sum + s.run_count, 0);
  const totalFails   = schedules.reduce((sum, s) => sum + s.failure_count, 0);

  const freqOrder: Record<string, number> = { hourly: 0, daily: 1, weekly: 2, monthly: 3, on_demand: 4 };
  const sorted = [...schedules].sort((a, b) => (freqOrder[a.run_frequency] ?? 5) - (freqOrder[b.run_frequency] ?? 5));

  const freqColor: Record<string, string> = {
    hourly:    'bg-red-50 text-red-700 border-red-200',
    daily:     'bg-orange-50 text-orange-700 border-orange-200',
    weekly:    'bg-amber-50 text-amber-700 border-amber-200',
    monthly:   'bg-blue-50 text-blue-700 border-blue-200',
    on_demand: 'bg-navy-50 text-navy-600 border-navy-200',
  };

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Active Schedules', value: activeCount, icon: Calendar, color: 'text-primary-600', bg: 'bg-primary-50' },
          { label: 'Total Runs',       value: totalRuns,   icon: RotateCcw, color: 'text-success-600', bg: 'bg-success-50' },
          { label: 'Total Failures',   value: totalFails,  icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
        ].map(s => (
          <div key={s.label} className="card px-4 py-3 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.bg}`}>
              <s.icon size={15} className={s.color} />
            </div>
            <div>
              <p className="text-xl font-bold text-navy-900">{s.value}</p>
              <p className="text-xs text-navy-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-navy-50 border-b border-navy-100 text-left">
                {['Source', 'Frequency', 'Cron', 'Next Run', 'Last Run', 'Status', 'Runs', 'Failures'].map(h => (
                  <th key={h} className="px-4 py-3 text-xs font-semibold text-navy-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {sorted.map(s => {
                const int = intMap[s.api_id];
                const colorClass = SOURCE_COLORS[int?.source_code ?? ''] ?? 'bg-navy-50 text-navy-700 border-navy-200';
                const fc = freqColor[s.run_frequency] ?? 'bg-navy-50 text-navy-600 border-navy-200';
                return (
                  <tr key={s.id} className="hover:bg-navy-50/50 transition-colors">
                    <td className="px-4 py-3">
                      {int && (
                        <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-bold ${colorClass}`}>
                          {int.source_code}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wide ${fc}`}>
                        {s.run_frequency}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-[11px] font-mono text-navy-600 bg-navy-50 px-1.5 py-0.5 rounded">
                        {s.cron_expression ?? '—'}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-600">
                      {s.next_run ? new Date(s.next_run).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-navy-500">
                      {s.last_run ? new Date(s.last_run).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${s.status === 'active' ? 'text-success-600' : 'text-navy-500'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${s.status === 'active' ? 'bg-success-500' : 'bg-navy-300'}`} />
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-navy-700 text-right">{s.run_count}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-sm font-semibold ${s.failure_count > 0 ? 'text-red-600' : 'text-navy-400'}`}>
                        {s.failure_count}
                      </span>
                    </td>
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

// ── Sync Logs tab ─────────────────────────────────────────────

function LogRow({ log }: { log: SyncLog }) {
  const statusColor = log.status === 'success' ? 'text-success-600' : log.status === 'failed' ? 'text-red-600' : log.status === 'running' ? 'text-blue-600' : 'text-amber-600';
  const StatusIcon = log.status === 'success' ? CheckCircle2 : log.status === 'failed' ? XCircle : log.status === 'running' ? RefreshCw : AlertTriangle;
  return (
    <tr className="border-b border-navy-50 hover:bg-navy-50/50 transition-colors">
      <td className="px-4 py-2.5 text-xs font-mono text-navy-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
      <td className="px-4 py-2.5">
        <span className="text-xs font-semibold bg-primary-50 text-primary-700 px-2 py-0.5 rounded">{log.source_code}</span>
      </td>
      <td className="px-4 py-2.5 text-xs text-navy-600 capitalize">{log.operation.replace('_', ' ')}</td>
      <td className="px-4 py-2.5">
        <span className={`flex items-center gap-1 text-xs font-semibold ${statusColor}`}>
          <StatusIcon size={12} className={log.status === 'running' ? 'animate-spin' : ''} />
          {log.status}
        </span>
      </td>
      <td className="px-4 py-2.5 text-sm text-navy-700 text-right">{log.records_fetched > 0 ? log.records_fetched.toLocaleString() : '—'}</td>
      <td className="px-4 py-2.5 text-xs text-navy-500 text-right">{log.duration_ms != null ? `${(log.duration_ms / 1000).toFixed(1)}s` : '—'}</td>
      <td className="px-4 py-2.5 text-xs text-red-600 max-w-xs truncate">{log.error_message ?? ''}</td>
    </tr>
  );
}

// ── Page ──────────────────────────────────────────────────────

type Tab = 'integrations' | 'endpoints' | 'keys' | 'schedules' | 'logs';

const TABS: { key: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { key: 'integrations', label: 'Integrations',     icon: Plug },
  { key: 'endpoints',    label: 'Endpoint Browser',  icon: Globe },
  { key: 'keys',         label: 'Key Manager',       icon: Key },
  { key: 'schedules',    label: 'Schedules',          icon: GitBranch },
  { key: 'logs',         label: 'Sync Logs',          icon: Activity },
];

export default function APIIntegrationCenterPage() {
  const navigate = useNavigate();
  const {
    integrations, logs, keyManager, schedules,
    loading, error, activeOps, callProxy, saveConfig,
    logsForIntegration, scheduleForIntegration, refresh,
  } = useAPIIntegrations();

  const [configTarget, setConfigTarget] = useState<APIIntegration | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('integrations');
  const [opFeedback, setOpFeedback] = useState<{ msg: string; ok: boolean } | null>(null);

  const handleOp = async (id: string, op: 'test' | 'sync') => {
    const result = await callProxy(id, op);
    setOpFeedback({
      ok: result.success,
      msg: result.success
        ? op === 'test' ? 'Connection successful'
          : `Synced ${result.records ?? 0} records in ${((result.durationMs ?? 0) / 1000).toFixed(1)}s`
        : result.error ?? 'Operation failed',
    });
    setTimeout(() => setOpFeedback(null), 4000);
  };

  const activeCount   = integrations.filter(i => i.status === 'active').length;
  const errorCount    = integrations.filter(i => i.status === 'error').length;
  const totalEndpoints = integrations.reduce((s, i) => s + (i.endpoints?.length ?? 0), 0);
  const scheduledCount = schedules.filter(s => s.status === 'active').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-3">
        <RefreshCw size={22} className="text-primary-500 animate-spin" />
        <span className="text-navy-500 font-medium">Loading API Integration Center…</span>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Toast */}
      {opFeedback && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-fade-in ${opFeedback.ok ? 'bg-success-50 border-success-200 text-success-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {opFeedback.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          <span className="text-sm font-medium">{opFeedback.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
            <Layers size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">API Integration Center</h1>
            <p className="text-navy-500 text-sm mt-0.5">
              {integrations.length} sources · {totalEndpoints} endpoints · {scheduledCount} active schedules
            </p>
          </div>
        </div>
        <button onClick={refresh} className="btn-secondary gap-2 self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Active Sources',    value: activeCount,                        icon: CheckCircle2, color: 'text-success-600', bg: 'bg-success-50' },
          { label: 'Errors',            value: errorCount,                         icon: XCircle,      color: 'text-red-600',     bg: 'bg-red-50' },
          { label: 'Total Endpoints',   value: totalEndpoints,                     icon: Globe,        color: 'text-primary-600', bg: 'bg-primary-50' },
          { label: 'Active Schedules',  value: scheduledCount,                     icon: Calendar,     color: 'text-amber-600',   bg: 'bg-amber-50' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card px-4 py-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.bg}`}>
                <Icon size={18} className={s.color} />
              </div>
              <div>
                <p className="text-xl font-bold text-navy-900">{s.value}</p>
                <p className="text-xs text-navy-500">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Source Audit Framework link */}
      <button
        onClick={() => navigate('/benchmarks/source-audit')}
        className="w-full flex items-center gap-3 p-4 bg-teal-50 border border-teal-200 rounded-xl hover:bg-teal-100 transition-colors text-left group"
      >
        <div className="w-9 h-9 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <BookOpen size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-teal-800">TBHI Source Audit Framework</p>
          <p className="text-xs text-teal-600">Audit API availability, reliability scores, access methods, and refresh cadences for all TBHI data sources.</p>
        </div>
        <ArrowRight size={16} className="text-teal-600 group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Feed Health Monitor link */}
      <button
        onClick={() => navigate('/benchmarks/feed-health')}
        className="w-full flex items-center gap-3 p-4 bg-sky-50 border border-sky-200 rounded-xl hover:bg-sky-100 transition-colors text-left group"
      >
        <div className="w-9 h-9 bg-sky-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Activity size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-sky-800">Feed Health Monitor</p>
          <p className="text-xs text-sky-600">Monitor real-time and batch feed status, detect stale sources, track sync failures, and resolve high-priority data pipeline issues.</p>
        </div>
        <ArrowRight size={16} className="text-sky-600 group-hover:translate-x-1 transition-transform" />
      </button>

      {/* API Vault & Monitoring link */}
      <button
        onClick={() => navigate('/engines/api-vault')}
        className="w-full flex items-center gap-3 p-4 bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800 transition-colors text-left group"
      >
        <div className="w-9 h-9 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
          <Key size={16} className="text-slate-200" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white">API Vault &amp; Monitoring</p>
          <p className="text-xs text-slate-400">Secure key registry with rotation tracking, provider health dashboards, rate limit alerts, and file-based data ingestion.</p>
        </div>
        <ArrowRight size={16} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
      </button>

      {/* API Key Vault Module link */}
      <button
        onClick={() => navigate('/engines/api-keys')}
        className="w-full flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors text-left group"
      >
        <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Key size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-emerald-800">API Key Vault Module</p>
          <p className="text-xs text-emerald-600">Admin-only key management with test console, health &amp; usage dashboards, error log, and schedule manager — keys are vault-secured.</p>
        </div>
        <ArrowRight size={16} className="text-emerald-600 group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Tabs */}
      <div className="border-b border-navy-100">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(t => {
            const Icon = t.icon;
            const badge = t.key === 'logs' && logs.length > 0 ? logs.length
              : t.key === 'keys' && keyManager.filter(k => k.status === 'pending').length > 0
              ? keyManager.filter(k => k.status === 'pending').length
              : 0;
            return (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === t.key ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'
                }`}>
                <Icon size={15} /> {t.label}
                {badge > 0 && (
                  <span className="text-xs bg-navy-100 text-navy-600 rounded-full px-1.5 py-0.5 ml-1">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab panels */}
      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {integrations.map(int => (
            <IntegrationCard
              key={int.id}
              integration={int}
              logs={logsForIntegration(int.id)}
              schedule={scheduleForIntegration(int.id)}
              isTestRunning={activeOps[int.id] === 'test'}
              isSyncRunning={activeOps[int.id] === 'sync'}
              onTest={() => handleOp(int.id, 'test')}
              onSync={() => handleOp(int.id, 'sync')}
              onConfigure={() => setConfigTarget(int)}
            />
          ))}
        </div>
      )}

      {activeTab === 'endpoints' && <EndpointBrowserTab integrations={integrations} />}
      {activeTab === 'keys'      && <KeyManagerTab keyManager={keyManager} integrations={integrations} />}
      {activeTab === 'schedules' && <SchedulesTab schedules={schedules} integrations={integrations} />}

      {activeTab === 'logs' && (
        <div className="card overflow-hidden">
          {logs.length === 0 ? (
            <div className="p-12 text-center">
              <Activity size={32} className="text-navy-300 mx-auto mb-3" />
              <p className="text-navy-500 font-medium">No sync activity yet</p>
              <p className="text-navy-400 text-sm mt-1">Run a test or sync from an integration card to see logs here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-navy-50 border-b border-navy-100 text-left">
                    {['Time','Source','Operation','Status','Records','Duration','Error'].map(h => (
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-navy-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>{logs.map(log => <LogRow key={log.id} log={log} />)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {configTarget && (
        <ConfigModal
          integration={configTarget}
          onClose={() => setConfigTarget(null)}
          onSave={async (id, updates) => { await saveConfig(id, updates); setConfigTarget(null); }}
        />
      )}
    </div>
  );
}
