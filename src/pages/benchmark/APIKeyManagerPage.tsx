import { useState, useMemo } from 'react';
import {
  Key, Plus, RefreshCw, X, AlertTriangle, CheckCircle2,
  XCircle, RotateCcw, Shield, Eye, EyeOff, Lock,
  Clock, Activity, Search, ChevronDown, ChevronUp,
  Calendar, Database, Wifi, Save, Copy, Check,
  ShieldCheck, ShieldOff, Zap,
} from 'lucide-react';
import { useAPIKeyManager, type APIKey } from '../../hooks/useAPIKeyManager';
import { PageWrapper, StatCard } from '../../components/benchmark/BenchmarkShared';

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string | null) {
  if (!iso) return 'Never';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

function MaskedKey({ hint }: { hint: string | null }) {
  return (
    <span className="font-mono text-xs bg-navy-100 px-2 py-0.5 rounded text-navy-600 tracking-wider">
      ••••••••••••{hint ?? '••••'}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:   'bg-success-100 text-success-700 ring-1 ring-success-200',
    pending:  'bg-warning-100 text-warning-700 ring-1 ring-warning-200',
    revoked:  'bg-error-100 text-error-700 ring-1 ring-error-200',
    expired:  'bg-navy-100 text-navy-500 ring-1 ring-navy-200',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {status}
    </span>
  );
}

function TestResultPill({ status }: { status: string | null }) {
  if (!status) return <span className="text-xs text-navy-400">Not tested</span>;
  if (status === 'pass') return <span className="inline-flex items-center gap-1 text-xs text-success-700"><CheckCircle2 size={11} />Pass</span>;
  if (status === 'fail') return <span className="inline-flex items-center gap-1 text-xs text-error-700"><XCircle size={11} />Fail</span>;
  return <span className="inline-flex items-center gap-1 text-xs text-warning-700"><Clock size={11} />{status}</span>;
}

function ExpiryBadge({ date }: { date: string | null }) {
  const days = daysUntil(date);
  if (days === null) return <span className="text-xs text-navy-400">—</span>;
  if (days < 0) return <span className="text-xs font-semibold text-error-600">Expired {Math.abs(days)}d ago</span>;
  if (days <= 7) return <span className="text-xs font-semibold text-error-600">{days}d left</span>;
  if (days <= 30) return <span className="text-xs font-semibold text-warning-600">{days}d left</span>;
  return <span className="text-xs text-navy-500">{new Date(date!).toLocaleDateString()}</span>;
}

// ── Add/Edit Modal ────────────────────────────────────────────────────────────

interface KeyModalProps {
  initial?: Partial<APIKey>;
  onClose: () => void;
  onCreate: (payload: Partial<APIKey>, plainKey: string) => Promise<void>;
  onUpdate: (id: string, payload: Partial<APIKey>) => Promise<void>;
  saving: boolean;
}

function KeyModal({ initial, onClose, onCreate, onUpdate, saving }: KeyModalProps) {
  const isEdit = !!initial?.id;
  const [form, setForm] = useState<Partial<APIKey>>({
    provider_name: '',
    source_name: '',
    auth_type: 'api_key',
    base_url: '',
    api_key_location: 'header',
    key_parameter_name: 'X-API-Key',
    environment: 'production',
    status: 'active',
    rotation_interval_days: 90,
    ...initial,
  });
  const [plainKey, setPlainKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const f = (k: keyof APIKey, v: unknown) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.provider_name?.trim()) { setError('Provider name is required.'); return; }
    if (!isEdit && !plainKey.trim()) { setError('API key value is required for new entries.'); return; }
    setError(null);
    try {
      if (isEdit) {
        await onUpdate(initial!.id!, form);
      } else {
        await onCreate(form, plainKey);
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-200 bg-navy-900 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-navy-700 rounded-lg flex items-center justify-center">
              <Lock size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">{isEdit ? 'Edit Key Metadata' : 'Add API Key to Vault'}</p>
              <p className="text-xs text-navy-400">Keys are encrypted at rest — never exposed to the frontend</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-700 rounded-lg"><X size={16} className="text-white" /></button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="bg-error-50 border border-error-200 rounded-lg p-3 text-sm text-error-700 flex items-center gap-2">
              <AlertTriangle size={14} className="flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Security notice */}
          <div className="bg-navy-50 border border-navy-200 rounded-xl p-3 flex items-start gap-3">
            <ShieldCheck size={16} className="text-navy-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-navy-600">
              The key value is encrypted with pgcrypto before storage. After saving, only the last 4 characters are visible in the UI. The decrypted key is only available to backend edge functions via service role.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="input-label">Provider Name <span className="text-error-500">*</span></label>
              <input className="input-field" value={form.provider_name ?? ''} onChange={e => f('provider_name', e.target.value)} placeholder="e.g. FRED API" />
            </div>
            <div>
              <label className="input-label">Source Name</label>
              <input className="input-field" value={form.source_name ?? ''} onChange={e => f('source_name', e.target.value)} placeholder="e.g. Federal Reserve" />
            </div>
            <div>
              <label className="input-label">Auth Type</label>
              <select className="input-field" value={form.auth_type ?? 'api_key'} onChange={e => f('auth_type', e.target.value)}>
                {['api_key','bearer_token','oauth2','basic','hmac','custom'].map(t => (
                  <option key={t} value={t}>{t.replace(/_/g, ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="input-label">Base URL</label>
              <input className="input-field" value={form.base_url ?? ''} onChange={e => f('base_url', e.target.value)} placeholder="https://api.example.gov" />
            </div>
            <div>
              <label className="input-label">Key Location</label>
              <select className="input-field" value={form.api_key_location ?? 'header'} onChange={e => f('api_key_location', e.target.value)}>
                {['header','query','body'].map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Header / Param Name</label>
              <input className="input-field font-mono text-xs" value={form.key_parameter_name ?? ''} onChange={e => f('key_parameter_name', e.target.value)} placeholder="X-API-Key" />
            </div>
            <div>
              <label className="input-label">Environment</label>
              <select className="input-field" value={form.environment ?? 'production'} onChange={e => f('environment', e.target.value)}>
                {['production','sandbox','development'].map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Expiration Date</label>
              <input type="date" className="input-field" value={form.expiration_date ?? ''} onChange={e => f('expiration_date', e.target.value || null)} />
            </div>
            <div>
              <label className="input-label">Usage Limit</label>
              <input type="number" className="input-field" value={form.usage_limit ?? ''} onChange={e => f('usage_limit', e.target.value ? parseInt(e.target.value) : null)} placeholder="e.g. 10000" />
            </div>
            <div>
              <label className="input-label">Rotation Interval (days)</label>
              <input type="number" className="input-field" value={form.rotation_interval_days ?? ''} onChange={e => f('rotation_interval_days', e.target.value ? parseInt(e.target.value) : null)} placeholder="e.g. 90" />
            </div>

            {/* Key input — only for new keys */}
            {!isEdit && (
              <div className="col-span-2">
                <label className="input-label">API Key Value <span className="text-error-500">*</span></label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    className="input-field font-mono pr-10"
                    value={plainKey}
                    onChange={e => setPlainKey(e.target.value)}
                    placeholder="Paste your API key here"
                    autoComplete="off"
                    data-1p-ignore
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-700"
                  >
                    {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <p className="text-xs text-navy-400 mt-1">Transmitted over TLS, encrypted with pgcrypto before storage. The plaintext is never persisted in logs.</p>
              </div>
            )}

            <div className="col-span-2">
              <label className="input-label">Notes</label>
              <textarea className="input-field resize-none" rows={2} value={form.notes ?? ''} onChange={e => f('notes', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-navy-200">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary gap-2">
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Encrypting & Saving…' : isEdit ? 'Save Changes' : 'Encrypt & Store Key'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Rotate Modal ──────────────────────────────────────────────────────────────

function RotateModal({ keyRow, onClose, onRotate, saving }: {
  keyRow: APIKey;
  onClose: () => void;
  onRotate: (id: string, newKey: string) => Promise<void>;
  saving: boolean;
}) {
  const [newKey, setNewKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRotate = async () => {
    if (!newKey.trim()) { setError('New key value is required.'); return; }
    setError(null);
    try {
      await onRotate(keyRow.id, newKey);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Rotation failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-navy-200 bg-warning-600 rounded-t-2xl">
          <RotateCcw size={18} className="text-white" />
          <p className="text-sm font-bold text-white">Rotate API Key</p>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-navy-600">
            Rotating the key for <strong>{keyRow.provider_name}</strong>. The old key will be replaced. Make sure the new key is already active in the provider's dashboard.
          </p>
          {error && <div className="bg-error-50 border border-error-200 rounded-lg p-3 text-sm text-error-700">{error}</div>}
          <div>
            <label className="input-label">New API Key <span className="text-error-500">*</span></label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                className="input-field font-mono pr-10"
                value={newKey}
                onChange={e => setNewKey(e.target.value)}
                placeholder="Paste new API key"
                autoComplete="off"
                data-1p-ignore
              />
              <button type="button" onClick={() => setShowKey(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-700">
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-navy-200">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={handleRotate} disabled={saving || !newKey} className="bg-warning-600 hover:bg-warning-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50">
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <RotateCcw size={14} />}
            {saving ? 'Rotating…' : 'Rotate Key'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Key Card ──────────────────────────────────────────────────────────────────

function KeyCard({
  k, onEdit, onTest, onRotate, onRevoke, testing,
}: {
  k: APIKey;
  onEdit: (k: APIKey) => void;
  onTest: (id: string) => void;
  onRotate: (k: APIKey) => void;
  onRevoke: (id: string) => void;
  testing: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const days = daysUntil(k.expiration_date);
  const isExpiringSoon = days !== null && days >= 0 && days <= 30;
  const isExpired = days !== null && days < 0;
  const rotationDue = k.rotation_interval_days && k.last_rotated_at
    ? (new Date(k.last_rotated_at).getTime() + k.rotation_interval_days * 86400000) <= Date.now() + 14 * 86400000
    : false;

  const copyHint = () => {
    navigator.clipboard.writeText(`••••••••••••${k.key_hint ?? '????'}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const envColor: Record<string, string> = {
    production: 'bg-error-100 text-error-700',
    sandbox:    'bg-warning-100 text-warning-700',
    development:'bg-navy-100 text-navy-600',
  };

  return (
    <div className={`card overflow-hidden transition-all ${k.status === 'revoked' || isExpired ? 'opacity-60' : ''}`}>
      {/* Alert strip */}
      {(isExpiringSoon || rotationDue) && k.status === 'active' && (
        <div className={`px-4 py-1.5 text-xs flex items-center gap-2 ${isExpiringSoon ? 'bg-warning-50 text-warning-700' : 'bg-primary-50 text-primary-700'}`}>
          <AlertTriangle size={11} />
          {isExpiringSoon ? `Expires in ${days} day${days !== 1 ? 's' : ''}` : 'Rotation recommended'}
        </div>
      )}

      <div className="flex items-center gap-4 p-4">
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          k.status === 'active' ? 'bg-navy-900' : 'bg-navy-200'
        }`}>
          <Key size={18} className={k.status === 'active' ? 'text-white' : 'text-navy-400'} />
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-navy-900">{k.provider_name}</p>
            {k.source_name && <span className="text-xs text-navy-500">{k.source_name}</span>}
            <StatusPill status={k.status} />
            <span className={`text-xs px-1.5 py-0.5 rounded capitalize ${envColor[k.environment] ?? 'bg-navy-100 text-navy-500'}`}>
              {k.environment}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <MaskedKey hint={k.key_hint} />
            <span className="text-xs text-navy-400 uppercase">{k.auth_type?.replace(/_/g, ' ')}</span>
            <TestResultPill status={k.last_test_status} />
            <span className="text-xs text-navy-400">Tested {timeAgo(k.last_tested)}</span>
          </div>
        </div>

        {/* Expiry */}
        <div className="hidden lg:block text-right flex-shrink-0 w-24">
          <p className="text-[10px] text-navy-400 mb-0.5">Expires</p>
          <ExpiryBadge date={k.expiration_date} />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => onTest(k.id)}
            disabled={testing === k.id || k.status !== 'active'}
            className="btn-secondary text-xs py-1.5 px-2.5 gap-1"
            title="Test Connection"
          >
            {testing === k.id ? <RefreshCw size={12} className="animate-spin" /> : <Wifi size={12} />}
            {testing === k.id ? 'Testing…' : 'Test'}
          </button>
          <button onClick={() => onEdit(k)} className="btn-secondary text-xs py-1.5 px-2.5" title="Edit">
            Edit
          </button>
          {k.status === 'active' && (
            <button onClick={() => onRotate(k)} className="btn-secondary text-xs py-1.5 px-2.5 gap-1 text-warning-600 border-warning-200 hover:bg-warning-50" title="Rotate Key">
              <RotateCcw size={12} /> Rotate
            </button>
          )}
          {k.status === 'active' && (
            <button onClick={() => onRevoke(k.id)} className="btn-secondary text-xs py-1.5 px-2.5 gap-1 text-error-600 border-error-200 hover:bg-error-50" title="Revoke">
              <ShieldOff size={12} /> Revoke
            </button>
          )}
          <button onClick={() => setExpanded(e => !e)} className="btn-ghost text-xs py-1.5 px-2">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-navy-100 bg-navy-50/40 p-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-4">
            <div>
              <p className="text-xs text-navy-400 mb-0.5">Base URL</p>
              <p className="font-medium text-navy-800 text-xs truncate">{k.base_url ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-navy-400 mb-0.5">Key Location</p>
              <p className="font-medium text-navy-800 capitalize">{k.api_key_location} → {k.key_parameter_name}</p>
            </div>
            <div>
              <p className="text-xs text-navy-400 mb-0.5">Usage</p>
              <p className="font-medium text-navy-800">
                {k.usage_count.toLocaleString()}
                {k.usage_limit ? ` / ${k.usage_limit.toLocaleString()}` : ''}
              </p>
            </div>
            <div>
              <p className="text-xs text-navy-400 mb-0.5">Last Rotated</p>
              <p className="font-medium text-navy-800">{timeAgo(k.last_rotated_at)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-navy-900 rounded-lg px-3 py-2 flex-1 max-w-xs">
              <Lock size={12} className="text-navy-400" />
              <span className="font-mono text-xs text-navy-200 tracking-widest">••••••••••••{k.key_hint ?? '????'}</span>
              <button onClick={copyHint} className="ml-auto text-navy-400 hover:text-white transition-colors">
                {copied ? <Check size={12} className="text-success-400" /> : <Copy size={12} />}
              </button>
            </div>
            <p className="text-xs text-navy-400 italic">Key is encrypted at rest. Only edge functions can access the plaintext.</p>
          </div>

          {k.notes && <p className="text-xs text-navy-500 mt-2 italic">{k.notes}</p>}
        </div>
      )}
    </div>
  );
}

// ── Revoke Confirm ────────────────────────────────────────────────────────────

function RevokeConfirm({ keyRow, onConfirm, onClose }: { keyRow: APIKey; onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-error-100 rounded-xl flex items-center justify-center">
            <ShieldOff size={20} className="text-error-600" />
          </div>
          <div>
            <p className="font-bold text-navy-900">Revoke Key</p>
            <p className="text-xs text-navy-500">{keyRow.provider_name}</p>
          </div>
        </div>
        <p className="text-sm text-navy-600 mb-6">
          Revoking this key will immediately disable API access. Any integrations using it will stop working. This action cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={onConfirm} className="bg-error-600 hover:bg-error-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
            Revoke Key
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

type TabId = 'vault' | 'alerts' | 'rotation';

export default function APIKeyVaultPage() {
  const { keys, loading, saving, error, stats, create, update, rotate, testKey, revoke, reload } = useAPIKeyManager();

  const [activeTab, setActiveTab] = useState<TabId>('vault');
  const [search, setSearch] = useState('');
  const [filterEnv, setFilterEnv] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editKey, setEditKey] = useState<APIKey | null>(null);
  const [rotateKey, setRotateKey] = useState<APIKey | null>(null);
  const [revokeKey, setRevokeKey] = useState<APIKey | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { status: string; message: string }>>({});

  const handleTest = async (id: string) => {
    setTesting(id);
    try {
      const result = await testKey(id);
      setTestResults(prev => ({ ...prev, [id]: result }));
    } catch {
      setTestResults(prev => ({ ...prev, [id]: { status: 'fail', message: 'Test failed' } }));
    } finally {
      setTesting(null);
    }
  };

  const handleRevoke = async () => {
    if (!revokeKey) return;
    await revoke(revokeKey.id);
    setRevokeKey(null);
  };

  const filtered = useMemo(() => keys.filter(k => {
    if (search && !k.provider_name.toLowerCase().includes(search.toLowerCase()) && !(k.source_name ?? '').toLowerCase().includes(search.toLowerCase())) return false;
    if (filterEnv && k.environment !== filterEnv) return false;
    if (filterStatus && k.status !== filterStatus) return false;
    return true;
  }), [keys, search, filterEnv, filterStatus]);

  const expiringSoon = keys.filter(k => {
    const days = daysUntil(k.expiration_date);
    return k.status === 'active' && days !== null && days >= 0 && days <= 30;
  });
  const rotationDue = keys.filter(k =>
    k.status === 'active' && k.rotation_interval_days && k.last_rotated_at &&
    (new Date(k.last_rotated_at).getTime() + k.rotation_interval_days * 86400000) <= Date.now() + 14 * 86400000
  );

  const TABS: { id: TabId; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'vault',    label: 'Key Vault',        icon: Lock },
    { id: 'alerts',   label: 'Alerts',           icon: AlertTriangle, badge: expiringSoon.length + stats.testFailed },
    { id: 'rotation', label: 'Rotation Manager', icon: RotateCcw,     badge: stats.rotationDue },
  ];

  return (
    <PageWrapper>
      {/* Modals */}
      {(showAdd || editKey) && (
        <KeyModal
          initial={editKey ?? undefined}
          onClose={() => { setShowAdd(false); setEditKey(null); }}
          onCreate={create}
          onUpdate={update}
          saving={saving}
        />
      )}
      {rotateKey && (
        <RotateModal
          keyRow={rotateKey}
          onClose={() => setRotateKey(null)}
          onRotate={rotate}
          saving={saving}
        />
      )}
      {revokeKey && (
        <RevokeConfirm
          keyRow={revokeKey}
          onConfirm={handleRevoke}
          onClose={() => setRevokeKey(null)}
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 bg-navy-900 rounded-xl flex items-center justify-center">
              <Lock size={18} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-navy-900">API Key Vault</h1>
          </div>
          <p className="text-sm text-navy-500 ml-12">
            Encrypted credential storage — keys are never exposed to the frontend. Backend access via service role only.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={reload} className="btn-secondary gap-2">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary gap-2">
            <Plus size={14} /> Add Key
          </button>
        </div>
      </div>

      {/* Security banner */}
      <div className="bg-navy-900 rounded-xl p-4 flex items-center gap-4">
        <div className="flex items-center gap-3 flex-1">
          <ShieldCheck size={20} className="text-success-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-white">Vault Security Active</p>
            <p className="text-xs text-navy-300">All keys encrypted with pgcrypto · Frontend reads from safe view only · Decryption restricted to service_role · Admin access enforced via RLS</p>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0 text-right">
          <div>
            <p className="text-lg font-bold text-white">{stats.active}</p>
            <p className="text-xs text-navy-400">Active Keys</p>
          </div>
          <div>
            <p className={`text-lg font-bold ${stats.expiringSoon > 0 ? 'text-warning-400' : 'text-navy-300'}`}>{stats.expiringSoon}</p>
            <p className="text-xs text-navy-400">Expiring Soon</p>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Keys" value={stats.total} icon={Key} iconColor="text-primary-600" iconBg="bg-primary-100" subtitle="in vault" />
        <StatCard title="Active" value={stats.active} icon={ShieldCheck} iconColor="text-success-600" iconBg="bg-success-100" subtitle="operational" />
        <StatCard title="Expiring ≤30d" value={stats.expiringSoon} icon={Calendar} iconColor="text-warning-600" iconBg="bg-warning-100" subtitle="need renewal" />
        <StatCard title="Rotation Due" value={stats.rotationDue} icon={RotateCcw} iconColor="text-accent-600" iconBg="bg-accent-100" subtitle="within 14 days" />
      </div>

      {error && (
        <div className="bg-error-50 border border-error-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle size={16} className="text-error-600 flex-shrink-0" />
          <p className="text-sm text-error-700">{error}</p>
        </div>
      )}

      {/* Tab nav */}
      <div className="border-b border-navy-200">
        <div className="flex items-center gap-0.5 -mb-px">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  isActive ? 'border-primary-600 text-primary-700 bg-primary-50/50' : 'border-transparent text-navy-500 hover:text-navy-800 hover:bg-navy-50'
                }`}
              >
                <Icon size={15} />
                {tab.label}
                {!!tab.badge && tab.badge > 0 && (
                  <span className="bg-error-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Vault Tab ── */}
      {activeTab === 'vault' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
              <input type="text" className="input-field pl-8 py-2 text-sm" placeholder="Search providers…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="input-field py-2 text-sm w-36" value={filterEnv} onChange={e => setFilterEnv(e.target.value)}>
              <option value="">All Environments</option>
              {['production','sandbox','development'].map(e => <option key={e} value={e}>{e}</option>)}
            </select>
            <select className="input-field py-2 text-sm w-32" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All Status</option>
              {['active','pending','revoked','expired'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span className="text-sm text-navy-500 ml-auto">{filtered.length} keys</span>
          </div>

          {loading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-navy-100 animate-pulse rounded-xl" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <Lock size={32} className="mx-auto text-navy-300 mb-3" />
              <p className="text-sm text-navy-500 mb-4">No keys in vault.</p>
              <button onClick={() => setShowAdd(true)} className="btn-primary gap-2"><Plus size={14} /> Add First Key</button>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map(k => (
                <KeyCard
                  key={k.id}
                  k={k}
                  onEdit={setEditKey}
                  onTest={handleTest}
                  onRotate={setRotateKey}
                  onRevoke={id => setRevokeKey(keys.find(k => k.id === id)!)}
                  testing={testing}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Alerts Tab ── */}
      {activeTab === 'alerts' && (
        <div className="space-y-6">
          {expiringSoon.length === 0 && stats.testFailed === 0 ? (
            <div className="card p-12 text-center">
              <ShieldCheck size={32} className="mx-auto text-success-500 mb-3" />
              <p className="text-sm font-semibold text-success-700">All clear — no alerts</p>
              <p className="text-xs text-navy-400 mt-1">No keys expiring soon and all tests passing.</p>
            </div>
          ) : (
            <>
              {expiringSoon.length > 0 && (
                <div className="card overflow-hidden">
                  <div className="px-5 py-3 bg-warning-50 border-b border-warning-200 flex items-center gap-2">
                    <Calendar size={15} className="text-warning-600" />
                    <span className="text-sm font-semibold text-warning-800">Expiring Soon ({expiringSoon.length})</span>
                  </div>
                  <div className="divide-y divide-navy-100">
                    {expiringSoon.map(k => (
                      <div key={k.id} className="flex items-center gap-4 px-5 py-3">
                        <AlertTriangle size={14} className="text-warning-500 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-navy-900">{k.provider_name}</p>
                          <p className="text-xs text-navy-400">{k.environment} · {k.source_name ?? '—'}</p>
                        </div>
                        <ExpiryBadge date={k.expiration_date} />
                        <button onClick={() => setEditKey(k)} className="btn-secondary text-xs py-1 px-2.5">Update</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {stats.testFailed > 0 && (
                <div className="card overflow-hidden">
                  <div className="px-5 py-3 bg-error-50 border-b border-error-200 flex items-center gap-2">
                    <XCircle size={15} className="text-error-600" />
                    <span className="text-sm font-semibold text-error-800">Failed Last Test ({stats.testFailed})</span>
                  </div>
                  <div className="divide-y divide-navy-100">
                    {keys.filter(k => k.last_test_status === 'fail').map(k => (
                      <div key={k.id} className="flex items-center gap-4 px-5 py-3">
                        <XCircle size={14} className="text-error-500 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-navy-900">{k.provider_name}</p>
                          <p className="text-xs text-navy-400">Tested {timeAgo(k.last_tested)}</p>
                        </div>
                        <button
                          onClick={() => handleTest(k.id)}
                          disabled={testing === k.id}
                          className="btn-secondary text-xs py-1 px-2.5 gap-1"
                        >
                          {testing === k.id ? <RefreshCw size={11} className="animate-spin" /> : <Wifi size={11} />}
                          {testing === k.id ? 'Testing…' : 'Retry'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Rotation Tab ── */}
      {activeTab === 'rotation' && (
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-4">
              <RotateCcw size={18} className="text-primary-600" />
              <div>
                <p className="text-sm font-semibold text-navy-900">Key Rotation Schedule</p>
                <p className="text-xs text-navy-500">Rotate keys before they expire to maintain uninterrupted access.</p>
              </div>
            </div>
            <div className="space-y-2">
              {keys.filter(k => k.status === 'active' && k.rotation_interval_days).map(k => {
                const dueDate = k.last_rotated_at && k.rotation_interval_days
                  ? new Date(new Date(k.last_rotated_at).getTime() + k.rotation_interval_days * 86400000)
                  : null;
                const overdue = dueDate ? dueDate.getTime() <= Date.now() : false;
                const dueSoon = dueDate ? dueDate.getTime() <= Date.now() + 14 * 86400000 : false;
                return (
                  <div key={k.id} className={`flex items-center gap-4 p-3 rounded-xl border ${overdue ? 'border-error-200 bg-error-50' : dueSoon ? 'border-warning-200 bg-warning-50' : 'border-navy-200 bg-navy-50'}`}>
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${overdue ? 'bg-error-500' : dueSoon ? 'bg-warning-500' : 'bg-success-500'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-900">{k.provider_name}</p>
                      <p className="text-xs text-navy-500">
                        Every {k.rotation_interval_days}d · Last rotated {timeAgo(k.last_rotated_at)}
                        {dueDate && <span className="ml-2">· Due {dueDate.toLocaleDateString()}</span>}
                      </p>
                    </div>
                    <button
                      onClick={() => setRotateKey(k)}
                      className={`text-xs py-1.5 px-3 rounded-lg border font-medium gap-1 inline-flex items-center ${
                        overdue || dueSoon ? 'border-warning-300 text-warning-700 hover:bg-warning-100' : 'btn-secondary'
                      }`}
                    >
                      <RotateCcw size={11} /> Rotate Now
                    </button>
                  </div>
                );
              })}
              {keys.filter(k => k.status === 'active' && k.rotation_interval_days).length === 0 && (
                <p className="text-sm text-navy-400 text-center py-4">No keys with rotation schedules configured.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
