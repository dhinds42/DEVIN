import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database, Globe, Zap, RefreshCw, CheckCircle2, XCircle,
  AlertTriangle, Clock, ExternalLink, Plus, Search, Filter,
  Edit2, Trash2, Star, Shield, Activity, BarChart3,
  ChevronDown, X, Check, ArrowUpRight, Plug, BookOpen,
} from 'lucide-react';
import { useSourceAudit, type SourceAuditEntry, type SourceAuditInsert } from '../../hooks/useSourceAudit';

// ── Constants ────────────────────────────────────────────────────────────────

const MODES = ['trucking', 'rail', 'air', 'maritime', 'intermodal', 'ltl', 'ftl'];
const KPI_DOMAINS = [
  'financial_health', 'operations', 'fleet_management', 'safety', 'compliance',
  'workforce', 'technology', 'customer_performance', 'growth_readiness',
  'profitability_intelligence', 'leadership', 'business_resilience',
];
const ACCESS_METHODS = ['api', 'bulk_download', 'scrape', 'manual', 'sftp', 'feed'];
const REFRESH_OPTIONS = ['realtime', 'daily', 'weekly', 'monthly', 'quarterly', 'annual', 'on_demand', 'unknown'];
const SCHEMA_OPTIONS = ['stable', 'volatile', 'unknown'];
const STATUS_OPTIONS = ['active', 'inactive', 'under_review', 'deprecated'];
const GRAINS = ['company', 'carrier', 'aggregate', 'indicator', 'fleet'];
const GEOGRAPHIES = ['national', 'state', 'regional', 'local', 'global'];

type TabId = 'dashboard' | 'reliability' | 'api_tracker' | 'refresh_tracker';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard',      label: 'Source Audit Dashboard',   icon: BarChart3 },
  { id: 'reliability',    label: 'Source Reliability Review', icon: Shield },
  { id: 'api_tracker',    label: 'API Availability Tracker',  icon: Zap },
  { id: 'refresh_tracker',label: 'Dataset Refresh Tracker',   icon: RefreshCw },
];

// ── Shared helpers ───────────────────────────────────────────────────────────

