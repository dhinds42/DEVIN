import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, AlertOctagon, Bell, CheckCircle2, XCircle,
  Clock, Shield, RefreshCw, Plus, Edit2, Trash2, X, Check, Search, FileText, LayoutDashboard, Eye, EyeOff,
  Flag, RotateCcw, Activity, Zap, Database, TrendingDown,
  Info, ChevronDown, ChevronUp, Settings,
} from 'lucide-react';
import { useAlertThresholds, useAnomalyLogs, type AlertThreshold, type AnomalyLog } from '../../hooks/useAlertEngine';

// ── Constants ────────────────────────────────────────────────────────────────

const TRANSPORT_MODES = ['trucking', 'rail', 'air', 'maritime', 'intermodal', 'ltl', 'ftl', 'hazmat', 'reefer'];

const KPI_NAMES = [
  'tbhi_overall_score', 'safety_score', 'compliance_score', 'financial_score',
  'operations_score', 'workforce_score', 'fleet_score', 'technology_score',
  'customer_score', 'strategy_score', 'profitability_score', 'leadership_score',
  'resilience_score', 'driver_oos_rate', 'accident_rate', 'compliance_rate',
];

const KPI_DOMAINS = [
  'financial_health', 'operations', 'fleet_management', 'safety', 'compliance',
  'workforce', 'technology', 'customer_performance', 'growth_readiness',
  'profitability_intelligence', 'leadership', 'business_resilience',
];

const ANOMALY_TYPES = [
  'score_drop', 'extreme_z_score', 'missing_data', 'stale_source',
  'high_risk_movement', 'threshold_breach', 'persistence_breach', 'recovery',
];

type TabId = 'overview' | 'thresholds' | 'anomaly_log' | 'logic' | 'settings';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview',    label: 'Alert Overview',       icon: Activity },
  { id: 'thresholds',  label: 'Threshold Manager',    icon: Settings },
  { id: 'anomaly_log', label: 'Anomaly Log',           icon: AlertTriangle },
  { id: 'logic',       label: 'Alert Logic Reference', icon: Zap },
  { id: 'settings',    label: 'Routing & Connections', icon: Bell },
];

// ── Shared UI helpers ────────────────────────────────────────────────────────

const SEVERITY_CFG: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  fatal:    { label: 'Fatal',    color: 'text-red-800',    bg: 'bg-red-100',    border: 'border-red-300',    icon: AlertOctagon },
  critical: { label: 'Critical', color: 'text-red-700',    bg: 'bg-red-50',     border: 'border-red-200',    icon: AlertOctagon },
  warning:  { label: 'Warning',  color: 'text-amber-700',  bg: 'bg-amber-50',   border: 'border-amber-200',  icon: AlertTriangle },
  info:     { label: 'Info',     color: 'text-blue-700',   bg: 'bg-blue-50',    border: 'border-blue-200',   icon: Info },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  open:           { label: 'Open',           color: 'text-red-700',    bg: 'bg-red-50' },
  acknowledged:   { label: 'Acknowledged',   color: 'text-amber-700',  bg: 'bg-amber-50' },
  resolved:       { label: 'Resolved',       color: 'text-emerald-700',bg: 'bg-emerald-50' },
  false_positive: { label: 'False Positive', color: 'text-slate-600',  bg: 'bg-slate-100' },
};

function SeverityBadge({ severity }: { severity: string }) {
  const c = SEVERITY_CFG[severity] ?? SEVERITY_CFG.warning;
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${c.color} ${c.bg} ${c.border}`}>
      <Icon size={9} />{c.label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const c = STATUS_CFG[status] ?? STATUS_CFG.open;
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.color} ${c.bg}`}>
      {c.label}
    </span>
  );
}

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

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ── Threshold Form Modal ─────────────────────────────────────────────────────

const EMPTY_THRESH: Partial<AlertThreshold> = {
  transportation_mode: null, submode: null, kpi_name: '',
  kpi_domain: null, warning_threshold: null, critical_threshold: null,
  percent_drop_limit: null, persistence_periods: 1, hysteresis_enabled: false,
  hysteresis_value: null, z_score_warning: 2.0, z_score_critical: 3.0,
  stale_data_days: 30, missing_data_flag: true, active_status: true, description: null,
};

