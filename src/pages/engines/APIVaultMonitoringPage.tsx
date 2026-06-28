import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Key, Shield, Activity, Upload, ChevronRight, RefreshCw,
  AlertTriangle, CheckCircle2, XCircle, Clock, RotateCcw,
  Eye, EyeOff, Plus, X, Trash2, Play, Zap, Database,
  FileText, Search, ArrowRight, Info, Cpu, GitBranch,
  BarChart3, TrendingUp, TrendingDown, Globe, FlaskConical,
} from 'lucide-react';
import { useAPIVault, useAPIMonitoring, useFileIngestion } from '../../hooks/useAPIVault';
import type { VaultKey, IngestionJob } from '../../hooks/useAPIVault';

// ── Constants ─────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'vault',      label: 'API Key Vault',    icon: Key },
  { id: 'monitoring', label: 'API Monitoring',   icon: Activity },
  { id: 'ingestion',  label: 'File Ingestion',   icon: Upload },
] as const;
type TabId = typeof TABS[number]['id'];

const PROVIDER_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  openai:   { bg: 'bg-emerald-50',  text: 'text-emerald-700',  border: 'border-emerald-200' },
  grok:     { bg: 'bg-slate-900',   text: 'text-white',        border: 'border-slate-700' },
  fmcsa:    { bg: 'bg-blue-50',     text: 'text-blue-700',     border: 'border-blue-200' },
  bls:      { bg: 'bg-sky-50',      text: 'text-sky-700',      border: 'border-sky-200' },
  fred:     { bg: 'bg-red-50',      text: 'text-red-700',      border: 'border-red-200' },
  census:   { bg: 'bg-indigo-50',   text: 'text-indigo-700',   border: 'border-indigo-200' },
  n8n:      { bg: 'bg-orange-50',   text: 'text-orange-700',   border: 'border-orange-200' },
  stripe:   { bg: 'bg-violet-50',   text: 'text-violet-700',   border: 'border-violet-200' },
  supabase: { bg: 'bg-teal-50',     text: 'text-teal-700',     border: 'border-teal-200' },
  nhtsa:    { bg: 'bg-amber-50',    text: 'text-amber-700',    border: 'border-amber-200' },
  dat:      { bg: 'bg-cyan-50',     text: 'text-cyan-700',     border: 'border-cyan-200' },
  atri:     { bg: 'bg-rose-50',     text: 'text-rose-700',     border: 'border-rose-200' },
};

const STATUS_BADGE: Record<string, string> = {
  active:           'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive:         'bg-slate-100 text-slate-500 border-slate-200',
  revoked:          'bg-red-50 text-red-700 border-red-200',
  rotation_pending: 'bg-amber-50 text-amber-700 border-amber-200',
  expired:          'bg-red-100 text-red-800 border-red-300',
};

const FILE_TYPES = ['csv', 'xlsx', 'xls', 'json', 'tsv', 'parquet', 'xml'];
const TRANSPORT_MODES = ['trucking', 'rail', 'air_cargo', 'ocean_freight', 'pipeline', 'intermodal', 'last_mile', 'ltl', 'hazmat', 'cold_chain'];

// ── Shared helpers ────────────────────────────────────────────────────────────

