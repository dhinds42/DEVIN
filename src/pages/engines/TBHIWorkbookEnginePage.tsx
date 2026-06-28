import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Database, FlaskConical, GitBranch, Users, AlertTriangle,
  BarChart3, ChevronRight, ExternalLink, RefreshCw, Play,
  CheckCircle2, Clock, Calculator, FileText, Activity,
  ArrowRight, Layers, Zap, Shield, TrendingUp, Upload,
  Eye, XCircle, Pencil, Search,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

interface RawDataRow {
  raw_data_id: string;
  entity_name: string | null;
  kpi_name: string;
  raw_value: number | null;
  transportation_mode: string | null;
  period_end: string | null;
  validation_status: string | null;
  source_name: string | null;
  source_file_name: string | null;
  workbook_sheet: string | null;
  import_batch_label: string | null;
  missing_flag: boolean;
  created_at: string;
}

interface FormulaRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  formula_type: string;
  expression: string;
  parameters: Record<string, unknown> | null;
  category: string;
  is_active: boolean;
  version: string;
}

interface WorkflowRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  trigger_type: string;
  trigger_config: Record<string, unknown> | null;
  n8n_workflow_id: string | null;
  webhook_url: string | null;
  is_active: boolean;
  run_count: number;
  last_run_at: string | null;
  last_run_status: string | null;
}

interface CacheRow {
  cache_id: string;
  formula_id: string | null;
  entity_id: string | null;
  entity_type: string | null;
  transportation_mode: string | null;
  period_end: string | null;
  computed_value: number | null;
  computed_at: string;
  is_current: boolean;
  computation_ms: number | null;
  error_message: string | null;
}

// ── Workbook → Engine mapping ─────────────────────────────────────────────────

const WORKBOOK_MAP = [
  {
    tab: 'Raw_Data',
    table: 'raw_data_ingestion',
    engine: 'Normalization Engine',
    enginePath: '/engines/normalization',
    replaces: 'Manual data entry, onEdit trigger validation',
    replacement: 'Auto-Normalization Trigger workflow + API Integration Engine',
    icon: Database,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    fields: ['source_file_name', 'workbook_sheet', 'validation_status', 'raw_json', 'import_batch_label'],
  },
  {
    tab: 'KPI_Dictionary',
    table: 'indicator_dictionary',
    engine: 'Indicator Dictionary Engine',
    enginePath: '/benchmarks/indicators',
    replaces: 'Tab-based KPI metadata, VLOOKUP references',
    replacement: 'KPI Dictionary Sync workflow + Indicator Dictionary Engine',
    icon: BookOpen,
    color: 'text-violet-600',
    bg: 'bg-violet-50',
    border: 'border-violet-200',
    fields: ['kpi_definition', 'directionality', 'scoring_weight', 'peer_group_required', 'applicable_modes'],
  },
  {
    tab: 'Peer_Groups',
    table: 'peer_groups + peer_group_rules',
    engine: 'Peer Group Engine',
    enginePath: '/benchmarks/peer-groups',
    replaces: 'Manual slicer configuration, AVERAGEIF range aggregation',
    replacement: 'Peer Group Rebalance workflow + Normalization Engine percentile stats',
    icon: Users,
    color: 'text-teal-600',
    bg: 'bg-teal-50',
    border: 'border-teal-200',
    fields: ['fleet_size_min/max', 'revenue_min/max', 'member_count', 'P25/P50/P75 in normalization_peer_stats'],
  },
  {
    tab: 'Normalization',
    table: 'normalized_indicator_values',
    engine: 'Normalization Engine',
    enginePath: '/engines/normalization',
    replaces: 'PERCENTRANK, TRIMMEAN, z-score formula columns',
    replacement: 'formula_library formulas + normalization-engine edge function',
    icon: FlaskConical,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    fields: ['normalized_score', 'z_score', 'percentile_rank', 'winsorized_mean', 'missing_flag'],
  },
  {
    tab: 'TBHI_Scorecard',
    table: 'tbhi_scorecards',
    engine: 'Scorecard Engine + Dashboard',
    enginePath: '/scorecards',
    replaces: 'Composite formula columns, conditional formatting, pivot slicers',
    replacement: 'Scorecard Rebuild workflow + ScorecardDashboardPage widgets',
    icon: BarChart3,
    color: 'text-sky-600',
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    fields: ['tbhi_score', 'trend_score', 'peer_percentile', 'risk_flag', '12 category score fields'],
  },
  {
    tab: 'Anomaly_Log',
    table: 'anomaly_logs',
    engine: 'Alert & Anomaly Engine',
    enginePath: '/engines/alerts',
    replaces: 'Conditional z-score flag columns, manual review status',
    replacement: 'Anomaly Detection Run workflow + alert_thresholds rules engine',
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-200',
    fields: ['z_score', 'severity', 'review_status', 'dashboard_flagged', 'notified', 'report_flagged'],
  },
  {
    tab: 'Source_Audit',
    table: 'source_audit_catalog + data_source_catalog',
    engine: 'Source Audit + Feed Health Monitor',
    enginePath: '/benchmarks/source-audit',
    replaces: 'Manual freshness checks, reliability score columns',
    replacement: 'Source Health Check workflow + FeedHealthMonitorPage',
    icon: Shield,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    fields: ['refresh_status', 'last_successful_sync', 'reliability_score', 'feed_type', 'consecutive_failures'],
  },
];

