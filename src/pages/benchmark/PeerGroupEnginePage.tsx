import { useState, useMemo } from 'react';
import {
  Users, Plus, ChevronDown, ChevronRight, Edit2, Power, Trash2,
  CheckCircle2, X, Save, BarChart3, Search, Layers, TrendingUp,
  TrendingDown, Info, Play, RefreshCw, AlertTriangle, Activity,
  Target, Zap, GitBranch, ArrowRight, Minus,
} from 'lucide-react';
import {
  usePeerGroups, usePeerGroupRules, usePeerGroupBenchmarks,
  usePeerAssignmentEngine, usePeerComparisons, usePeerEngineSummary,
} from '../../hooks/usePeerGroups';
import type { PeerGroup, PeerGroupRule, PeerComparisonResult } from '../../hooks/usePeerGroups';

// ── Constants ─────────────────────────────────────────────────────────────────

const MODE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  trucking:    { bg: 'bg-blue-500/15',    text: 'text-blue-400',    border: 'border-blue-500/30' },
  rail:        { bg: 'bg-amber-500/15',   text: 'text-amber-400',   border: 'border-amber-500/30' },
  maritime:    { bg: 'bg-cyan-500/15',    text: 'text-cyan-400',    border: 'border-cyan-500/30' },
  aviation:    { bg: 'bg-violet-500/15',  text: 'text-violet-400',  border: 'border-violet-500/30' },
  intermodal:  { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30' },
};

const TIER_CONFIG = {
  top_quartile:    { label: 'Top Quartile',    color: 'text-emerald-400', bg: 'bg-emerald-400/10', icon: TrendingUp },
  above_median:    { label: 'Above Median',    color: 'text-blue-400',    bg: 'bg-blue-400/10',    icon: TrendingUp },
  below_median:    { label: 'Below Median',    color: 'text-amber-400',   bg: 'bg-amber-400/10',   icon: TrendingDown },
  bottom_quartile: { label: 'Bottom Quartile', color: 'text-red-400',     bg: 'bg-red-400/10',     icon: TrendingDown },
  no_data:         { label: 'No Data',         color: 'text-slate-500',   bg: 'bg-slate-700/30',   icon: Minus },
};

const OPERATOR_LABELS: Record<string, string> = {
  eq: '= equals', neq: '≠ not equals', gte: '≥ ≥', lte: '≤ ≤',
  between: '↔ between', in: '∈ in list', contains: '⊃ contains',
};

const FIELD_OPTIONS = [
  { value: 'transportation_mode', label: 'Transportation Mode' },
  { value: 'fleet_size',          label: 'Fleet Size' },
  { value: 'annual_revenue',      label: 'Annual Revenue ($)' },
  { value: 'service_type',        label: 'Service Type' },
  { value: 'submode',             label: 'Sub-Mode' },
  { value: 'geography',           label: 'Geography' },
  { value: 'driver_count',        label: 'Driver Count' },
  { value: 'years_in_operation',  label: 'Years in Operation' },
];

const DOMAIN_LABELS: Record<string, string> = {
  financial_health:       'Financial Health',
  operations:             'Operations',
  fleet_asset_management: 'Fleet & Assets',
  safety:                 'Safety',
  compliance:             'Compliance',
  workforce:              'Workforce',
  technology:             'Technology',
  customer_performance:   'Customer Performance',
  growth_readiness:       'Growth Readiness',
};

// ── Shared Components ─────────────────────────────────────────────────────────

function TierBadge({ tier }: { tier: string | null }) {
  if (!tier) return null;
  const cfg = TIER_CONFIG[tier as keyof typeof TIER_CONFIG] ?? TIER_CONFIG.no_data;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
      <Icon size={10} />{cfg.label}
    </span>
  );
}