function ScoreDot({ value, max = 10 }: { value: number | null; max?: number }) {
  if (value == null) return <span className="text-slate-300 text-xs">—</span>;
  const pct = (value / max) * 100;
  const color = pct >= 80 ? 'text-emerald-600' : pct >= 60 ? 'text-blue-600' : pct >= 40 ? 'text-amber-600' : 'text-red-600';
  return <span className={`text-sm font-bold ${color}`}>{value.toFixed(1)}</span>;
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:       'bg-emerald-50 text-emerald-700 border-emerald-200',
    inactive:     'bg-slate-100 text-slate-500 border-slate-200',
    under_review: 'bg-amber-50 text-amber-700 border-amber-200',
    deprecated:   'bg-red-50 text-red-600 border-red-200',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${map[status] ?? 'bg-slate-100 text-slate-500 border-slate-200'}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

function DomainPill({ domain }: { domain: string | null }) {
  if (!domain) return null;
  const colors: Record<string, string> = {
    safety: 'bg-red-50 text-red-700', compliance: 'bg-orange-50 text-orange-700',
    workforce: 'bg-blue-50 text-blue-700', financial_health: 'bg-emerald-50 text-emerald-700',
    operations: 'bg-sky-50 text-sky-700', fleet_management: 'bg-cyan-50 text-cyan-700',
    technology: 'bg-violet-50 text-violet-700', customer_performance: 'bg-pink-50 text-pink-700',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${colors[domain] ?? 'bg-slate-50 text-slate-600'}`}>
      {domain.replace(/_/g, ' ')}
    </span>
  );
}

function ApiPill({ available }: { available: boolean }) {
  return available
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 size={9} />API</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200"><XCircle size={9} />No API</span>;
}

function daysSince(dateStr: string | null): number | null {
  if (!dateStr) return null;
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
}

function FreshnessTag({ entry }: { entry: { last_reviewed: string | null; last_checked: string | null } }) {
  const days = daysSince(entry.last_reviewed ?? entry.last_checked);
  if (days == null) return <span className="text-xs text-slate-400">Never reviewed</span>;
  if (days <= 7)  return <span className="text-xs text-emerald-600 font-medium">{days}d ago</span>;
  if (days <= 30) return <span className="text-xs text-amber-600 font-medium">{days}d ago</span>;
  return <span className="text-xs text-red-600 font-medium">{days}d ago — overdue</span>;
}

// ── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color = 'text-blue-600', bg = 'bg-blue-50' }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string;
  color?: string; bg?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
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

// ── Entry form modal ─────────────────────────────────────────────────────────

const EMPTY_FORM: Partial<SourceAuditInsert> = {
  source_name: '', dataset_name: '', mode: '', submode: '', owner: '',
  website_url: '', api_url: '', access_method: 'api', api_available: false,
  auth_required: false, refresh_frequency: 'unknown', last_checked: null,
  historical_depth: '', geography: 'national', kpi_domain: '', grain: 'aggregate',
  schema_stability: 'unknown', reliability_score: null, tbhi_priority_score: null,
  notes: '', status: 'active',
};

interface EntryModalProps {
  initial?: SourceAuditEntry | null;
  onSave: (payload: Partial<SourceAuditInsert>) => Promise<void>;
  onClose: () => void;
}

function EntryModal({ initial, onSave, onClose }: EntryModalProps) {
  const [form, setForm] = useState<Partial<SourceAuditInsert>>(
    initial ? { ...initial } : { ...EMPTY_FORM }
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const set = (k: keyof SourceAuditInsert, v: unknown) =>
    setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.source_name || !form.dataset_name) { setErr('Source name and dataset name are required.'); return; }
    setSaving(true);
    setErr(null);
    try {
      await onSave(form);
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, child: React.ReactNode, required = false) => (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {child}
    </div>
  );

  const inp = (k: keyof SourceAuditInsert, placeholder = '') => (
    <input
      value={(form[k] as string) ?? ''}
      onChange={e => set(k, e.target.value)}
      placeholder={placeholder}
      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  );

  const sel = (k: keyof SourceAuditInsert, opts: string[]) => (
    <select
      value={(form[k] as string) ?? ''}
      onChange={e => set(k, e.target.value)}
      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <option value="">— Select —</option>
      {opts.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );

  const numInp = (k: keyof SourceAuditInsert, placeholder = '0–10') => (
    <input
      type="number" min={0} max={10} step={0.1}
      value={(form[k] as number) ?? ''}
      onChange={e => set(k, e.target.value === '' ? null : parseFloat(e.target.value))}
      placeholder={placeholder}
      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {initial ? 'Edit Source' : 'Add Source to Audit Catalog'}
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><X size={16} /></button>
        </div>

        <div className="p-6 space-y-4">
          {err && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{err}</div>}

          <div className="grid grid-cols-2 gap-4">
            {field('Source Name', inp('source_name', 'e.g. FMCSA Motor Carrier Census'), true)}
            {field('Dataset Name', inp('dataset_name', 'e.g. MCMIS'), true)}
          </div>
          <div className="grid grid-cols-3 gap-4">
            {field('Mode', sel('mode', MODES))}
            {field('Submode', inp('submode', 'e.g. LTL, FTL'))}
            {field('Owner / Agency', inp('owner', 'e.g. FMCSA'))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {field('Website URL', inp('website_url', 'https://'))}
            {field('API URL', inp('api_url', 'https://api...'))}
          </div>
          <div className="grid grid-cols-3 gap-4">
            {field('Access Method', sel('access_method', ACCESS_METHODS))}
            {field('Refresh Frequency', sel('refresh_frequency', REFRESH_OPTIONS))}
            {field('Geography', sel('geography', GEOGRAPHIES))}
          </div>
          <div className="grid grid-cols-3 gap-4">
            {field('KPI Domain', sel('kpi_domain', KPI_DOMAINS))}
            {field('Grain', sel('grain', GRAINS))}
            {field('Schema Stability', sel('schema_stability', SCHEMA_OPTIONS))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {field('Historical Depth', inp('historical_depth', 'e.g. 10 years'))}
            {field('Status', sel('status', STATUS_OPTIONS))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {field('Reliability Score (0–10)', numInp('reliability_score'))}
            {field('TBHI Priority Score (0–10)', numInp('tbhi_priority_score'))}
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox" checked={form.api_available ?? false}
                onChange={e => set('api_available', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600"
              />
              <span className="text-sm text-slate-700">API Available</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox" checked={form.auth_required ?? false}
                onChange={e => set('auth_required', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600"
              />
              <span className="text-sm text-slate-700">Auth Required</span>
            </label>
          </div>

          {field('Notes', (
            <textarea
              rows={3} value={form.notes ?? ''}
              onChange={e => set('notes', e.target.value)}
              placeholder="Usage notes, data quirks, access instructions..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          ))}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
          <button
            onClick={handleSave} disabled={saving}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2"
          >
            {saving ? <><RefreshCw size={13} className="animate-spin" />Saving…</> : <><Check size={13} />Save Source</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tab 1: Source Audit Dashboard ────────────────────────────────────────────

function AuditDashboard({ entries, stats, onEdit, onDelete, onMarkChecked, onAdd, loading }: {
  entries: SourceAuditEntry[];
  stats: ReturnType<typeof useSourceAudit>['stats'];
  onEdit: (e: SourceAuditEntry) => void;
  onDelete: (id: string) => void;
  onMarkChecked: (id: string) => void;
  onAdd: () => void;
  loading: boolean;
}) {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('');

  const filtered = entries.filter(e => {
    if (modeFilter && e.mode !== modeFilter) return false;
    if (domainFilter && e.kpi_domain !== domainFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return e.source_name.toLowerCase().includes(s) || e.dataset_name.toLowerCase().includes(s) || (e.owner ?? '').toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <StatCard icon={Database} label="Total Sources"    value={stats.total} />
        <StatCard icon={CheckCircle2} label="Active"       value={stats.active}       color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={Zap}          label="API-Enabled"  value={stats.apiEnabled}   color="text-blue-600" bg="bg-blue-50" />
        <StatCard icon={AlertTriangle} label="Under Review" value={stats.underReview} color="text-amber-600" bg="bg-amber-50" />
        <StatCard icon={Star}         label="Avg Reliability" value={`${stats.avgReliability}/10`} color="text-violet-600" bg="bg-violet-50" />
        <StatCard icon={Activity}     label="Avg Priority"    value={`${stats.avgPriority}/10`}   color="text-sky-600" bg="bg-sky-50" />
        <StatCard icon={Clock}        label="Need Check"       value={stats.needsCheck}           color="text-orange-600" bg="bg-orange-50" />
      </div>

      {/* Filters + Add */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search sources…"
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select value={modeFilter} onChange={e => setModeFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All modes</option>
          {MODES.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={domainFilter} onChange={e => setDomainFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All domains</option>
          {KPI_DOMAINS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
        </select>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={14} />Add Source
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <div key={i} className="h-12 bg-white rounded-xl border border-slate-200 animate-pulse" />)}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Source / Dataset', 'Owner', 'Mode', 'Domain', 'Access', 'API', 'Reliability', 'Priority', 'Status', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && (
                  <tr><td colSpan={10} className="px-4 py-10 text-center text-slate-400 text-sm">No sources found</td></tr>
                )}
                {filtered.map(e => (
                  <tr key={e.source_audit_id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 text-xs">{e.source_name}</p>
                      <p className="text-[10px] text-slate-400">{e.dataset_name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{e.owner ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 capitalize">{e.mode ?? '—'}</td>
                    <td className="px-4 py-3"><DomainPill domain={e.kpi_domain} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500 capitalize">{e.access_method ?? '—'}</td>
                    <td className="px-4 py-3"><ApiPill available={e.api_available} /></td>
                    <td className="px-4 py-3"><ScoreDot value={e.reliability_score} /></td>
                    <td className="px-4 py-3"><ScoreDot value={e.tbhi_priority_score} /></td>
                    <td className="px-4 py-3"><StatusPill status={e.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {e.website_url && (
                          <a href={e.website_url} target="_blank" rel="noopener noreferrer"
                            className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-blue-600 transition-colors">
                            <ExternalLink size={13} />
                          </a>
                        )}
                        <button onClick={() => onMarkChecked(e.source_audit_id)}
                          className="p-1.5 hover:bg-emerald-50 rounded text-slate-400 hover:text-emerald-600 transition-colors" title="Mark checked today">
                          <Check size={13} />
                        </button>
                        <button onClick={() => onEdit(e)}
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition-colors">
                          <Edit2 size={13} />
                        </button>
                        <button onClick={() => onDelete(e.source_audit_id)}
                          className="p-1.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 transition-colors">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 2: Source Reliability Review ────────────────────────────────────────

function ReliabilityReview({ entries }: { entries: SourceAuditEntry[] }) {
  const sorted = [...entries].sort((a, b) => (b.reliability_score ?? 0) - (a.reliability_score ?? 0));

  const bands = [
    { label: 'Excellent (9–10)', min: 9, color: 'bg-emerald-500', text: 'text-emerald-700', count: entries.filter(e => (e.reliability_score ?? 0) >= 9).length },
    { label: 'Good (7–8.9)',     min: 7, color: 'bg-green-500',   text: 'text-green-700',  count: entries.filter(e => (e.reliability_score ?? 0) >= 7 && (e.reliability_score ?? 0) < 9).length },
    { label: 'Fair (5–6.9)',     min: 5, color: 'bg-amber-500',   text: 'text-amber-700',  count: entries.filter(e => (e.reliability_score ?? 0) >= 5 && (e.reliability_score ?? 0) < 7).length },
    { label: 'Poor (< 5)',       min: 0, color: 'bg-red-500',     text: 'text-red-700',    count: entries.filter(e => (e.reliability_score ?? 0) < 5).length },
  ];

  return (
    <div className="space-y-6">
      {/* Band summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {bands.map(b => (
          <div key={b.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className={`w-8 h-1.5 rounded-full ${b.color} mb-2`} />
            <p className="text-xs text-slate-500">{b.label}</p>
            <p className={`text-2xl font-bold ${b.text}`}>{b.count}</p>
          </div>
        ))}
      </div>

      {/* Ranked list */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <p className="text-sm font-bold text-slate-800">All Sources — Reliability Ranked</p>
          <p className="text-xs text-slate-400">{sorted.length} sources</p>
        </div>
        <div className="divide-y divide-slate-100">
          {sorted.map((e, i) => {
            const score = e.reliability_score ?? 0;
            const barColor = score >= 9 ? 'bg-emerald-500' : score >= 7 ? 'bg-green-500' : score >= 5 ? 'bg-amber-500' : 'bg-red-500';
            return (
              <div key={e.source_audit_id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <span className="w-6 text-xs font-bold text-slate-400 text-center">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">{e.source_name}</p>
                    <DomainPill domain={e.kpi_domain} />
                    <StatusPill status={e.status} />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${score * 10}%` }} />
                    </div>
                    <ScoreDot value={e.reliability_score} />
                    <span className="text-xs text-slate-400">/ 10</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-slate-500">{e.owner}</p>
                  <p className="text-[10px] text-slate-400">{e.schema_stability}</p>
                </div>
                {e.website_url && (
                  <a href={e.website_url} target="_blank" rel="noopener noreferrer"
                    className="text-slate-400 hover:text-blue-600 transition-colors">
                    <ArrowUpRight size={14} />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Tab 3: API Availability Tracker ─────────────────────────────────────────

function APIAvailabilityTracker({ entries }: { entries: SourceAuditEntry[] }) {
  const apiSources   = entries.filter(e => e.api_available);
  const noApiSources = entries.filter(e => !e.api_available);
  const authNeeded   = apiSources.filter(e => e.auth_required);
  const freeAccess   = apiSources.filter(e => !e.auth_required);

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Zap}          label="API Available"    value={apiSources.length}   color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={XCircle}      label="No API"           value={noApiSources.length} color="text-slate-500"   bg="bg-slate-50" />
        <StatCard icon={Shield}       label="Auth Required"    value={authNeeded.length}   color="text-amber-600"  bg="bg-amber-50" />
        <StatCard icon={CheckCircle2} label="Open Access"      value={freeAccess.length}   color="text-blue-600"   bg="bg-blue-50" />
      </div>

      {/* API-enabled sources */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <p className="text-sm font-bold text-slate-800">API-Enabled Sources</p>
          <p className="text-xs text-slate-400 mt-0.5">Sources with programmatic access available</p>
        </div>
        <div className="divide-y divide-slate-100">
          {apiSources.length === 0 && (
            <p className="px-5 py-8 text-center text-slate-400 text-sm">No API-enabled sources yet</p>
          )}
          {apiSources.map(e => (
            <div key={e.source_audit_id} className="px-5 py-4 flex items-start gap-4 hover:bg-slate-50 transition-colors">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${e.auth_required ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                {e.auth_required ? <Shield size={14} className="text-amber-600" /> : <Zap size={14} className="text-emerald-600" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center flex-wrap gap-2 mb-1">
                  <p className="text-sm font-semibold text-slate-800">{e.source_name}</p>
                  {e.auth_required
                    ? <span className="text-[10px] font-semibold px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">Auth required</span>
                    : <span className="text-[10px] font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">Open access</span>
                  }
                  <DomainPill domain={e.kpi_domain} />
                </div>
                {e.api_url && (
                  <code className="text-[11px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded">{e.api_url}</code>
                )}
                {e.notes && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{e.notes}</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <ScoreDot value={e.reliability_score} />
                {e.api_url && (
                  <a href={e.api_url} target="_blank" rel="noopener noreferrer"
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sources without API */}
      {noApiSources.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <p className="text-sm font-bold text-slate-800">Sources Without API Access</p>
            <p className="text-xs text-slate-400 mt-0.5">Consider prioritizing API integration for high-priority sources</p>
          </div>
          <div className="divide-y divide-slate-100">
            {noApiSources.sort((a, b) => (b.tbhi_priority_score ?? 0) - (a.tbhi_priority_score ?? 0)).map(e => (
              <div key={e.source_audit_id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <XCircle size={16} className="text-slate-300 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{e.source_name}</p>
                  <p className="text-[10px] text-slate-400">{e.access_method} · {e.owner}</p>
                </div>
                <DomainPill domain={e.kpi_domain} />
                <div className="text-right">
                  <p className="text-[10px] text-slate-400">Priority</p>
                  <ScoreDot value={e.tbhi_priority_score} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 4: Dataset Refresh Tracker ───────────────────────────────────────────

function RefreshTracker({ entries, onMarkChecked }: { entries: SourceAuditEntry[]; onMarkChecked: (id: string) => void }) {
  const overdue   = entries.filter(e => { const d = daysSince(e.last_reviewed ?? e.last_checked); return d == null || d > 30; });
  const recent    = entries.filter(e => { const d = daysSince(e.last_reviewed ?? e.last_checked); return d != null && d <= 7; });
  const moderate  = entries.filter(e => { const d = daysSince(e.last_reviewed ?? e.last_checked); return d != null && d > 7 && d <= 30; });

  const freqOrder: Record<string, number> = { realtime: 0, daily: 1, weekly: 2, monthly: 3, quarterly: 4, annual: 5, on_demand: 6, unknown: 7 };
  const sorted = [...entries].sort((a, b) =>
    (freqOrder[a.refresh_frequency ?? 'unknown'] ?? 7) - (freqOrder[b.refresh_frequency ?? 'unknown'] ?? 7)
  );

  const freqColor: Record<string, string> = {
    realtime: 'bg-emerald-100 text-emerald-800', daily: 'bg-green-100 text-green-800',
    weekly: 'bg-blue-100 text-blue-800', monthly: 'bg-sky-100 text-sky-800',
    quarterly: 'bg-amber-100 text-amber-800', annual: 'bg-orange-100 text-orange-800',
    on_demand: 'bg-slate-100 text-slate-700', unknown: 'bg-slate-100 text-slate-400',
  };

  return (
    <div className="space-y-6">
      {/* Health summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={15} className="text-red-500" />
            <p className="text-xs font-semibold text-red-700">Overdue / Never Checked</p>
          </div>
          <p className="text-2xl font-bold text-red-700">{overdue.length}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock size={15} className="text-amber-600" />
            <p className="text-xs font-semibold text-amber-700">Checked 7–30 days ago</p>
          </div>
          <p className="text-2xl font-bold text-amber-700">{moderate.length}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 size={15} className="text-emerald-600" />
            <p className="text-xs font-semibold text-emerald-700">Checked within 7 days</p>
          </div>
          <p className="text-2xl font-bold text-emerald-700">{recent.length}</p>
        </div>
      </div>

      {/* Full refresh schedule table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <p className="text-sm font-bold text-slate-800">Refresh Schedule</p>
          <p className="text-xs text-slate-400 mt-0.5">Sorted by refresh frequency — most frequent first</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Source', 'Owner', 'Frequency', 'Historical Depth', 'Last Reviewed', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.map(e => {
                return (
                  <tr key={e.source_audit_id} className={`hover:bg-slate-50 transition-colors ${(daysSince(e.last_reviewed ?? e.last_checked) ?? 999) > 30 ? 'bg-red-50/30' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 text-xs">{e.source_name}</p>
                      <p className="text-[10px] text-slate-400">{e.dataset_name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{e.owner ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${freqColor[e.refresh_frequency ?? 'unknown'] ?? 'bg-slate-100 text-slate-500'}`}>
                        {e.refresh_frequency ?? 'unknown'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{e.historical_depth ?? '—'}</td>
                    <td className="px-4 py-3">
                      <FreshnessTag entry={e} />
                    </td>
                    <td className="px-4 py-3"><StatusPill status={e.status} /></td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onMarkChecked(e.source_audit_id)}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
                      >
                        <Check size={10} />Mark Checked
                      </button>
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

// ── Main Page ────────────────────────────────────────────────────────────────

export default function SourceAuditFrameworkPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>('dashboard');
  const [modal, setModal] = useState<'add' | 'edit' | null>(null);
  const [editing, setEditing] = useState<SourceAuditEntry | null>(null);

  const { entries, loading, error, stats, create, update, remove, markChecked } = useSourceAudit();

  const handleEdit = (e: SourceAuditEntry) => { setEditing(e); setModal('edit'); };
  const handleDelete = async (id: string) => { if (confirm('Remove this source?')) await remove(id); };

  const handleSave = async (payload: Partial<SourceAuditInsert>) => {
    if (modal === 'edit' && editing) {
      await update(editing.source_audit_id, payload);
    } else {
      await create(payload);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center flex-shrink-0">
              <BookOpen size={17} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-slate-900">TBHI Source Audit Framework</h1>
              <p className="text-xs text-slate-500">Track, score, and govern every data source feeding the TBHI platform</p>
            </div>
            {/* Engine links */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/benchmarks/sources')}
                className="flex items-center gap-1.5 text-xs px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <Database size={12} />Benchmark Sources
              </button>
              <button
                onClick={() => navigate('/api-integrations')}
                className="flex items-center gap-1.5 text-xs px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <Plug size={12} />API Gateway
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-3 overflow-x-auto">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  tab === t.id ? 'bg-teal-600 text-white' : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <t.icon size={14} />{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">{error}</div>
        )}

        {tab === 'dashboard' && (
          <AuditDashboard
            entries={entries} stats={stats} loading={loading}
            onEdit={handleEdit} onDelete={handleDelete}
            onMarkChecked={markChecked} onAdd={() => { setEditing(null); setModal('add'); }}
          />
        )}
        {tab === 'reliability'     && <ReliabilityReview entries={entries} />}
        {tab === 'api_tracker'     && <APIAvailabilityTracker entries={entries} />}
        {tab === 'refresh_tracker' && <RefreshTracker entries={entries} onMarkChecked={markChecked} />}
      </div>

      {(modal === 'add' || modal === 'edit') && (
        <EntryModal
          initial={modal === 'edit' ? editing : null}
          onSave={handleSave}
          onClose={() => { setModal(null); setEditing(null); }}
        />
      )}
    </div>
  );
}