interface ThresholdModalProps {
  initial?: AlertThreshold | null;
  onSave: (payload: Partial<AlertThreshold>) => Promise<void>;
  onClose: () => void;
}

function ThresholdModal({ initial, onSave, onClose }: ThresholdModalProps) {
  const [form, setForm] = useState<Partial<AlertThreshold>>(initial ? { ...initial } : { ...EMPTY_THRESH });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const set = (k: keyof AlertThreshold, v: unknown) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.kpi_name) { setErr('KPI name is required.'); return; }
    setSaving(true);
    setErr(null);
    try { await onSave(form); onClose(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setSaving(false); }
  };

  const numField = (label: string, k: keyof AlertThreshold, ph = '—') => (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      <input type="number" step="0.1" value={(form[k] as number) ?? ''} onChange={e => set(k, e.target.value === '' ? null : parseFloat(e.target.value))} placeholder={ph}
        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
    </div>
  );

  const selField = (label: string, k: keyof AlertThreshold, opts: string[], allowNull = true) => (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      <select value={(form[k] as string) ?? ''} onChange={e => set(k, e.target.value || null)}
        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        {allowNull && <option value="">— All modes —</option>}
        {opts.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">{initial ? 'Edit Threshold' : 'New Alert Threshold'}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          {err && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{err}</div>}

          <div className="grid grid-cols-2 gap-4">
            {selField('Transport Mode (null = all)', 'transportation_mode', TRANSPORT_MODES)}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">KPI Name <span className="text-red-500">*</span></label>
              <select value={form.kpi_name ?? ''} onChange={e => set('kpi_name', e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">— Select KPI —</option>
                {KPI_NAMES.map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {selField('KPI Domain', 'kpi_domain', KPI_DOMAINS)}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Submode</label>
              <input value={form.submode ?? ''} onChange={e => set('submode', e.target.value || null)} placeholder="e.g. ltl, ftl, hazmat"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {numField('Warning Threshold (score)', 'warning_threshold', '65')}
            {numField('Critical Threshold (score)', 'critical_threshold', '50')}
            {numField('% Drop Limit', 'percent_drop_limit', '15')}
          </div>

          <div className="grid grid-cols-3 gap-4">
            {numField('Z-Score Warning', 'z_score_warning', '2.0')}
            {numField('Z-Score Critical', 'z_score_critical', '3.0')}
            {numField('Stale Data (days)', 'stale_data_days', '30')}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Persistence Periods</label>
              <input type="number" min={1} value={form.persistence_periods ?? 1} onChange={e => set('persistence_periods', parseInt(e.target.value) || 1)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            {numField('Hysteresis Value (recovery)', 'hysteresis_value', 'e.g. 55')}
          </div>

          <div className="flex items-center gap-6">
            {([
              ['hysteresis_enabled', 'Hysteresis Enabled'],
              ['missing_data_flag', 'Flag Missing Data'],
              ['active_status', 'Active'],
            ] as [keyof AlertThreshold, string][]).map(([k, label]) => (
              <label key={k as string} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={!!form[k]} onChange={e => set(k, e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600" />
                <span className="text-sm text-slate-700">{label}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <textarea rows={2} value={form.description ?? ''} onChange={e => set('description', e.target.value || null)}
              placeholder="Purpose of this threshold..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
        </div>
        <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2">
            {saving ? <><RefreshCw size={13} className="animate-spin" />Saving…</> : <><Check size={13} />Save</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Resolve modal ────────────────────────────────────────────────────────────

function ResolveModal({ anomalyId, onResolve, onClose }: {
  anomalyId: string; onResolve: (id: string, notes?: string) => Promise<void>; onClose: () => void;
}) {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Resolve Anomaly</h3>
        <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Optional resolution notes..."
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button onClick={async () => { setSaving(true); await onResolve(anomalyId, notes); onClose(); setSaving(false); }}
            disabled={saving}
            className="px-5 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-60 flex items-center gap-2">
            {saving ? <RefreshCw size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
            Mark Resolved
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tab 1: Alert Overview ────────────────────────────────────────────────────

function AlertOverview({ logs, bySeverity, byType, thresholdStats }: {
  logs: AnomalyLog[];
  bySeverity: { fatal: number; critical: number; warning: number; info: number };
  byType: Record<string, number>;
  thresholdStats: { total: number; active: number; global: number; modeSpecific: number };
}) {
  const open = logs.filter(l => l.review_status === 'open');
  const recentOpen = open.slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Severity strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={AlertOctagon}  label="Fatal"    value={bySeverity.fatal}    color="text-red-800"    bg="bg-red-100" />
        <StatCard icon={AlertOctagon}  label="Critical" value={bySeverity.critical} color="text-red-600"    bg="bg-red-50" />
        <StatCard icon={AlertTriangle} label="Warning"  value={bySeverity.warning}  color="text-amber-600"  bg="bg-amber-50" />
        <StatCard icon={Info}          label="Info"     value={bySeverity.info}     color="text-blue-600"   bg="bg-blue-50" />
      </div>

      {/* By anomaly type */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Anomalies by Type</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ANOMALY_TYPES.map(t => {
            const count = byType[t] ?? 0;
            const icons: Record<string, React.ElementType> = {
              score_drop: TrendingDown, extreme_z_score: Activity,
              missing_data: Database, stale_source: Clock,
              high_risk_movement: AlertTriangle, threshold_breach: AlertOctagon,
              persistence_breach: RotateCcw, recovery: CheckCircle2,
            };
            const Icon = icons[t] ?? Bell;
            return (
              <div key={t} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${count > 0 ? 'bg-amber-50' : 'bg-slate-100'}`}>
                  <Icon size={14} className={count > 0 ? 'text-amber-600' : 'text-slate-400'} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 capitalize">{t.replace(/_/g, ' ')}</p>
                  <p className={`text-sm font-bold ${count > 0 ? 'text-slate-900' : 'text-slate-300'}`}>{count}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Threshold summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Shield}    label="Total Thresholds" value={thresholdStats.total}       color="text-slate-600" bg="bg-slate-100" />
        <StatCard icon={CheckCircle2} label="Active"         value={thresholdStats.active}      color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={Zap}       label="Global"            value={thresholdStats.global}      color="text-blue-600" bg="bg-blue-50" />
        <StatCard icon={Settings}  label="Mode-Specific"     value={thresholdStats.modeSpecific} color="text-amber-600" bg="bg-amber-50" />
      </div>

      {/* Recent open anomalies */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <p className="text-sm font-bold text-slate-800">Open Anomalies</p>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${open.length > 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {open.length}
          </span>
        </div>
        {recentOpen.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle2 size={28} className="mx-auto text-emerald-400 mb-2" />
            <p className="text-sm text-slate-400">No open anomalies — all clear</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentOpen.map(l => (
              <div key={l.anomaly_id} className="px-5 py-3 flex items-center gap-4">
                <SeverityBadge severity={l.severity} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {l.field_name} {l.entity_name ? `— ${l.entity_name}` : ''}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {l.anomaly_type.replace(/_/g, ' ')} · {timeAgo(l.timestamp)}
                    {l.z_score != null ? ` · z=${l.z_score.toFixed(2)}` : ''}
                  </p>
                </div>
                <StatusBadge status={l.review_status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab 2: Threshold Manager ─────────────────────────────────────────────────

function ThresholdManager({ thresholds, loading, onCreate, onEdit, onToggle, onDelete }: {
  thresholds: AlertThreshold[];
  loading: boolean;
  onCreate: () => void;
  onEdit: (t: AlertThreshold) => void;
  onToggle: (id: string, active: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('');

  const filtered = thresholds.filter(t => {
    if (modeFilter === 'global'  && t.transportation_mode != null) return false;
    if (modeFilter && modeFilter !== 'global' && t.transportation_mode !== modeFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return t.kpi_name.toLowerCase().includes(s) || (t.description ?? '').toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search thresholds…"
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={modeFilter} onChange={e => setModeFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All modes</option>
          <option value="global">Global only</option>
          {TRANSPORT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <button onClick={onCreate} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700">
          <Plus size={14} />New Threshold
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-white rounded-xl border border-slate-200 animate-pulse" />)}</div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['KPI / Domain', 'Mode', 'Warn', 'Critical', '% Drop', 'Z-Warn', 'Z-Crit', 'Persist', 'Hysteresis', 'Status', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && (
                  <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-400 text-sm">No thresholds found</td></tr>
                )}
                {filtered.map(t => (
                  <tr key={t.threshold_id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-xs text-slate-800">{t.kpi_name}</p>
                      {t.kpi_domain && <p className="text-[10px] text-slate-400">{t.kpi_domain.replace(/_/g, ' ')}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {t.transportation_mode ?? <span className="text-slate-300 italic">global</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-amber-700 font-semibold">{t.warning_threshold ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-red-700 font-semibold">{t.critical_threshold ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.percent_drop_limit != null ? `${t.percent_drop_limit}%` : '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.z_score_warning ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.z_score_critical ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.persistence_periods}</td>
                    <td className="px-4 py-3">
                      {t.hysteresis_enabled
                        ? <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">On · {t.hysteresis_value ?? '—'}</span>
                        : <span className="text-[10px] text-slate-300">Off</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => onToggle(t.threshold_id, !t.active_status)}
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors ${
                          t.active_status ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-400 border-slate-200'
                        }`}>
                        {t.active_status ? <><Eye size={9} />Active</> : <><EyeOff size={9} />Off</>}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => onEdit(t)} className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700"><Edit2 size={13} /></button>
                        <button onClick={() => onDelete(t.threshold_id)} className="p-1.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-600"><Trash2 size={13} /></button>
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

// ── Tab 3: Anomaly Log ───────────────────────────────────────────────────────

function AnomalyLogTab({ logs, loading, onAcknowledge, onResolveRequest, onFalsePositive, onFlagReport }: {
  logs: AnomalyLog[];
  loading: boolean;
  onAcknowledge: (id: string) => void;
  onResolveRequest: (id: string) => void;
  onFalsePositive: (id: string) => void;
  onFlagReport: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('open');
  const [typeFilter, setTypeFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = logs.filter(l => {
    if (severityFilter && l.severity !== severityFilter) return false;
    if (statusFilter  && l.review_status !== statusFilter) return false;
    if (typeFilter    && l.anomaly_type !== typeFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return l.field_name.toLowerCase().includes(s) || (l.entity_name ?? '').toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-36">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search anomalies…"
            className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        {[
          { val: severityFilter, set: setSeverityFilter, opts: ['fatal','critical','warning','info'], ph: 'All severities' },
          { val: statusFilter,   set: setStatusFilter,   opts: ['open','acknowledged','resolved','false_positive'], ph: 'All statuses' },
          { val: typeFilter,     set: setTypeFilter,     opts: ANOMALY_TYPES, ph: 'All types' },
        ].map(({ val, set, opts, ph }) => (
          <select key={ph} value={val} onChange={e => set(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">{ph}</option>
            {opts.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
          </select>
        ))}
        <span className="text-xs text-slate-400">{filtered.length} entries</span>
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="h-14 bg-white rounded-xl border border-slate-200 animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <CheckCircle2 size={32} className="mx-auto text-emerald-400 mb-3" />
          <p className="text-slate-400 text-sm">No anomalies matching current filters</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="divide-y divide-slate-100">
            {filtered.map(l => {
              const isExpanded = expandedId === l.anomaly_id;
              return (
                <div key={l.anomaly_id} className={`${l.severity === 'critical' || l.severity === 'fatal' ? 'bg-red-50/30' : ''}`}>
                  <div className="px-5 py-3 flex items-center gap-4 cursor-pointer hover:bg-slate-50 transition-colors"
                    onClick={() => setExpandedId(isExpanded ? null : l.anomaly_id)}>
                    <SeverityBadge severity={l.severity} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs font-semibold text-slate-800 truncate">{l.field_name}</p>
                        {l.entity_name && <span className="text-[10px] text-slate-500">— {l.entity_name}</span>}
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded capitalize">
                          {l.anomaly_type.replace(/_/g, ' ')}
                        </span>
                        {l.report_flagged && <span title="Flagged for report"><Flag size={11} className="text-orange-500" /></span>}
                        {l.dashboard_flagged && <span title="Dashboard flag"><LayoutDashboard size={11} className="text-blue-500" /></span>}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {timeAgo(l.timestamp)}
                        {l.z_score != null ? ` · z=${l.z_score.toFixed(2)}` : ''}
                        {l.percent_change != null ? ` · Δ${l.percent_change.toFixed(1)}%` : ''}
                        {l.old_flag && l.new_flag ? ` · ${l.old_flag} → ${l.new_flag}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={l.review_status} />
                    {isExpanded ? <ChevronUp size={14} className="text-slate-400 flex-shrink-0" /> : <ChevronDown size={14} className="text-slate-400 flex-shrink-0" />}
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-4 space-y-3 border-t border-slate-100 bg-slate-50/50">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                        {[
                          ['Source Table', l.source_table],
                          ['Old Value', l.old_value != null ? l.old_value.toFixed(2) : '—'],
                          ['New Value', l.new_value != null ? l.new_value.toFixed(2) : '—'],
                          ['Z-Score', l.z_score != null ? l.z_score.toFixed(3) : '—'],
                        ].map(([k, v]) => (
                          <div key={k as string} className="bg-white rounded-lg p-2 border border-slate-200">
                            <p className="text-[10px] text-slate-400">{k}</p>
                            <p className="text-xs font-semibold text-slate-700">{v}</p>
                          </div>
                        ))}
                      </div>
                      {l.notes && <p className="text-xs text-slate-600 bg-white rounded-lg p-3 border border-slate-200">{l.notes}</p>}
                      {l.review_status === 'open' && (
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => onAcknowledge(l.anomaly_id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-lg hover:bg-amber-100">
                            <Eye size={11} />Acknowledge
                          </button>
                          <button onClick={() => onResolveRequest(l.anomaly_id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100">
                            <CheckCircle2 size={11} />Resolve
                          </button>
                          <button onClick={() => onFalsePositive(l.anomaly_id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-200">
                            <XCircle size={11} />False Positive
                          </button>
                          {!l.report_flagged && (
                            <button onClick={() => onFlagReport(l.anomaly_id)}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 rounded-lg hover:bg-orange-100">
                              <Flag size={11} />Flag for Report
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 4: Alert Logic Reference ─────────────────────────────────────────────

const LOGIC_RULES = [
  {
    type: 'score_drop',
    title: 'Critical Score Drop',
    icon: TrendingDown,
    color: 'text-red-600',
    bg: 'bg-red-50',
    description: 'Triggered when a TBHI category or composite score drops below the configured `critical_threshold` value.',
    conditions: [
      'score < critical_threshold for the matched mode+KPI threshold',
      'Persistence: must occur for `persistence_periods` consecutive scoring periods',
      'Hysteresis: if enabled, alert stays open until score recovers above `hysteresis_value`',
    ],
  },
  {
    type: 'extreme_z_score',
    title: 'Extreme Z-Score',
    icon: Activity,
    color: 'text-violet-600',
    bg: 'bg-violet-50',
    description: 'Flags normalized_indicator_values rows whose z_score magnitude exceeds the configured threshold.',
    conditions: [
      'abs(z_score) >= z_score_critical → critical severity',
      'abs(z_score) >= z_score_warning and < z_score_critical → warning severity',
      'Directionality respected (lower_is_better inverts flag polarity)',
    ],
  },
  {
    type: 'missing_data',
    title: 'Missing Required Data',
    icon: Database,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    description: 'Fired when expected KPI data for an entity+period is absent in raw_data_ingestion or normalized_indicator_values.',
    conditions: [
      '`missing_data_flag = true` on the matching threshold record',
      'Expected KPI not present for the entity in the current period window',
      'Only fires for KPIs in active thresholds',
    ],
  },
  {
    type: 'stale_source',
    title: 'Stale Source Data',
    icon: Clock,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    description: 'Raised when a data source in source_audit_catalog has not been updated within the configured stale window.',
    conditions: [
      'days since last_checked > stale_data_days on matching threshold',
      'Source status must be `active` to fire',
      'Severity = warning by default; escalates to critical if 2× stale window exceeded',
    ],
  },
  {
    type: 'high_risk_movement',
    title: 'High-Risk KPI Movement',
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    description: 'Detects when a KPI score changes by more than the configured `percent_drop_limit` within one assessment period.',
    conditions: [
      '((prev_score - new_score) / prev_score) * 100 >= percent_drop_limit → flag',
      'Also captures upward spikes for bidirectional KPIs',
      'Requires at least two consecutive scoring periods to compare',
    ],
  },
  {
    type: 'threshold_breach',
    title: 'Threshold Breach',
    icon: AlertOctagon,
    color: 'text-red-700',
    bg: 'bg-red-50',
    description: 'Direct breach of warning or critical score threshold in a single scoring event.',
    conditions: [
      'score < warning_threshold → severity = warning',
      'score < critical_threshold → severity = critical',
      'Mode-specific thresholds take precedence over global when both match',
    ],
  },
  {
    type: 'persistence_breach',
    title: 'Persistence Breach',
    icon: RotateCcw,
    color: 'text-orange-700',
    bg: 'bg-orange-50',
    description: 'Escalates an existing warning when it persists across multiple consecutive scoring periods.',
    conditions: [
      'Counts how many consecutive periods score remained below threshold',
      'Fires when count reaches `persistence_periods`',
      'Severity escalates: warning → critical after double persistence_periods',
    ],
  },
  {
    type: 'recovery',
    title: 'Recovery Event',
    icon: CheckCircle2,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    description: 'Informational event logged when a previously critical KPI returns above the hysteresis clearance value.',
    conditions: [
      'hysteresis_enabled = true on the matched threshold',
      'score >= hysteresis_value after a period of being below critical_threshold',
      'Automatically resolves open anomalies for the same entity+KPI',
    ],
  },
];

function AlertLogicReference() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        The alert engine evaluates the following 8 logic rules against incoming score data, normalization outputs, and source freshness signals.
        Rules run in priority order — mode-specific thresholds override global ones.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {LOGIC_RULES.map(rule => {
          const Icon = rule.icon;
          return (
            <div key={rule.type} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-8 h-8 rounded-lg ${rule.bg} flex items-center justify-center flex-shrink-0`}>
                  <Icon size={15} className={rule.color} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">{rule.title}</p>
                  <code className="text-[10px] text-slate-400">{rule.type}</code>
                </div>
              </div>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">{rule.description}</p>
              <ul className="space-y-1">
                {rule.conditions.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-[11px] text-slate-500">
                    <span className="text-slate-300 mt-0.5">▸</span>{c}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Tab 5: Routing & Connections ─────────────────────────────────────────────

function RoutingSettings({ navigate }: { navigate: (p: string) => void }) {
  const connections = [
    {
      name: 'Consultant Dashboard',
      description: 'Open anomalies with `dashboard_flagged = true` surface in the AI Findings KPI card. Critical anomalies increment the criticalFindings count.',
      icon: LayoutDashboard,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      path: '/dashboard',
      field: 'dashboard_flagged',
      status: 'connected',
    },
    {
      name: 'Notification Engine',
      description: 'Anomalies with `notified = false` and severity critical/fatal are queued for the notification template engine. Set `notified = true` after dispatch.',
      icon: Bell,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      path: null,
      field: 'notified',
      status: 'configured',
    },
    {
      name: 'Report Engine',
      description: 'Anomalies with `report_flagged = true` are included in the next health report generation as risk findings. Flag using the anomaly log action.',
      icon: FileText,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      path: '/engines/report',
      field: 'report_flagged',
      status: 'configured',
    },
    {
      name: 'Normalization Engine',
      description: 'Extreme z_score anomalies originate from normalized_indicator_values rows. The normalization engine can seed new anomaly_logs on each run.',
      icon: Activity,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      path: '/engines/normalization',
      field: 'z_score',
      status: 'connected',
    },
    {
      name: 'TBHI Scorecard Engine',
      description: 'Score drops and threshold breaches are detected when the scorecard-engine runs. Anomalies are seeded from within scorecard comparisons.',
      icon: Shield,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
      path: '/scorecards',
      field: 'score fields',
      status: 'connected',
    },
    {
      name: 'Source Audit Framework',
      description: 'Stale source anomalies are derived from source_audit_catalog.last_checked against each threshold`s stale_data_days window.',
      icon: Database,
      color: 'text-slate-600',
      bg: 'bg-slate-100',
      path: '/benchmarks/source-audit',
      field: 'last_checked',
      status: 'connected',
    },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Anomaly records contain three routing flags: <code className="bg-slate-100 px-1 rounded text-xs">dashboard_flagged</code>, <code className="bg-slate-100 px-1 rounded text-xs">notified</code>, and <code className="bg-slate-100 px-1 rounded text-xs">report_flagged</code>. These control downstream visibility across connected engines.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {connections.map(c => {
          const Icon = c.icon;
          return (
            <div key={c.name} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl ${c.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon size={16} className={c.color} />
                  </div>
                  <p className="text-sm font-bold text-slate-800">{c.name}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  c.status === 'connected' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}>
                  {c.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{c.description}</p>
              <div className="flex items-center justify-between">
                <code className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">field: {c.field}</code>
                {c.path && (
                  <button onClick={() => navigate(c.path!)}
                    className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                    Open <Eye size={11} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function AlertAnomlyEnginePage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>('overview');
  const [modal, setModal] = useState<'add' | 'edit' | 'resolve' | null>(null);
  const [editing, setEditing] = useState<AlertThreshold | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const { thresholds, loading: tLoading, stats: tStats, create, update, toggle, remove } = useAlertThresholds();
  const { logs, loading: lLoading, bySeverity, byType, acknowledge, resolve, markFalsePositive, flagForReport, openCritical, dashboardFlags, reload: reloadLogs } = useAnomalyLogs();

  const handleSaveThreshold = async (payload: Partial<AlertThreshold>) => {
    if (modal === 'edit' && editing) await update(editing.threshold_id, payload);
    else await create(payload);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={17} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-bold text-slate-900">Alert Threshold & Anomaly Engine</h1>
                {(openCritical > 0 || dashboardFlags > 0) && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 bg-red-600 text-white text-xs font-bold rounded-full animate-pulse">
                    <AlertOctagon size={11} />{openCritical} critical
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{tStats.active} active thresholds · {logs.filter(l => l.review_status === 'open').length} open anomalies</p>
            </div>
            <button onClick={() => reloadLogs()}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors" title="Refresh">
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="flex gap-1 mt-3 overflow-x-auto">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  tab === t.id ? 'bg-red-600 text-white' : 'text-slate-500 hover:bg-slate-100'
                }`}>
                <t.icon size={14} />{t.label}
                {t.id === 'anomaly_log' && openCritical > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-white/20 text-white text-[10px] font-bold rounded-full">{openCritical}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {tab === 'overview' && (
          <AlertOverview logs={logs} bySeverity={bySeverity} byType={byType} thresholdStats={tStats} />
        )}
        {tab === 'thresholds' && (
          <ThresholdManager
            thresholds={thresholds} loading={tLoading}
            onCreate={() => { setEditing(null); setModal('add'); }}
            onEdit={t => { setEditing(t); setModal('edit'); }}
            onToggle={(id, active) => toggle(id, active)}
            onDelete={id => { if (confirm('Remove this threshold?')) remove(id); }}
          />
        )}
        {tab === 'anomaly_log' && (
          <AnomalyLogTab
            logs={logs} loading={lLoading}
            onAcknowledge={acknowledge}
            onResolveRequest={id => { setResolvingId(id); setModal('resolve'); }}
            onFalsePositive={markFalsePositive}
            onFlagReport={flagForReport}
          />
        )}
        {tab === 'logic' && <AlertLogicReference />}
        {tab === 'settings' && <RoutingSettings navigate={navigate} />}
      </div>

      {(modal === 'add' || modal === 'edit') && (
        <ThresholdModal
          initial={modal === 'edit' ? editing : null}
          onSave={handleSaveThreshold}
          onClose={() => { setModal(null); setEditing(null); }}
        />
      )}

      {modal === 'resolve' && resolvingId && (
        <ResolveModal
          anomalyId={resolvingId}
          onResolve={resolve}
          onClose={() => { setModal(null); setResolvingId(null); }}
        />
      )}
    </div>
  );
}