function ScoreBar({ value, max = 100, size = 'md' }: { value: number | null; max?: number; size?: 'sm' | 'md' }) {
  if (value == null) return <span className="text-slate-500 text-xs">—</span>;
  const pct = Math.min(100, (value / max) * 100);
  const color = value >= 75 ? 'bg-emerald-500' : value >= 60 ? 'bg-blue-500' : value >= 45 ? 'bg-amber-500' : 'bg-red-500';
  const h = size === 'sm' ? 'h-1' : 'h-1.5';
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className={`flex-1 ${h} rounded-full bg-slate-700/60 min-w-[50px]`}>
        <div className={`${h} rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-slate-300 w-8 text-right">{value.toFixed(0)}</span>
    </div>
  );
}

function PercentileGauge({ rank }: { rank: number | null }) {
  if (rank == null) return <span className="text-slate-500 text-xs">—</span>;
  const color = rank >= 75 ? 'text-emerald-400' : rank >= 50 ? 'text-blue-400' : rank >= 25 ? 'text-amber-400' : 'text-red-400';
  return <span className={`text-xs font-bold font-mono ${color}`}>{rank.toFixed(1)}th</span>;
}

// ── Rules Components ──────────────────────────────────────────────────────────

function RuleRow({ rule, onRemove, onToggle }: {
  rule: PeerGroupRule;
  onRemove: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
}) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg border ${
      rule.active_status ? 'border-slate-700 bg-slate-800/40' : 'border-slate-700/30 bg-slate-800/10 opacity-50'
    }`}>
      <span className="w-5 h-5 rounded-full bg-slate-700 text-[10px] font-bold text-slate-300 flex items-center justify-center flex-shrink-0">
        {rule.priority}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-200 truncate">{rule.rule_name}</p>
        <p className="text-[10px] text-slate-500">
          <span className="font-mono text-slate-400">{rule.field_name}</span>
          {' '}<span className="text-slate-600">{OPERATOR_LABELS[rule.operator] ?? rule.operator}</span>{' '}
          <span className="font-mono text-blue-400">{rule.rule_value}</span>
        </p>
      </div>
      <button onClick={() => onToggle(rule.rule_id, !rule.active_status)}
        className={`p-1 rounded transition-colors ${rule.active_status ? 'text-emerald-400 hover:text-emerald-300' : 'text-slate-600 hover:text-slate-400'}`}>
        <Power size={13} />
      </button>
      <button onClick={() => onRemove(rule.rule_id)} className="p-1 rounded text-slate-600 hover:text-red-400 transition-colors">
        <Trash2 size={13} />
      </button>
    </div>
  );
}

