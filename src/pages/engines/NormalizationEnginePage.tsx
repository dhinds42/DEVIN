import { useState, useMemo } from 'react';
import {
  Activity, Play, Upload, RefreshCw, CheckCircle2, AlertTriangle,
  XCircle, Clock, BarChart3, Database, Zap, ChevronDown, ChevronRight,
  Search, Info, TrendingUp, TrendingDown, Minus, FlaskConical,
  ArrowRight, Layers, Shield, FileSpreadsheet, Plus, X,
  Users, GitBranch, Sigma, BarChart2, Target, Gauge,
} from 'lucide-react';
import {
  useNormalizationRuns, useRawDataIngestion, useNormalizedValues,
  useCategoryScores, usePeerRankings, useVarianceScores,
  NORMALIZATION_METHODS,
} from '../../hooks/useNormalizationEngine';
import type { RawDataRecord, NormalizedValue, NormalizationRun, CategoryScore, PeerRanking, VarianceScore } from '../../hooks/useNormalizationEngine';
import { supabase } from '../../lib/supabase';

// ── Constants ─────────────────────────────────────────────────────────────────

const DOMAIN_COLORS: Record<string, string> = {
  financial_health:     'text-emerald-400',
  operations:           'text-blue-400',
  fleet_asset_management: 'text-amber-400',
  safety:               'text-red-400',
  compliance:           'text-violet-400',
  workforce:            'text-cyan-400',
  technology:           'text-indigo-400',
  customer_performance: 'text-pink-400',
  growth_readiness:     'text-orange-400',
};

const STATUS_CONFIG = {
  pending:    { icon: Clock,        color: 'text-amber-400',   bg: 'bg-amber-400/10',   label: 'Pending' },
  processing: { icon: RefreshCw,    color: 'text-blue-400',    bg: 'bg-blue-400/10',    label: 'Processing' },
  normalized: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-400/10', label: 'Normalized' },
  failed:     { icon: XCircle,      color: 'text-red-400',     bg: 'bg-red-400/10',     label: 'Failed' },
  rejected:   { icon: XCircle,      color: 'text-slate-400',   bg: 'bg-slate-400/10',   label: 'Rejected' },
  running:    { icon: RefreshCw,    color: 'text-blue-400',    bg: 'bg-blue-400/10',    label: 'Running' },
  completed:  { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-400/10', label: 'Completed' },
};

// ── Shared Components ─────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
      <Icon size={10} className={status === 'processing' || status === 'running' ? 'animate-spin' : ''} />
      {cfg.label}
    </span>
  );
}

function ScoreBar({ score, size = 'md' }: { score: number | null; size?: 'sm' | 'md' }) {
  if (score == null) return <span className="text-slate-500 text-xs">—</span>;
  const color = score >= 75 ? 'bg-emerald-500' : score >= 60 ? 'bg-blue-500' : score >= 45 ? 'bg-amber-500' : 'bg-red-500';
  const h = size === 'sm' ? 'h-1' : 'h-1.5';
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className={`flex-1 ${h} rounded-full bg-slate-700/60 min-w-[50px]`}>
        <div className={`${h} rounded-full ${color} transition-all`} style={{ width: `${Math.min(100, score)}%` }} />
      </div>
      <span className="text-xs font-mono text-slate-300 w-8 text-right">{score.toFixed(0)}</span>
    </div>
  );
}

function MethodBadge({ method }: { method: string }) {
  const m = NORMALIZATION_METHODS[method];
  if (!m) return <span className="text-[10px] text-slate-500">{method}</span>;
  return <span className={`text-[10px] font-medium ${m.color}`}>{m.label}</span>;
}

function DirectionalityIcon({ d }: { d: string }) {
  if (d === 'higher_is_better') return <TrendingUp size={12} className="text-emerald-400" />;
  if (d === 'lower_is_better') return <TrendingDown size={12} className="text-red-400" />;
  return <Minus size={12} className="text-slate-400" />;
}