const SCRIPT_MAP = [
  { script: 'onEdit (Raw_Data validation)', workflow: 'Auto-Normalization Trigger', trigger: 'webhook', slug: 'auto-normalization', color: 'text-blue-600', bg: 'bg-blue-50' },
  { script: 'onEdit (Scorecard recalc)', workflow: 'Scorecard Rebuild Trigger', trigger: 'webhook', slug: 'scorecard-rebuild', color: 'text-sky-600', bg: 'bg-sky-50' },
  { script: 'TimeBased (daily anomaly check)', workflow: 'Anomaly Detection Run', trigger: 'schedule (06:00)', slug: 'anomaly-detection', color: 'text-red-600', bg: 'bg-red-50' },
  { script: 'TimeBased (4h source ping)', workflow: 'Source Health Check', trigger: 'schedule (*/4h)', slug: 'source-health-check', color: 'text-orange-600', bg: 'bg-orange-50' },
  { script: 'TimeBased (monthly peer recalc)', workflow: 'Peer Group Rebalance', trigger: 'schedule (monthly)', slug: 'peer-group-rebalance', color: 'text-teal-600', bg: 'bg-teal-50' },
  { script: 'onEdit (KPI validation)', workflow: 'KPI Dictionary Sync', trigger: 'webhook', slug: 'kpi-dictionary-sync', color: 'text-violet-600', bg: 'bg-violet-50' },
];

// ── Sub-tabs ──────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'map',       label: 'Platform Map',       icon: Layers },
  { id: 'raw',       label: 'Raw Data Ingestion',  icon: Database },
  { id: 'formula',   label: 'Formula Evaluator',   icon: Calculator },
  { id: 'workflow',  label: 'Workflow Triggers',    icon: GitBranch },
  { id: 'slicers',   label: 'Slicer → Widget Map', icon: BarChart3 },
  { id: 'arch',      label: 'Architecture',         icon: Layers },
] as const;

type TabId = typeof TABS[number]['id'];

// ── Platform Map tab ──────────────────────────────────────────────────────────