function AddRuleForm({ peerGroupId, onSave, onCancel }: {
  peerGroupId: string;
  onSave: (rule: Partial<PeerGroupRule>) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({ rule_name: '', field_name: 'transportation_mode', operator: 'eq', rule_value: '', priority: 1 });
  const set = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="p-3 rounded-xl border border-blue-500/30 bg-blue-500/5 space-y-3">
      <p className="text-xs font-semibold text-blue-300">New Rule</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2">
          <label className="block text-[10px] text-slate-400 mb-1">Rule Name</label>
          <input value={form.rule_name} onChange={e => set('rule_name', e.target.value)}
            placeholder="e.g. Fleet Size 1–10"
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Field</label>
          <select value={form.field_name} onChange={e => set('field_name', e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500">
            {FIELD_OPTIONS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Operator</label>
          <select value={form.operator} onChange={e => set('operator', e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500">
            {Object.entries(OPERATOR_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Value</label>
          <input value={form.rule_value} onChange={e => set('rule_value', e.target.value)}
            placeholder='e.g. "trucking" or 10'
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-[10px] text-slate-400 mb-1">Priority</label>
          <input type="number" min={1} max={99} value={form.priority}
            onChange={e => set('priority', parseInt(e.target.value) || 1)}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500" />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors">Cancel</button>
        <button onClick={() => { if (form.rule_name && form.rule_value) onSave({ ...form, peer_group_id: peerGroupId, active_status: true }); }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded-lg transition-colors">
          <Save size={12} /> Save Rule
        </button>
      </div>
    </div>
  );
}

// ── Benchmark Panel ───────────────────────────────────────────────────────────

function BenchmarkPanel({ peerGroupId }: { peerGroupId: string }) {
  const { benchmarks, loading } = usePeerGroupBenchmarks(peerGroupId);
  if (loading) return <div className="p-4 text-xs text-slate-400 animate-pulse">Loading benchmarks…</div>;
  if (!benchmarks.length) return (
    <div className="p-4 text-xs text-slate-500 flex items-center gap-2">
      <Info size={13} /><span>No benchmark data yet.</span>
    </div>
  );
  return (
    <div className="p-4">
      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-3">Benchmark Values by Domain</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
        {benchmarks.map(b => (
          <div key={b.id} className="space-y-1">
            <p className="text-[11px] font-medium text-slate-300 truncate">{DOMAIN_LABELS[b.scoring_domain] ?? b.scoring_domain}</p>
            <div className="grid grid-cols-4 gap-1 text-[10px] text-slate-500 mb-1">
              <span>P25</span><span>P50</span><span>P75</span><span>P90</span>
              <span className="font-mono text-slate-400">{b.p25_value?.toFixed(1) ?? '—'}</span>
              <span className="font-mono text-blue-400 font-semibold">{b.p50_value?.toFixed(1) ?? '—'}</span>
              <span className="font-mono text-slate-400">{b.p75_value?.toFixed(1) ?? '—'}</span>
              <span className="font-mono text-emerald-400">{b.p90_value?.toFixed(1) ?? '—'}</span>
            </div>
            <ScoreBar value={b.p50_value} size="sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Group Card ────────────────────────────────────────────────────────────────

function GroupCard({ group, onEdit, onDeactivate }: {
  group: PeerGroup;
  onEdit: (g: PeerGroup) => void;
  onDeactivate: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'rules' | 'benchmarks'>('rules');
  const [addingRule, setAddingRule] = useState(false);
  const { rules, create: createRule, remove: removeRule, toggle: toggleRule } = usePeerGroupRules(
    expanded ? group.peer_group_id : null
  );

  const modeStyle = MODE_COLORS[group.transportation_mode] ?? { bg: 'bg-slate-500/15', text: 'text-slate-400', border: 'border-slate-500/30' };

  return (
    <div className={`rounded-xl border transition-all ${
      group.active_status ? 'border-slate-700 bg-slate-800/50' : 'border-slate-700/40 bg-slate-800/20 opacity-60'
    }`}>
      <div className="flex items-start gap-3 p-4">
        <button onClick={() => setExpanded(e => !e)} className="mt-0.5 text-slate-400 hover:text-white transition-colors flex-shrink-0">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${modeStyle.bg} ${modeStyle.text}`}>
              {group.transportation_mode}
            </span>
            {group.submode && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-400">{group.submode}</span>}
            {group.service_type && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/40 text-slate-500">{group.service_type}</span>}
            {!group.active_status && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400">Inactive</span>}
          </div>
          <h3 className="text-sm font-semibold text-white">{group.peer_group_name}</h3>
          {group.description && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{group.description}</p>}
          <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500 flex-wrap">
            {group.fleet_size_min != null && <span>Fleet: {group.fleet_size_min}–{group.fleet_size_max ?? '∞'}</span>}
            {group.revenue_min != null && <span>Rev: ${(group.revenue_min / 100 / 1_000_000).toFixed(0)}M–{group.revenue_max ? `$${(group.revenue_max / 100 / 1_000_000).toFixed(0)}M` : '+'}</span>}
            {group.geography && <span>{group.geography}</span>}
            <span className="font-semibold text-slate-400">{group.member_count} members</span>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={() => onEdit(group)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
            <Edit2 size={13} />
          </button>
          {group.active_status && (
            <button onClick={() => onDeactivate(group.peer_group_id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-colors">
              <Power size={13} />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-700/60">
          <div className="flex border-b border-slate-700/60">
            {(['rules', 'benchmarks'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-2 text-xs font-medium transition-colors capitalize ${
                  tab === t ? 'text-blue-400 border-b-2 border-blue-400 -mb-px' : 'text-slate-400 hover:text-slate-200'
                }`}>
                {t === 'rules' ? `Rules (${rules.length})` : 'Benchmarks'}
              </button>
            ))}
          </div>
          {tab === 'rules' && (
            <div className="p-4 space-y-2">
              {rules.length === 0 && !addingRule && (
                <p className="text-xs text-slate-500 italic">No rules defined. Add rules to auto-assign companies.</p>
              )}
              {rules.map(r => (
                <RuleRow key={r.rule_id} rule={r} onRemove={removeRule} onToggle={toggleRule} />
              ))}
              {addingRule ? (
                <AddRuleForm peerGroupId={group.peer_group_id}
                  onSave={async (payload) => { await createRule(payload); setAddingRule(false); }}
                  onCancel={() => setAddingRule(false)} />
              ) : (
                <button onClick={() => setAddingRule(true)}
                  className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1">
                  <Plus size={13} /> Add Rule
                </button>
              )}
            </div>
          )}
          {tab === 'benchmarks' && <BenchmarkPanel peerGroupId={group.peer_group_id} />}
        </div>
      )}
    </div>
  );
}

// ── Group Modal ───────────────────────────────────────────────────────────────

const EMPTY_GROUP: Partial<PeerGroup> = {
  peer_group_name: '', transportation_mode: 'trucking', submode: null,
  fleet_size_min: null, fleet_size_max: null, revenue_min: null, revenue_max: null,
  geography: null, service_type: null, description: null, active_status: true,
};

function GroupModal({ initial, onSave, onClose, saving }: {
  initial: Partial<PeerGroup>;
  onSave: (payload: Partial<PeerGroup>) => Promise<void>;
  onClose: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<Partial<PeerGroup>>(initial);
  const set = (k: keyof PeerGroup, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-base font-semibold text-white">{form.peer_group_id ? 'Edit' : 'New'} Peer Group</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Group Name *</label>
            <input value={form.peer_group_name ?? ''} onChange={e => set('peer_group_name', e.target.value)}
              placeholder="e.g. Mid-Size FTL Carrier (11–50 trucks)"
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Transportation Mode</label>
              <select value={form.transportation_mode ?? 'trucking'} onChange={e => set('transportation_mode', e.target.value)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                {['trucking','rail','maritime','aviation','intermodal'].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Sub-Mode</label>
              <input value={form.submode ?? ''} onChange={e => set('submode', e.target.value || null)}
                placeholder="e.g. ftl, ltl, reefer"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Service Type</label>
              <input value={form.service_type ?? ''} onChange={e => set('service_type', e.target.value || null)}
                placeholder="e.g. ftl, ltl, specialized"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Geography</label>
              <input value={form.geography ?? ''} onChange={e => set('geography', e.target.value || null)}
                placeholder="national, southeast…"
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Fleet Size Min</label>
              <input type="number" min={0} value={form.fleet_size_min ?? ''}
                onChange={e => set('fleet_size_min', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Fleet Size Max</label>
              <input type="number" min={0} value={form.fleet_size_max ?? ''}
                onChange={e => set('fleet_size_max', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Revenue Min (cents)</label>
              <input type="number" min={0} value={form.revenue_min ?? ''} placeholder="e.g. 500000000"
                onChange={e => set('revenue_min', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Revenue Max (cents)</label>
              <input type="number" min={0} value={form.revenue_max ?? ''}
                onChange={e => set('revenue_max', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea value={form.description ?? ''} onChange={e => set('description', e.target.value || null)}
              rows={3} placeholder="Describe the characteristics of this peer group…"
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none" />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-slate-700">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">Cancel</button>
          <button onClick={() => { if (form.peer_group_name) onSave(form); }} disabled={saving || !form.peer_group_name}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm rounded-lg transition-colors">
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            {form.peer_group_id ? 'Save Changes' : 'Create Group'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tab: Peer Groups ──────────────────────────────────────────────────────────

function PeerGroupsTab() {
  const { groups, loading, saving, create, update, deactivate } = usePeerGroups();
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('active');
  const [modal, setModal] = useState<{ open: boolean; group: Partial<PeerGroup> }>({ open: false, group: {} });

  const modes = useMemo(() => [...new Set(groups.map(g => g.transportation_mode))], [groups]);

  const filtered = useMemo(() => {
    let r = groups;
    if (filterActive === 'active') r = r.filter(g => g.active_status);
    else if (filterActive === 'inactive') r = r.filter(g => !g.active_status);
    if (filterMode !== 'all') r = r.filter(g => g.transportation_mode === filterMode);
    if (search) {
      const q = search.toLowerCase();
      r = r.filter(g => g.peer_group_name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q));
    }
    return r;
  }, [groups, filterActive, filterMode, search]);

  const handleSave = async (payload: Partial<PeerGroup>) => {
    if (payload.peer_group_id) {
      const { peer_group_id, ...rest } = payload;
      await update(peer_group_id, rest);
    } else {
      await create(payload);
    }
    setModal({ open: false, group: {} });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search peer groups…"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
        </div>
        <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
          {(['all', ...modes] as const).map(m => (
            <button key={m} onClick={() => setFilterMode(m)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors capitalize ${
                filterMode === m ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}>{m}</button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
          {(['all', 'active', 'inactive'] as const).map(f => (
            <button key={f} onClick={() => setFilterActive(f)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors capitalize ${
                filterActive === f ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}>{f}</button>
          ))}
        </div>
        <button onClick={() => setModal({ open: true, group: { ...EMPTY_GROUP } })}
          className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-xl transition-colors">
          <Plus size={13} /> New Group
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 rounded-xl bg-slate-800/40 animate-pulse border border-slate-700/40" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Users size={40} className="text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-400">No peer groups found</p>
          <p className="text-xs text-slate-500 mt-1">{search ? 'Adjust your search.' : 'Create your first peer group.'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(g => <GroupCard key={g.peer_group_id} group={g} onEdit={g => setModal({ open: true, group: { ...g } })} onDeactivate={deactivate} />)}
        </div>
      )}

      {modal.open && (
        <GroupModal initial={modal.group} onSave={handleSave} onClose={() => setModal({ open: false, group: {} })} saving={saving} />
      )}
    </div>
  );
}

// ── Tab: Auto-Assignment Engine ───────────────────────────────────────────────

function AssignmentTab() {
  const { runs, loading, running, runBatch, runStats, refresh } = usePeerAssignmentEngine();
  const [orgId, setOrgId] = useState('');
  const [lastResult, setLastResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleBatch = async () => {
    setLastResult(null);
    const r = await runBatch();
    setLastResult(r.success
      ? { ok: true, msg: `Batch complete. ${(r.result as Record<string,number>)?.assignments_made ?? 0} assignments across ${(r.result as Record<string,number>)?.orgs_evaluated ?? 0} orgs.` }
      : { ok: false, msg: `Error: ${r.error}` }
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Runs',       value: runStats.total,        color: 'text-blue-400' },
          { label: 'Completed',        value: runStats.completed,    color: 'text-emerald-400' },
          { label: 'Total Orgs',       value: runStats.totalOrgs,    color: 'text-slate-300' },
          { label: 'Total Assigned',   value: runStats.totalAssigned,color: 'text-violet-400' },
        ].map(s => (
          <div key={s.label} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Zap size={14} className="text-blue-400" />
          </div>
          <p className="text-sm font-semibold text-white">Auto-Assignment Engine</p>
        </div>

        <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <Info size={13} className="text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300">
              The engine evaluates each org's <span className="text-blue-300">transportation mode, fleet size, revenue, service type, and geography</span> against all active peer group rules. Confidence scores ≥ 0.9 mark the group as primary. Run "Assign All" to process every active organization at once.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-[10px] text-slate-400 mb-1">Single Org ID (optional)</label>
            <input value={orgId} onChange={e => setOrgId(e.target.value)}
              placeholder="UUID — leave blank to assign all orgs"
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
          </div>
          <button onClick={handleBatch} disabled={running}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors">
            {running ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
            {running ? 'Running…' : 'Assign All Orgs'}
          </button>
          <button onClick={refresh} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
            <RefreshCw size={14} />
          </button>
        </div>

        {lastResult && (
          <div className={`p-3 rounded-lg text-xs ${lastResult.ok ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
            {lastResult.msg}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Assignment Run History</p>
        {loading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-12 animate-pulse bg-slate-800/40 rounded-xl" />)}</div>
        ) : runs.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">No runs yet.</div>
        ) : (
          runs.map(r => (
            <div key={r.run_id} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3 flex items-center gap-3">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${r.status === 'completed' ? 'bg-emerald-400' : r.status === 'failed' ? 'bg-red-400' : 'bg-amber-400'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-slate-400">{r.run_id.slice(0, 8)}…</span>
                  <span className="text-slate-500">{new Date(r.started_at).toLocaleString()}</span>
                  <span className={`text-[10px] font-semibold capitalize ${r.status === 'completed' ? 'text-emerald-400' : r.status === 'failed' ? 'text-red-400' : 'text-amber-400'}`}>{r.status}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-slate-400 flex-shrink-0">
                <span>{r.orgs_evaluated} orgs evaluated</span>
                <span className="text-violet-400">{r.assignments_made} assigned</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── Tab: Peer Comparisons ─────────────────────────────────────────────────────

function ComparisonResult({ result }: { result: PeerComparisonResult }) {
  return (
    <tr className="border-t border-slate-700/40 hover:bg-slate-800/30 transition-colors">
      <td className="px-3 py-2 text-xs text-slate-200 max-w-[140px] truncate">
        {DOMAIN_LABELS[result.scoring_domain] ?? result.scoring_domain}
      </td>
      <td className="px-3 py-2 text-xs font-mono text-slate-300">{result.org_value?.toFixed(1) ?? '—'}</td>
      <td className="px-3 py-2 text-xs font-mono text-blue-400">{result.peer_p50?.toFixed(1) ?? '—'}</td>
      <td className="px-3 py-2 text-xs font-mono text-slate-400">{result.peer_p25?.toFixed(1) ?? '—'}</td>
      <td className="px-3 py-2 text-xs font-mono text-emerald-400">{result.peer_p75?.toFixed(1) ?? '—'}</td>
      <td className="px-3 py-2"><PercentileGauge rank={result.percentile_rank} /></td>
      <td className="px-3 py-2">
        {result.vs_median_pct != null && (
          <span className={`text-xs font-mono ${result.vs_median_pct > 0 ? 'text-emerald-400' : result.vs_median_pct < 0 ? 'text-red-400' : 'text-slate-400'}`}>
            {result.vs_median_pct > 0 ? '+' : ''}{result.vs_median_pct.toFixed(1)}%
          </span>
        )}
      </td>
      <td className="px-3 py-2"><TierBadge tier={result.performance_tier} /></td>
    </tr>
  );
}

function ComparisonsTab() {
  const { groups } = usePeerGroups();
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [orgId, setOrgId] = useState('');
  const [lastResult, setLastResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('all');

  const effectiveGroupId = selectedGroup || null;
  const { results, loading, computing, compareOrg, refreshPercentiles } = usePeerComparisons(effectiveGroupId);

  const filtered = useMemo(() => {
    let r = results;
    if (tierFilter !== 'all') r = r.filter(x => x.performance_tier === tierFilter);
    if (search) r = r.filter(x => (DOMAIN_LABELS[x.scoring_domain] ?? x.scoring_domain).toLowerCase().includes(search.toLowerCase()));
    return r;
  }, [results, tierFilter, search]);

  const handleCompare = async () => {
    if (!orgId || !selectedGroup) return;
    setLastResult(null);
    const r = await compareOrg(orgId, selectedGroup);
    setLastResult(r.success
      ? { ok: true, msg: `Comparison complete. ${r.count} domain results computed.` }
      : { ok: false, msg: `Error: ${r.error}` }
    );
  };

  const handleRefreshPercentiles = async () => {
    if (!selectedGroup) return;
    const r = await refreshPercentiles(selectedGroup);
    setLastResult(r.success
      ? { ok: true, msg: `Peer percentile stats refreshed. ${r.count} KPIs computed.` }
      : { ok: false, msg: `Error: ${r.error}` }
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-300">Run Peer Comparison</p>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] text-slate-400 mb-1">Peer Group</label>
            <select value={selectedGroup} onChange={e => setSelectedGroup(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500">
              <option value="">All groups</option>
              {groups.filter(g => g.active_status).map(g => (
                <option key={g.peer_group_id} value={g.peer_group_id}>{g.peer_group_name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] text-slate-400 mb-1">Org ID</label>
            <input value={orgId} onChange={e => setOrgId(e.target.value)}
              placeholder="UUID of organization to compare"
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
          </div>
          <button onClick={handleCompare} disabled={computing || !orgId || !selectedGroup}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium rounded-xl transition-colors">
            {computing ? <RefreshCw size={13} className="animate-spin" /> : <Target size={13} />}
            Compare
          </button>
          <button onClick={handleRefreshPercentiles} disabled={computing || !selectedGroup}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white text-xs font-medium rounded-xl transition-colors">
            <BarChart3 size={13} /> Refresh Percentiles
          </button>
        </div>
        {lastResult && (
          <div className={`p-2.5 rounded-lg text-xs ${lastResult.ok ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
            {lastResult.msg}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter by domain…"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
        </div>
        <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
          {(['all', 'top_quartile', 'above_median', 'below_median', 'bottom_quartile'] as const).map(t => (
            <button key={t} onClick={() => setTierFilter(t)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                tierFilter === t ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}>{t === 'all' ? 'All' : TIER_CONFIG[t]?.label ?? t}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse bg-slate-800/40 rounded-xl" />
      ) : (
        <div className="rounded-xl border border-slate-700 overflow-hidden overflow-x-auto">
          <table className="w-full text-left min-w-[700px]">
            <thead>
              <tr className="bg-slate-800/70">
                {['Domain', 'Org Value', 'P50 (Median)', 'P25', 'P75', 'Percentile', 'vs Median', 'Tier'].map(h => (
                  <th key={h} className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                  {selectedGroup ? 'No comparison data. Run a comparison above.' : 'Select a peer group and run a comparison.'}
                </td></tr>
              ) : (
                filtered.map(r => <ComparisonResult key={r.id} result={r} />)
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Tab: Engine Overview ──────────────────────────────────────────────────────

function OverviewTab() {
  const { summary, stats, loading, refresh } = usePeerEngineSummary();

  const HOW_IT_WORKS = [
    { step: '1', label: 'Define Groups', icon: Layers, color: 'text-blue-400', desc: 'Create peer groups by mode, fleet size, revenue, service type, and geography.' },
    { step: '2', label: 'Add Rules',     icon: GitBranch, color: 'text-violet-400', desc: 'Rules define the matching criteria. Each field check adds to confidence scoring.' },
    { step: '3', label: 'Auto-Assign',  icon: Zap,       color: 'text-amber-400', desc: 'Engine scores orgs against all groups. Groups with confidence ≥ 0.9 become primary.' },
    { step: '4', label: 'Compare',       icon: Target,    color: 'text-emerald-400', desc: 'Org scores are compared against peer P25/P50/P75/P90 to produce performance tiers.' },
    { step: '5', label: 'Rankings',      icon: BarChart3, color: 'text-cyan-400', desc: 'Percentile ranks and variance scores flow to Normalization and Scoring Engines.' },
  ];

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Active Groups',    value: stats.active_groups,        color: 'text-blue-400' },
            { label: 'Modes Covered',    value: stats.modes_covered,        color: 'text-amber-400' },
            { label: 'Total Mappings',   value: stats.total_mappings,       color: 'text-violet-400' },
            { label: 'Comparisons',      value: stats.total_comparisons,    color: 'text-cyan-400' },
            { label: 'Top Quartile',     value: stats.top_quartile_count,   color: 'text-emerald-400' },
            { label: 'Bottom Quartile',  value: stats.bottom_quartile_count,color: 'text-red-400' },
            { label: 'Assignment Runs',  value: stats.total_assignment_runs,color: 'text-slate-300' },
            { label: 'Total Groups',     value: stats.total_groups,         color: 'text-slate-300' },
          ].map(s => (
            <div key={s.label} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-5">
        <p className="text-xs font-semibold text-slate-300 mb-4 flex items-center gap-2">
          <Activity size={13} className="text-blue-400" /> How the Peer Group Engine Works
        </p>
        <div className="flex items-start gap-1 flex-wrap">
          {HOW_IT_WORKS.map((s, i) => (
            <div key={s.step} className="flex items-center gap-1">
              <div className="flex flex-col items-center gap-1 w-24">
                <div className={`w-8 h-8 rounded-lg bg-slate-700/60 flex items-center justify-center ${s.color}`}>
                  <s.icon size={15} />
                </div>
                <span className="text-[10px] font-semibold text-slate-300 text-center">{s.label}</span>
                <span className="text-[9px] text-slate-500 text-center leading-tight">{s.desc}</span>
              </div>
              {i < HOW_IT_WORKS.length - 1 && <ArrowRight size={12} className="text-slate-600 mb-6 flex-shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Group Summary</p>
          <button onClick={refresh} className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-700 transition-colors">
            <RefreshCw size={13} />
          </button>
        </div>
        {loading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 animate-pulse bg-slate-800/40 rounded-xl" />)}</div>
        ) : (
          <div className="rounded-xl border border-slate-700 overflow-hidden overflow-x-auto">
            <table className="w-full text-left min-w-[640px]">
              <thead>
                <tr className="bg-slate-800/70">
                  {['Group Name', 'Mode', 'Members', 'Rules', 'Benchmarks', 'Comparisons', 'Avg Pctile', 'Status'].map(h => (
                    <th key={h} className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">No peer groups yet.</td></tr>
                ) : summary.map(s => (
                  <tr key={s.peer_group_id} className="border-t border-slate-700/40 hover:bg-slate-800/30 transition-colors">
                    <td className="px-3 py-2 text-xs font-medium text-slate-200 max-w-[180px] truncate">{s.peer_group_name}</td>
                    <td className="px-3 py-2">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${MODE_COLORS[s.transportation_mode]?.bg ?? 'bg-slate-700'} ${MODE_COLORS[s.transportation_mode]?.text ?? 'text-slate-400'}`}>
                        {s.transportation_mode}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs font-bold text-white">{s.member_count}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">{s.rule_count}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">{s.benchmark_count}</td>
                    <td className="px-3 py-2 text-xs text-slate-400">{s.comparison_count}</td>
                    <td className="px-3 py-2"><PercentileGauge rank={s.avg_percentile_rank} /></td>
                    <td className="px-3 py-2">
                      <span className={`text-[10px] font-semibold ${s.active_status ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {s.active_status ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

type Tab = 'overview' | 'groups' | 'assignment' | 'comparisons';

export default function PeerGroupEnginePage() {
  const [tab, setTab] = useState<Tab>('overview');

  const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: 'overview',    label: 'Engine Overview',  icon: Activity },
    { key: 'groups',      label: 'Peer Groups',       icon: Users },
    { key: 'assignment',  label: 'Auto-Assignment',   icon: Zap },
    { key: 'comparisons', label: 'Peer Comparisons',  icon: Target },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="border-b border-slate-800 bg-slate-900/70 sticky top-0 z-20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Users size={18} className="text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Peer Group Engine</h1>
            <p className="text-xs text-slate-400">Auto-assignment · Peer comparisons · Percentile rankings · All transportation modes</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        <div className="flex gap-0 border-b border-slate-700 overflow-x-auto">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.key ? 'text-blue-400 border-b-2 border-blue-400 -mb-px' : 'text-slate-400 hover:text-slate-200'
              }`}>
              <t.icon size={12} />{t.label}
            </button>
          ))}
        </div>

        {tab === 'overview'    && <OverviewTab />}
        {tab === 'groups'      && <PeerGroupsTab />}
        {tab === 'assignment'  && <AssignmentTab />}
        {tab === 'comparisons' && <ComparisonsTab />}
      </div>
    </div>
  );
}
