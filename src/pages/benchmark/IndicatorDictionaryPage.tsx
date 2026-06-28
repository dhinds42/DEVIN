import { useState, useMemo } from 'react';
import {
  Plus, Edit2, PowerOff, BookOpen, RefreshCw, X,
  ChevronDown, ChevronRight, TrendingUp, TrendingDown,
  Target, ArrowUpDown, Database, Globe, Layers, Scale,
  BarChart3, Shield, CheckCircle2, Info, Zap,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, EmptyState,
  StatusBadge, SearchInput, ConfirmModal,
} from '../../components/benchmark/BenchmarkShared';
import { useIndicatorDictionary, type Indicator } from '../../hooks/useIndicatorDictionary';

// ── Constants ─────────────────────────────────────────────────

const SCORING_DOMAINS = [
  'financial_health','operations','fleet_asset_management','safety',
  'compliance','workforce','technology','customer_performance','growth_readiness',
];

const TBHI_CATEGORIES = [
  'financial_health','operations','fleet_asset_management','safety','compliance',
  'workforce','technology','customer_performance','growth_readiness',
  'profitability_intelligence','leadership','business_resilience',
  'capacity_demand','velocity_congestion','cost_financial_pressure',
  'reliability_service','environmental_sustainability','macro_economic_freight',
];

const TRANSPORT_MODES = [
  'trucking','logistics','freight_brokerage','warehousing','nemt','last_mile',
  'courier','public_transit','school_transportation','passenger','rail',
  'maritime','port_operations','aviation','pipeline','intermodal','drayage',
  'specialized','hazmat','reefer','bulk','heavy_haul','emerging',
];

const ALL_SOURCES = ['BEA','BLS','BTS','CENSUS','FHWA','FMCSA','FRED','NHTSA','MARAD','FAA','PHMSA','STB'];

const NORM_METHODS = ['z_score','min_max','percentile_rank','index_100','raw'];
const EXPOSURE_OPTIONS = ['none','per_mile','per_vehicle','per_driver','per_revenue_dollar','per_shipment','per_load'];
const BENCHMARK_GRAINS = ['national','regional','state','msa','peer_group'];

const DOMAIN_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  financial_health:      { bg: 'bg-emerald-50',  text: 'text-emerald-700',  border: 'border-emerald-200' },
  operations:            { bg: 'bg-blue-50',     text: 'text-blue-700',     border: 'border-blue-200' },
  fleet_asset_management:{ bg: 'bg-sky-50',      text: 'text-sky-700',      border: 'border-sky-200' },
  safety:                { bg: 'bg-red-50',      text: 'text-red-700',      border: 'border-red-200' },
  compliance:            { bg: 'bg-amber-50',    text: 'text-amber-700',    border: 'border-amber-200' },
  workforce:             { bg: 'bg-violet-50',   text: 'text-violet-700',   border: 'border-violet-200' },
  technology:            { bg: 'bg-cyan-50',     text: 'text-cyan-700',     border: 'border-cyan-200' },
  customer_performance:  { bg: 'bg-rose-50',     text: 'text-rose-700',     border: 'border-rose-200' },
  growth_readiness:      { bg: 'bg-orange-50',   text: 'text-orange-700',   border: 'border-orange-200' },
};

function domainColor(domain: string | null) {
  return DOMAIN_COLORS[domain ?? ''] ?? { bg: 'bg-navy-50', text: 'text-navy-600', border: 'border-navy-200' };
}

const BLANK: Partial<Indicator> = {
  status: 'active',
  weight_in_index: 0,
  scoring_weight: 0,
  directionality: 'higher_is_better',
  exposure_basis: 'none',
  benchmark_grain: 'national',
  peer_group_required: false,
  data_quality_required: 70,
};

// ── Directionality icon ───────────────────────────────────────

function DirectionalityIcon({ d }: { d: Indicator['directionality'] }) {
  if (d === 'higher_is_better') return <TrendingUp size={12} className="text-emerald-500" />;
  if (d === 'lower_is_better')  return <TrendingDown size={12} className="text-red-500" />;
  if (d === 'target_value')     return <Target size={12} className="text-amber-500" />;
  return <ArrowUpDown size={12} className="text-navy-400" />;
}

// ── Detail panel (expanded row) ───────────────────────────────

