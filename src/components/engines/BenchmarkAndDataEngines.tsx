import { useState } from 'react';
import {
  BarChart3, TrendingUp, TrendingDown, Minus, Database, Search, Globe,
  CheckCircle2, XCircle, Clock, RefreshCw, BookOpen, Hash, Filter,
  BarChart2, Layers, ExternalLink, AlertCircle, Activity,
} from 'lucide-react';
import {
  useBenchmarkMetrics, useDataSourceCatalog, useIndicatorDictionary,
  useIndicatorValues, usePaymentProducts,
  type BenchmarkMetric, type DataSourceCatalogEntry, type IndicatorEntry, type PaymentProduct,
} from '../../hooks/useEngineData';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function EmptyState({ table, label }: { table: string; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
        <Database size={24} className="text-slate-400" />
      </div>
      <p className="text-sm font-semibold text-slate-700">No {label} configured</p>
      <p className="text-xs text-slate-400 mt-1">
        Add entries to <code className="bg-slate-100 px-1 rounded">{table}</code>.
      </p>
    </div>
  );
}

function LoadingGrid({ cols = 3, rows = 2 }: { cols?: number; rows?: number }) {
  return (
    <div className={`grid gap-3`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: cols * rows }).map((_, i) => (
        <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
      ))}
    </div>
  );
}

// ─── Benchmark Comparison Engine ──────────────────────────────────────────────

const VARIANCE_CFG = {
  good:    { icon: TrendingUp,   color: 'text-success-600', bg: 'bg-success-50',  label: 'Above benchmark' },
  neutral: { icon: Minus,        color: 'text-slate-500',   bg: 'bg-slate-100',   label: 'At benchmark' },
  warn:    { icon: TrendingDown, color: 'text-warning-600', bg: 'bg-warning-50',  label: 'Below benchmark' },
  bad:     { icon: TrendingDown, color: 'text-error-600',   bg: 'bg-error-50',    label: 'Significantly below' },
};

function getVarianceCfg(pct: number | null, higherIsBetter = true) {
  if (pct === null) return VARIANCE_CFG.neutral;
  const abs = higherIsBetter ? pct : -pct;
  if (abs >= 10) return VARIANCE_CFG.good;
  if (abs >= -5) return VARIANCE_CFG.neutral;
  if (abs >= -20) return VARIANCE_CFG.warn;
  return VARIANCE_CFG.bad;
}

function MetricBar({ metric, clientValue }: { metric: BenchmarkMetric; clientValue?: number }) {
  const p50 = metric.percentile_50 ?? 0;
  const p90 = metric.percentile_90 ?? p50 * 1.5;
  const max = Math.max(p90, clientValue ?? 0) * 1.1 || 100;
  const toWidth = (v: number) => `${Math.min((v / max) * 100, 100).toFixed(1)}%`;

  return (
    <div className="space-y-1">
      <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
        {metric.percentile_25 != null && metric.percentile_75 != null && (
          <div
            className="absolute top-0 bottom-0 bg-primary-100 rounded-full"
            style={{ left: toWidth(metric.percentile_25), width: `${((metric.percentile_75 - metric.percentile_25) / max) * 100}%` }}
          />
        )}
        {metric.percentile_50 != null && (
          <div className="absolute top-0 bottom-0 w-0.5 bg-primary-400" style={{ left: toWidth(metric.percentile_50) }} />
        )}
        {clientValue != null && (
          <div className="absolute top-0 bottom-0 w-1 bg-slate-700 rounded-full" style={{ left: toWidth(clientValue) }} />
        )}
      </div>
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>P25: {metric.percentile_25 ?? '—'}</span>
        <span>P50: {metric.percentile_50 ?? '—'}</span>
        <span>P90: {metric.percentile_90 ?? '—'}</span>
      </div>
    </div>
  );
}

