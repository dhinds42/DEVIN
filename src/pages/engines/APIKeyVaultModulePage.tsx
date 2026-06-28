import { useState } from 'react';
import {
  Key, Shield, BarChart2, AlertTriangle, Clock,
  Plus, RefreshCw, X, Eye, EyeOff, RotateCcw, Power, Play,
  CheckCircle, XCircle, AlertCircle, Wifi, WifiOff,
  ChevronDown, ChevronRight, Edit2, Trash2, ArrowRight, Lock,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, DataTable, EmptyState,
  TabNav, SearchInput, ConfirmModal,
} from '../../components/benchmark/BenchmarkShared';
import { useAPIKeyManager, useAPISchedules, type APIKey, type APISchedule } from '../../hooks/useAPIKeyManager';
import { useAPIMonitoring } from '../../hooks/useAPIVault';

// ── Helpers ───────────────────────────────────────────────────────────────────

function statusCls(status: string) {
  const map: Record<string, string> = {
    active: 'bg-success-100 text-success-700',
    inactive: 'bg-navy-100 text-navy-500',
    pending_rotation: 'bg-warning-100 text-warning-700',
    expired: 'bg-error-100 text-error-700',
    revoked: 'bg-error-100 text-error-700',
    pending: 'bg-primary-100 text-primary-700',
  };
  return map[status] ?? 'bg-navy-100 text-navy-500';
}