function PlatformMapTab({ workflows }: { workflows: WorkflowRow[] }) {
  const navigate = useNavigate();
  const wfBySlug = Object.fromEntries(workflows.map(w => [w.slug, w]));

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
            <Layers size={18} />
          </div>
          <div>
            <p className="font-bold text-base">TBHI Workbook → Supabase Migration</p>
            <p className="text-xs text-slate-400">7 workbook tabs converted to production tables and engines</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4 text-center">
          {[
            { label: 'Workbook Tabs', value: '7' },
            { label: 'Production Tables', value: '12+' },
            { label: 'Apps Script Replaced', value: '6' },
          ].map(s => (
            <div key={s.label} className="bg-white/10 rounded-xl p-3">
              <p className="text-2xl font-black text-white">{s.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {WORKBOOK_MAP.map(item => {
          const Icon = item.icon;
          const matchedWf = SCRIPT_MAP.find(s => s.slug === item.tab.toLowerCase().replace('_', '-'));
          const wfRow = matchedWf ? wfBySlug[matchedWf.slug] : undefined;
          return (
            <div key={item.tab} className={`bg-white rounded-2xl border ${item.border} p-5`}>
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                  <Icon size={18} className={item.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <span className="text-[10px] font-bold font-mono bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-600">
                      {item.tab}
                    </span>
                    <ArrowRight size={12} className="text-slate-400" />
                    <span className={`text-xs font-semibold ${item.color}`}>{item.table}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">
                    <span className="font-semibold text-slate-600">Replaces: </span>{item.replaces}
                  </p>
                  <p className="text-[11px] text-slate-500 mb-3">
                    <span className="font-semibold text-slate-600">Replaced by: </span>{item.replacement}
                  </p>
                  <div className="flex flex-wrap gap-1 mb-3">
                    {item.fields.map(f => (
                      <span key={f} className="text-[10px] font-mono bg-slate-50 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded">{f}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      onClick={() => navigate(item.enginePath)}
                      className={`text-[11px] font-semibold ${item.color} flex items-center gap-1 hover:underline`}
                    >
                      Open {item.engine} <ChevronRight size={11} />
                    </button>
                    {wfRow && (
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${wfRow.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}>
                        {wfRow.is_active ? 'Workflow Active' : 'Workflow Inactive'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Raw Data Ingestion tab ────────────────────────────────────────────────────

function RawDataTab() {
  const [rows, setRows] = useState<RawDataRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [stats, setStats] = useState({ total: 0, valid: 0, invalid: 0, flagged: 0, pending: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('raw_data_ingestion')
      .select('raw_data_id,entity_name,kpi_name,raw_value,transportation_mode,period_end,validation_status,source_name,source_file_name,workbook_sheet,import_batch_label,missing_flag,created_at')
      .order('created_at', { ascending: false })
      .limit(200);
    const rows = (data ?? []) as RawDataRow[];
    setRows(rows);
    setStats({
      total: rows.length,
      valid: rows.filter(r => r.validation_status === 'valid').length,
      invalid: rows.filter(r => r.validation_status === 'invalid').length,
      flagged: rows.filter(r => r.validation_status === 'flagged').length,
      pending: rows.filter(r => !r.validation_status || r.validation_status === 'pending').length,
    });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = rows.filter(r =>
    (!search || r.kpi_name.toLowerCase().includes(search.toLowerCase()) || (r.entity_name ?? '').toLowerCase().includes(search.toLowerCase())) &&
    (!statusFilter || r.validation_status === statusFilter)
  );

  const STATUS_COLORS: Record<string, string> = {
    valid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    invalid: 'bg-red-50 text-red-700 border-red-200',
    flagged: 'bg-amber-50 text-amber-700 border-amber-200',
    pending: 'bg-slate-100 text-slate-500 border-slate-200',
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Records', value: stats.total, color: 'text-slate-900' },
          { label: 'Valid', value: stats.valid, color: 'text-emerald-600' },
          { label: 'Pending', value: stats.pending, color: 'text-slate-500' },
          { label: 'Flagged', value: stats.flagged, color: 'text-amber-600' },
          { label: 'Invalid', value: stats.invalid, color: 'text-red-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Database size={12} /> Raw Data Records — replaces Raw_Data tab
          </p>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search KPI or entity…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:border-blue-400 w-44"
              />
            </div>
            <select
              value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50"
            >
              <option value="">All statuses</option>
              {['valid','pending','flagged','invalid'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={load} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-slate-100 rounded-lg animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Database size={32} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No raw data records yet. Import data via the Benchmark Import Center or API Integration Engine.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  {['Entity', 'KPI', 'Value', 'Mode', 'Period', 'Status', 'Source', 'Batch'].map(h => (
                    <th key={h} className="pb-2 text-left font-semibold text-slate-400 pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map(row => (
                  <tr key={row.raw_data_id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-2 pr-3 font-medium text-slate-700 max-w-[120px] truncate">{row.entity_name ?? '—'}</td>
                    <td className="py-2 pr-3 text-slate-600 max-w-[140px] truncate">{row.kpi_name}</td>
                    <td className="py-2 pr-3 font-mono text-slate-700">{row.raw_value != null ? Number(row.raw_value).toLocaleString() : '—'}</td>
                    <td className="py-2 pr-3 text-slate-500">{row.transportation_mode ?? '—'}</td>
                    <td className="py-2 pr-3 text-slate-500">{row.period_end ?? '—'}</td>
                    <td className="py-2 pr-3">
                      <span className={`inline-block px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ${STATUS_COLORS[row.validation_status ?? 'pending'] ?? STATUS_COLORS.pending}`}>
                        {row.validation_status ?? 'pending'}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-500 max-w-[100px] truncate">{row.source_file_name ?? row.source_name ?? '—'}</td>
                    <td className="py-2 text-slate-400 max-w-[100px] truncate">{row.import_batch_label ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length > 100 && (
              <p className="text-center text-xs text-slate-400 mt-3">Showing 100 of {filtered.length} records</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Formula Evaluator tab ─────────────────────────────────────────────────────

const FORMULA_CATEGORY_COLORS: Record<string, string> = {
  Scoring: 'bg-sky-50 text-sky-700 border-sky-200',
  Normalization: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Peer Comparison': 'bg-teal-50 text-teal-700 border-teal-200',
  Monitoring: 'bg-red-50 text-red-700 border-red-200',
};

function FormulaEvaluatorTab() {
  const [formulas, setFormulas] = useState<FormulaRow[]>([]);
  const [cache, setCache] = useState<CacheRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: fData }, { data: cData }] = await Promise.all([
        supabase.from('formula_library').select('*').order('category').order('name'),
        supabase.from('formula_evaluator_cache').select('*').eq('is_current', true).order('computed_at', { ascending: false }).limit(50),
      ]);
      setFormulas((fData ?? []) as FormulaRow[]);
      setCache((cData ?? []) as CacheRow[]);
      setLoading(false);
    })();
  }, []);

  const categories = [...new Set(formulas.map(f => f.category))];
  const filtered = formulas.filter(f =>
    (!search || f.name.toLowerCase().includes(search.toLowerCase()) || f.description.toLowerCase().includes(search.toLowerCase())) &&
    (!catFilter || f.category === catFilter)
  );

  const stats = {
    total: formulas.length,
    active: formulas.filter(f => f.is_active).length,
    cached: cache.length,
    byCategory: categories.map(c => ({ c, count: formulas.filter(f => f.category === c).length })),
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-black text-slate-900">{stats.total}</p>
          <p className="text-xs text-slate-500 mt-0.5">Total Formulas</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-black text-emerald-600">{stats.active}</p>
          <p className="text-xs text-slate-500 mt-0.5">Active</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-black text-sky-600">{stats.cached}</p>
          <p className="text-xs text-slate-500 mt-0.5">Cached Results</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-black text-violet-600">{categories.length}</p>
          <p className="text-xs text-slate-500 mt-0.5">Categories</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Calculator size={12} /> Formula Library — replaces spreadsheet formulas
          </p>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search formulas…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:border-blue-400 w-44"
              />
            </div>
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50">
              <option value="">All categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />)}</div>
        ) : (
          <div className="space-y-2">
            {filtered.map(f => (
              <div key={f.id} className="border border-slate-100 rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpanded(e => e === f.id ? null : f.id)}
                  className="w-full flex items-start gap-3 p-3 hover:bg-slate-50 transition-colors text-left"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-800">{f.name}</span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${FORMULA_CATEGORY_COLORS[f.category] ?? 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                        {f.category}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono">{f.formula_type}</span>
                      {f.is_active ? (
                        <span className="text-[10px] text-emerald-600 flex items-center gap-0.5"><CheckCircle2 size={9} /> Active</span>
                      ) : (
                        <span className="text-[10px] text-slate-400 flex items-center gap-0.5"><XCircle size={9} /> Inactive</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{f.description}</p>
                  </div>
                </button>
                {expanded === f.id && (
                  <div className="px-3 pb-3 border-t border-slate-100 bg-slate-50">
                    <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-3 mb-1">Expression</p>
                    <code className="text-[11px] text-slate-700 font-mono bg-white border border-slate-200 rounded px-2 py-1.5 block whitespace-pre-wrap break-all">
                      {f.expression}
                    </code>
                    {f.parameters && (
                      <>
                        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-2 mb-1">Parameters</p>
                        <code className="text-[11px] text-slate-600 font-mono bg-white border border-slate-200 rounded px-2 py-1.5 block whitespace-pre-wrap">
                          {JSON.stringify(f.parameters, null, 2)}
                        </code>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {cache.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-1.5">
            <Zap size={12} /> Evaluator Cache — recent computed results
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  {['Entity', 'Mode', 'Period', 'Value', 'Duration', 'Computed At'].map(h => (
                    <th key={h} className="pb-2 text-left font-semibold text-slate-400 pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cache.map(c => (
                  <tr key={c.cache_id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-2 pr-3 text-slate-600 font-mono text-[10px] max-w-[80px] truncate">{c.entity_id?.slice(0, 8) ?? '—'}…</td>
                    <td className="py-2 pr-3 text-slate-500">{c.transportation_mode ?? '—'}</td>
                    <td className="py-2 pr-3 text-slate-500">{c.period_end ?? '—'}</td>
                    <td className="py-2 pr-3 font-mono font-semibold text-slate-800">{c.computed_value != null ? Number(c.computed_value).toFixed(4) : '—'}</td>
                    <td className="py-2 pr-3 text-slate-400">{c.computation_ms != null ? `${c.computation_ms}ms` : '—'}</td>
                    <td className="py-2 text-slate-400">{new Date(c.computed_at).toLocaleString()}</td>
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

// ── Workflow Triggers tab ─────────────────────────────────────────────────────

const WF_CAT_COLORS: Record<string, string> = {
  'Data Pipeline': 'bg-blue-50 text-blue-700 border-blue-200',
  Scoring:         'bg-sky-50 text-sky-700 border-sky-200',
  Monitoring:      'bg-red-50 text-red-700 border-red-200',
};

function WorkflowTriggersTab({ workflows, reload }: { workflows: WorkflowRow[]; reload: () => void }) {
  const navigate = useNavigate();

  const tbhiWorkflows = workflows.filter(w =>
    SCRIPT_MAP.some(s => s.slug === w.slug)
  );

  const stats = {
    total: tbhiWorkflows.length,
    active: tbhiWorkflows.filter(w => w.is_active).length,
    scheduled: tbhiWorkflows.filter(w => w.trigger_type === 'schedule').length,
    webhook: tbhiWorkflows.filter(w => w.trigger_type === 'webhook').length,
  };

  const handleToggle = async (wf: WorkflowRow) => {
    await supabase.from('workflow_definitions').update({ is_active: !wf.is_active }).eq('id', wf.id);
    reload();
  };

  const handleRun = async (wf: WorkflowRow) => {
    await supabase.from('workflow_runs').insert({
      workflow_id: wf.id,
      status: 'running',
      triggered_by: 'manual',
      started_at: new Date().toISOString(),
    }).select().single();
    reload();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Workflows', value: stats.total, color: 'text-slate-900' },
          { label: 'Active', value: stats.active, color: 'text-emerald-600' },
          { label: 'Scheduled (cron)', value: stats.scheduled, color: 'text-sky-600' },
          { label: 'Webhook-Triggered', value: stats.webhook, color: 'text-violet-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-amber-800 mb-1 flex items-center gap-1.5">
          <Zap size={12} /> Apps Script → n8n Workflow Mapping
        </p>
        <p className="text-xs text-amber-700">
          All 6 Google Apps Script triggers have been converted to Supabase Workflow Engine definitions below,
          with n8n workflow IDs pre-assigned. Connect your n8n instance by setting the webhook URLs in each workflow's trigger_config.
        </p>
      </div>

      <div className="space-y-3">
        {SCRIPT_MAP.map(sm => {
          const wf = tbhiWorkflows.find(w => w.slug === sm.slug);
          return (
            <div key={sm.slug} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${WF_CAT_COLORS[wf?.category ?? ''] ?? 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      {wf?.category ?? '—'}
                    </span>
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{sm.trigger}</span>
                    {wf && (
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${wf.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                        {wf.is_active ? 'Active' : 'Inactive'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-[11px] text-slate-400 line-through">{sm.script}</p>
                    <ArrowRight size={10} className="text-slate-300 shrink-0" />
                    <p className="text-xs font-semibold text-slate-800">{sm.workflow}</p>
                  </div>
                  {wf && (
                    <p className="text-[11px] text-slate-500 mb-3 line-clamp-2">{wf.description}</p>
                  )}
                  {wf?.trigger_config && (
                    <code className="text-[10px] font-mono bg-slate-50 border border-slate-200 rounded px-2 py-1 block mb-3 whitespace-pre-wrap">
                      {JSON.stringify(wf.trigger_config, null, 2)}
                    </code>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {wf && (
                      <>
                        <button
                          onClick={() => handleRun(wf)}
                          className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-lg hover:bg-sky-100 transition-colors"
                        >
                          <Play size={10} /> Run Now
                        </button>
                        <button
                          onClick={() => handleToggle(wf)}
                          className={`flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border transition-colors ${wf.is_active ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100' : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'}`}
                        >
                          {wf.is_active ? 'Pause' : 'Activate'}
                        </button>
                        {wf.n8n_workflow_id && (
                          <span className="text-[10px] text-slate-400 font-mono">n8n: {wf.n8n_workflow_id}</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                {wf && (
                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-slate-400">Runs</p>
                    <p className="text-lg font-black text-slate-700">{wf.run_count}</p>
                    {wf.last_run_at && (
                      <p className="text-[10px] text-slate-400 mt-0.5">{new Date(wf.last_run_at).toLocaleDateString()}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={() => navigate('/workflow')}
        className="w-full flex items-center justify-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
      >
        <GitBranch size={14} /> Open Workflow Center — manage all workflows
        <ChevronRight size={12} />
      </button>
    </div>
  );
}

// ── Slicer → Widget Map tab ───────────────────────────────────────────────────

const SLICER_MAP = [
  {
    slicer: 'Peer_Groups tab — AVERAGEIF by mode/size filter',
    widget: 'Peer Group Comparison widget',
    location: 'TBHI Scorecard Dashboard',
    path: '/scorecards',
    table: 'normalization_peer_stats',
    fields: 'P25, P50, P75 by peer_group_id + kpi_name',
    color: 'bg-teal-50 border-teal-200 text-teal-800',
  },
  {
    slicer: 'TBHI_Scorecard — MODE/DATE pivot slicer',
    widget: 'CategoryScoreCards, TrendDirection, OverallScoreWidget',
    location: 'TBHI Scorecard Dashboard',
    path: '/scorecards',
    table: 'tbhi_scorecards',
    fields: '12 category fields, trend_score, tbhi_score, period_end',
    color: 'bg-sky-50 border-sky-200 text-sky-800',
  },
  {
    slicer: 'TBHI_Scorecard — Risk band conditional format',
    widget: 'RiskFlagWidget',
    location: 'TBHI Scorecard Dashboard',
    path: '/scorecards',
    table: 'tbhi_scorecards',
    fields: 'risk_flag (excellent/healthy/stable/at_risk/high/critical)',
    color: 'bg-red-50 border-red-200 text-red-800',
  },
  {
    slicer: 'Normalization — PERCENTRANK column',
    widget: 'PeerGroupComparison (percentile bar + delta)',
    location: 'TBHI Scorecard Dashboard',
    path: '/scorecards',
    table: 'normalized_indicator_values',
    fields: 'percentile_rank, peer_percentile',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
  {
    slicer: 'Source_Audit — manual freshness filter',
    widget: 'Real-Time Feed Health, Stale Sources, FailedSyncs tabs',
    location: 'Feed Health Monitor',
    path: '/benchmarks/feed-health',
    table: 'data_source_catalog + feed_sync_log',
    fields: 'refresh_status, last_successful_sync, consecutive_failures',
    color: 'bg-orange-50 border-orange-200 text-orange-800',
  },
  {
    slicer: 'Anomaly_Log — status filter + severity color',
    widget: 'AnomalyLogTab with severity filter + review buttons',
    location: 'Alert & Anomaly Engine',
    path: '/engines/alerts',
    table: 'anomaly_logs',
    fields: 'severity, review_status, dashboard_flagged, notified',
    color: 'bg-rose-50 border-rose-200 text-rose-800',
  },
  {
    slicer: 'KPI_Dictionary — category/mode filter',
    widget: 'Indicator Dictionary search + filter engine',
    location: 'Indicator Dictionary Page',
    path: '/benchmarks/indicators',
    table: 'indicator_dictionary',
    fields: 'scoring_domain, applicable_modes, benchmark_grain',
    color: 'bg-violet-50 border-violet-200 text-violet-800',
  },
];

function SlicerWidgetMapTab() {
  const navigate = useNavigate();
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-xs font-semibold text-blue-800 mb-1">Spreadsheet Slicers → NocoBase Filters + Dashboard Widgets</p>
        <p className="text-xs text-blue-700">
          Every spreadsheet slicer, pivot table, and conditional format has been replaced by a database-driven filter,
          widget, or engine tab. Peer group filters are applied server-side via RLS and query_config.
        </p>
      </div>
      <div className="space-y-3">
        {SLICER_MAP.map(item => (
          <div key={item.slicer} className={`rounded-2xl border p-4 ${item.color}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono line-through opacity-60">{item.slicer}</span>
                </div>
                <p className="text-xs font-semibold mb-1">{item.widget}</p>
                <p className="text-[11px] opacity-80 mb-1">Location: {item.location}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="text-[10px] font-mono bg-white/60 border border-current/20 px-1.5 py-0.5 rounded opacity-80">{item.table}</span>
                </div>
                <p className="text-[10px] mt-1 opacity-70">Fields: {item.fields}</p>
              </div>
              <button
                onClick={() => navigate(item.path)}
                className="shrink-0 text-[10px] font-semibold flex items-center gap-1 opacity-80 hover:opacity-100"
              >
                Open <ChevronRight size={10} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Architecture tab ──────────────────────────────────────────────────────────

const ARCH_PIPELINE = [
  {
    step: '1', title: 'Data Ingestion', color: 'bg-blue-600', desc: 'Raw data lands in raw_data_ingestion via API Integration Engine or manual upload. Replaces Raw_Data tab manual entry.',
    tables: ['raw_data_ingestion'], trigger: 'Auto-Normalization Trigger (webhook)',
  },
  {
    step: '2', title: 'KPI Validation', color: 'bg-violet-600', desc: 'KPI Dictionary Sync workflow validates kpi_name values against indicator_dictionary. Unknown KPIs flagged for review.',
    tables: ['indicator_dictionary'], trigger: 'KPI Dictionary Sync (webhook)',
  },
  {
    step: '3', title: 'Normalization', color: 'bg-emerald-600', desc: 'Normalization Engine computes z-scores, percentile ranks, winsorized means, and exposure rates. Results stored in normalized_indicator_values.',
    tables: ['normalized_indicator_values', 'normalization_peer_stats', 'normalization_runs'], trigger: 'Auto-Normalization Trigger → normalization-engine',
  },
  {
    step: '4', title: 'Peer Grouping', color: 'bg-teal-600', desc: 'Peer Group Rebalance runs monthly, applies peer_group_rules, recomputes P25/P50/P75 for all active groups.',
    tables: ['peer_groups', 'peer_group_rules', 'normalization_peer_stats'], trigger: 'Peer Group Rebalance (schedule monthly)',
  },
  {
    step: '5', title: 'Scorecard Build', color: 'bg-sky-600', desc: 'scorecard-engine edge function computes composite TBHI score, trend delta, peer percentile. Stores draft in tbhi_scorecards.',
    tables: ['tbhi_scorecards', 'formula_library', 'formula_weights'], trigger: 'Scorecard Rebuild Trigger → scorecard-engine',
  },
  {
    step: '6', title: 'Anomaly Detection', color: 'bg-red-600', desc: 'Anomaly Detection Run evaluates all scores against alert_thresholds. Logs triggered rules to anomaly_logs, routes critical items.',
    tables: ['anomaly_logs', 'alert_thresholds'], trigger: 'Anomaly Detection Run (schedule 06:00)',
  },
  {
    step: '7', title: 'Source Monitoring', color: 'bg-orange-600', desc: 'Source Health Check polls all active feeds every 4 hours. Updates refresh_status, consecutive_failures, logs to feed_sync_log.',
    tables: ['data_source_catalog', 'feed_sync_log', 'source_audit_catalog'], trigger: 'Source Health Check (schedule */4h)',
  },
  {
    step: '8', title: 'Dashboard & Reports', color: 'bg-slate-700', desc: 'Scored data surfaces through ScorecardDashboard, Alert Engine, Feed Health Monitor, and Report Engine. Replaces spreadsheet pivot slicers.',
    tables: ['tbhi_scorecards', 'anomaly_logs', 'report_sections'], trigger: 'Dashboard widgets + NocoBase filters',
  },
];

function ArchitectureTab() {
  const navigate = useNavigate();
  return (
    <div className="space-y-4">
      <div className="bg-slate-900 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center"><Layers size={16} /></div>
          <div>
            <p className="font-bold text-sm">End-to-End TBHI Data Pipeline</p>
            <p className="text-xs text-slate-400">Apps Script → n8n + Supabase Workflow Engine</p>
          </div>
        </div>
        <div className="space-y-3">
          {ARCH_PIPELINE.map((step, i) => (
            <div key={step.step} className="flex items-start gap-3">
              <div className={`w-7 h-7 ${step.color} rounded-lg flex items-center justify-center text-white text-xs font-black shrink-0`}>
                {step.step}
              </div>
              <div className="flex-1 bg-white/5 rounded-xl p-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-xs font-bold text-white">{step.title}</p>
                  <span className="text-[10px] font-mono text-slate-400">{step.trigger}</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">{step.desc}</p>
                <div className="flex flex-wrap gap-1">
                  {step.tables.map(t => (
                    <span key={t} className="text-[10px] font-mono bg-white/10 text-slate-300 px-1.5 py-0.5 rounded">{t}</span>
                  ))}
                </div>
              </div>
              {i < ARCH_PIPELINE.length - 1 && (
                <div className="absolute ml-3.5 mt-7 h-3 w-0 border-l-2 border-slate-700" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { title: 'Apps Script Replaced', items: ['onEdit triggers → webhook workflows', 'TimeBased triggers → schedule workflows', 'PERCENTRANK → percentile formula', 'TRIMMEAN → winsorized-mean formula', 'Conditional formats → dashboard widgets', 'Pivot slicers → NocoBase filters'], icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
          { title: 'Production Equivalents', items: ['6 workflow_definitions in Supabase', 'n8n orchestration with webhook_url', '12 formula_library entries', 'formula_evaluator_cache for results', 'Dashboard widgets + engine pages', 'RLS + query_config server-side filters'], icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' },
        ].map(col => (
          <div key={col.title} className={`${col.bg} border ${col.border} rounded-2xl p-5`}>
            <div className="flex items-center gap-2 mb-3">
              <col.icon size={15} className={col.color} />
              <p className="text-xs font-bold text-slate-800">{col.title}</p>
            </div>
            <ul className="space-y-1.5">
              {col.items.map(item => (
                <li key={item} className="text-[11px] text-slate-600 flex items-start gap-1.5">
                  <span className="shrink-0 mt-0.5">•</span> {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Scoring Engine', path: '/engines/scoring', icon: Calculator },
          { label: 'Normalization', path: '/engines/normalization', icon: FlaskConical },
          { label: 'Alert & Anomaly', path: '/engines/alerts', icon: AlertTriangle },
          { label: 'Feed Health', path: '/benchmarks/feed-health', icon: Activity },
        ].map(link => (
          <button
            key={link.path}
            onClick={() => navigate(link.path)}
            className="flex items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors group"
          >
            <link.icon size={15} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
            <span className="text-xs font-medium text-slate-600 group-hover:text-blue-700">{link.label}</span>
            <ChevronRight size={11} className="ml-auto text-slate-300 group-hover:text-blue-400" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function TBHIWorkbookEnginePage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>('map');
  const [workflows, setWorkflows] = useState<WorkflowRow[]>([]);
  const [wfLoading, setWfLoading] = useState(true);

  const loadWorkflows = useCallback(async () => {
    setWfLoading(true);
    const { data } = await supabase
      .from('workflow_definitions')
      .select('*')
      .order('name');
    setWorkflows((data ?? []) as WorkflowRow[]);
    setWfLoading(false);
  }, []);

  useEffect(() => { loadWorkflows(); }, [loadWorkflows]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <button onClick={() => navigate('/engines')} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
              <ChevronRight size={16} className="rotate-180" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
                <span>Engines</span><ChevronRight size={10} /><span className="text-slate-600 font-medium">TBHI Workbook Engine</span>
              </div>
              <h1 className="text-lg font-black text-slate-900">TBHI Workbook Engine</h1>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              <CheckCircle2 size={13} className="text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">7 Tabs Migrated</span>
            </div>
          </div>

          {/* Tab bar */}
          <div className="flex gap-1 mt-3 overflow-x-auto pb-0.5">
            {TABS.map(t => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <Icon size={12} />{t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {tab === 'map'      && <PlatformMapTab workflows={workflows} />}
        {tab === 'raw'      && <RawDataTab />}
        {tab === 'formula'  && <FormulaEvaluatorTab />}
        {tab === 'workflow' && !wfLoading && <WorkflowTriggersTab workflows={workflows} reload={loadWorkflows} />}
        {tab === 'slicers'  && <SlicerWidgetMapTab />}
        {tab === 'arch'     && <ArchitectureTab />}
      </div>
    </div>
  );
}