export function BenchmarkComparisonEngine({
  transportationMode,
  clientValues = {},
}: {
  transportationMode?: string;
  clientValues?: Record<string, number>;
}) {
  const { metrics, loading } = useBenchmarkMetrics(transportationMode);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const categories = ['all', ...Array.from(new Set(metrics.map(m => m.transportation_mode ?? 'general').filter(Boolean)))];
  const filtered = metrics.filter(m => {
    const matchCat = category === 'all' || m.transportation_mode === category;
    const matchSearch = !search || m.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return <LoadingGrid cols={2} rows={3} />;
  if (metrics.length === 0) return <EmptyState table="benchmark_metrics" label="benchmark metrics" />;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-300"
            placeholder="Search metrics…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${category === c ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {filtered.map(metric => {
          const clientVal = clientValues[metric.id] ?? clientValues[metric.name];
          const variancePct = clientVal != null && metric.percentile_50 != null && metric.percentile_50 !== 0
            ? ((clientVal - metric.percentile_50) / metric.percentile_50) * 100
            : null;
          const cfg = getVarianceCfg(variancePct);
          const Icon = cfg.icon;

          return (
            <div key={metric.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-800">{metric.name}</p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    {metric.unit && <span className="text-xs text-slate-400">{metric.unit}</span>}
                    {metric.period && <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{metric.period}</span>}
                    {metric.transportation_mode && <span className="text-xs bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded capitalize">{metric.transportation_mode}</span>}
                  </div>
                </div>
                {variancePct !== null && (
                  <div className={`flex items-center gap-1 px-2 py-1 rounded-lg shrink-0 ${cfg.bg}`}>
                    <Icon size={11} className={cfg.color} />
                    <span className={`text-xs font-bold ${cfg.color}`}>
                      {variancePct >= 0 ? '+' : ''}{variancePct.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>

              <MetricBar metric={metric} clientValue={clientVal} />

              {clientVal != null && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-lg px-2 py-1">
                  <Activity size={10} />
                  <span>Your value: <span className="font-semibold text-slate-700">{clientVal} {metric.unit}</span></span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-6">No metrics match your search.</p>
      )}
    </div>
  );
}

// ─── Benchmark Acquisition Engine ─────────────────────────────────────────────

export function BenchmarkAcquisitionEngine({ onTriggerSync }: { onTriggerSync?: (sourceId: string) => void }) {
  const { data: sources, loading } = useDataSourceCatalog();
  const [filter, setFilter] = useState('all');

  const types = ['all', ...Array.from(new Set(sources.map(s => s.source_type)))];
  const filtered = filter === 'all' ? sources : sources.filter(s => s.source_type === filter);

  const statusIcon = (s: DataSourceCatalogEntry) => {
    if (!s.is_active) return <XCircle size={13} className="text-error-500" />;
    if (s.last_synced_at) return <CheckCircle2 size={13} className="text-success-500" />;
    return <Clock size={13} className="text-slate-400" />;
  };

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  if (sources.length === 0) return <EmptyState table="data_source_catalog" label="data sources" />;

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 flex-wrap">
        {types.map(t => (
          <button key={t} onClick={() => setFilter(t)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${filter === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(source => (
          <div key={source.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="p-2 bg-slate-50 rounded-xl shrink-0 mt-0.5">
                  <Globe size={14} className="text-slate-500" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-slate-800">{source.name}</p>
                    {statusIcon(source)}
                    {source.is_verified && (
                      <span className="text-[10px] font-bold text-success-600 bg-success-50 px-1.5 py-0.5 rounded uppercase">Verified</span>
                    )}
                  </div>
                  {source.description && <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{source.description}</p>}
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded capitalize">{source.source_type}</span>
                    {source.provider && <span className="text-xs text-slate-400">{source.provider}</span>}
                    {source.update_frequency && <span className="text-xs text-slate-400">Updates: {source.update_frequency}</span>}
                    {source.quality_score != null && (
                      <span className="text-xs font-semibold text-primary-600">Quality: {source.quality_score}%</span>
                    )}
                  </div>
                  {source.data_categories.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {source.data_categories.slice(0, 4).map(c => (
                        <span key={c} className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded capitalize">{c}</span>
                      ))}
                      {source.data_categories.length > 4 && (
                        <span className="text-[10px] text-slate-400">+{source.data_categories.length - 4}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {source.record_count != null && (
                  <span className="text-xs text-slate-400">{source.record_count.toLocaleString()} records</span>
                )}
                <button
                  onClick={() => onTriggerSync?.(source.id)}
                  className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 px-2.5 py-1.5 rounded-lg transition-colors"
                >
                  <RefreshCw size={11} />Sync
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── API Integration Engine ───────────────────────────────────────────────────

export function APIIntegrationEngine({ onConnect }: { onConnect?: (sourceId: string) => void }) {
  const { data: sources, loading } = useDataSourceCatalog();
  const [search, setSearch] = useState('');

  const apiSources = sources.filter(s => ['api', 'partner'].includes(s.source_type));
  const filtered = apiSources.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.provider ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const authBadge = (auth: string | null) => {
    const colors: Record<string, string> = {
      api_key: 'bg-warning-50 text-warning-700',
      oauth:   'bg-primary-50 text-primary-700',
      bearer:  'bg-accent-50 text-accent-700',
      basic:   'bg-slate-100 text-slate-600',
      none:    'bg-success-50 text-success-700',
    };
    return auth ? <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase ${colors[auth] ?? 'bg-slate-100 text-slate-500'}`}>{auth}</span> : null;
  };

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  if (sources.length === 0) return <EmptyState table="data_source_catalog" label="API integrations" />;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-300"
          placeholder="Search integrations…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-slate-400 text-center py-6">
          {search ? 'No integrations match your search.' : 'No API integrations configured.'}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map(source => (
            <div key={source.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 px-4 py-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${source.is_active ? 'bg-success-50' : 'bg-slate-100'}`}>
                  <Layers size={15} className={source.is_active ? 'text-success-600' : 'text-slate-400'} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-slate-800">{source.name}</p>
                    {authBadge(source.auth_type)}
                    {source.is_verified && <CheckCircle2 size={12} className="text-success-500" />}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    {source.provider && <span className="text-xs text-slate-500">{source.provider}</span>}
                    {source.endpoint_url && (
                      <span className="text-[10px] font-mono text-slate-400 truncate max-w-48">{source.endpoint_url}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`w-2 h-2 rounded-full ${source.is_active ? 'bg-success-500' : 'bg-slate-300'}`} />
                  <button
                    onClick={() => onConnect?.(source.id)}
                    className="flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-primary-600 bg-slate-100 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors"
                  >
                    <ExternalLink size={11} />Configure
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2 text-xs text-slate-400">
        <AlertCircle size={11} />
        <span>{filtered.filter(s => s.is_active).length} of {filtered.length} integrations active</span>
      </div>
    </div>
  );
}

// ─── Data Source Catalog Engine ───────────────────────────────────────────────

export function DataSourceCatalogEngine() {
  const { data: sources, loading } = useDataSourceCatalog();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const types = ['all', ...Array.from(new Set(sources.map(s => s.source_type)))];
  const filtered = sources.filter(s => {
    const matchType = typeFilter === 'all' || s.source_type === typeFilter;
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.provider ?? '').toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  if (loading) return <LoadingGrid cols={2} rows={2} />;
  if (sources.length === 0) return <EmptyState table="data_source_catalog" label="data sources" />;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-300"
            placeholder="Search catalog…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {types.map(t => (
          <button key={t} onClick={() => setTypeFilter(t)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${typeFilter === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {filtered.map(source => (
          <div key={source.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <p className="text-sm font-bold text-slate-800">{source.name}</p>
                {source.provider && <p className="text-xs text-slate-400 mt-0.5">{source.provider}</p>}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {source.is_verified && <CheckCircle2 size={13} className="text-success-500" />}
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize ${source.is_active ? 'bg-success-50 text-success-700' : 'bg-slate-100 text-slate-500'}`}>
                  {source.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            {source.description && <p className="text-xs text-slate-500 mb-2 line-clamp-2">{source.description}</p>}

            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded capitalize">{source.source_type}</span>
              {source.update_frequency && <span className="text-[10px] text-slate-400">{source.update_frequency}</span>}
              {source.quality_score != null && (
                <span className="text-[10px] font-semibold text-primary-600">{source.quality_score}% quality</span>
              )}
              {source.record_count != null && (
                <span className="text-[10px] text-slate-400">{source.record_count.toLocaleString()} records</span>
              )}
            </div>

            {source.transportation_modes.length > 0 && (
              <div className="flex gap-1 flex-wrap">
                {source.transportation_modes.slice(0, 3).map(m => (
                  <span key={m} className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded capitalize">{m}</span>
                ))}
                {source.transportation_modes.length > 3 && (
                  <span className="text-[10px] text-slate-400">+{source.transportation_modes.length - 3} more</span>
                )}
              </div>
            )}

            {source.last_synced_at && (
              <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
                <Clock size={9} />Last synced: {new Date(source.last_synced_at).toLocaleDateString()}
              </p>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-6">No sources match your filter.</p>
      )}
    </div>
  );
}

// ─── Indicator Dictionary Engine ──────────────────────────────────────────────

const DATA_TYPE_COLORS: Record<string, string> = {
  numeric:    'bg-blue-50 text-blue-700',
  percentage: 'bg-teal-50 text-teal-700',
  boolean:    'bg-violet-50 text-violet-700',
  text:       'bg-slate-100 text-slate-600',
  ratio:      'bg-amber-50 text-amber-700',
  index:      'bg-rose-50 text-rose-700',
};

function IndicatorRow({ indicator }: { indicator: IndicatorEntry }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="p-1.5 bg-slate-50 rounded-lg shrink-0">
          <Hash size={12} className="text-slate-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-slate-800">{indicator.name}</p>
            <span className="text-[10px] font-mono text-slate-400">{indicator.code}</span>
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize ${DATA_TYPE_COLORS[indicator.data_type] ?? 'bg-slate-100 text-slate-600'}`}>
              {indicator.data_type}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            {indicator.category && <span className="capitalize">{indicator.category}</span>}
            {indicator.unit && <><span className="text-slate-300">·</span><span>{indicator.unit}</span></>}
            {indicator.benchmark_available && (
              <><span className="text-slate-300">·</span><span className="text-success-600 font-medium">Benchmark available</span></>
            )}
          </p>
        </div>
        <div className="shrink-0">
          {indicator.higher_is_better
            ? <TrendingUp size={13} className="text-success-500" />
            : <TrendingDown size={13} className="text-error-500" />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-3 border-t border-slate-100 pt-3 space-y-2">
          {indicator.description && (
            <p className="text-xs text-slate-600">{indicator.description}</p>
          )}
          {indicator.formula && (
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Formula</p>
              <code className="text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 block font-mono">{indicator.formula}</code>
            </div>
          )}
          {indicator.regulatory_references.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Regulatory References</p>
              <div className="flex flex-wrap gap-1">
                {indicator.regulatory_references.map(r => (
                  <span key={r} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{r}</span>
                ))}
              </div>
            </div>
          )}
          {indicator.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {indicator.tags.map(t => (
                <span key={t} className="text-[10px] bg-primary-50 text-primary-600 px-1.5 py-0.5 rounded">#{t}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function IndicatorDictionaryEngine({ modeId }: { modeId?: string }) {
  const { indicators, loading } = useIndicatorDictionary(modeId);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const categories = ['all', ...Array.from(new Set(indicators.map(i => i.category ?? 'general').filter(Boolean)))];
  const dataTypes = ['all', ...Array.from(new Set(indicators.map(i => i.data_type)))];

  const filtered = indicators.filter(i => {
    const matchCat = category === 'all' || (i.category ?? 'general') === category;
    const matchType = typeFilter === 'all' || i.data_type === typeFilter;
    const matchSearch = !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.code.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchType && matchSearch;
  });

  if (loading) return <div className="space-y-2">{[1,2,3,4,5].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>;
  if (indicators.length === 0) return <EmptyState table="indicator_dictionary" label="indicators" />;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-300"
            placeholder="Search indicators by name or code…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap items-center">
        <Filter size={11} className="text-slate-400" />
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${category === c ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {c}
          </button>
        ))}
        <span className="text-slate-300 text-xs">|</span>
        {dataTypes.map(t => (
          <button key={t} onClick={() => setTypeFilter(t)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${typeFilter === t ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="text-xs text-slate-400 flex items-center gap-1">
        <BookOpen size={11} />{filtered.length} of {indicators.length} indicators
      </div>

      <div className="space-y-1.5">
        {filtered.map(i => <IndicatorRow key={i.id} indicator={i} />)}
        {filtered.length === 0 && <p className="text-sm text-slate-400 text-center py-6">No indicators match your filter.</p>}
      </div>
    </div>
  );
}

// ─── Payment Product Engine (enhanced) ────────────────────────────────────────

function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

const TIER_RANK: Record<string, number> = { starter: 1, professional: 2, enterprise: 3, custom: 4 };

export function PaymentProductEngine({ onSelectPlan }: { onSelectPlan?: (product: PaymentProduct) => void }) {
  const { data: products, loading } = usePaymentProducts();
  const [cycle, setCycle] = useState<string>('all');

  const cycles = ['all', ...Array.from(new Set(products.map(p => p.billing_cycle ?? 'one_time').filter(Boolean)))];
  const filtered = [...products]
    .filter(p => cycle === 'all' || (p.billing_cycle ?? 'one_time') === cycle)
    .sort((a, b) => (TIER_RANK[a.tier ?? ''] ?? 99) - (TIER_RANK[b.tier ?? ''] ?? 99));

  if (loading) return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1,2,3].map(i => <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse" />)}
    </div>
  );
  if (products.length === 0) return <EmptyState table="payment_products" label="products" />;

  return (
    <div className="space-y-5">
      <div className="flex gap-1.5 flex-wrap">
        {cycles.map(c => (
          <button key={c} onClick={() => setCycle(c)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${cycle === c ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {c === 'one_time' ? 'One-time' : c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(product => {
          const feats = Array.isArray(product.features) ? product.features as string[] : [];
          const isPopular = product.is_featured || product.tier === 'professional';
          return (
            <div
              key={product.id}
              className={`relative bg-white rounded-2xl border shadow-sm p-5 flex flex-col transition-all hover:shadow-md ${
                isPopular ? 'border-primary-500 ring-2 ring-primary-100' : 'border-slate-200'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                  Most Popular
                </div>
              )}
              <div className="mb-4">
                <p className="text-sm font-bold text-slate-800 capitalize">{product.name}</p>
                {product.tier && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 capitalize">{product.tier}</span>
                )}
                {product.description && <p className="text-xs text-slate-500 mt-1">{product.description}</p>}
              </div>

              <div className="mb-5">
                <span className="text-3xl font-black text-slate-900">{formatPrice(product.price_cents, product.currency)}</span>
                {product.billing_cycle && (
                  <span className="text-sm text-slate-400">/{product.billing_cycle === 'one_time' ? 'once' : product.billing_cycle}</span>
                )}
              </div>

              {feats.length > 0 && (
                <ul className="space-y-2 mb-5 flex-1">
                  {feats.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle2 size={12} className="text-success-500 shrink-0 mt-0.5" />{f}
                    </li>
                  ))}
                </ul>
              )}

              <button
                onClick={() => onSelectPlan?.(product)}
                className={`w-full py-2.5 rounded-xl text-sm font-bold transition-colors mt-auto ${
                  isPopular
                    ? 'bg-primary-600 hover:bg-primary-700 text-white'
                    : 'border border-slate-200 hover:border-primary-300 text-slate-700 hover:text-primary-700 hover:bg-primary-50'
                }`}
              >
                {product.tier === 'enterprise' ? 'Contact Sales' : 'Get Started'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
