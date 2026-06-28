import { useState, useMemo } from 'react';
import {
  Cpu, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Clock,
  Activity, Database, Calendar, BarChart2, Settings, Play, RotateCcw,
  Plus, X, ChevronDown, ChevronUp, Filter, Search, DollarSign,
  Wifi, WifiOff, Shield, Key, Globe, Zap, TrendingUp, Check,
  Eye, EyeOff, Edit2, Save,
} from 'lucide-react';
import { useAPISourceCatalog, type APISource } from '../../hooks/useAPISourceCatalog';
import { PageWrapper, StatCard } from '../../components/benchmark/BenchmarkShared';

// ── Types ─────────────────────────────────────────────────────────────────────

type TabId = 'catalog' | 'health' | 'scheduler' | 'usage' | 'costs';

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string | null) {
  if (!iso) return 'Never';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function ScoreBar({ value, max = 10 }: { value: number | null; max?: number }) {
  if (value === null) return <span className="text-xs text-navy-400">—</span>;
  const pct = (value / max) * 100;
  const color = pct >= 70 ? 'bg-success-500' : pct >= 45 ? 'bg-warning-500' : 'bg-error-500';
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 bg-navy-100 rounded-full h-1.5 flex-shrink-0">
        <div className={`${color} h-1.5 rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-navy-700">{value.toFixed(1)}</span>
    </div>
  );
}

function AuthBadge({ authType }: { authType: APISource['auth_type'] }) {
  const map: Record<string, { label: string; icon: React.ElementType; cls: string }> = {
    api_key:          { label: 'API Key',        icon: Key,    cls: 'bg-primary-100 text-primary-700' },
    oauth:            { label: 'OAuth',           icon: Shield, cls: 'bg-accent-100 text-accent-700' },
    bearer_token:     { label: 'Bearer Token',    icon: Key,    cls: 'bg-warning-100 text-warning-700' },
    username_password:{ label: 'User/Pass',       icon: Shield, cls: 'bg-error-100 text-error-700' },
    none:             { label: 'No Auth',         icon: Globe,  cls: 'bg-navy-100 text-navy-500' },
  };
  const cfg = authType ? map[authType] : map.none;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${cfg.cls}`}>
      <Icon size={10} />{cfg.label}
    </span>
  );
}

function StatusDot({ status }: { status: APISource['last_test_status'] }) {
  if (status === 'success') return <div className="w-2 h-2 rounded-full bg-success-500" title="Success" />;
  if (status === 'failed')  return <div className="w-2 h-2 rounded-full bg-error-500" title="Failed" />;
  if (status === 'timeout') return <div className="w-2 h-2 rounded-full bg-warning-500" title="Timeout" />;
  if (status === 'pending') return <div className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" title="Pending" />;
  return <div className="w-2 h-2 rounded-full bg-navy-300" title="Not tested" />;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Safety & Regulatory':  'bg-error-100 text-error-700',
  'Labor & Workforce':    'bg-success-100 text-success-700',
  'Economic & Macro':     'bg-warning-100 text-warning-700',
  'Transport Statistics': 'bg-primary-100 text-primary-700',
};

const AUTH_OPTIONS: { value: APISource['auth_type']; label: string }[] = [
  { value: 'none',             label: 'No Authentication' },
  { value: 'api_key',          label: 'API Key' },
  { value: 'oauth',            label: 'OAuth' },
  { value: 'bearer_token',     label: 'Bearer Token' },
  { value: 'username_password',label: 'Username / Password' },
];

const FREQ_OPTIONS = ['realtime','hourly','daily','weekly','monthly','quarterly','annual','on_demand'];

// ── Add Source Modal ──────────────────────────────────────────────────────────

interface AddSourceModalProps {
  onClose: () => void;
  onSave: (payload: Partial<APISource>) => Promise<{ error: unknown }>;
  saving: boolean;
}