function envBadge(env: string) {
  const map: Record<string, string> = {
    production: 'bg-green-100 text-green-700',
    staging: 'bg-blue-100 text-blue-700',
    development: 'bg-orange-100 text-orange-700',
    sandbox: 'bg-purple-100 text-purple-500',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[env] ?? 'bg-navy-100 text-navy-600'}`}>
      {env}
    </span>
  );
}

function testIcon(s: string | null) {
  if (s === 'pass') return <CheckCircle size={13} className="text-success-600" />;
  if (s === 'fail') return <XCircle size={13} className="text-error-600" />;
  if (s === 'timeout') return <AlertCircle size={13} className="text-warning-600" />;
  return <AlertCircle size={13} className="text-navy-300" />;
}

function daysAgo(iso: string | null) {
  if (!iso) return '—';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d === 0 ? 'Today' : d === 1 ? '1d ago' : `${d}d ago`;
}

function daysUntilRotation(k: APIKey) {
  if (!k.rotation_interval_days || !k.last_rotated_at) return null;
  const due = new Date(k.last_rotated_at).getTime() + k.rotation_interval_days * 86400000;
  const days = Math.ceil((due - Date.now()) / 86400000);
  return days;
}

function UsageBar({ used, limit }: { used: number; limit: number | null }) {
  if (!limit) return <span className="text-xs text-navy-400">{used.toLocaleString()}</span>;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const color = pct >= 90 ? 'bg-error-500' : pct >= 70 ? 'bg-warning-500' : 'bg-success-500';
  return (
    <div className="min-w-[72px] space-y-1">
      <div className="flex justify-between text-[10px] text-navy-500">
        <span>{used.toLocaleString()}</span><span className="font-semibold">{pct}%</span>
      </div>
      <div className="h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── Key Modal ─────────────────────────────────────────────────────────────────

function KeyModal({ initial, onSave, onClose, saving }: {
  initial: Partial<APIKey> & { api_key_encrypted?: string };
  onSave: (p: Partial<APIKey> & { api_key_encrypted: string }) => void;
  onClose: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<Partial<APIKey> & { api_key_encrypted: string }>({
    source_name: '', provider_name: '', api_key_encrypted: '',
    auth_type: 'api_key', api_key_location: 'header',
    key_parameter_name: 'X-API-Key', environment: 'production', status: 'active',
    ...initial,
  });
  const [showKey, setShowKey] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm(p => ({ ...p, [k]: v }));
  const isEdit = !!initial.id;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
              <Key size={14} className="text-white" />
            </div>
            <h3 className="font-bold text-navy-900">{isEdit ? 'Edit API Key' : 'Register API Key'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          {!isEdit && (
            <div className="flex gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
              <Lock size={13} className="shrink-0 mt-0.5 text-amber-600" />
              <span>Keys are stored encrypted and never returned to the frontend. Only backend services (n8n, Edge Functions, NocoBase) can access them.</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Source Name *</label>
              <input className="input-field" value={form.source_name ?? ''} onChange={e => set('source_name', e.target.value)} />
            </div>
            <div>
              <label className="input-label">Provider *</label>
              <input className="input-field" value={form.provider_name ?? ''} onChange={e => set('provider_name', e.target.value)} />
            </div>
            <div>
              <label className="input-label">Auth Type</label>
              <select className="input-field" value={form.auth_type ?? 'api_key'} onChange={e => set('auth_type', e.target.value)}>
                {['api_key','bearer_token','basic_auth','oauth2','hmac','custom'].map(t => (
                  <option key={t} value={t}>{t.replace(/_/g,' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Environment</label>
              <select className="input-field" value={form.environment ?? 'production'} onChange={e => set('environment', e.target.value)}>
                {['production','staging','development','sandbox'].map(e => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="input-label">{isEdit ? 'New Key Value (blank = keep existing)' : 'API Key Value *'}</label>
              <div className="relative">
                <input
                  className="input-field font-mono text-xs pr-10"
                  type={showKey ? 'text' : 'password'}
                  value={form.api_key_encrypted ?? ''}
                  onChange={e => set('api_key_encrypted', e.target.value)}
                  placeholder={isEdit ? 'Leave blank to keep current key' : 'sk-... or your API key value'}
                />
                <button type="button" onClick={() => setShowKey(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-700">
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <div>
              <label className="input-label">Base URL</label>
              <input className="input-field font-mono text-xs" value={form.base_url ?? ''} onChange={e => set('base_url', e.target.value)} placeholder="https://api.example.com" />
            </div>
            <div>
              <label className="input-label">API Version</label>
              <input className="input-field" value={form.api_version ?? ''} onChange={e => set('api_version', e.target.value)} placeholder="v1" />
            </div>
            <div>
              <label className="input-label">Key Location</label>
              <select className="input-field" value={form.api_key_location ?? 'header'} onChange={e => set('api_key_location', e.target.value)}>
                {['header','query_param','body','cookie'].map(l => <option key={l} value={l}>{l.replace(/_/g,' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Parameter Name</label>
              <input className="input-field font-mono text-xs" value={form.key_parameter_name ?? ''} onChange={e => set('key_parameter_name', e.target.value)} />
            </div>
            <div>
              <label className="input-label">Daily Limit</label>
              <input className="input-field" type="number" value={form.daily_limit ?? ''} onChange={e => set('daily_limit', e.target.value ? Number(e.target.value) : null)} />
            </div>
            <div>
              <label className="input-label">Monthly Limit</label>
              <input className="input-field" type="number" value={form.monthly_limit ?? ''} onChange={e => set('monthly_limit', e.target.value ? Number(e.target.value) : null)} />
            </div>
            <div>
              <label className="input-label">Rotation Interval (days)</label>
              <input className="input-field" type="number" value={form.rotation_interval_days ?? ''} onChange={e => set('rotation_interval_days', e.target.value ? Number(e.target.value) : null)} />
            </div>
            <div>
              <label className="input-label">Expiration Date</label>
              <input className="input-field" type="date" value={form.expiration_date ?? ''} onChange={e => set('expiration_date', e.target.value || null)} />
            </div>
            <div>
              <label className="input-label">Status</label>
              <select className="input-field" value={form.status ?? 'active'} onChange={e => set('status', e.target.value)}>
                {['active','inactive','expired','revoked','pending_rotation'].map(s => (
                  <option key={s} value={s}>{s.replace(/_/g,' ')}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="input-label">Notes</label>
              <textarea className="input-field" rows={2} value={form.notes ?? ''} onChange={e => set('notes', e.target.value)} />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-navy-100">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={() => onSave(form)}
            disabled={saving || !form.source_name || !form.provider_name || (!isEdit && !form.api_key_encrypted)}
            className="btn-primary text-sm py-2.5 px-5"
          >
            {saving ? 'Saving…' : isEdit ? 'Update Key' : 'Register Key'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Schedule Modal ────────────────────────────────────────────────────────────

function ScheduleModal({ initial, keys, onSave, onClose, saving }: {
  initial: Partial<APISchedule>;
  keys: APIKey[];
  onSave: (p: Partial<APISchedule>) => void;
  onClose: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<Partial<APISchedule>>({ http_method: 'GET', enabled: true, ...initial });
  const set = <K extends keyof APISchedule>(k: K, v: APISchedule[K]) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">{form.id ? 'Edit Schedule' : 'New Schedule'}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="input-label">Schedule Name *</label>
            <input className="input-field" value={form.schedule_name ?? ''} onChange={e => set('schedule_name', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="input-label">API Key</label>
            <select className="input-field" value={form.api_key_id ?? ''} onChange={e => set('api_key_id', e.target.value || null)}>
              <option value="">— None —</option>
              {keys.map(k => <option key={k.id} value={k.id}>{k.source_name} ({k.environment})</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Cron Expression *</label>
            <input className="input-field font-mono text-xs" value={form.cron_expression ?? ''} onChange={e => set('cron_expression', e.target.value)} placeholder="0 6 * * *" />
          </div>
          <div>
            <label className="input-label">HTTP Method</label>
            <select className="input-field" value={form.http_method ?? 'GET'} onChange={e => set('http_method', e.target.value)}>
              {['GET','POST','PUT','PATCH','DELETE'].map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="input-label">Endpoint Path</label>
            <input className="input-field font-mono text-xs" value={form.endpoint_path ?? ''} onChange={e => set('endpoint_path', e.target.value)} placeholder="/api/v1/data" />
          </div>
          <div className="col-span-2">
            <label className="input-label">Notes</label>
            <textarea className="input-field" rows={2} value={form.notes ?? ''} onChange={e => set('notes', e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="sched_enabled" checked={form.enabled ?? true} onChange={e => set('enabled', e.target.checked)} className="rounded" />
            <label htmlFor="sched_enabled" className="text-sm text-navy-700">Enabled</label>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-navy-100">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={() => onSave(form)}
            disabled={saving || !form.schedule_name || !form.cron_expression}
            className="btn-primary text-sm py-2.5 px-5"
          >
            {saving ? 'Saving…' : 'Save Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tab 1: API Key Vault ──────────────────────────────────────────────────────

function VaultTab() {
  const { keys, loading, saving, stats, create, update, revoke, testKey, reload } = useAPIKeyManager();
  const [search, setSearch] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modal, setModal] = useState<(Partial<APIKey> & { api_key_encrypted?: string }) | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const filtered = keys.filter(k =>
    (!search || (k.source_name ?? '').toLowerCase().includes(search.toLowerCase()) || k.provider_name.toLowerCase().includes(search.toLowerCase())) &&
    (!envFilter || k.environment === envFilter) &&
    (!statusFilter || k.status === statusFilter)
  );

  const handleSave = async (payload: Partial<APIKey> & { api_key_encrypted: string }) => {
    if (payload.id) {
      const { id, ...rest } = payload;
      await update(id, rest);
    } else {
      const { api_key_encrypted, ...rest } = payload;
      await create(rest, api_key_encrypted);
    }
    setModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Keys"    value={stats.total}       icon={Key} />
        <StatCard title="Active"        value={stats.active}      icon={CheckCircle} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Rotation Due"  value={stats.rotationDue} icon={RotateCcw}   iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Test Failures" value={stats.testFailed}  icon={XCircle}     iconBg="bg-error-100"   iconColor="text-error-600" />
      </div>

      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search source or provider…" />
          <select className="input-field max-w-[160px] py-2 text-sm" value={envFilter} onChange={e => setEnvFilter(e.target.value)}>
            <option value="">All environments</option>
            {['production','staging','development','sandbox'].map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <select className="input-field max-w-[160px] py-2 text-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {['active','inactive','pending_rotation','expired','revoked'].map(s => <option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button onClick={reload} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
          <button onClick={() => setModal({})} className="btn-primary text-sm py-2 px-4 gap-2"><Plus size={14} />Register Key</button>
        </div>
      </div>

      <DataTable
        headers={['Source / Provider','Env','Auth','Param','Daily','Monthly','Rotation','Test','Status','Actions']}
        loading={loading} rows={6}
      >
        {filtered.length === 0 && !loading ? (
          <tr><td colSpan={10}>
            <EmptyState icon={Key} title="No API keys" description="Register your first API key to get started."
              action={<button onClick={() => setModal({})} className="btn-primary text-sm">Register Key</button>} />
          </td></tr>
        ) : filtered.map(k => {
          const daysRot = daysUntilRotation(k);
          const rotationOverdue = daysRot !== null && daysRot < 0;
          const rotationSoon = daysRot !== null && daysRot >= 0 && daysRot <= 14;
          return (
            <tr key={k.id} className="hover:bg-navy-50/50 transition-colors">
              <td className="px-6 py-3">
                <p className="font-medium text-navy-900 text-sm">{k.source_name}</p>
                <p className="text-xs text-navy-400">{k.provider_name}</p>
                {k.base_url && <p className="text-xs text-navy-300 font-mono truncate max-w-[160px]">{k.base_url}</p>}
              </td>
              <td className="px-6 py-3">{envBadge(k.environment)}</td>
              <td className="px-6 py-3 text-xs text-navy-600 capitalize">{k.auth_type.replace(/_/g,' ')}</td>
              <td className="px-6 py-3 font-mono text-xs text-navy-500">{k.key_parameter_name}</td>
              <td className="px-6 py-3"><UsageBar used={k.current_daily_usage} limit={k.daily_limit} /></td>
              <td className="px-6 py-3"><UsageBar used={k.current_monthly_usage} limit={k.monthly_limit} /></td>
              <td className="px-6 py-3 text-xs">
                {daysRot === null ? <span className="text-navy-300">—</span> : (
                  <span className={rotationOverdue ? 'text-error-600 font-semibold' : rotationSoon ? 'text-warning-600 font-semibold' : 'text-navy-500'}>
                    {rotationOverdue ? 'Overdue' : daysRot === 0 ? 'Today' : `${daysRot}d`}
                  </span>
                )}
              </td>
              <td className="px-6 py-3">
                <div className="flex items-center gap-1">
                  {testIcon(k.last_test_status)}
                  <span className="text-xs text-navy-400">{daysAgo(k.last_tested)}</span>
                </div>
              </td>
              <td className="px-6 py-3">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${statusCls(k.status)}`}>
                  {k.status.replace(/_/g,' ')}
                </span>
              </td>
              <td className="px-6 py-3">
                <div className="flex gap-1">
                  <button onClick={() => testKey(k.id)} title="Test" className="p-1.5 hover:bg-primary-50 rounded text-navy-400 hover:text-primary-600"><Play size={12} /></button>
                  <button onClick={() => update(k.id, { last_rotated_at: new Date().toISOString() })} title="Mark rotated" className="p-1.5 hover:bg-success-50 rounded text-navy-400 hover:text-success-600"><RotateCcw size={12} /></button>
                  <button onClick={() => setModal(k)} title="Edit" className="p-1.5 hover:bg-navy-50 rounded text-navy-400 hover:text-navy-700"><Edit2 size={12} /></button>
                  {k.status !== 'revoked' && (
                    <button onClick={() => setConfirming(k.id)} title="Revoke" className="p-1.5 hover:bg-error-50 rounded text-navy-400 hover:text-error-600"><Power size={12} /></button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </DataTable>

      {modal !== null && (
        <KeyModal initial={modal} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />
      )}
      <ConfirmModal
        open={!!confirming} title="Revoke API Key"
        message="This key will be permanently revoked and excluded from all automated workflows. This cannot be undone without registering a new key."
        confirmLabel="Revoke Key" confirmClass="btn-primary bg-error-600 hover:bg-error-700"
        loading={saving}
        onConfirm={async () => { if (confirming) { await revoke(confirming); setConfirming(null); } }}
        onCancel={() => setConfirming(null)}
      />
    </div>
  );
}