function VarianceDirectionBadge({ direction }: { direction: string | null }) {
  if (!direction) return <span className="text-slate-500 text-xs">—</span>;
  const cfg = {
    above:     { label: 'Above',     color: 'text-emerald-400 bg-emerald-400/10' },
    below:     { label: 'Below',     color: 'text-red-400 bg-red-400/10' },
    on_target: { label: 'On Target', color: 'text-blue-400 bg-blue-400/10' },
  }[direction] ?? { label: direction, color: 'text-slate-400 bg-slate-700' };
  return <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.color}`}>{cfg.label}</span>;
}

// ── Run Card ──────────────────────────────────────────────────────────────────

function RunCard({ run, isSelected, onClick }: { run: NormalizationRun; isSelected: boolean; onClick: () => void }) {
  const [open, setOpen] = useState(false);
  const duration = run.started_at && run.completed_at
    ? Math.round((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / 1000)
    : null;

  return (
    <div className={`rounded-xl border transition-colors ${isSelected ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-700 bg-slate-800/50'}`}>
      <div className="flex items-center gap-3 p-3">
        <button onClick={onClick} className="flex-1 flex items-center gap-3 text-left">
          <StatusBadge status={run.status} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono text-slate-400">{run.run_id.slice(0, 8)}…</span>
              <span className="text-[10px] text-slate-500">{new Date(run.created_at).toLocaleString()}</span>
              {duration != null && <span className="text-[10px] text-slate-500">{duration}s</span>}
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400 flex-shrink-0">
            <span className="text-emerald-400 font-semibold">{run.records_normalized}</span>
            <span>/ {run.records_ingested}</span>
            {run.records_flagged > 0 && <span className="text-amber-400">⚑ {run.records_flagged}</span>}
          </div>
        </button>
        <button onClick={() => setOpen(o => !o)} className="text-slate-500 hover:text-slate-300 transition-colors ml-1">
          {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>
      </div>
      {open && (
        <div className="px-4 pb-3 pt-1 border-t border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div><p className="text-slate-500">Ingested</p><p className="font-semibold text-white">{run.records_ingested}</p></div>
          <div><p className="text-slate-500">Normalized</p><p className="font-semibold text-emerald-400">{run.records_normalized}</p></div>
          <div><p className="text-slate-500">Failed</p><p className="font-semibold text-red-400">{run.records_failed}</p></div>
          <div><p className="text-slate-500">Outliers</p><p className="font-semibold text-amber-400">{run.records_flagged}</p></div>
          {run.methods_used?.length > 0 && (
            <div className="col-span-2 sm:col-span-4">
              <p className="text-slate-500 mb-1">Methods Applied</p>
              <div className="flex flex-wrap gap-1">
                {run.methods_used.map(m => (
                  <span key={m} className={`text-[10px] px-1.5 py-0.5 rounded bg-slate-700 ${NORMALIZATION_METHODS[m]?.color ?? 'text-slate-400'}`}>
                    {NORMALIZATION_METHODS[m]?.label ?? m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Pipeline Diagram ──────────────────────────────────────────────────────────

function PipelineDiagram() {
  const steps = [
    { label: '1. Ingest',       icon: Database,      color: 'text-slate-400',   desc: 'Raw KPI → raw_data_ingestion' },
    { label: '2. Exposure',     icon: Activity,      color: 'text-amber-400',   desc: 'Numerator ÷ Denominator or ÷ Exposure' },
    { label: '3. Winsorize',    icon: Shield,        color: 'text-violet-400',  desc: 'Clamp outliers to P5–P95 fences' },
    { label: '4. Z-Score',      icon: Sigma,         color: 'text-emerald-400', desc: '(Value − Peer Mean) ÷ Peer Std' },
    { label: '5. Percentile',   icon: BarChart3,     color: 'text-cyan-400',    desc: 'Percent of peers outperformed' },
    { label: '6. Peer Rank',    icon: Users,         color: 'text-blue-400',    desc: 'Rank within peer group' },
    { label: '7. Rolling Avg',  icon: TrendingUp,    color: 'text-orange-400',  desc: '3m / 6m / 12m smoothed averages' },
    { label: '8. Category',     icon: Layers,        color: 'text-pink-400',    desc: 'Weighted rollup by domain' },
    { label: '→ KPI Score',     icon: Zap,           color: 'text-white',       desc: 'final_kpi_score → Scoring Engine' },
  ];

  return (
    <div className="flex items-start gap-1 flex-wrap">
      {steps.map((step, i) => (
        <div key={step.label} className="flex items-center gap-1">
          <div className="flex flex-col items-center gap-1 w-20">
            <div className={`w-8 h-8 rounded-lg bg-slate-700/60 flex items-center justify-center ${step.color}`}>
              <step.icon size={15} />
            </div>
            <span className="text-[10px] font-semibold text-slate-300 text-center">{step.label}</span>
            <span className="text-[9px] text-slate-500 text-center leading-tight">{step.desc}</span>
          </div>
          {i < steps.length - 1 && <ArrowRight size={12} className="text-slate-600 mb-6 flex-shrink-0" />}
        </div>
      ))}
    </div>
  );
}

// ── Ingest Form ───────────────────────────────────────────────────────────────

function IngestForm({ onSuccess }: { onSuccess: () => void }) {
  const [rows, setRows] = useState([{
    kpi_name: '', raw_value: '', numerator: '', denominator: '',
    exposure_value: '', directionality: 'higher_is_better', missing_flag: false,
    period_end: '', entity_name: '', transportation_mode: 'trucking', weight: '1',
  }]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const addRow = () => setRows(r => [...r, {
    kpi_name: '', raw_value: '', numerator: '', denominator: '',
    exposure_value: '', directionality: 'higher_is_better', missing_flag: false,
    period_end: '', entity_name: '', transportation_mode: 'trucking', weight: '1',
  }]);

  const setField = (i: number, k: string, v: unknown) =>
    setRows(r => r.map((row, idx) => idx === i ? { ...row, [k]: v } : row));

  const handleSubmit = async () => {
    const records = rows.filter(r => r.kpi_name).map(r => ({
      kpi_name: r.kpi_name,
      raw_value: r.raw_value !== '' ? parseFloat(r.raw_value) : null,
      numerator: r.numerator !== '' ? parseFloat(r.numerator) : null,
      denominator: r.denominator !== '' ? parseFloat(r.denominator) : null,
      exposure_value: r.exposure_value !== '' ? parseFloat(r.exposure_value) : null,
      directionality: r.directionality,
      missing_flag: r.missing_flag,
      period_end: r.period_end || null,
      entity_name: r.entity_name || null,
      transportation_mode: r.transportation_mode,
      weight: parseFloat(r.weight) || 1,
      status: 'pending',
    }));
    if (!records.length) return;
    setSaving(true);
    const { error } = await supabase.from('raw_data_ingestion').insert(records);
    setSaving(false);
    if (error) { setResult(`Error: ${error.message}`); return; }
    setResult(`${records.length} record${records.length > 1 ? 's' : ''} ingested successfully.`);
    onSuccess();
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-400">Enter raw KPI values. Fill numerator + denominator OR raw_value + exposure_value for rate-based KPIs.</p>
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="bg-slate-800/60 border border-slate-700 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Record {i + 1}</span>
              {rows.length > 1 && (
                <button onClick={() => setRows(r => r.filter((_, idx) => idx !== i))} className="text-slate-600 hover:text-red-400 transition-colors">
                  <X size={13} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {[
                { key: 'kpi_name', label: 'KPI Name *', placeholder: 'e.g. Accident Rate' },
                { key: 'entity_name', label: 'Entity Name', placeholder: 'Company name' },
                { key: 'period_end', label: 'Period End', placeholder: 'YYYY-MM-DD' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-[10px] text-slate-500 mb-1">{f.label}</label>
                  <input value={(row as Record<string, string>)[f.key]} onChange={e => setField(i, f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
                </div>
              ))}
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Directionality</label>
                <select value={row.directionality} onChange={e => setField(i, 'directionality', e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500">
                  <option value="higher_is_better">Higher is better</option>
                  <option value="lower_is_better">Lower is better</option>
                  <option value="target_value">Target value</option>
                  <option value="neutral">Neutral</option>
                </select>
              </div>
              {[
                { key: 'raw_value', label: 'Raw Value', placeholder: '0.00' },
                { key: 'numerator', label: 'Numerator', placeholder: '0.00' },
                { key: 'denominator', label: 'Denominator', placeholder: '0.00' },
                { key: 'exposure_value', label: 'Exposure', placeholder: 'miles / vehicles…' },
                { key: 'weight', label: 'Weight', placeholder: '1.0' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-[10px] text-slate-500 mb-1">{f.label}</label>
                  <input type="number" value={(row as Record<string, string>)[f.key]}
                    onChange={e => setField(i, f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
                </div>
              ))}
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={row.missing_flag} onChange={e => setField(i, 'missing_flag', e.target.checked)}
                    className="rounded border-slate-500 bg-slate-700 text-red-500" />
                  <span className="text-[10px] text-slate-400">Missing flag</span>
                </label>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button onClick={addRow} className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors">
          <Plus size={13} /> Add Row
        </button>
        <button onClick={handleSubmit} disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs rounded-lg transition-colors ml-auto">
          {saving ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} />}
          {saving ? 'Ingesting…' : 'Ingest Records'}
        </button>
      </div>
      {result && (
        <div className={`p-3 rounded-lg text-xs ${result.startsWith('Error') ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
          {result}
        </div>
      )}
    </div>
  );
}

// ── Tab: Methods Overview ─────────────────────────────────────────────────────

function MethodsTab() {
  const METHOD_STEPS = [
    {
      key: 'percentile',
      icon: BarChart3,
      title: 'Percentile Ranking',
      color: 'text-cyan-400',
      border: 'border-cyan-500/20',
      bg: 'bg-cyan-500/5',
      output: 'percentile_rank (0–100)',
      formula: 'PERCENT_RANK() OVER (PARTITION BY kpi, peer_group ORDER BY raw_value)',
      detail: 'For lower-is-better KPIs the sort order is inverted. Result: 100 = top performer, 0 = bottom. Stored in percentile_rank column.',
    },
    {
      key: 'peer_group_ranking',
      icon: Users,
      title: 'Peer Group Ranking',
      color: 'text-blue-400',
      border: 'border-blue-500/20',
      bg: 'bg-blue-500/5',
      output: 'peer_rank (1 = best), peer_count, above_peer_mean',
      formula: 'RANK() OVER (PARTITION BY kpi, peer_group ORDER BY directionality-adjusted value)',
      detail: 'Generates normalization_peer_rankings rows per run. Includes peer mean and median for context. Used in peer benchmarking views.',
    },
    {
      key: 'z_score',
      icon: Sigma,
      title: 'Z-Score',
      color: 'text-emerald-400',
      border: 'border-emerald-500/20',
      bg: 'bg-emerald-500/5',
      output: 'z_score, score_0_100 = 50 + (z × 12.5)',
      formula: '(raw_value − peer_mean) ÷ peer_std_dev',
      detail: 'Centers scores at 50. ±2σ ≈ ±25 pts, so score range is 0–100 for most values. Outliers (|z| > 3) are flagged.',
    },
    {
      key: 'winsorized_z',
      icon: Shield,
      title: 'Winsorization',
      color: 'text-violet-400',
      border: 'border-violet-500/20',
      bg: 'bg-violet-500/5',
      output: 'winsor_low (P5), winsor_high (P95), winsorized_rate',
      formula: 'CLAMP(raw_value, P5, P95) → replaces extreme outliers before z-score',
      detail: 'Prevents single outliers from distorting peer mean and std. Applied before z-score computation for cleaner distributions.',
    },
    {
      key: 'exposure_rate',
      icon: GitBranch,
      title: 'Exposure-Based Rates',
      color: 'text-amber-400',
      border: 'border-amber-500/20',
      bg: 'bg-amber-500/5',
      output: 'exposure_rate = numerator ÷ denominator (or ÷ exposure_value)',
      formula: 'IF denominator > 0: numerator / denominator  ELSE: raw_value / exposure_value',
      detail: 'Converts count-based KPIs into per-unit rates (e.g. accidents per million miles). Rate replaces raw_value for downstream methods.',
    },
    {
      key: 'rolling_avg',
      icon: TrendingUp,
      title: 'Rolling Averages',
      color: 'text-orange-400',
      border: 'border-orange-500/20',
      bg: 'bg-orange-500/5',
      output: 'rolling_3m, rolling_6m, rolling_12m',
      formula: 'AVG(final_kpi_score) WHERE period_end IN last N months',
      detail: 'Smooths volatile scores across time windows. Requires historical data in normalized_indicator_values for the same entity + kpi.',
    },
  ];

  return (
    <div className="space-y-4">
      <PipelineDiagram />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {METHOD_STEPS.map(m => (
          <div key={m.key} className={`border ${m.border} ${m.bg} rounded-xl p-4 space-y-3`}>
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-lg bg-slate-700/60 flex items-center justify-center ${m.color}`}>
                <m.icon size={14} />
              </div>
              <p className={`text-xs font-semibold ${m.color}`}>{m.title}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-0.5">Output</p>
              <p className="text-[11px] text-slate-300 font-mono">{m.output}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-0.5">Formula</p>
              <p className="text-[11px] text-slate-400 font-mono leading-snug">{m.formula}</p>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{m.detail}</p>
          </div>
        ))}
      </div>
      <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <Info size={15} className="text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-blue-300">Output Connections</p>
            <p>Normalized KPI Scores feed the <strong>Scoring Engine</strong> as domain rollup values. Peer Group Rankings feed <strong>Benchmark Comparison</strong> views. Category Scores feed the <strong>Dashboard Engine</strong> as top-level domain cards. Benchmark Variance Scores appear in <strong>Report Engine</strong> gap analysis sections.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tab: KPI Scores ───────────────────────────────────────────────────────────

function KpiScoresTab({ runId }: { runId: string | null }) {
  const { values, loading } = useNormalizedValues({ runId: runId ?? undefined, limit: 500 });
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');

  const domains = useMemo(() => ['all', ...Array.from(new Set(values.map(v => v.domain).filter(Boolean))) as string[]], [values]);
  const methods = useMemo(() => ['all', ...Array.from(new Set(values.map(v => v.normalization_method)))], [values]);

  const filtered = useMemo(() => {
    let r = values;
    if (domainFilter !== 'all') r = r.filter(v => v.domain === domainFilter);
    if (methodFilter !== 'all') r = r.filter(v => v.normalization_method === methodFilter);
    if (search) r = r.filter(v => (v.domain ?? '').toLowerCase().includes(search.toLowerCase()));
    return r;
  }, [values, domainFilter, methodFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter by domain…"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
        </div>
        <select value={domainFilter} onChange={e => setDomainFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500">
          {domains.map(d => <option key={d} value={d}>{d === 'all' ? 'All Domains' : d.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500">
          {methods.map(m => <option key={m} value={m}>{m === 'all' ? 'All Methods' : NORMALIZATION_METHODS[m]?.label ?? m}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse bg-slate-800/40 rounded-xl" />
      ) : (
        <div className="rounded-xl border border-slate-700 overflow-hidden overflow-x-auto">
          <table className="w-full text-left min-w-[760px]">
            <thead>
              <tr className="bg-slate-800/70">
                {['Domain', 'Raw Value', 'Exposure Rate', 'Z-Score', 'Percentile', 'Final Score', 'Method', 'Flags'].map(h => (
                  <th key={h} className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">{runId ? 'No scores for this run.' : 'Select a run or ingest data.'}</td></tr>
              ) : filtered.map(v => (
                <tr key={v.normalized_value_id} className="border-t border-slate-700/40 hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-2">
                    <span className={`text-[10px] font-medium ${DOMAIN_COLORS[v.domain ?? ''] ?? 'text-slate-400'}`}>
                      {(v.domain ?? '—').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{v.raw_value?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{v.exposure_rate?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{v.z_score?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{v.percentile_rank?.toFixed(1) ?? '—'}</td>
                  <td className="px-3 py-2 w-40"><ScoreBar score={v.final_kpi_score} size="sm" /></td>
                  <td className="px-3 py-2"><MethodBadge method={v.normalization_method} /></td>
                  <td className="px-3 py-2">
                    {v.z_flag && <span className="text-[10px] text-amber-400 mr-1">⚑ outlier</span>}
                    {v.low_sample_flag && <span className="text-[10px] text-slate-500">low-n</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Tab: Peer Rankings ────────────────────────────────────────────────────────

function PeerRankingsTab({ runId }: { runId: string | null }) {
  const { rankings, loading } = usePeerRankings(runId);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search) return rankings;
    const s = search.toLowerCase();
    return rankings.filter(r =>
      r.kpi_name.toLowerCase().includes(s) ||
      (r.entity_name ?? '').toLowerCase().includes(s) ||
      (r.domain ?? '').toLowerCase().includes(s)
    );
  }, [rankings, search]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search KPI, entity, or domain…"
          className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" />
      </div>

      {loading ? (
        <div className="h-32 animate-pulse bg-slate-800/40 rounded-xl" />
      ) : (
        <div className="rounded-xl border border-slate-700 overflow-hidden overflow-x-auto">
          <table className="w-full text-left min-w-[700px]">
            <thead>
              <tr className="bg-slate-800/70">
                {['KPI Name', 'Entity', 'Domain', 'Rank', 'Peer Count', 'Percentile', 'Raw Value', 'Peer Mean', 'vs Mean'].map(h => (
                  <th key={h} className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-xs text-slate-500">{runId ? 'No peer rankings for this run.' : 'Select a run to view peer rankings.'}</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="border-t border-slate-700/40 hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-2 text-xs text-slate-200 max-w-[160px] truncate">{r.kpi_name}</td>
                  <td className="px-3 py-2 text-xs text-slate-400 max-w-[120px] truncate">{r.entity_name ?? '—'}</td>
                  <td className="px-3 py-2">
                    <span className={`text-[10px] font-medium ${DOMAIN_COLORS[r.domain ?? ''] ?? 'text-slate-400'}`}>
                      {(r.domain ?? '—').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`text-xs font-bold ${r.peer_rank === 1 ? 'text-emerald-400' : r.peer_rank != null && r.peer_rank <= 3 ? 'text-blue-400' : 'text-slate-300'}`}>
                      {r.peer_rank != null ? `#${r.peer_rank}` : '—'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-400">{r.peer_count ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{r.percentile_rank?.toFixed(1) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{r.raw_value?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-400">{r.peer_mean?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2">
                    {r.above_peer_mean != null ? (
                      <span className={`text-[10px] font-medium ${r.above_peer_mean ? 'text-emerald-400' : 'text-red-400'}`}>
                        {r.above_peer_mean ? '↑ Above' : '↓ Below'}
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Tab: Category Scores ──────────────────────────────────────────────────────

function CategoryScoresTab({ runId }: { runId: string | null }) {
  const { scores, loading } = useCategoryScores(runId);

  const grouped = useMemo(() => {
    const byEntity: Record<string, CategoryScore[]> = {};
    for (const s of scores) {
      const key = s.entity_name ?? s.entity_id ?? 'Unknown Entity';
      byEntity[key] = byEntity[key] ?? [];
      byEntity[key].push(s);
    }
    return Object.entries(byEntity);
  }, [scores]);

  if (loading) return <div className="h-32 animate-pulse bg-slate-800/40 rounded-xl" />;

  if (scores.length === 0) return (
    <div className="text-center py-12 text-xs text-slate-500">
      {runId ? 'No category scores for this run.' : 'Select a run to view category scores.'}
    </div>
  );

  if (grouped.length > 1) {
    return (
      <div className="space-y-6">
        {grouped.map(([entity, cats]) => (
          <div key={entity}>
            <p className="text-xs font-semibold text-slate-300 mb-2">{entity}</p>
            <CategoryGrid scores={cats} />
          </div>
        ))}
      </div>
    );
  }

  return <CategoryGrid scores={scores} />;
}

function CategoryGrid({ scores }: { scores: CategoryScore[] }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      {scores.map(s => (
        <div key={s.id} className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <p className={`text-[10px] font-semibold uppercase tracking-wide mb-2 truncate ${DOMAIN_COLORS[s.category] ?? 'text-slate-300'}`}>
            {s.category.replace(/_/g, ' ')}
          </p>
          <ScoreBar score={s.weighted_score} />
          <div className="grid grid-cols-2 gap-x-3 mt-3 text-[10px] text-slate-400">
            <div>
              <span className="text-slate-500">KPIs</span>
              <p className="font-semibold text-slate-300">{s.kpi_count}</p>
            </div>
            <div>
              <span className="text-slate-500">Avg Pctile</span>
              <p className="font-semibold text-slate-300">{s.avg_percentile?.toFixed(1) ?? '—'}</p>
            </div>
            {s.flagged_kpi_count > 0 && (
              <div className="col-span-2 mt-1">
                <span className="text-amber-400">⚑ {s.flagged_kpi_count} outlier{s.flagged_kpi_count > 1 ? 's' : ''}</span>
              </div>
            )}
            {s.missing_kpi_count > 0 && (
              <div className="col-span-2">
                <span className="text-red-400">⚠ {s.missing_kpi_count} missing</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Tab: Variance Scores ──────────────────────────────────────────────────────

function VarianceScoresTab({ runId }: { runId: string | null }) {
  const { variances, loading } = useVarianceScores(runId);
  const [search, setSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    let r = variances;
    if (dirFilter !== 'all') r = r.filter(v => v.direction === dirFilter);
    if (search) {
      const s = search.toLowerCase();
      r = r.filter(v => v.kpi_name.toLowerCase().includes(s) || (v.entity_name ?? '').toLowerCase().includes(s) || (v.domain ?? '').toLowerCase().includes(s));
    }
    return r;
  }, [variances, dirFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search KPI or entity…"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500" />
        </div>
        <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
          {(['all', 'above', 'below', 'on_target'] as const).map(d => (
            <button key={d} onClick={() => setDirFilter(d)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-medium transition-colors capitalize ${
                dirFilter === d ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}>{d.replace('_', ' ')}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse bg-slate-800/40 rounded-xl" />
      ) : (
        <div className="rounded-xl border border-slate-700 overflow-hidden overflow-x-auto">
          <table className="w-full text-left min-w-[760px]">
            <thead>
              <tr className="bg-slate-800/70">
                {['KPI Name', 'Domain', 'Actual', 'Benchmark', 'Δ Abs', 'Δ %', 'Variance Score', 'Direction'].map(h => (
                  <th key={h} className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">{runId ? 'No variance scores for this run.' : 'Select a run to view variance scores.'}</td></tr>
              ) : filtered.map(v => (
                <tr key={v.id} className="border-t border-slate-700/40 hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-2 text-xs text-slate-200 max-w-[160px] truncate">{v.kpi_name}</td>
                  <td className="px-3 py-2">
                    <span className={`text-[10px] font-medium ${DOMAIN_COLORS[v.domain ?? ''] ?? 'text-slate-400'}`}>
                      {(v.domain ?? '—').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-300">{v.actual_value?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono text-slate-400">{v.benchmark_value?.toFixed(3) ?? '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono">
                    {v.variance_abs != null ? (
                      <span className={v.variance_abs > 0 ? 'text-emerald-400' : v.variance_abs < 0 ? 'text-red-400' : 'text-slate-400'}>
                        {v.variance_abs > 0 ? '+' : ''}{v.variance_abs.toFixed(3)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-3 py-2 text-xs font-mono">
                    {v.variance_pct != null ? (
                      <span className={v.variance_pct > 0 ? 'text-emerald-400' : v.variance_pct < 0 ? 'text-red-400' : 'text-slate-400'}>
                        {v.variance_pct > 0 ? '+' : ''}{v.variance_pct.toFixed(1)}%
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-3 py-2 w-36"><ScoreBar score={v.variance_score} size="sm" /></td>
                  <td className="px-3 py-2"><VarianceDirectionBadge direction={v.direction} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Tab: Raw Data ─────────────────────────────────────────────────────────────

function RawDataTab() {
  const { records, loading, stats, refresh: refreshRaw } = useRawDataIngestion({ limit: 200 });
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filtered = useMemo(() => {
    let r = records;
    if (filterStatus !== 'all') r = r.filter(rec => rec.status === filterStatus);
    if (search) r = r.filter(rec => rec.kpi_name.toLowerCase().includes(search.toLowerCase()) || (rec.entity_name ?? '').toLowerCase().includes(search.toLowerCase()));
    return r;
  }, [records, filterStatus, search]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'text-slate-300' },
          { label: 'Pending', value: stats.pending, color: 'text-amber-400' },
          { label: 'Normalized', value: stats.normalized, color: 'text-emerald-400' },
          { label: 'Failed', value: stats.failed, color: 'text-red-400' },
        ].map(s => (
          <div key={s.label} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
            <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search KPI or entity…"
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
        </div>
        <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
          {(['all', 'pending', 'normalized', 'failed'] as const).map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-medium transition-colors capitalize ${
                filterStatus === s ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}>{s}</button>
          ))}
        </div>
        <button onClick={refreshRaw} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
          <RefreshCw size={13} />
        </button>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse bg-slate-800/40 rounded-xl" />
      ) : (
        <div className="rounded-xl border border-slate-700 overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-800/70">
                {['KPI Name', 'Value', 'Period', 'Entity', 'Mode', 'Status', 'Flags'].map(h => (
                  <th key={h} className="px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">No records found.</td></tr>
              ) : filtered.map((rec: RawDataRecord) => (
                <tr key={rec.raw_data_id} className="border-t border-slate-700/40 hover:bg-slate-800/30 transition-colors">
                  <td className="px-3 py-2 text-xs font-medium text-slate-200 max-w-[160px] truncate">{rec.kpi_name}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1">
                      <DirectionalityIcon d={rec.directionality} />
                      <span className="text-xs font-mono text-slate-300">{rec.raw_value != null ? rec.raw_value.toFixed(3) : '—'}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-[10px] text-slate-400">{rec.period_end ?? '—'}</td>
                  <td className="px-3 py-2 text-[10px] text-slate-400 truncate max-w-[120px]">{rec.entity_name ?? '—'}</td>
                  <td className="px-3 py-2 text-[10px] text-slate-400">{rec.transportation_mode}</td>
                  <td className="px-3 py-2"><StatusBadge status={rec.status} /></td>
                  <td className="px-3 py-2">{rec.missing_flag && <span className="text-[10px] text-red-400">⚑ missing</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

type Tab = 'methods' | 'ingest' | 'raw' | 'kpi_scores' | 'peer_rankings' | 'category_scores' | 'variance' | 'runs';

export default function NormalizationEnginePage() {
  const [tab, setTab] = useState<Tab>('methods');
  const [runOptions, setRunOptions] = useState({ entityId: '', peerGroupId: '', periodEnd: '' });
  const [runResult, setRunResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const { runs, loading: runsLoading, running, runNormalization, runStats, refresh: refreshRuns } = useNormalizationRuns(50);
  const { stats: rawStats, refresh: refreshRaw } = useRawDataIngestion({ limit: 1 });
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  const effectiveRunId = selectedRunId ?? runs[0]?.run_id ?? null;

  const refreshAll = () => { refreshRuns(); refreshRaw(); };

  const handleRun = async () => {
    setRunResult(null);
    const opts = {
      entityId:     runOptions.entityId     || undefined,
      peerGroupId:  runOptions.peerGroupId  || undefined,
      periodEnd:    runOptions.periodEnd    || undefined,
    };
    const res = await runNormalization(opts);
    if (res.success) {
      const runId = res.run_id;
      if (runId) setSelectedRunId(runId);
      setRunResult({ ok: true, msg: `Run ${runId?.slice(0, 8) ?? ''} completed successfully.` });
      refreshAll();
    } else {
      setRunResult({ ok: false, msg: `Error: ${res.error}` });
    }
  };

  const TABS: { key: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { key: 'methods',         label: 'Methods',         icon: FlaskConical },
    { key: 'ingest',          label: 'Ingest Data',     icon: Upload },
    { key: 'raw',             label: 'Raw Data',        icon: Database,   badge: rawStats.pending > 0 ? rawStats.pending : undefined },
    { key: 'kpi_scores',      label: 'KPI Scores',      icon: Gauge },
    { key: 'peer_rankings',   label: 'Peer Rankings',   icon: Users },
    { key: 'category_scores', label: 'Category Scores', icon: Layers },
    { key: 'variance',        label: 'Variance Scores', icon: Target },
    { key: 'runs',            label: 'Run History',     icon: Activity,   badge: runs.filter(r => r.status === 'failed').length || undefined },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/70 sticky top-0 z-20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
              <FlaskConical size={18} className="text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Normalization Engine</h1>
              <p className="text-xs text-slate-400">6 methods · Peer Rankings · Category Scores · Variance Analysis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={refreshAll} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
              <RefreshCw size={15} className={running ? 'animate-spin' : ''} />
            </button>
            <button onClick={handleRun} disabled={running}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-colors">
              {running ? <RefreshCw size={15} className="animate-spin" /> : <Play size={15} />}
              {running ? 'Running…' : 'Run Engine'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Pending Raw',    value: rawStats.pending,        color: 'text-amber-400',   icon: Clock },
            { label: 'Normalized',     value: rawStats.normalized,     color: 'text-emerald-400', icon: CheckCircle2 },
            { label: 'Total Runs',     value: runStats.total,          color: 'text-blue-400',    icon: Activity },
            { label: 'Total Flagged',  value: runStats.totalFlagged,   color: 'text-orange-400',  icon: AlertTriangle },
            { label: 'Failed Runs',    value: runStats.failed,         color: 'text-red-400',     icon: XCircle },
          ].map(s => (
            <div key={s.label} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3 flex items-center gap-3">
              <s.icon size={18} className={s.color} />
              <div>
                <p className="text-lg font-bold text-white">{s.value}</p>
                <p className="text-[10px] text-slate-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Run options + result */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-300 mb-3">Run Options <span className="font-normal text-slate-500">(leave blank to process all pending records)</span></p>
          <div className="flex flex-wrap gap-3 items-end">
            {[
              { key: 'entityId',    label: 'Entity ID',      placeholder: 'UUID or blank for all' },
              { key: 'peerGroupId', label: 'Peer Group ID',  placeholder: 'UUID or blank for all' },
              { key: 'periodEnd',   label: 'Period End',      placeholder: 'YYYY-MM-DD' },
            ].map(f => (
              <div key={f.key} className="flex-1 min-w-[180px]">
                <label className="block text-[10px] text-slate-400 mb-1">{f.label}</label>
                <input value={(runOptions as Record<string, string>)[f.key]}
                  onChange={e => setRunOptions(o => ({ ...o, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
              </div>
            ))}
          </div>
          {runResult && (
            <div className={`mt-3 p-2.5 rounded-lg text-xs ${runResult.ok ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
              {runResult.msg}
            </div>
          )}
        </div>

        {/* Run selector (for data tabs) */}
        {runs.length > 0 && (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-slate-400 shrink-0">Viewing run:</span>
            <div className="flex gap-2 flex-wrap">
              {runs.slice(0, 5).map(r => (
                <button key={r.run_id}
                  onClick={() => setSelectedRunId(r.run_id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
                    effectiveRunId === r.run_id
                      ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-white'
                  }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${r.status === 'completed' ? 'bg-emerald-400' : r.status === 'failed' ? 'bg-red-400' : 'bg-amber-400'}`} />
                  {r.run_id.slice(0, 8)}
                  <span className="text-slate-500">{new Date(r.created_at).toLocaleDateString()}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-0 border-b border-slate-700 overflow-x-auto">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`relative flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.key ? 'text-emerald-400 border-b-2 border-emerald-400 -mb-px' : 'text-slate-400 hover:text-slate-200'
              }`}>
              <t.icon size={12} />
              {t.label}
              {t.badge != null && t.badge > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-[9px] rounded-full font-bold">{t.badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'methods'         && <MethodsTab />}
        {tab === 'ingest'          && (
          <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <FileSpreadsheet size={15} className="text-blue-400" /> Manual Data Ingestion
            </h3>
            <IngestForm onSuccess={refreshRaw} />
          </div>
        )}
        {tab === 'raw'             && <RawDataTab />}
        {tab === 'kpi_scores'      && <KpiScoresTab runId={effectiveRunId} />}
        {tab === 'peer_rankings'   && <PeerRankingsTab runId={effectiveRunId} />}
        {tab === 'category_scores' && <CategoryScoresTab runId={effectiveRunId} />}
        {tab === 'variance'        && <VarianceScoresTab runId={effectiveRunId} />}
        {tab === 'runs'            && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Total Runs',        value: runStats.total,           color: 'text-blue-400' },
                { label: 'Completed',         value: runStats.completed,       color: 'text-emerald-400' },
                { label: 'Failed',            value: runStats.failed,          color: 'text-red-400' },
                { label: 'Total Flagged',     value: runStats.totalFlagged,    color: 'text-amber-400' },
              ].map(s => (
                <div key={s.label} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
                  <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
            {runsLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-12 animate-pulse bg-slate-800/40 rounded-xl" />)}</div>
            ) : runs.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-500">No runs yet. Click "Run Engine" to process pending raw data.</div>
            ) : (
              runs.map(r => (
                <RunCard key={r.run_id} run={r}
                  isSelected={effectiveRunId === r.run_id}
                  onClick={() => setSelectedRunId(r.run_id)} />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