function AddSourceModal({ onClose, onSave, saving }: AddSourceModalProps) {
  const [form, setForm] = useState<Partial<APISource>>({
    source_name: '',
    provider_name: '',
    transportation_mode: '',
    api_available: true,
    authentication_required: false,
    auth_type: 'none',
    base_url: '',
    endpoint: '',
    refresh_frequency: 'monthly',
    active_status: true,
    priority_score: 5,
    reliability_score: 5,
    description: '',
    category: '',
    data_format: 'JSON',
    rate_limit_per_day: null,
  });
  const [error, setError] = useState<string | null>(null);

  const f = (k: keyof APISource, v: unknown) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    if (!form.source_name?.trim() || !form.provider_name?.trim()) {
      setError('Source name and provider name are required.');
      return;
    }
    const { error: err } = await onSave(form);
    if (err) { setError(String(err)); return; }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-navy-200">
          <h2 className="text-lg font-bold text-navy-900">Add API Source</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg"><X size={18} /></button>
        </div>
        <div className="p-6 space-y-4">
          {error && <div className="bg-error-50 border border-error-200 rounded-lg p-3 text-sm text-error-700">{error}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="input-label">Source Name <span className="text-error-500">*</span></label>
              <input className="input-field" value={form.source_name ?? ''} onChange={e => f('source_name', e.target.value)} placeholder="e.g. FMCSA Motor Carrier Safety Data" />
            </div>
            <div>
              <label className="input-label">Provider <span className="text-error-500">*</span></label>
              <input className="input-field" value={form.provider_name ?? ''} onChange={e => f('provider_name', e.target.value)} placeholder="e.g. Federal Motor Carrier Safety Administration" />
            </div>
            <div>
              <label className="input-label">Category</label>
              <select className="input-field" value={form.category ?? ''} onChange={e => f('category', e.target.value)}>
                <option value="">— Select —</option>
                {['Safety & Regulatory','Labor & Workforce','Economic & Macro','Transport Statistics'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Transportation Mode</label>
              <select className="input-field" value={form.transportation_mode ?? ''} onChange={e => f('transportation_mode', e.target.value)}>
                <option value="">All Modes</option>
                {['trucking','rail','maritime','air','pipeline','intermodal','all_modes'].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Refresh Frequency</label>
              <select className="input-field" value={form.refresh_frequency ?? 'monthly'} onChange={e => f('refresh_frequency', e.target.value as APISource['refresh_frequency'])}>
                {FREQ_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="input-label">Base URL</label>
              <input className="input-field" value={form.base_url ?? ''} onChange={e => f('base_url', e.target.value)} placeholder="https://api.example.gov" />
            </div>
            <div className="col-span-2">
              <label className="input-label">Endpoint Path</label>
              <input className="input-field" value={form.endpoint ?? ''} onChange={e => f('endpoint', e.target.value)} placeholder="/data/series" />
            </div>
            <div>
              <label className="input-label">Authentication</label>
              <select className="input-field" value={form.auth_type ?? 'none'} onChange={e => {
                const v = e.target.value as APISource['auth_type'];
                f('auth_type', v);
                f('authentication_required', v !== 'none');
              }}>
                {AUTH_OPTIONS.map(o => <option key={o.value} value={o.value ?? ''}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Data Format</label>
              <select className="input-field" value={form.data_format ?? 'JSON'} onChange={e => f('data_format', e.target.value)}>
                {['JSON','XML','CSV','XLSX','REST','GraphQL'].map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Priority Score (0–10)</label>
              <input type="number" step="0.5" min="0" max="10" className="input-field" value={form.priority_score ?? 5} onChange={e => f('priority_score', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="input-label">Daily Rate Limit</label>
              <input type="number" className="input-field" value={form.rate_limit_per_day ?? ''} onChange={e => f('rate_limit_per_day', e.target.value ? parseInt(e.target.value) : null)} placeholder="e.g. 1000" />
            </div>
            <div className="col-span-2">
              <label className="input-label">Description</label>
              <textarea className="input-field resize-none" rows={2} value={form.description ?? ''} onChange={e => f('description', e.target.value)} />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 p-6 border-t border-navy-200">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary gap-2">
            {saving ? <><RefreshCw size={14} className="animate-spin" /> Saving…</> : <><Save size={14} /> Add Source</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Catalog Tab ───────────────────────────────────────────────────────────────

function CatalogTab({
  sources, loading, saving, onTest, onSync, onToggle, onCreate, onUpdate, testing, syncing,
}: {
  sources: APISource[];
  loading: boolean;
  saving: boolean;
  onTest: (id: string) => Promise<{ ok: boolean; message: string; durationMs: number }>;
  onSync: (id: string) => Promise<{ ok: boolean; records: number; message: string }>;
  onToggle: (id: string, active: boolean) => Promise<void>;
  onCreate: (payload: Partial<APISource>) => Promise<{ error: unknown }>;
  onUpdate: (id: string, payload: Partial<APISource>) => Promise<{ error: unknown }>;
  testing: Record<string, boolean>;
  syncing: Record<string, boolean>;
}) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterAuth, setFilterAuth] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [syncResults, setSyncResults] = useState<Record<string, { ok: boolean; records: number; message: string }>>({});

  const filtered = useMemo(() => sources.filter(s => {
    if (search && !s.source_name.toLowerCase().includes(search.toLowerCase()) && !s.provider_name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterMode && s.transportation_mode !== filterMode) return false;
    if (filterCategory && s.category !== filterCategory) return false;
    if (filterAuth && s.auth_type !== filterAuth) return false;
    return true;
  }), [sources, search, filterMode, filterCategory, filterAuth]);

  const modes = [...new Set(sources.map(s => s.transportation_mode).filter(Boolean))];
  const categories = [...new Set(sources.map(s => s.category).filter(Boolean))];

  const handleTest = async (id: string) => {
    const result = await onTest(id);
    setTestResults(prev => ({ ...prev, [id]: result }));
  };

  const handleSync = async (id: string) => {
    const result = await onSync(id);
    setSyncResults(prev => ({ ...prev, [id]: result }));
  };

  return (
    <div className="space-y-4">
      {showAdd && (
        <AddSourceModal
          onClose={() => setShowAdd(false)}
          onSave={onCreate}
          saving={saving}
        />
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input
            type="text"
            className="input-field pl-8 py-2 text-sm"
            placeholder="Search sources…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="input-field py-2 text-sm w-40" value={filterMode} onChange={e => setFilterMode(e.target.value)}>
          <option value="">All Modes</option>
          {modes.map(m => <option key={m} value={m!}>{m}</option>)}
        </select>
        <select className="input-field py-2 text-sm w-44" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c!}>{c}</option>)}
        </select>
        <select className="input-field py-2 text-sm w-40" value={filterAuth} onChange={e => setFilterAuth(e.target.value)}>
          <option value="">All Auth Types</option>
          {AUTH_OPTIONS.map(o => <option key={o.value} value={o.value ?? ''}>{o.label}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-sm text-navy-500">{filtered.length} sources</span>
          <button onClick={() => setShowAdd(true)} className="btn-primary text-xs gap-1.5">
            <Plus size={13} /> Add Source
          </button>
        </div>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="h-20 bg-navy-100 animate-pulse rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <Cpu size={32} className="mx-auto text-navy-300 mb-3" />
          <p className="text-sm text-navy-500">No API sources match your filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(s => {
            const isExpanded = expandedId === s.source_id;
            const testResult = testResults[s.source_id];
            const syncResult = syncResults[s.source_id];
            const isTesting = testing[s.source_id];
            const isSyncing = syncing[s.source_id];

            return (
              <div key={s.source_id} className={`card overflow-hidden transition-all ${!s.active_status ? 'opacity-60' : ''}`}>
                {/* Main row */}
                <div className="flex items-center gap-4 p-4">
                  {/* Status indicator */}
                  <div className="flex-shrink-0">
                    <StatusDot status={s.last_test_status} />
                  </div>

                  {/* Name & meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-navy-900">{s.source_name}</p>
                      {s.category && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[s.category] ?? 'bg-navy-100 text-navy-600'}`}>
                          {s.category}
                        </span>
                      )}
                      <AuthBadge authType={s.auth_type} />
                      {!s.api_available && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-navy-100 text-navy-500">No API</span>
                      )}
                    </div>
                    <p className="text-xs text-navy-400 mt-0.5">
                      {s.provider_name}
                      {s.transportation_mode && <> · <span className="capitalize">{s.transportation_mode.replace(/_/g, ' ')}</span></>}
                      {s.refresh_frequency && <> · {s.refresh_frequency}</>}
                      {s.last_synced_at && <> · Last sync {timeAgo(s.last_synced_at)}</>}
                    </p>
                  </div>

                  {/* Scores */}
                  <div className="hidden lg:flex items-center gap-6 flex-shrink-0">
                    <div className="text-center">
                      <p className="text-[10px] text-navy-400 mb-1">Priority</p>
                      <ScoreBar value={s.priority_score} />
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-navy-400 mb-1">Reliability</p>
                      <ScoreBar value={s.reliability_score} />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-bold text-navy-700">{s.total_records_synced.toLocaleString()}</p>
                      <p className="text-[10px] text-navy-400">records</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleTest(s.source_id)}
                      disabled={isTesting || !s.active_status}
                      className="btn-secondary text-xs py-1.5 px-2.5 gap-1"
                      title="Test Connection"
                    >
                      {isTesting ? <RefreshCw size={12} className="animate-spin" /> : <Wifi size={12} />}
                      {isTesting ? 'Testing…' : 'Test'}
                    </button>
                    <button
                      onClick={() => handleSync(s.source_id)}
                      disabled={isSyncing || !s.active_status || !s.api_available}
                      className="btn-secondary text-xs py-1.5 px-2.5 gap-1"
                      title="Sync Now"
                    >
                      {isSyncing ? <RefreshCw size={12} className="animate-spin" /> : <Play size={12} />}
                      {isSyncing ? 'Syncing…' : 'Sync'}
                    </button>
                    <button
                      onClick={() => onToggle(s.source_id, !s.active_status)}
                      className={`text-xs py-1.5 px-2.5 rounded-lg border transition-colors gap-1 inline-flex items-center ${
                        s.active_status
                          ? 'border-error-200 text-error-600 hover:bg-error-50'
                          : 'border-success-200 text-success-600 hover:bg-success-50'
                      }`}
                      title={s.active_status ? 'Deactivate' : 'Activate'}
                    >
                      {s.active_status ? <EyeOff size={12} /> : <Eye size={12} />}
                      {s.active_status ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : s.source_id)}
                      className="btn-ghost text-xs py-1.5 px-2.5"
                    >
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {/* Inline result banners */}
                {testResult && !isExpanded && (
                  <div className={`px-4 pb-3 flex items-center gap-2 text-xs ${testResult.ok ? 'text-success-700' : 'text-error-700'}`}>
                    {testResult.ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {testResult.message}
                  </div>
                )}
                {syncResult && !isExpanded && (
                  <div className={`px-4 pb-3 flex items-center gap-2 text-xs ${syncResult.ok ? 'text-success-700' : 'text-error-700'}`}>
                    {syncResult.ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {syncResult.message}
                  </div>
                )}

                {/* Expanded detail panel */}
                {isExpanded && (
                  <div className="border-t border-navy-100 p-4 bg-navy-50/50">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Base URL</p>
                        <p className="font-medium text-navy-800 break-all text-xs">{s.base_url ?? '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Endpoint</p>
                        <p className="font-medium text-navy-800 text-xs">{s.endpoint ?? '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Rate Limit</p>
                        <p className="font-medium text-navy-800">{s.rate_limit_per_day ? `${s.rate_limit_per_day.toLocaleString()}/day` : 'Unlimited'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Consecutive Failures</p>
                        <p className={`font-semibold ${s.consecutive_failures > 0 ? 'text-error-600' : 'text-success-600'}`}>
                          {s.consecutive_failures} / {s.retry_max_attempts}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Total API Calls</p>
                        <p className="font-medium text-navy-800">{s.total_api_calls.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Total Records Synced</p>
                        <p className="font-medium text-navy-800">{s.total_records_synced.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Last Tested</p>
                        <p className="font-medium text-navy-800">{timeAgo(s.last_tested_at)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-navy-500 mb-1">Data Format</p>
                        <p className="font-medium text-navy-800">{s.data_format ?? '—'}</p>
                      </div>
                    </div>
                    {s.description && <p className="text-sm text-navy-600 mb-3">{s.description}</p>}
                    {s.last_test_message && (
                      <div className={`text-xs p-2.5 rounded-lg ${s.last_test_status === 'success' ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700'}`}>
                        {s.last_test_message}
                      </div>
                    )}
                    {testResult && (
                      <div className={`mt-2 text-xs p-2.5 rounded-lg flex items-center gap-2 ${testResult.ok ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700'}`}>
                        {testResult.ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {testResult.message}
                      </div>
                    )}
                    {syncResult && (
                      <div className={`mt-2 text-xs p-2.5 rounded-lg flex items-center gap-2 ${syncResult.ok ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700'}`}>
                        {syncResult.ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {syncResult.message}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Health Monitor Tab ────────────────────────────────────────────────────────

function HealthMonitorTab({
  sources, onTest, onRetry, testing, syncing,
}: {
  sources: APISource[];
  onTest: (id: string) => Promise<{ ok: boolean; message: string; durationMs: number }>;
  onRetry: () => Promise<void>;
  testing: Record<string, boolean>;
  syncing: Record<string, boolean>;
}) {
  const [retrying, setRetrying] = useState(false);
  const [results, setResults] = useState<Record<string, { ok: boolean; message: string; durationMs: number }>>({});

  const active = sources.filter(s => s.active_status);
  const failed = sources.filter(s => s.active_status && (s.last_test_status === 'failed' || s.last_test_status === 'timeout'));
  const healthy = sources.filter(s => s.active_status && s.last_test_status === 'success');
  const untested = sources.filter(s => s.active_status && !s.last_test_status);
  const successRate = active.length > 0 ? Math.round(healthy.length / active.length * 100) : 0;

  const handleRetry = async () => {
    setRetrying(true);
    await onRetry();
    setRetrying(false);
  };

  const handleTest = async (id: string) => {
    const result = await onTest(id);
    setResults(prev => ({ ...prev, [id]: result }));
  };

  return (
    <div className="space-y-6">
      {/* Health overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Healthy" value={healthy.length} icon={CheckCircle2} iconColor="text-success-600" iconBg="bg-success-100" subtitle="passing tests" />
        <StatCard title="Failed" value={failed.length} icon={XCircle} iconColor="text-error-600" iconBg="bg-error-100" subtitle="failing sources" />
        <StatCard title="Untested" value={untested.length} icon={Clock} iconColor="text-warning-600" iconBg="bg-warning-100" subtitle="never tested" />
        <StatCard title="Success Rate" value={`${successRate}%`} icon={TrendingUp} iconColor="text-primary-600" iconBg="bg-primary-100" subtitle="of active sources" />
      </div>

      {/* Health actions */}
      <div className="card p-5 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-navy-900">Retry Failed Sources</p>
          <p className="text-xs text-navy-500 mt-0.5">{failed.length} source{failed.length !== 1 ? 's' : ''} currently failing. Retry all with backoff.</p>
        </div>
        <button
          onClick={handleRetry}
          disabled={retrying || failed.length === 0}
          className="btn-primary gap-2"
        >
          {retrying ? <RefreshCw size={15} className="animate-spin" /> : <RotateCcw size={15} />}
          {retrying ? 'Retrying…' : `Retry ${failed.length} Failed`}
        </button>
      </div>

      {/* Source health list */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-navy-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-navy-900">Source Health Status</h3>
          <span className="text-xs text-navy-400">{active.length} active sources</span>
        </div>
        <div className="divide-y divide-navy-100">
          {active.map(s => {
            const result = results[s.source_id];
            const isTesting = testing[s.source_id];
            return (
              <div key={s.source_id} className="flex items-center gap-4 px-5 py-3">
                <StatusDot status={result ? (result.ok ? 'success' : 'failed') : s.last_test_status} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-900 truncate">{s.source_name}</p>
                  <p className="text-xs text-navy-400">
                    {result ? result.message : (s.last_test_message ?? `Last test: ${timeAgo(s.last_tested_at)}`)}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {s.consecutive_failures > 0 && (
                    <span className="text-xs text-error-600 bg-error-50 px-2 py-0.5 rounded-full">
                      {s.consecutive_failures} fail{s.consecutive_failures !== 1 ? 's' : ''}
                    </span>
                  )}
                  <button
                    onClick={() => handleTest(s.source_id)}
                    disabled={isTesting}
                    className="btn-secondary text-xs py-1.5 px-2.5 gap-1"
                  >
                    {isTesting ? <RefreshCw size={11} className="animate-spin" /> : <Wifi size={11} />}
                    {isTesting ? 'Testing…' : 'Test'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Scheduler Tab ─────────────────────────────────────────────────────────────

function SchedulerTab({ sources, onSync, syncing }: {
  sources: APISource[];
  onSync: (id: string) => Promise<{ ok: boolean; records: number; message: string }>;
  syncing: Record<string, boolean>;
}) {
  const [results, setResults] = useState<Record<string, string>>({});

  const handleSync = async (id: string) => {
    const result = await onSync(id);
    setResults(prev => ({ ...prev, [id]: result.message }));
  };

  const groupedByFreq = useMemo(() => {
    const groups: Record<string, APISource[]> = {};
    sources.filter(s => s.active_status).forEach(s => {
      const freq = s.refresh_frequency ?? 'on_demand';
      if (!groups[freq]) groups[freq] = [];
      groups[freq].push(s);
    });
    return groups;
  }, [sources]);

  const freqOrder = ['realtime','hourly','daily','weekly','monthly','quarterly','annual','on_demand'];

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <Calendar size={18} className="text-primary-600" />
          <h3 className="text-sm font-semibold text-navy-900">Sync Schedule Overview</h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {freqOrder.filter(f => groupedByFreq[f]).map(freq => (
            <div key={freq} className="bg-navy-50 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-navy-900">{groupedByFreq[freq].length}</p>
              <p className="text-xs text-navy-500 capitalize">{freq}</p>
            </div>
          ))}
        </div>
      </div>

      {freqOrder.filter(f => groupedByFreq[f]).map(freq => (
        <div key={freq} className="card overflow-hidden">
          <div className="px-5 py-3 bg-navy-50 border-b border-navy-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-navy-500" />
              <span className="text-sm font-semibold text-navy-700 capitalize">{freq}</span>
              <span className="text-xs text-navy-400 bg-white px-2 py-0.5 rounded-full border border-navy-200">
                {groupedByFreq[freq].length} source{groupedByFreq[freq].length !== 1 ? 's' : ''}
              </span>
            </div>
            <button
              onClick={() => groupedByFreq[freq].forEach(s => handleSync(s.source_id))}
              className="btn-secondary text-xs py-1 px-3 gap-1"
            >
              <Play size={11} /> Sync All
            </button>
          </div>
          <div className="divide-y divide-navy-100">
            {groupedByFreq[freq].map(s => {
              const isSyncing = syncing[s.source_id];
              return (
                <div key={s.source_id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-900 truncate">{s.source_name}</p>
                    <p className="text-xs text-navy-400">
                      {s.provider_name} · Last sync {timeAgo(s.last_synced_at)}
                      {results[s.source_id] && <span className="ml-2 text-success-600">{results[s.source_id]}</span>}
                    </p>
                  </div>
                  <button
                    onClick={() => handleSync(s.source_id)}
                    disabled={isSyncing}
                    className="btn-secondary text-xs py-1.5 px-2.5 gap-1"
                  >
                    {isSyncing ? <RefreshCw size={11} className="animate-spin" /> : <Play size={11} />}
                    {isSyncing ? 'Syncing…' : 'Run Now'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Usage Tab ─────────────────────────────────────────────────────────────────

function UsageTab({ sources, logs }: { sources: APISource[]; logs: ReturnType<typeof import('../../hooks/useAPISourceCatalog').useAPISourceCatalog>['logs'] }) {
  const topSources = [...sources].sort((a, b) => b.total_records_synced - a.total_records_synced).slice(0, 10);
  const recentLogs = logs.slice(0, 50);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total API Calls"
          value={sources.reduce((s, a) => s + a.total_api_calls, 0).toLocaleString()}
          icon={Zap}
          iconColor="text-warning-600" iconBg="bg-warning-100"
          subtitle="all time"
        />
        <StatCard
          title="Total Records Synced"
          value={sources.reduce((s, a) => s + a.total_records_synced, 0).toLocaleString()}
          icon={Database}
          iconColor="text-primary-600" iconBg="bg-primary-100"
          subtitle="all time"
        />
        <StatCard
          title="Sync Operations"
          value={logs.filter(l => l.operation === 'sync').length}
          icon={RefreshCw}
          iconColor="text-success-600" iconBg="bg-success-100"
          subtitle="logged"
        />
        <StatCard
          title="Test Operations"
          value={logs.filter(l => l.operation === 'test').length}
          icon={Wifi}
          iconColor="text-accent-600" iconBg="bg-accent-100"
          subtitle="logged"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-navy-900 mb-4">Top Sources by Records</h3>
          <div className="space-y-2">
            {topSources.map((s, i) => {
              const max = topSources[0]?.total_records_synced || 1;
              const pct = max > 0 ? (s.total_records_synced / max) * 100 : 0;
              return (
                <div key={s.source_id} className="flex items-center gap-3">
                  <span className="text-xs text-navy-400 w-4 flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-navy-800 truncate">{s.source_name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 bg-navy-100 rounded-full h-1.5">
                        <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-navy-500 w-20 text-right flex-shrink-0">
                        {s.total_records_synced.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-navy-900 mb-4">Recent Operations</h3>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {recentLogs.length === 0 ? (
              <p className="text-sm text-navy-400 text-center py-4">No logs yet.</p>
            ) : recentLogs.map(log => (
              <div key={log.id} className="flex items-center gap-2 text-xs py-1.5 px-2 rounded-lg hover:bg-navy-50">
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${log.status === 'success' ? 'bg-success-500' : 'bg-error-500'}`} />
                <span className="font-medium text-navy-700 truncate flex-1">{log.source_name}</span>
                <span className="text-navy-400 uppercase">{log.operation}</span>
                <span className="text-navy-400">{log.records_stored} recs</span>
                <span className="text-navy-400">{timeAgo(log.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Costs Tab ─────────────────────────────────────────────────────────────────

function CostsTab({ sources, logs }: { sources: APISource[]; logs: ReturnType<typeof import('../../hooks/useAPISourceCatalog').useAPISourceCatalog>['logs'] }) {
  const totalEstimated = sources.reduce((s, a) => s + (a.estimated_cost_usd ?? 0), 0);
  const totalLoggedCost = logs.reduce((s, l) => s + (l.estimated_cost_usd ?? 0), 0);
  const paidSources = sources.filter(s => s.authentication_required);
  const freeSources = sources.filter(s => !s.authentication_required);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Estimated Total Cost" value={`$${totalEstimated.toFixed(4)}`} icon={DollarSign} iconColor="text-warning-600" iconBg="bg-warning-100" subtitle="all sources" />
        <StatCard title="Logged API Costs" value={`$${totalLoggedCost.toFixed(4)}`} icon={DollarSign} iconColor="text-error-600" iconBg="bg-error-100" subtitle="from sync logs" />
        <StatCard title="Paid Sources" value={paidSources.length} icon={Key} iconColor="text-accent-600" iconBg="bg-accent-100" subtitle="require auth/key" />
        <StatCard title="Free Sources" value={freeSources.length} icon={Globe} iconColor="text-success-600" iconBg="bg-success-100" subtitle="no authentication" />
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold text-navy-900 mb-4">Cost by Source</h3>
        <div className="overflow-hidden rounded-xl border border-navy-200">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Auth Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Daily Limit</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">API Calls</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-navy-600">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {sources.filter(s => s.active_status).map(s => (
                <tr key={s.source_id} className="hover:bg-navy-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-800 truncate max-w-[200px]">{s.source_name}</p>
                  </td>
                  <td className="px-4 py-3"><AuthBadge authType={s.auth_type} /></td>
                  <td className="px-4 py-3 text-navy-500 text-xs">
                    {s.rate_limit_per_day ? `${s.rate_limit_per_day.toLocaleString()}/day` : 'Unlimited'}
                  </td>
                  <td className="px-4 py-3 text-navy-700 font-medium">{s.total_api_calls.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-semibold text-navy-900">
                    ${(s.estimated_cost_usd ?? 0).toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'catalog',   label: 'Source Catalog',  icon: Database },
  { id: 'health',    label: 'Monitor Health',   icon: Activity },
  { id: 'scheduler', label: 'Schedule Sync',    icon: Calendar },
  { id: 'usage',     label: 'Track Usage',      icon: BarChart2 },
  { id: 'costs',     label: 'Track Costs',      icon: DollarSign },
];

export default function APISourceIngestionPage() {
  const {
    sources, logs, loading, saving,
    create, update, toggleActive,
    testSource, syncSource, retryFailed,
    logsForSource, usageSummary, refresh,
  } = useAPISourceCatalog();

  const [activeTab, setActiveTab] = useState<TabId>('catalog');
  const [testing, setTesting] = useState<Record<string, boolean>>({});
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});

  const handleTest = async (id: string) => {
    setTesting(p => ({ ...p, [id]: true }));
    const result = await testSource(id);
    setTesting(p => { const n = { ...p }; delete n[id]; return n; });
    return result;
  };

  const handleSync = async (id: string) => {
    setSyncing(p => ({ ...p, [id]: true }));
    const result = await syncSource(id);
    setSyncing(p => { const n = { ...p }; delete n[id]; return n; });
    return result;
  };

  const activeSources = sources.filter(s => s.active_status).length;
  const failedSources = sources.filter(s => s.last_test_status === 'failed').length;

  return (
    <PageWrapper>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">API Source Ingestion</h1>
          <p className="text-sm text-navy-500 mt-1">
            Manage all external API sources — test connectivity, schedule syncs, and monitor health and costs.
          </p>
        </div>
        <button onClick={refresh} className="btn-secondary gap-2">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Sources" value={sources.length} icon={Database} iconColor="text-primary-600" iconBg="bg-primary-100" subtitle="in catalog" />
        <StatCard title="Active" value={activeSources} icon={CheckCircle2} iconColor="text-success-600" iconBg="bg-success-100" subtitle="enabled sources" />
        <StatCard title="Failing" value={failedSources} icon={AlertTriangle} iconColor="text-error-600" iconBg="bg-error-100" subtitle="last test failed" />
        <StatCard title="Success Rate" value={`${usageSummary.successRate}%`} icon={TrendingUp} iconColor="text-accent-600" iconBg="bg-accent-100" subtitle="of logged operations" />
      </div>

      {/* Tab nav */}
      <div className="border-b border-navy-200">
        <div className="flex items-center gap-0.5 overflow-x-auto -mb-px">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  isActive
                    ? 'border-primary-600 text-primary-700 bg-primary-50/50'
                    : 'border-transparent text-navy-500 hover:text-navy-800 hover:bg-navy-50'
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'catalog' && (
        <CatalogTab
          sources={sources}
          loading={loading}
          saving={saving}
          onTest={handleTest}
          onSync={handleSync}
          onToggle={toggleActive}
          onCreate={create}
          onUpdate={update}
          testing={testing}
          syncing={syncing}
        />
      )}
      {activeTab === 'health' && (
        <HealthMonitorTab
          sources={sources}
          onTest={handleTest}
          onRetry={retryFailed}
          testing={testing}
          syncing={syncing}
        />
      )}
      {activeTab === 'scheduler' && (
        <SchedulerTab
          sources={sources}
          onSync={handleSync}
          syncing={syncing}
        />
      )}
      {activeTab === 'usage' && (
        <UsageTab sources={sources} logs={logs} />
      )}
      {activeTab === 'costs' && (
        <CostsTab sources={sources} logs={logs} />
      )}
    </PageWrapper>
  );
}