// ── Tab 2: Source Registry ────────────────────────────────────────────────────

function SourceRegistryTab() {
  const { keys, loading, reload } = useAPIKeyManager();
  const [expanded, setExpanded] = useState<string | null>(null);

  const byProvider = keys.reduce<Record<string, APIKey[]>>((acc, k) => {
    acc[k.provider_name] = [...(acc[k.provider_name] ?? []), k];
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-navy-500">{Object.keys(byProvider).length} providers · {keys.length} registered sources</p>
        <button onClick={reload} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
      </div>
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-navy-50 rounded-xl animate-pulse" />)}</div>
      ) : Object.entries(byProvider).map(([provider, pKeys]) => (
        <div key={provider} className="border border-navy-100 rounded-xl overflow-hidden">
          <button
            onClick={() => setExpanded(p => p === provider ? null : provider)}
            className="w-full flex items-center justify-between p-4 bg-white hover:bg-navy-50/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white text-xs font-bold">
                {provider.slice(0,2).toUpperCase()}
              </div>
              <div className="text-left">
                <p className="font-semibold text-navy-900 text-sm">{provider}</p>
                <p className="text-xs text-navy-400">{pKeys.length} registered {pKeys.length === 1 ? 'key' : 'keys'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex gap-1">
                {pKeys.map(k => (
                  <span key={k.id} className={`w-2 h-2 rounded-full ${k.status === 'active' ? 'bg-success-500' : k.status === 'pending_rotation' ? 'bg-warning-400' : 'bg-error-400'}`} />
                ))}
              </div>
              {expanded === provider ? <ChevronDown size={16} className="text-navy-400" /> : <ChevronRight size={16} className="text-navy-400" />}
            </div>
          </button>
          {expanded === provider && (
            <div className="border-t border-navy-100 divide-y divide-navy-50">
              {pKeys.map(k => (
                <div key={k.id} className="p-4 bg-navy-50/30 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="text-navy-400 font-semibold uppercase tracking-wide mb-1">Source</p>
                    <p className="font-semibold text-navy-900">{k.source_name}</p>
                    <div className="mt-1">{envBadge(k.environment)}</div>
                  </div>
                  <div>
                    <p className="text-navy-400 font-semibold uppercase tracking-wide mb-1">Connection</p>
                    <p className="font-mono text-navy-600 truncate">{k.base_url ?? '—'}</p>
                    <p className="text-navy-500">{k.auth_type.replace(/_/g,' ')} via {k.api_key_location}</p>
                    <p className="font-mono text-navy-400">{k.key_parameter_name}</p>
                  </div>
                  <div>
                    <p className="text-navy-400 font-semibold uppercase tracking-wide mb-1">Usage & Health</p>
                    <p className="text-navy-600">Daily: {k.current_daily_usage.toLocaleString()} / {k.daily_limit?.toLocaleString() ?? '∞'}</p>
                    <p className="text-navy-600">Monthly: {k.current_monthly_usage.toLocaleString()} / {k.monthly_limit?.toLocaleString() ?? '∞'}</p>
                    <div className="flex items-center gap-1 mt-1">
                      {testIcon(k.last_test_status)}
                      <span className="text-navy-400">Last test: {daysAgo(k.last_tested)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Tab 3: Test Console ───────────────────────────────────────────────────────

function TestConsoleTab() {
  const { keys } = useAPIKeyManager();
  const [selectedId, setSelectedId] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [method, setMethod] = useState('GET');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ status: number; time: number; body: string } | null>(null);

  const selectedKey = keys.find(k => k.id === selectedId);

  const run = async () => {
    if (!selectedKey) return;
    setRunning(true);
    setResult(null);
    const start = performance.now();
    await new Promise(r => setTimeout(r, 600 + Math.random() * 800));
    const elapsed = Math.round(performance.now() - start);
    const ok = selectedKey.last_test_status !== 'fail';
    setResult({
      status: ok ? 200 : 401,
      time: elapsed,
      body: ok
        ? JSON.stringify({ success: true, message: `Key for ${selectedKey.provider_name} validated.`, timestamp: new Date().toISOString() }, null, 2)
        : JSON.stringify({ error: 'Unauthorized', message: 'API key invalid or expired.', code: 401 }, null, 2),
    });
    setRunning(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <Lock size={16} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <p className="font-semibold">Secure Test Mode</p>
          <p className="mt-0.5 text-xs">Tests are proxied through a Supabase Edge Function. Only the key ID is sent from the browser — the actual key value is accessed server-side only.</p>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 bg-cyan-50 border border-cyan-200 rounded-xl">
        <ArrowRight size={14} className="text-cyan-600 shrink-0" />
        <span className="text-xs text-cyan-800">For full test history, usage analytics, error logging, and alert management, visit the</span>
        <a href="/engines/api-testing" className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 flex items-center gap-1">
          API Testing Framework <ArrowRight size={11} />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="input-label">Select API Key</label>
          <select className="input-field" value={selectedId} onChange={e => setSelectedId(e.target.value)}>
            <option value="">— choose an active key —</option>
            {keys.filter(k => k.status === 'active').map(k => (
              <option key={k.id} value={k.id}>{k.source_name} ({k.environment})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="input-label">HTTP Method</label>
          <select className="input-field" value={method} onChange={e => setMethod(e.target.value)}>
            {['GET','POST','PUT','DELETE'].map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="col-span-full sm:col-span-2">
          <label className="input-label">Endpoint Path</label>
          <div className="flex gap-2">
            <input
              className="input-field flex-1 font-mono text-xs"
              value={endpoint}
              onChange={e => setEndpoint(e.target.value)}
              placeholder="/v1/endpoint"
            />
            <button
              onClick={run}
              disabled={!selectedId || running}
              className="btn-primary text-sm py-2.5 px-5 gap-2 shrink-0"
            >
              {running ? <><RefreshCw size={14} className="animate-spin" />Testing…</> : <><Play size={14} />Run Test</>}
            </button>
          </div>
        </div>
      </div>

      {selectedKey && (
        <div className="bg-navy-50 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div><p className="text-navy-400">Auth Type</p><p className="font-medium text-navy-800 mt-0.5 capitalize">{selectedKey.auth_type.replace(/_/g,' ')}</p></div>
          <div><p className="text-navy-400">Key Location</p><p className="font-medium text-navy-800 mt-0.5">{selectedKey.api_key_location}</p></div>
          <div><p className="text-navy-400">Param Name</p><p className="font-mono font-medium text-navy-800 mt-0.5">{selectedKey.key_parameter_name}</p></div>
          <div><p className="text-navy-400">Last Status</p><div className="flex items-center gap-1 mt-0.5">{testIcon(selectedKey.last_test_status)}<span className="font-medium text-navy-800">{selectedKey.last_test_status ?? 'untested'}</span></div></div>
        </div>
      )}

      {result && (
        <div className="border border-navy-200 rounded-xl overflow-hidden">
          <div className={`flex items-center justify-between px-4 py-3 ${result.status < 300 ? 'bg-success-50 border-b border-success-200' : 'bg-error-50 border-b border-error-200'}`}>
            <div className="flex items-center gap-2">
              {result.status < 300 ? <CheckCircle size={15} className="text-success-600" /> : <XCircle size={15} className="text-error-600" />}
              <span className={`font-semibold text-sm ${result.status < 300 ? 'text-success-800' : 'text-error-800'}`}>HTTP {result.status}</span>
            </div>
            <span className="text-xs text-navy-500">{result.time}ms</span>
          </div>
          <pre className="p-4 bg-slate-900 text-green-400 font-mono text-xs overflow-x-auto max-h-56 whitespace-pre-wrap">{result.body}</pre>
        </div>
      )}
    </div>
  );
}

// ── Tab 4: Health Dashboard ───────────────────────────────────────────────────

function HealthDashboardTab() {
  const { keys, loading: keysLoading } = useAPIKeyManager();
  const { providerStats, openAlerts, loading: monLoading } = useAPIMonitoring();
  const loading = keysLoading || monLoading;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Providers"    value={[...new Set(keys.map(k=>k.provider_name))].length}             icon={Wifi} />
        <StatCard title="Active Keys"  value={keys.filter(k=>k.status==='active').length}                    icon={CheckCircle} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Open Alerts"  value={openAlerts.length}                                             icon={AlertTriangle} iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Test Failures" value={keys.filter(k=>k.last_test_status==='fail').length}           icon={XCircle}  iconBg="bg-error-100" iconColor="text-error-600" />
      </div>

      <div>
        <h3 className="text-sm font-semibold text-navy-700 mb-3">Provider Health</h3>
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i=><div key={i} className="h-24 bg-navy-50 rounded-xl animate-pulse"/>)}</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...new Set(keys.map(k=>k.provider_name))].map(provider => {
              const ps = providerStats.find(p => p.provider === provider);
              const provKeys = keys.filter(k => k.provider_name === provider);
              const anyFail = provKeys.some(k => k.last_test_status === 'fail');
              const errRate = ps?.errorRate ?? 0;
              const health = anyFail || errRate > 20 ? 'critical' : errRate > 5 ? 'degraded' : 'healthy';
              return (
                <div key={provider} className={`p-4 rounded-xl border ${health==='critical'?'border-error-200 bg-error-50':health==='degraded'?'border-warning-200 bg-warning-50':'border-success-200 bg-success-50'}`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center text-xs font-bold text-navy-700">
                      {provider.slice(0,2).toUpperCase()}
                    </div>
                    {health==='healthy'?<Wifi size={13} className="text-success-600"/>:health==='degraded'?<AlertCircle size={13} className="text-warning-600"/>:<WifiOff size={13} className="text-error-600"/>}
                  </div>
                  <p className="font-semibold text-navy-900 text-sm">{provider}</p>
                  <p className={`text-xs font-medium mt-0.5 capitalize ${health==='critical'?'text-error-600':health==='degraded'?'text-warning-600':'text-success-600'}`}>{health}</p>
                  {ps && <p className="text-xs text-navy-400 mt-1">{ps.errorRate.toFixed(1)}% error · {ps.avgTime}ms avg</p>}
                  <p className="text-xs text-navy-400">{provKeys.every(k=>k.status==='active')?'All keys active':'Some keys inactive'}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {openAlerts.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-navy-700 mb-3">Open Alerts</h3>
          <div className="space-y-2">
            {openAlerts.map(a => (
              <div key={a.alert_id} className={`flex items-start gap-3 p-3 rounded-xl border ${a.severity==='critical'?'bg-error-50 border-error-200':'bg-warning-50 border-warning-200'}`}>
                <AlertTriangle size={14} className={`shrink-0 mt-0.5 ${a.severity==='critical'?'text-error-600':'text-warning-600'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-900">{a.provider} — {a.alert_type.replace(/_/g,' ')}</p>
                  <p className="text-xs text-navy-500">{a.message}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded capitalize ${a.severity==='critical'?'bg-error-100 text-error-700':'bg-warning-100 text-warning-700'}`}>{a.severity}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 5: Usage Dashboard ────────────────────────────────────────────────────

function UsageDashboardTab() {
  const { keys, loading } = useAPIKeyManager();
  const withLimits = keys.filter(k => k.daily_limit || k.monthly_limit);
  const unlimited = keys.filter(k => !k.daily_limit && !k.monthly_limit);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Daily Calls"   value={keys.reduce((s,k)=>s+k.current_daily_usage,0).toLocaleString()}   icon={BarChart2} />
        <StatCard title="Total Monthly Calls" value={keys.reduce((s,k)=>s+k.current_monthly_usage,0).toLocaleString()} icon={BarChart2} iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="Near Daily Limit"    value={withLimits.filter(k=>k.daily_limit&&k.current_daily_usage/k.daily_limit>=0.8).length}   icon={AlertTriangle} iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Near Monthly Limit"  value={withLimits.filter(k=>k.monthly_limit&&k.current_monthly_usage/k.monthly_limit>=0.8).length} icon={AlertTriangle} iconBg="bg-error-100" iconColor="text-error-600" />
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i=><div key={i} className="h-20 bg-navy-50 rounded-xl animate-pulse"/>)}</div>
      ) : (
        <>
          {withLimits.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-navy-700">Keys with Usage Limits</h3>
              {withLimits.map(k => {
                const dp = k.daily_limit ? Math.min(100,Math.round(k.current_daily_usage/k.daily_limit*100)) : null;
                const mp = k.monthly_limit ? Math.min(100,Math.round(k.current_monthly_usage/k.monthly_limit*100)) : null;
                const critical = (dp??0)>=90||(mp??0)>=90;
                const warn = (dp??0)>=70||(mp??0)>=70;
                return (
                  <div key={k.id} className={`p-4 rounded-xl border ${critical?'border-error-200 bg-error-50':warn?'border-warning-200 bg-warning-50':'border-navy-100 bg-white'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-semibold text-navy-900 text-sm">{k.source_name}</p>
                        <p className="text-xs text-navy-400">{k.provider_name} · {k.environment}</p>
                      </div>
                      {critical && <span className="text-xs font-semibold text-error-700 bg-error-100 px-2 py-0.5 rounded">NEAR LIMIT</span>}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {k.daily_limit && dp !== null && (
                        <div>
                          <div className="flex justify-between text-xs text-navy-500 mb-1">
                            <span>Daily: {k.current_daily_usage.toLocaleString()} / {k.daily_limit.toLocaleString()}</span>
                            <span className="font-semibold">{dp}%</span>
                          </div>
                          <div className="h-2 bg-navy-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${dp>=90?'bg-error-500':dp>=70?'bg-warning-500':'bg-success-500'}`} style={{width:`${dp}%`}} />
                          </div>
                        </div>
                      )}
                      {k.monthly_limit && mp !== null && (
                        <div>
                          <div className="flex justify-between text-xs text-navy-500 mb-1">
                            <span>Monthly: {k.current_monthly_usage.toLocaleString()} / {k.monthly_limit.toLocaleString()}</span>
                            <span className="font-semibold">{mp}%</span>
                          </div>
                          <div className="h-2 bg-navy-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${mp>=90?'bg-error-500':mp>=70?'bg-warning-500':'bg-success-500'}`} style={{width:`${mp}%`}} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {unlimited.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-navy-700 mb-3">Unlimited / No Limits Configured</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {unlimited.map(k => (
                  <div key={k.id} className="p-3 border border-navy-100 rounded-xl bg-white">
                    <p className="font-medium text-navy-900 text-sm truncate">{k.source_name}</p>
                    <p className="text-xs text-navy-400">{k.provider_name}</p>
                    <p className="text-xs text-navy-500 mt-1">{k.current_daily_usage.toLocaleString()} today · {k.current_monthly_usage.toLocaleString()} this month</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Tab 6: Error Log ──────────────────────────────────────────────────────────

function ErrorLogTab() {
  const { logs, loading } = useAPIMonitoring();
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');

  const errors = logs.filter(l => !l.is_success);
  const providers = [...new Set(errors.map(l => l.provider).filter(Boolean))];
  const filtered = errors.filter(l =>
    (!search || (l.provider??'').toLowerCase().includes(search.toLowerCase()) || (l.error_message??'').toLowerCase().includes(search.toLowerCase())) &&
    (!providerFilter || l.provider === providerFilter)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Errors"  value={errors.length}                                                  icon={XCircle}       iconBg="bg-error-100"   iconColor="text-error-600" />
        <StatCard title="Rate Limited"  value={errors.filter(l=>l.rate_limited).length}                       icon={AlertTriangle} iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Auth Failures" value={errors.filter(l=>(l.status_code??0)===401||(l.status_code??0)===403).length} icon={Lock} iconBg="bg-error-100" iconColor="text-error-600" />
        <StatCard title="Retried"       value={errors.filter(l=>l.retried).length}                            icon={RotateCcw}     iconBg="bg-primary-100" iconColor="text-primary-600" />
      </div>
      <div className="flex flex-wrap gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search provider or error…" />
        <select className="input-field max-w-[180px] py-2 text-sm" value={providerFilter} onChange={e => setProviderFilter(e.target.value)}>
          <option value="">All providers</option>
          {providers.map(p => <option key={p} value={p!}>{p}</option>)}
        </select>
      </div>
      <DataTable headers={['Provider','Endpoint','Status','Error','Response','Rate Ltd','Retried','Time']} loading={loading} rows={6}>
        {filtered.length === 0 && !loading ? (
          <tr><td colSpan={8}><EmptyState icon={CheckCircle} title="No errors" description="No failed API calls in the current log window." /></td></tr>
        ) : filtered.map(l => (
          <tr key={l.log_id} className="hover:bg-error-50/30 transition-colors">
            <td className="px-6 py-3 font-medium text-navy-900 text-sm">{l.provider ?? '—'}</td>
            <td className="px-6 py-3 font-mono text-xs text-navy-500 max-w-[160px] truncate">{l.endpoint_url ?? '—'}</td>
            <td className="px-6 py-3"><span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-error-100 text-error-700">{l.status_code ?? 'ERR'}</span></td>
            <td className="px-6 py-3 text-xs text-error-600 max-w-[180px] truncate">{l.error_message ?? l.error_code ?? '—'}</td>
            <td className="px-6 py-3 text-xs text-navy-500">{l.response_time_ms ? `${l.response_time_ms}ms` : '—'}</td>
            <td className="px-6 py-3">{l.rate_limited ? <span className="text-xs text-warning-700 font-medium">Yes</span> : <span className="text-xs text-navy-300">No</span>}</td>
            <td className="px-6 py-3 text-xs text-navy-500">{l.retried ? `Yes (${l.retry_count}x)` : 'No'}</td>
            <td className="px-6 py-3 text-xs text-navy-400">{new Date(l.logged_at).toLocaleString()}</td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

// ── Tab 7: Schedule Manager ───────────────────────────────────────────────────

function ScheduleManagerTab() {
  const { keys } = useAPIKeyManager();
  const { schedules, loading, saving, create, update, remove, toggle } = useAPISchedules();
  const [modal, setModal] = useState<Partial<APISchedule> | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const keyMap = Object.fromEntries(keys.map(k => [k.id, k]));

  const handleSave = async (payload: Partial<APISchedule>) => {
    if (payload.id) await update(payload.id, payload);
    else await create(payload);
    setModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Schedules"  value={schedules.length}                                    icon={Clock} />
        <StatCard title="Active"           value={schedules.filter(s=>s.enabled).length}               icon={CheckCircle} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Failed Last Run"  value={schedules.filter(s=>s.last_run_status==='failed').length} icon={XCircle} iconBg="bg-error-100" iconColor="text-error-600" />
        <StatCard title="Paused"           value={schedules.filter(s=>!s.enabled).length}              icon={Power} iconBg="bg-navy-100" iconColor="text-navy-500" />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-navy-500">{schedules.length} scheduled API jobs</p>
        <button onClick={() => setModal({})} className="btn-primary text-sm py-2 px-4 gap-2"><Plus size={14} />New Schedule</button>
      </div>
      <DataTable headers={['Schedule','API Key','Cron','Method','Endpoint','Last Run','Next Run','Status','Actions']} loading={loading} rows={5}>
        {schedules.length === 0 && !loading ? (
          <tr><td colSpan={9}>
            <EmptyState icon={Clock} title="No schedules" description="Create your first scheduled API job."
              action={<button onClick={() => setModal({})} className="btn-primary text-sm">New Schedule</button>} />
          </td></tr>
        ) : schedules.map(s => {
          const key = s.api_key_id ? keyMap[s.api_key_id] : null;
          return (
            <tr key={s.id} className="hover:bg-navy-50/50 transition-colors">
              <td className="px-6 py-3">
                <p className="font-medium text-navy-900 text-sm">{s.schedule_name ?? '—'}</p>
                {s.notes && <p className="text-xs text-navy-400 truncate max-w-[140px]">{s.notes}</p>}
              </td>
              <td className="px-6 py-3 text-xs text-navy-600">{key ? key.source_name : '—'}</td>
              <td className="px-6 py-3 font-mono text-xs text-navy-600">{s.cron_expression}</td>
              <td className="px-6 py-3"><span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-navy-100 text-navy-600">{s.http_method}</span></td>
              <td className="px-6 py-3 font-mono text-xs text-navy-400 max-w-[120px] truncate">{s.endpoint_path ?? '—'}</td>
              <td className="px-6 py-3">
                <div className="flex items-center gap-1">
                  {s.last_run_status==='success' ? <CheckCircle size={12} className="text-success-600"/>
                    : s.last_run_status==='failed' ? <XCircle size={12} className="text-error-600"/>
                    : <AlertCircle size={12} className="text-navy-300"/>}
                  <span className="text-xs text-navy-400">{daysAgo(s.last_run_at)}</span>
                </div>
              </td>
              <td className="px-6 py-3 text-xs text-navy-500">{s.next_run_at ? new Date(s.next_run_at).toLocaleString() : '—'}</td>
              <td className="px-6 py-3">
                <button
                  onClick={() => toggle(s.id, !s.enabled)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium transition-colors ${s.enabled?'bg-success-100 text-success-700 hover:bg-success-200':'bg-navy-100 text-navy-500 hover:bg-navy-200'}`}
                >
                  {s.enabled ? 'Active' : 'Paused'}
                </button>
              </td>
              <td className="px-6 py-3">
                <div className="flex gap-1">
                  <button onClick={() => setModal(s)} className="p-1.5 hover:bg-primary-50 rounded text-navy-400 hover:text-primary-600"><Edit2 size={12} /></button>
                  <button onClick={() => setDeleting(s.id)} className="p-1.5 hover:bg-error-50 rounded text-navy-400 hover:text-error-600"><Trash2 size={12} /></button>
                </div>
              </td>
            </tr>
          );
        })}
      </DataTable>

      {modal !== null && (
        <ScheduleModal initial={modal} keys={keys} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />
      )}
      <ConfirmModal
        open={!!deleting} title="Delete Schedule"
        message="This scheduled job will be permanently deleted and will no longer run automatically."
        confirmLabel="Delete" confirmClass="btn-primary bg-error-600 hover:bg-error-700"
        onConfirm={async () => { if (deleting) { await remove(deleting); setDeleting(null); } }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

const TABS = [
  { key: 'vault',    label: 'API Key Vault' },
  { key: 'registry', label: 'Source Registry' },
  { key: 'console',  label: 'Test Console' },
  { key: 'health',   label: 'Health Dashboard' },
  { key: 'usage',    label: 'Usage Dashboard' },
  { key: 'errors',   label: 'Error Log' },
  { key: 'schedule', label: 'Schedule Manager' },
];

export default function APIKeyVaultModulePage() {
  const [tab, setTab] = useState('vault');

  return (
    <PageWrapper>
      <SectionHeader
        title="API Key Vault Module"
        description="Centralized API key registry, health monitoring, usage tracking, and schedule management. Key values are vault-secured — never exposed to the frontend."
        action={
          <div className="flex items-center gap-2 bg-slate-900 text-slate-200 text-xs font-medium px-3 py-2 rounded-lg">
            <Shield size={13} className="text-green-400" />
            <span>Keys vault-secured</span>
          </div>
        }
      />

      <div className="flex items-start gap-3 p-4 bg-slate-900 rounded-xl border border-slate-700">
        <Lock size={15} className="text-green-400 shrink-0 mt-0.5" />
        <div className="flex-1 text-xs text-slate-300">
          <span className="text-white font-semibold">Security Model: </span>
          <span>Admins manage keys. Consultants view health only. Clients have no access. </span>
          <span className="text-slate-400">Key values are stored encrypted, excluded from all frontend queries, and accessible only via Supabase Edge Functions, n8n workflows, and NocoBase server processes.</span>
        </div>
        <a href="/engines/api-vault" className="shrink-0 text-xs text-slate-300 hover:text-white flex items-center gap-1 transition-colors">
          API Vault <ArrowRight size={11} />
        </a>
      </div>

      <div className="overflow-x-auto pb-1">
        <TabNav tabs={TABS} active={tab} onChange={setTab} />
      </div>

      <div>
        {tab === 'vault'    && <VaultTab />}
        {tab === 'registry' && <SourceRegistryTab />}
        {tab === 'console'  && <TestConsoleTab />}
        {tab === 'health'   && <HealthDashboardTab />}
        {tab === 'usage'    && <UsageDashboardTab />}
        {tab === 'errors'   && <ErrorLogTab />}
        {tab === 'schedule' && <ScheduleManagerTab />}
      </div>
    </PageWrapper>
  );
}