function ProviderBadge({ provider }: { provider: string }) {
  const c = PROVIDER_COLORS[provider] ?? { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' };
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${c.bg} ${c.text} ${c.border}`}>
      {provider}
    </span>
  );
}

function StatCard({ label, value, sub, color = 'text-slate-900', icon: Icon }: {
  label: string; value: string | number; sub?: string; color?: string; icon?: React.ElementType;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={`text-2xl font-black ${color}`}>{value}</p>
          <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          {sub && <p className="text-[10px] text-slate-400 mt-0.5">{sub}</p>}
        </div>
        {Icon && <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center"><Icon size={15} className="text-slate-400" /></div>}
      </div>
    </div>
  );
}

// ── Key Vault Modal ───────────────────────────────────────────────────────────

function VaultModal({ initial, onSave, onClose, saving }: {
  initial: Partial<VaultKey>; onSave: (p: Partial<VaultKey>) => void; onClose: () => void; saving: boolean;
}) {
  const [form, setForm] = useState<Partial<VaultKey>>(initial);
  const set = <K extends keyof VaultKey>(k: K, v: VaultKey[K]) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
              <Key size={15} className="text-white" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">{form.vault_id ? 'Edit API Key' : 'Add API Key'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={15} className="text-slate-400" /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Key Name *</label>
            <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.key_name ?? ''} onChange={e => set('key_name', e.target.value)} placeholder="e.g. OpenAI Analysis Key" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Provider *</label>
            <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.provider ?? ''} onChange={e => set('provider', e.target.value)} placeholder="openai, grok, fmcsa…" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Auth Type</label>
            <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" value={form.auth_type ?? 'api_key'} onChange={e => set('auth_type', e.target.value as VaultKey['auth_type'])}>
              {['api_key','bearer_token','oauth2','basic','hmac','custom'].map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Service Label</label>
            <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.service_label ?? ''} onChange={e => set('service_label', e.target.value)} placeholder="Human-readable description" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Env Var Name</label>
            <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-400" value={form.secret_env_var ?? ''} onChange={e => set('secret_env_var', e.target.value)} placeholder="OPENAI_API_KEY" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Rotation (days)</label>
            <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.rotation_interval_days ?? 90} onChange={e => set('rotation_interval_days', Number(e.target.value))} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Rate Limit/Day</label>
            <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.rate_limit_per_day ?? ''} onChange={e => set('rate_limit_per_day', Number(e.target.value) || null as unknown as number)} placeholder="No limit" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Rate Limit/Min</label>
            <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.rate_limit_per_minute ?? ''} onChange={e => set('rate_limit_per_minute', Number(e.target.value) || null as unknown as number)} placeholder="No limit" />
          </div>
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Test Endpoint URL</label>
            <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-400" value={form.test_endpoint ?? ''} onChange={e => set('test_endpoint', e.target.value)} placeholder="https://api.provider.com/v1/test" />
          </div>
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Notes</label>
            <textarea rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-blue-400" value={form.notes ?? ''} onChange={e => set('notes', e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.key_name || !form.provider} className="px-4 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors">
            {saving ? 'Saving…' : 'Save Key'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── API Key Vault Tab ─────────────────────────────────────────────────────────

function VaultTab() {
  const { keys, loading, stats, create, update, remove, markRotated, testKey, reload } = useAPIVault();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modal, setModal] = useState<Partial<VaultKey> | null>(null);
  const [saving, setSaving] = useState(false);
  const [showValues, setShowValues] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<string | null>(null);

  const filtered = keys.filter(k =>
    (!search || k.key_name.toLowerCase().includes(search.toLowerCase()) || k.provider.toLowerCase().includes(search.toLowerCase())) &&
    (!statusFilter || k.status === statusFilter)
  );

  const handleSave = async (payload: Partial<VaultKey>) => {
    setSaving(true);
    try {
      if (payload.vault_id) await update(payload.vault_id, payload);
      else await create(payload);
      setModal(null);
    } finally { setSaving(false); }
  };

  const toggleShow = (id: string) => setShowValues(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const isDueSoon = (key: VaultKey) => {
    if (!key.rotation_due || key.rotation_interval_days === 0) return false;
    return new Date(key.rotation_due) <= new Date(Date.now() + 14 * 86400000);
  };

  return (
    <div className="space-y-6">
      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard label="Total Keys" value={stats.total} icon={Key} />
        <StatCard label="Active" value={stats.active} color="text-emerald-600" icon={CheckCircle2} />
        <StatCard label="Providers" value={stats.providers} icon={Globe} />
        <StatCard label="Rotation Due" value={stats.rotationDue} color={stats.rotationDue > 0 ? 'text-amber-600' : 'text-slate-900'} icon={RotateCcw} />
        <StatCard label="Revoked/Expired" value={stats.expired} color={stats.expired > 0 ? 'text-red-600' : 'text-slate-900'} icon={XCircle} />
      </div>

      {/* Rotation due banner */}
      {stats.rotationDue > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <RotateCcw size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-800">{stats.rotationDue} key{stats.rotationDue > 1 ? 's' : ''} due for rotation within 14 days</p>
            <p className="text-xs text-amber-700 mt-0.5">Rotate keys proactively to prevent service interruptions. Set the new key in your environment and click "Mark Rotated".</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Key size={12} /> API Key Vault — {filtered.length} keys
          </p>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search keys…" className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:border-blue-400 w-40" />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50">
              <option value="">All statuses</option>
              {['active','inactive','revoked','rotation_pending','expired'].map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
            <button onClick={reload} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><RefreshCw size={13} /></button>
            <button onClick={() => setModal({ auth_type: 'api_key', status: 'active', rotation_interval_days: 90 })} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors">
              <Plus size={12} /> Add Key
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
        ) : (
          <div className="space-y-2">
            {filtered.map(key => {
              const dueSoon = isDueSoon(key);
              const pc = PROVIDER_COLORS[key.provider] ?? { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' };
              return (
                <div key={key.vault_id} className={`rounded-xl border p-4 ${dueSoon ? 'border-amber-300 bg-amber-50/30' : 'border-slate-100 bg-white'}`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-lg ${pc.bg} flex items-center justify-center shrink-0 border ${pc.border}`}>
                      <Key size={15} className={pc.text} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-semibold text-slate-800">{key.key_name}</span>
                        <ProviderBadge provider={key.provider} />
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${STATUS_BADGE[key.status]}`}>
                          {key.status.replace(/_/g, ' ')}
                        </span>
                        {dueSoon && <span className="text-[10px] font-semibold text-amber-700 flex items-center gap-0.5"><RotateCcw size={9} /> Rotation due soon</span>}
                      </div>
                      <p className="text-[11px] text-slate-500 mb-2">{key.service_label ?? '—'}</p>
                      <div className="flex items-center gap-4 flex-wrap text-[10px] text-slate-400">
                        {key.secret_env_var && (
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">{key.secret_env_var}</span>
                        )}
                        <span className="flex items-center gap-1"><Clock size={9} /> Used: {key.last_used_at ? new Date(key.last_used_at).toLocaleDateString() : 'Never'}</span>
                        <span>Calls: {key.usage_count.toLocaleString()}</span>
                        {key.rotation_due && key.rotation_interval_days > 0 && (
                          <span className={dueSoon ? 'text-amber-600 font-semibold' : ''}>
                            Rotate by: {new Date(key.rotation_due).toLocaleDateString()}
                          </span>
                        )}
                        {key.rate_limit_per_day && <span>Limit: {key.rate_limit_per_day.toLocaleString()}/day ({key.daily_usage_count}/{key.rate_limit_per_day})</span>}
                        {key.last_test_status && (
                          <span className={key.last_test_status === 'ok' ? 'text-emerald-600' : 'text-red-500'}>
                            Test: {key.last_test_status}
                          </span>
                        )}
                      </div>
                      {key.scope && key.scope.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {key.scope.map(s => <span key={s} className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono">{s}</span>)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => testKey(key.vault_id)} title="Test key" className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"><Play size={12} /></button>
                      <button onClick={() => markRotated(key.vault_id)} title="Mark rotated" className="p-1.5 hover:bg-amber-50 rounded-lg text-amber-500 transition-colors"><RotateCcw size={12} /></button>
                      <button onClick={() => setModal(key)} title="Edit" className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"><Info size={12} /></button>
                      <button onClick={() => setDeleting(key.vault_id)} title="Delete" className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={12} /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {modal && <VaultModal initial={modal} onSave={handleSave} onClose={() => setModal(null)} saving={saving} />}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
            <h3 className="font-bold text-slate-900 mb-2">Remove API Key?</h3>
            <p className="text-sm text-slate-500 mb-5">This will remove the key from the vault registry. The actual key/secret is not deleted from your environment.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleting(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={async () => { await remove(deleting); setDeleting(null); }} className="px-4 py-2 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── API Monitoring Tab ────────────────────────────────────────────────────────

const SEVERITY_BADGE: Record<string, string> = {
  info:     'bg-blue-50 text-blue-700 border-blue-200',
  warning:  'bg-amber-50 text-amber-700 border-amber-200',
  critical: 'bg-red-50 text-red-700 border-red-200',
};

const ALERT_STATUS_BADGE: Record<string, string> = {
  open:         'bg-red-50 text-red-700 border-red-200',
  acknowledged: 'bg-amber-50 text-amber-700 border-amber-200',
  resolved:     'bg-emerald-50 text-emerald-700 border-emerald-200',
  suppressed:   'bg-slate-100 text-slate-500 border-slate-200',
};

function MonitoringTab() {
  const { logs, alerts, loading, providerStats, openAlerts, criticalAlerts, acknowledgeAlert, resolveAlert, reload } = useAPIMonitoring();
  const [providerFilter, setProviderFilter] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  const providers = [...new Set(logs.map(l => l.provider).filter(Boolean))];
  const filteredLogs = logs.filter(l =>
    (!providerFilter || l.provider === providerFilter) &&
    (!showErrors || !l.is_success)
  ).slice(0, 100);

  const totalCalls = logs.length;
  const successCalls = logs.filter(l => l.is_success).length;
  const avgResponse = logs.length ? Math.round(logs.reduce((s, l) => s + (l.response_time_ms ?? 0), 0) / logs.length) : 0;
  const rateLimited = logs.filter(l => l.rate_limited).length;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total API Calls" value={totalCalls.toLocaleString()} icon={Activity} />
        <StatCard label="Success Rate" value={totalCalls ? `${((successCalls / totalCalls) * 100).toFixed(1)}%` : '—'} color="text-emerald-600" icon={CheckCircle2} />
        <StatCard label="Avg Response" value={`${avgResponse}ms`} color={avgResponse > 1500 ? 'text-amber-600' : 'text-slate-900'} icon={Clock} />
        <StatCard label="Rate Limited" value={rateLimited} color={rateLimited > 0 ? 'text-amber-600' : 'text-slate-900'} icon={AlertTriangle} />
      </div>

      {/* Open alerts */}
      {openAlerts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <AlertTriangle size={12} /> Open Alerts ({openAlerts.length})
          </p>
          {alerts.filter(a => a.status === 'open' || a.status === 'acknowledged').map(alert => (
            <div key={alert.alert_id} className={`rounded-xl border p-4 ${SEVERITY_BADGE[alert.severity]}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${SEVERITY_BADGE[alert.severity]}`}>{alert.severity}</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${ALERT_STATUS_BADGE[alert.status]}`}>{alert.status}</span>
                    {alert.provider && <ProviderBadge provider={alert.provider} />}
                    <span className="text-[10px] opacity-70">{alert.alert_type.replace(/_/g, ' ')}</span>
                  </div>
                  <p className="text-xs font-medium">{alert.message}</p>
                  {alert.threshold_value != null && (
                    <p className="text-[10px] mt-1 opacity-70">Threshold: {alert.threshold_value} / Current: {alert.current_value}</p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  {alert.status === 'open' && (
                    <button onClick={() => acknowledgeAlert(alert.alert_id)} className="text-[10px] font-semibold px-2 py-1 bg-white/60 rounded-lg border border-current/20 hover:bg-white/80 transition-colors">ACK</button>
                  )}
                  <button onClick={() => resolveAlert(alert.alert_id)} className="text-[10px] font-semibold px-2 py-1 bg-white/60 rounded-lg border border-current/20 hover:bg-white/80 transition-colors">Resolve</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Provider health grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-1.5">
          <Globe size={12} /> Provider Health
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {providerStats.map(ps => {
            const errorPct = ps.errorRate;
            const isHealthy = errorPct < 5;
            const isDegraded = errorPct >= 5 && errorPct < 20;
            return (
              <div key={ps.provider} className={`rounded-xl border p-3 ${isHealthy ? 'border-emerald-200 bg-emerald-50/40' : isDegraded ? 'border-amber-200 bg-amber-50/40' : 'border-red-200 bg-red-50/40'}`}>
                <div className="flex items-center justify-between mb-2">
                  <ProviderBadge provider={ps.provider} />
                  <div className={`w-2 h-2 rounded-full ${isHealthy ? 'bg-emerald-500' : isDegraded ? 'bg-amber-500' : 'bg-red-500'}`} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{ps.total}</p>
                    <p className="text-[9px] text-slate-500">Calls</p>
                  </div>
                  <div>
                    <p className={`text-sm font-bold ${isHealthy ? 'text-emerald-600' : isDegraded ? 'text-amber-600' : 'text-red-600'}`}>{ps.errorRate.toFixed(1)}%</p>
                    <p className="text-[9px] text-slate-500">Error</p>
                  </div>
                  <div>
                    <p className={`text-sm font-bold ${ps.avgTime > 1500 ? 'text-amber-600' : 'text-slate-800'}`}>{ps.avgTime}ms</p>
                    <p className="text-[9px] text-slate-500">Avg</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Log table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Activity size={12} /> Recent API Calls — {logs.length} logged
          </p>
          <div className="flex gap-2 flex-wrap">
            <select value={providerFilter} onChange={e => setProviderFilter(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50">
              <option value="">All providers</option>
              {providers.map(p => p && <option key={p} value={p}>{p}</option>)}
            </select>
            <button onClick={() => setShowErrors(e => !e)} className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${showErrors ? 'bg-red-50 border-red-200 text-red-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}>
              <XCircle size={11} /> Errors only
            </button>
            <button onClick={reload} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><RefreshCw size={13} /></button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-slate-100 rounded-lg animate-pulse" />)}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  {['Provider','Endpoint','Method','Status','Response','Triggered By','Rate Ltd','Time'].map(h => (
                    <th key={h} className="pb-2 text-left font-semibold text-slate-400 pr-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map(log => (
                  <tr key={log.log_id} className={`border-b border-slate-50 hover:bg-slate-50 ${!log.is_success ? 'bg-red-50/30' : ''}`}>
                    <td className="py-2 pr-3">{log.provider ? <ProviderBadge provider={log.provider} /> : '—'}</td>
                    <td className="py-2 pr-3 text-slate-500 font-mono text-[10px] max-w-[160px] truncate">{log.endpoint_url ?? '—'}</td>
                    <td className="py-2 pr-3 font-mono text-slate-600">{log.http_method}</td>
                    <td className="py-2 pr-3">
                      <span className={`font-bold ${(log.status_code ?? 0) >= 200 && (log.status_code ?? 0) < 300 ? 'text-emerald-600' : (log.status_code ?? 0) >= 400 ? 'text-red-600' : 'text-amber-600'}`}>
                        {log.status_code ?? '—'}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">
                      {log.response_time_ms != null ? (
                        <span className={log.response_time_ms > 2000 ? 'text-amber-600 font-semibold' : ''}>{log.response_time_ms}ms</span>
                      ) : '—'}
                    </td>
                    <td className="py-2 pr-3 text-slate-400 font-mono text-[10px] max-w-[120px] truncate">{log.triggered_by ?? '—'}</td>
                    <td className="py-2 pr-3">{log.rate_limited ? <span className="text-amber-600 font-semibold">Yes</span> : <span className="text-slate-300">—</span>}</td>
                    <td className="py-2 text-slate-400 text-[10px] whitespace-nowrap">{new Date(log.logged_at).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredLogs.length === 0 && (
              <p className="text-center py-8 text-sm text-slate-400">No API logs match the current filters.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── File Ingestion Tab ────────────────────────────────────────────────────────

const JOB_STATUS_COLORS: Record<string, string> = {
  pending:    'bg-slate-100 text-slate-500 border-slate-200',
  validating: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-sky-50 text-sky-700 border-sky-200',
  completed:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed:     'bg-red-50 text-red-700 border-red-200',
  cancelled:  'bg-slate-100 text-slate-400 border-slate-200',
};

function NewJobModal({ onSave, onClose, saving }: {
  onSave: (p: Partial<IngestionJob>) => void; onClose: () => void; saving: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Partial<IngestionJob>>({ file_type: 'csv', target_table: 'raw_data_ingestion', auto_normalize: false });
  const [dragOver, setDragOver] = useState(false);
  const set = <K extends keyof IngestionJob>(k: K, v: IngestionJob[K]) => setForm(p => ({ ...p, [k]: v }));

  const handleFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'csv';
    set('file_name', file.name);
    set('file_size_bytes', file.size as unknown as IngestionJob['file_size_bytes']);
    set('file_type', (FILE_TYPES.includes(ext) ? ext : 'csv') as IngestionJob['file_type']);
    set('job_name', file.name.replace(/\.[^.]+$/, ''));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center"><Upload size={15} className="text-white" /></div>
            <h3 className="font-bold text-slate-900 text-sm">New File Ingestion Job</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg"><X size={15} className="text-slate-400" /></button>
        </div>
        <div className="p-5 space-y-4">
          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${dragOver ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
          >
            <Upload size={24} className={`mx-auto mb-2 ${dragOver ? 'text-blue-500' : 'text-slate-300'}`} />
            {form.file_name ? (
              <div>
                <p className="text-sm font-semibold text-slate-700">{form.file_name}</p>
                <p className="text-xs text-slate-400">{form.file_size_bytes != null ? `${(Number(form.file_size_bytes) / 1024).toFixed(1)} KB` : ''} · {form.file_type?.toUpperCase()}</p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-semibold text-slate-600">Drop file here or click to browse</p>
                <p className="text-xs text-slate-400 mt-1">Supports: {FILE_TYPES.join(', ').toUpperCase()}</p>
              </div>
            )}
            <input ref={fileRef} type="file" className="hidden" accept={FILE_TYPES.map(t => `.${t}`).join(',')} onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Job Name</label>
              <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.job_name ?? ''} onChange={e => set('job_name', e.target.value)} placeholder="e.g. Q1 2026 FMCSA Upload" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Transportation Mode</label>
              <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" value={form.transportation_mode ?? ''} onChange={e => set('transportation_mode', e.target.value)}>
                <option value="">Select mode…</option>
                {TRANSPORT_MODES.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Batch Label</label>
              <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" value={form.import_batch_label ?? ''} onChange={e => set('import_batch_label', e.target.value)} placeholder="Q1 2026 FMCSA" />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Period Start</label>
              <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" value={form.period_start ?? ''} onChange={e => set('period_start', e.target.value)} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Period End</label>
              <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" value={form.period_end ?? ''} onChange={e => set('period_end', e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.auto_normalize ?? false} onChange={e => set('auto_normalize', e.target.checked)} className="rounded" />
                <span className="text-xs font-semibold text-slate-700">Auto-trigger Normalization Engine after ingestion</span>
              </label>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.file_name} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
            <Upload size={14} />{saving ? 'Creating…' : 'Create Job'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FileIngestionTab() {
  const { jobs, loading, stats, createJob, cancelJob, reload } = useFileIngestion();
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const handleCreate = async (payload: Partial<IngestionJob>) => {
    setSaving(true);
    try { await createJob(payload); setModal(false); }
    finally { setSaving(false); }
  };

  const filtered = jobs.filter(j => !statusFilter || j.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Total Jobs" value={stats.total} icon={FileText} />
        <StatCard label="Completed" value={stats.completed} color="text-emerald-600" icon={CheckCircle2} />
        <StatCard label="Processing" value={stats.processing} color={stats.processing > 0 ? 'text-sky-600' : 'text-slate-900'} icon={Cpu} />
        <StatCard label="Failed" value={stats.failed} color={stats.failed > 0 ? 'text-red-600' : 'text-slate-900'} icon={XCircle} />
        <StatCard label="Total Rows" value={stats.totalRows.toLocaleString()} icon={Database} />
        <StatCard label="Valid Rows" value={stats.validRows.toLocaleString()} color="text-emerald-600" icon={CheckCircle2} />
      </div>

      {/* Format guide */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-blue-800 mb-2 flex items-center gap-1.5"><Info size={12} /> Expected File Format</p>
        <div className="grid sm:grid-cols-3 gap-3 text-[11px] text-blue-700">
          <div>
            <p className="font-semibold mb-1">Required columns:</p>
            <p className="font-mono">entity_name, kpi_name, raw_value, period_end</p>
          </div>
          <div>
            <p className="font-semibold mb-1">Optional columns:</p>
            <p className="font-mono">numerator, denominator, transportation_mode, source_name, notes</p>
          </div>
          <div>
            <p className="font-semibold mb-1">Supported formats:</p>
            <p>{FILE_TYPES.join(', ').toUpperCase()} — max 50MB</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Upload size={12} /> Ingestion Jobs — {filtered.length} jobs
          </p>
          <div className="flex gap-2 flex-wrap">
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50">
              <option value="">All statuses</option>
              {['pending','validating','processing','completed','failed','cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={reload} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><RefreshCw size={13} /></button>
            <button onClick={() => setModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors">
              <Plus size={12} /> New Job
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Upload size={32} className="mx-auto text-slate-200 mb-3" />
            <p className="text-sm font-semibold text-slate-400">No ingestion jobs yet</p>
            <p className="text-xs text-slate-400 mt-1 mb-5">Upload CSV, Excel, or JSON files to populate raw_data_ingestion for normalization.</p>
            <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors">
              <Upload size={15} /> Upload First File
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(job => {
              const pct = job.row_count_total ? Math.round((job.row_count_valid / job.row_count_total) * 100) : 0;
              return (
                <div key={job.job_id} className="rounded-xl border border-slate-100 p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 border border-blue-200">
                      <FileText size={15} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-semibold text-slate-800">{job.job_name ?? job.file_name}</span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${JOB_STATUS_COLORS[job.status]}`}>
                          {job.status}
                        </span>
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{job.file_type.toUpperCase()}</span>
                        {job.transportation_mode && <span className="text-[10px] text-slate-400">{job.transportation_mode}</span>}
                      </div>
                      <p className="text-[11px] text-slate-500 mb-2">{job.file_name}{job.file_size_bytes != null ? ` · ${(Number(job.file_size_bytes) / 1024).toFixed(1)} KB` : ''}{job.import_batch_label ? ` · ${job.import_batch_label}` : ''}</p>
                      {job.row_count_total != null && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-3 text-[10px] text-slate-500">
                            <span className="text-emerald-600 font-semibold">{job.row_count_valid} valid</span>
                            <span className="text-red-500">{job.row_count_invalid} invalid</span>
                            <span className="text-slate-400">{job.row_count_skipped} skipped</span>
                            <span className="text-slate-400">/ {job.row_count_total} total</span>
                            {job.processing_ms && <span>{(job.processing_ms / 1000).toFixed(1)}s</span>}
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5">
                            <div className="bg-emerald-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )}
                      {job.auto_normalize && (
                        <p className="text-[10px] text-sky-600 mt-1 flex items-center gap-1"><Zap size={9} /> Auto-normalization enabled</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[10px] text-slate-400">{new Date(job.created_at).toLocaleDateString()}</span>
                      {(job.status === 'pending' || job.status === 'validating') && (
                        <button onClick={() => cancelJob(job.job_id)} className="p-1.5 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-500 transition-colors ml-1"><XCircle size={12} /></button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Connection to Workflow Engine */}
      <div className="grid sm:grid-cols-2 gap-3">
        {[
          { label: 'Auto-Normalization Trigger', desc: 'After ingestion, fire the normalization workflow to process new rows automatically.', icon: Zap, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-200', path: '/engines/tbhi-workbook' },
          { label: 'Raw Data Ingestion Table', desc: 'View all ingested records, validation status, and workbook tracing in the TBHI Workbook Engine.', icon: Database, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', path: '/engines/tbhi-workbook' },
        ].map(link => {
          const Icon = link.icon;
          return (
            <div key={link.label} className={`${link.bg} border ${link.border} rounded-xl p-4`}>
              <div className="flex items-start gap-3">
                <Icon size={16} className={`${link.color} shrink-0 mt-0.5`} />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-800">{link.label}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{link.desc}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modal && <NewJobModal onSave={handleCreate} onClose={() => setModal(false)} saving={saving} />}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function APIVaultMonitoringPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>('vault');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <button onClick={() => navigate('/api-integrations')} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
              <ChevronRight size={16} className="rotate-180" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
                <span>API Gateway</span><ChevronRight size={10} /><span className="text-slate-600 font-medium">Vault & Monitoring</span>
              </div>
              <h1 className="text-lg font-black text-slate-900">API Vault & Monitoring</h1>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-900 rounded-xl px-3 py-2">
                <Shield size={13} className="text-emerald-400" />
                <span className="text-xs font-semibold text-white">Vault Active</span>
              </div>
            </div>
          </div>

          <div className="flex gap-1 mt-3">
            {TABS.map(t => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  <Icon size={12} />{t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {tab === 'vault'      && <VaultTab />}
        {tab === 'monitoring' && <MonitoringTab />}
        {tab === 'ingestion'  && <FileIngestionTab />}

        <button
          onClick={() => navigate('/engines/api-keys')}
          className="w-full flex items-center gap-3 p-4 mt-6 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors text-left group"
        >
          <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Key size={16} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-emerald-800">API Key Vault Module</p>
            <p className="text-xs text-emerald-600">Full 7-tab admin center: key registry, source catalog, test console, health &amp; usage dashboards, error log, and schedule manager.</p>
          </div>
          <ArrowRight size={16} className="text-emerald-600 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => navigate('/engines/api-testing')}
          className="w-full flex items-center gap-3 p-4 mt-3 bg-cyan-50 border border-cyan-200 rounded-xl hover:bg-cyan-100 transition-colors text-left group"
        >
          <div className="w-9 h-9 bg-cyan-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <FlaskConical size={16} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-cyan-800">API Testing Framework</p>
            <p className="text-xs text-cyan-600">Run live connection tests, track usage costs, log errors, and monitor expiry/failure alerts.</p>
          </div>
          <ArrowRight size={16} className="text-cyan-600 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
}