function IndicatorDetail({ ind }: { ind: Indicator }) {
  const dc = domainColor(ind.scoring_domain);
  return (
    <div className="px-6 pb-5 pt-2 bg-navy-50/50 border-t border-navy-100">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

        {/* Formula card */}
        <div className="md:col-span-2 xl:col-span-1 bg-white rounded-xl border border-navy-200 p-4 space-y-3">
          <p className="text-xs font-bold text-navy-600 uppercase tracking-wide flex items-center gap-1.5">
            <Scale size={12} /> Formula Definition
          </p>
          {ind.kpi_definition && (
            <p className="text-xs text-navy-700 leading-relaxed">{ind.kpi_definition}</p>
          )}
          {ind.formula_text && (
            <code className="block text-[11px] font-mono bg-navy-900 text-emerald-300 px-3 py-2 rounded-lg leading-relaxed">
              {ind.formula_text}
            </code>
          )}
          {(ind.numerator || ind.denominator) && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-[10px] font-semibold text-navy-500 uppercase mb-0.5">Numerator</p>
                <p className="text-xs text-navy-700">{ind.numerator ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-navy-500 uppercase mb-0.5">Denominator</p>
                <p className="text-xs text-navy-700">{ind.denominator ?? '—'}</p>
              </div>
            </div>
          )}
          {ind.definition && !ind.kpi_definition && (
            <p className="text-xs text-navy-500 italic">{ind.definition}</p>
          )}
        </div>

        {/* Scoring config card */}
        <div className="bg-white rounded-xl border border-navy-200 p-4 space-y-3">
          <p className="text-xs font-bold text-navy-600 uppercase tracking-wide flex items-center gap-1.5">
            <BarChart3 size={12} /> Scoring Configuration
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Scoring Domain</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${dc.bg} ${dc.text} border ${dc.border}`}>
                {ind.scoring_domain?.replace(/_/g, ' ') ?? '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Scoring Weight</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-navy-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-primary-500" style={{ width: `${(ind.scoring_weight ?? 0) * 100}%` }} />
                </div>
                <span className="text-xs font-bold text-navy-700 font-mono">{((ind.scoring_weight ?? 0) * 100).toFixed(1)}%</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Directionality</span>
              <span className="flex items-center gap-1 text-xs font-semibold text-navy-700">
                <DirectionalityIcon d={ind.directionality} />
                {ind.directionality.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Normalization</span>
              <span className="text-xs font-mono text-navy-600">{ind.normalization_method?.replace(/_/g, ' ') ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Exposure Basis</span>
              <span className="text-xs font-mono text-navy-600">{ind.exposure_basis}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Benchmark Grain</span>
              <span className="text-xs font-mono text-navy-600">{ind.benchmark_grain}</span>
            </div>
          </div>
        </div>

        {/* Data & modes card */}
        <div className="bg-white rounded-xl border border-navy-200 p-4 space-y-3">
          <p className="text-xs font-bold text-navy-600 uppercase tracking-wide flex items-center gap-1.5">
            <Database size={12} /> Data & Coverage
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Data Quality Min</span>
              <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 bg-navy-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${ind.data_quality_required}%` }} />
                </div>
                <span className="text-xs font-bold text-navy-700 font-mono">{ind.data_quality_required}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Peer Group Required</span>
              {ind.peer_group_required
                ? <CheckCircle2 size={13} className="text-emerald-500" />
                : <span className="text-[10px] text-navy-400">No</span>}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-navy-500 uppercase font-semibold">Update Frequency</span>
              <span className="text-xs font-mono text-navy-600 capitalize">{ind.update_frequency ?? '—'}</span>
            </div>
          </div>

          {ind.source_priority && ind.source_priority.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-navy-500 uppercase mb-1.5">Source Priority</p>
              <div className="flex flex-wrap gap-1">
                {ind.source_priority.map((s, i) => (
                  <span key={s} className="inline-flex items-center gap-1 text-[10px] font-mono bg-primary-50 border border-primary-100 text-primary-700 px-1.5 py-0.5 rounded">
                    <span className="text-primary-400">#{i+1}</span> {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {ind.applicable_modes && ind.applicable_modes.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-navy-500 uppercase mb-1.5">Applicable Modes</p>
              <div className="flex flex-wrap gap-1">
                {ind.applicable_modes.map(m => (
                  <span key={m} className="text-[10px] bg-navy-50 border border-navy-200 text-navy-600 px-1.5 py-0.5 rounded font-mono capitalize">
                    {m.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Edit / Create modal ───────────────────────────────────────

interface ModalProps {
  initial: Partial<Indicator>;
  onSave: (p: Partial<Indicator>) => void;
  onClose: () => void;
  saving: boolean;
}

function IndicatorModal({ initial, onSave, onClose, saving }: ModalProps) {
  const [form, setForm] = useState<Partial<Indicator>>(initial);
  const [tab, setTab] = useState<'basic' | 'formula' | 'scoring' | 'data'>('basic');
  const set = (k: keyof Indicator, v: unknown) => setForm(p => ({ ...p, [k]: v }));

  const toggleMode = (mode: string) => {
    const current = form.applicable_modes ?? [];
    set('applicable_modes', current.includes(mode)
      ? current.filter(m => m !== mode)
      : [...current, mode]);
  };

  const toggleSource = (src: string) => {
    const current = form.source_priority ?? [];
    set('source_priority', current.includes(src)
      ? current.filter(s => s !== src)
      : [...current, src]);
  };

  const modalTabs = [
    { key: 'basic' as const, label: 'Basic Info' },
    { key: 'formula' as const, label: 'Formula' },
    { key: 'scoring' as const, label: 'Scoring' },
    { key: 'data' as const, label: 'Data & Coverage' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100 flex-shrink-0">
          <h3 className="font-bold text-navy-900">{form.id ? 'Edit Indicator' : 'Add Indicator'}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>

        {/* Modal tabs */}
        <div className="flex gap-0 border-b border-navy-100 px-6 flex-shrink-0">
          {modalTabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                tab === t.key ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 p-6">
          {tab === 'basic' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="input-label">Indicator Name *</label>
                <input className="input-field" value={form.indicator_name ?? ''} onChange={e => set('indicator_name', e.target.value)} />
              </div>
              <div>
                <label className="input-label">Indicator Code *</label>
                <input className="input-field font-mono" value={form.indicator_code ?? ''} onChange={e => set('indicator_code', e.target.value.toUpperCase())} placeholder="e.g. FH_MARGIN" />
              </div>
              <div className="col-span-2">
                <label className="input-label">KPI Definition (concise)</label>
                <textarea className="input-field" rows={2} value={form.kpi_definition ?? ''} onChange={e => set('kpi_definition', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="input-label">Extended Definition / Interpretation</label>
                <textarea className="input-field" rows={2} value={form.definition ?? ''} onChange={e => set('definition', e.target.value)} />
              </div>
              <div>
                <label className="input-label">Scoring Domain</label>
                <select className="input-field" value={form.scoring_domain ?? ''} onChange={e => set('scoring_domain', e.target.value)}>
                  <option value="">— none —</option>
                  {SCORING_DOMAINS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Benchmark Category</label>
                <select className="input-field" value={form.benchmark_category ?? ''} onChange={e => set('benchmark_category', e.target.value)}>
                  <option value="">— none —</option>
                  {TBHI_CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Unit</label>
                <input className="input-field" value={form.unit ?? ''} onChange={e => set('unit', e.target.value)} placeholder="e.g. %, $/mile, ratio" />
              </div>
              <div>
                <label className="input-label">Status</label>
                <select className="input-field" value={form.status ?? 'active'} onChange={e => set('status', e.target.value)}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="deprecated">Deprecated</option>
                </select>
              </div>
            </div>
          )}

          {tab === 'formula' && (
            <div className="space-y-4">
              <div>
                <label className="input-label">Formula Expression</label>
                <textarea className="input-field font-mono text-xs" rows={3} value={form.formula_text ?? ''} onChange={e => set('formula_text', e.target.value)} placeholder="e.g. (net_income / total_revenue) * 100" />
                <p className="text-[11px] text-navy-400 mt-1">Use snake_case variable names matching your data schema.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Numerator</label>
                  <input className="input-field" value={form.numerator ?? ''} onChange={e => set('numerator', e.target.value)} placeholder="e.g. Net Income (after tax)" />
                </div>
                <div>
                  <label className="input-label">Denominator</label>
                  <input className="input-field" value={form.denominator ?? ''} onChange={e => set('denominator', e.target.value)} placeholder="e.g. Total Revenue" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Directionality</label>
                  <select className="input-field" value={form.directionality ?? 'higher_is_better'} onChange={e => set('directionality', e.target.value)}>
                    <option value="higher_is_better">Higher is Better</option>
                    <option value="lower_is_better">Lower is Better</option>
                    <option value="target_value">Target Value</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Exposure Basis</label>
                  <select className="input-field" value={form.exposure_basis ?? 'none'} onChange={e => set('exposure_basis', e.target.value as Indicator['exposure_basis'])}>
                    {EXPOSURE_OPTIONS.map(e => <option key={e} value={e}>{e.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {tab === 'scoring' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Scoring Weight (domain fraction)</label>
                  <input className="input-field" type="number" step="0.001" min="0" max="1" value={form.scoring_weight ?? 0} onChange={e => set('scoring_weight', parseFloat(e.target.value))} />
                  <p className="text-[11px] text-navy-400 mt-1">0.0–1.0 fraction of this KPI's scoring domain total.</p>
                </div>
                <div>
                  <label className="input-label">Weight in Index (legacy)</label>
                  <input className="input-field" type="number" step="0.001" min="0" max="1" value={form.weight_in_index ?? 0} onChange={e => set('weight_in_index', parseFloat(e.target.value))} />
                </div>
                <div>
                  <label className="input-label">Normalization Method</label>
                  <select className="input-field" value={form.normalization_method ?? ''} onChange={e => set('normalization_method', e.target.value)}>
                    <option value="">— none —</option>
                    {NORM_METHODS.map(m => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Benchmark Grain</label>
                  <select className="input-field" value={form.benchmark_grain ?? 'national'} onChange={e => set('benchmark_grain', e.target.value as Indicator['benchmark_grain'])}>
                    {BENCHMARK_GRAINS.map(g => <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => set('peer_group_required', !form.peer_group_required)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${form.peer_group_required ? 'bg-primary-500' : 'bg-navy-200'}`}>
                  <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${form.peer_group_required ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                </button>
                <label className="text-sm font-medium text-navy-700">Peer group required for meaningful benchmark</label>
              </div>
            </div>
          )}

          {tab === 'data' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Update Frequency</label>
                  <select className="input-field" value={form.update_frequency ?? ''} onChange={e => set('update_frequency', e.target.value)}>
                    {['','realtime','daily','weekly','monthly','quarterly','annual','on_demand'].map(f =>
                      <option key={f} value={f}>{f || '— select —'}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Data Quality Required (0–100)</label>
                  <input className="input-field" type="number" min="0" max="100" value={form.data_quality_required ?? 60} onChange={e => set('data_quality_required', parseInt(e.target.value))} />
                </div>
              </div>

              <div>
                <label className="input-label mb-2 block">Source Priority (ordered by preference)</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SOURCES.map(s => {
                    const selected = (form.source_priority ?? []).includes(s);
                    const idx = (form.source_priority ?? []).indexOf(s);
                    return (
                      <button key={s} onClick={() => toggleSource(s)}
                        className={`inline-flex items-center gap-1 text-xs font-mono px-2 py-1 rounded border transition-colors ${
                          selected
                            ? 'bg-primary-50 border-primary-300 text-primary-700 font-semibold'
                            : 'bg-navy-50 border-navy-200 text-navy-500 hover:border-navy-300'
                        }`}>
                        {selected && <span className="text-primary-400 font-bold">#{idx+1}</span>}
                        {s}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-navy-400 mt-1.5">Click to select/deselect. Order reflects priority (first selected = highest priority).</p>
              </div>

              <div>
                <label className="input-label mb-2 block">Applicable Transportation Modes</label>
                <div className="flex flex-wrap gap-1.5">
                  {TRANSPORT_MODES.map(m => {
                    const selected = (form.applicable_modes ?? []).includes(m);
                    return (
                      <button key={m} onClick={() => toggleMode(m)}
                        className={`text-xs px-2 py-1 rounded border capitalize transition-colors ${
                          selected
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-semibold'
                            : 'bg-navy-50 border-navy-200 text-navy-500 hover:border-navy-300'
                        }`}>
                        {m.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-navy-400 mt-1.5">Leave empty to apply to all modes.</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-navy-100 flex-shrink-0">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.indicator_name || !form.indicator_code}
            className="btn-primary text-sm py-2.5 px-5 gap-2">
            {saving ? <RefreshCw size={13} className="animate-spin" /> : <Zap size={13} />}
            {saving ? 'Saving…' : 'Save Indicator'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Domain summary panel ──────────────────────────────────────

function DomainSummary({ indicators }: { indicators: Indicator[] }) {
  const byDomain = useMemo(() => {
    const map: Record<string, Indicator[]> = {};
    for (const ind of indicators) {
      const key = ind.scoring_domain ?? 'uncategorized';
      (map[key] = map[key] ?? []).push(ind);
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [indicators]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {byDomain.map(([domain, inds]) => {
        const dc = domainColor(domain);
        const totalWeight = inds.reduce((s, i) => s + (i.scoring_weight ?? 0), 0);
        return (
          <div key={domain} className={`rounded-xl border p-3 ${dc.bg} ${dc.border}`}>
            <p className={`text-xs font-bold ${dc.text} capitalize`}>{domain.replace(/_/g, ' ')}</p>
            <p className={`text-2xl font-black mt-1 ${dc.text}`}>{inds.length}</p>
            <p className={`text-[10px] ${dc.text} opacity-70`}>KPIs · {(totalWeight * 100).toFixed(0)}% weight</p>
          </div>
        );
      })}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────

type ViewMode = 'table' | 'domain';

export default function IndicatorDictionaryPage() {
  const { indicators, loading, saving, create, update, deactivate, refresh } = useIndicatorDictionary();
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [dirFilter, setDirFilter] = useState('');
  const [grainFilter, setGrainFilter] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modal, setModal] = useState<Partial<Indicator> | null>(null);
  const [deactivating, setDeactivating] = useState<string | null>(null);

  const filtered = useMemo(() => indicators.filter(i => {
    const q = search.toLowerCase();
    return (
      (!search || i.indicator_name.toLowerCase().includes(q) || i.indicator_code.toLowerCase().includes(q) || (i.kpi_definition ?? '').toLowerCase().includes(q)) &&
      (!domainFilter || i.scoring_domain === domainFilter) &&
      (!dirFilter || i.directionality === dirFilter) &&
      (!grainFilter || i.benchmark_grain === grainFilter)
    );
  }), [indicators, search, domainFilter, dirFilter, grainFilter]);

  const handleSave = async (payload: Partial<Indicator>) => {
    if (payload.id) await update(payload.id, payload);
    else await create(payload);
    setModal(null);
  };

  const totalWeight = indicators.reduce((s, i) => s + (i.scoring_weight ?? 0), 0);
  const peerGroupCount = indicators.filter(i => i.peer_group_required).length;

  return (
    <PageWrapper>
      <SectionHeader
        title="Indicator Dictionary"
        description="KPI definitions, exact formulas, source priority, normalization methods, applicable modes, and benchmark grain. No KPI logic is hardcoded."
        action={
          <div className="flex gap-2">
            <button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
            <button onClick={() => setModal(BLANK)} className="btn-primary text-sm py-2 px-4 gap-2"><Plus size={14} />Add KPI</button>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard title="Total KPIs"           value={indicators.length}                                       icon={BookOpen} />
        <StatCard title="Active"               value={indicators.filter(i => i.status === 'active').length}    icon={CheckCircle2} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Scoring Domains"      value={new Set(indicators.map(i => i.scoring_domain).filter(Boolean)).size} icon={Layers} iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="With Full Formula"    value={indicators.filter(i => i.formula_text && i.numerator).length} icon={Scale} iconBg="bg-amber-100" iconColor="text-amber-600" />
        <StatCard title="Peer Group Required"  value={peerGroupCount}                                           icon={Globe} iconBg="bg-violet-100" iconColor="text-violet-600" />
      </div>

      {/* Domain summary */}
      <DomainSummary indicators={indicators} />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, code, or definition…" />
        <select className="input-field max-w-[180px] py-2 text-sm" value={domainFilter} onChange={e => setDomainFilter(e.target.value)}>
          <option value="">All domains</option>
          {SCORING_DOMAINS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="input-field max-w-[180px] py-2 text-sm" value={dirFilter} onChange={e => setDirFilter(e.target.value)}>
          <option value="">All directionality</option>
          <option value="higher_is_better">Higher is Better</option>
          <option value="lower_is_better">Lower is Better</option>
          <option value="target_value">Target Value</option>
        </select>
        <select className="input-field max-w-[160px] py-2 text-sm" value={grainFilter} onChange={e => setGrainFilter(e.target.value)}>
          <option value="">All grains</option>
          {BENCHMARK_GRAINS.map(g => <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>)}
        </select>
        <span className="text-xs text-navy-400 ml-auto">{filtered.length} of {indicators.length}</span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-14 bg-navy-50 rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={BookOpen} title="No indicators found"
          description="Add KPIs or adjust your filters."
          action={<button onClick={() => setModal(BLANK)} className="btn-primary text-sm">Add KPI</button>} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy-50 border-b border-navy-100">
                  {['Code','Indicator','Domain','Formula','Dir.','Sources','Grain','Weight','Status',''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-navy-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {filtered.map(ind => {
                  const expanded = expandedId === ind.id;
                  const dc = domainColor(ind.scoring_domain);
                  return (
                    <>
                      <tr key={ind.id}
                        className={`hover:bg-navy-50/50 transition-colors cursor-pointer ${expanded ? 'bg-navy-50/30' : ''}`}
                        onClick={() => setExpandedId(expanded ? null : ind.id)}>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-primary-700 whitespace-nowrap">
                          {ind.indicator_code}
                        </td>
                        <td className="px-4 py-3 min-w-[200px]">
                          <p className="font-semibold text-navy-900 text-sm leading-tight">{ind.indicator_name}</p>
                          {ind.kpi_definition && (
                            <p className="text-[10px] text-navy-400 mt-0.5 line-clamp-1 max-w-xs">{ind.kpi_definition}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ${dc.bg} ${dc.text} border ${dc.border} capitalize whitespace-nowrap`}>
                            {ind.scoring_domain?.replace(/_/g, ' ') ?? '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 max-w-[160px]">
                          {ind.formula_text ? (
                            <code className="text-[10px] font-mono text-navy-600 bg-navy-50 px-1.5 py-0.5 rounded truncate block">
                              {ind.formula_text.length > 40 ? ind.formula_text.slice(0, 40) + '…' : ind.formula_text}
                            </code>
                          ) : <span className="text-[10px] text-navy-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <DirectionalityIcon d={ind.directionality} />
                        </td>
                        <td className="px-4 py-3">
                          {ind.source_priority && ind.source_priority.length > 0 ? (
                            <div className="flex gap-0.5 flex-wrap max-w-[100px]">
                              {ind.source_priority.slice(0, 2).map(s => (
                                <span key={s} className="text-[9px] font-mono bg-primary-50 border border-primary-100 text-primary-600 px-1 py-0.5 rounded">{s}</span>
                              ))}
                              {ind.source_priority.length > 2 && (
                                <span className="text-[9px] text-navy-400">+{ind.source_priority.length - 2}</span>
                              )}
                            </div>
                          ) : <span className="text-[10px] text-navy-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[10px] font-mono text-navy-500 capitalize">{ind.benchmark_grain}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <div className="w-10 h-1.5 bg-navy-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-primary-400" style={{ width: `${(ind.scoring_weight ?? 0) * 100}%` }} />
                            </div>
                            <span className="text-[10px] font-mono text-navy-600">{((ind.scoring_weight ?? 0) * 100).toFixed(1)}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={ind.status} /></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button onClick={e => { e.stopPropagation(); setModal(ind); }}
                              className="p-1.5 hover:bg-primary-50 rounded text-navy-400 hover:text-primary-600 transition-colors">
                              <Edit2 size={12} />
                            </button>
                            {ind.status === 'active' && (
                              <button onClick={e => { e.stopPropagation(); setDeactivating(ind.id); }}
                                className="p-1.5 hover:bg-red-50 rounded text-navy-400 hover:text-red-600 transition-colors">
                                <PowerOff size={12} />
                              </button>
                            )}
                            <button onClick={e => { e.stopPropagation(); setExpandedId(expanded ? null : ind.id); }}
                              className="p-1.5 hover:bg-navy-100 rounded text-navy-400 transition-colors">
                              {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <tr key={`${ind.id}-detail`} className="bg-navy-50/30">
                          <td colSpan={10} className="p-0">
                            <IndicatorDetail ind={ind} />
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Weight coverage notice */}
          <div className="border-t border-navy-100 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-navy-500">
              <Info size={13} className="text-navy-400" />
              <span>Total scoring weight across all KPIs: <strong className="text-navy-700">{(totalWeight * 100).toFixed(1)}%</strong></span>
            </div>
            <div className="flex items-center gap-2 text-xs text-navy-400">
              <Shield size={12} />
              <span>{peerGroupCount} KPIs require peer group benchmarking</span>
            </div>
          </div>
        </div>
      )}

      {modal && <IndicatorModal initial={modal} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />}

      <ConfirmModal
        open={!!deactivating} title="Deactivate KPI"
        message="This indicator will be excluded from future scoring runs and benchmark calculations."
        confirmLabel="Deactivate" confirmClass="btn-primary bg-red-600 hover:bg-red-700"
        loading={saving}
        onConfirm={async () => { if (deactivating) { await deactivate(deactivating); setDeactivating(null); } }}
        onCancel={() => setDeactivating(null)}
      />
    </PageWrapper>
  );
}
