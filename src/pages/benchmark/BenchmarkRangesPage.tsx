import { useState } from 'react';
import { BarChart2, RefreshCw } from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, EmptyState, SearchInput,
} from '../../components/benchmark/BenchmarkShared';
import { useBenchmarkRanges } from '../../hooks/useBenchmarkRanges';

const ZONE_CONFIG = [
  { key: 'healthy',   label: 'Healthy',   bg: 'bg-success-500', light: 'bg-success-50', text: 'text-success-700',  border: 'border-success-200' },
  { key: 'watch',     label: 'Watch',     bg: 'bg-warning-400', light: 'bg-warning-50', text: 'text-warning-700',  border: 'border-warning-200' },
  { key: 'high_risk', label: 'High Risk', bg: 'bg-orange-500',  light: 'bg-orange-50',  text: 'text-orange-700',   border: 'border-orange-200'  },
  { key: 'critical',  label: 'Critical',  bg: 'bg-error-600',   light: 'bg-error-50',   text: 'text-error-700',    border: 'border-error-200'   },
];

const TBHI_CATEGORIES = [
  'financial_health','operations','fleet_asset_management','safety','compliance',
  'workforce','technology','customer_performance','growth_readiness',
  'profitability_intelligence','leadership','business_resilience',
];

export default function BenchmarkRangesPage() {
  const { ranges, metrics, loading, refresh } = useBenchmarkRanges();
  const [search, setSearch]       = useState('');
  const [catFilter, setCatFilter] = useState('');

  const filtered = metrics.filter(m =>
    (!search || m.metric_name.toLowerCase().includes(search.toLowerCase()) ||
      m.metric_code?.toLowerCase().includes(search.toLowerCase())) &&
    (!catFilter || m.category === catFilter)
  );

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Ranges"
        description="Visual zone mapping — healthy, watch, high-risk, and critical thresholds for every TBHI metric."
        action={<button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>}
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Healthy Ranges" value={ranges.filter(r => r.zone === 'healthy').length}   icon={BarChart2} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Watch Zones"    value={ranges.filter(r => r.zone === 'watch').length}     icon={BarChart2} iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="High Risk"      value={ranges.filter(r => r.zone === 'high_risk').length} icon={BarChart2} iconBg="bg-orange-100"  iconColor="text-orange-600" />
        <StatCard title="Critical"       value={ranges.filter(r => r.zone === 'critical').length}  icon={BarChart2} iconBg="bg-error-100"   iconColor="text-error-600" />
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search metric…" />
        <select className="input-field max-w-xs py-2 text-sm" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">All categories</option>
          {TBHI_CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
        </select>
        <div className="flex gap-2 ml-auto flex-wrap">
          {ZONE_CONFIG.map(z => (
            <span key={z.key} className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${z.light} ${z.text}`}>
              <span className={`w-2 h-2 rounded-full ${z.bg}`} />{z.label}
            </span>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="grid gap-4">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="card p-5 animate-pulse"><div className="h-4 bg-navy-100 rounded w-1/3 mb-3" /><div className="h-8 bg-navy-100 rounded" /></div>)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={BarChart2} title="No metrics found" description="No benchmark metrics match your current filters." />
      ) : (
        <div className="grid gap-4">
          {filtered.map(metric => {
            const metricRanges = ranges.filter(r => r.metric_id === metric.id);
            const sorted = [...metricRanges].sort((a, b) => (a.min_value ?? 0) - (b.min_value ?? 0));
            const allVals = sorted.flatMap(r => [r.min_value ?? 0, r.max_value ?? 100]);
            const globalMin = allVals.length ? Math.min(...allVals) : 0;
            const globalMax = allVals.length ? Math.max(...allVals) : 100;
            const span = globalMax - globalMin || 1;
            return (
              <div key={metric.id} className="card p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-navy-900 text-sm">{metric.metric_name}</h3>
                    <p className="text-xs text-navy-400 mt-0.5 capitalize">{metric.category?.replace(/_/g, ' ')}{metric.unit ? ` · ${metric.unit}` : ''}</p>
                  </div>
                  {metric.metric_code && <span className="font-mono text-xs bg-navy-100 text-navy-600 px-2 py-1 rounded">{metric.metric_code}</span>}
                </div>
                {sorted.length === 0 ? (
                  <p className="text-xs text-navy-400 italic">No ranges defined for this metric yet.</p>
                ) : (
                  <div className="space-y-2">
                    <div className="relative h-10 flex rounded-lg overflow-hidden border border-navy-100">
                      {sorted.map((r, idx) => {
                        const zone = ZONE_CONFIG.find(z => z.key === r.zone);
                        const left  = (((r.min_value ?? globalMin) - globalMin) / span) * 100;
                        const width = (((r.max_value ?? globalMax) - (r.min_value ?? globalMin)) / span) * 100;
                        return (
                          <div key={idx} title={`${zone?.label}: ${r.min_value ?? '?'} – ${r.max_value ?? '?'}${metric.unit ? ' ' + metric.unit : ''}`}
                            className={`absolute top-0 bottom-0 flex items-center justify-center text-xs font-semibold text-white ${zone?.bg ?? 'bg-navy-200'}`}
                            style={{ left: `${left}%`, width: `${Math.max(width, 2)}%` }}>
                            {width > 8 ? zone?.label : ''}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-xs text-navy-400">
                      <span>{globalMin}{metric.unit ? ` ${metric.unit}` : ''}</span>
                      <span>{globalMax}{metric.unit ? ` ${metric.unit}` : ''}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {sorted.map((r, idx) => {
                        const zone = ZONE_CONFIG.find(z => z.key === r.zone);
                        return (
                          <div key={idx} className={`rounded-lg px-3 py-2 border ${zone?.border ?? 'border-navy-100'} ${zone?.light ?? ''}`}>
                            <p className={`text-xs font-semibold mb-0.5 ${zone?.text ?? 'text-navy-600'}`}>{zone?.label}</p>
                            <p className="text-xs text-navy-600 font-mono">{r.min_value ?? '?'} – {r.max_value ?? '?'}{metric.unit ? ` ${metric.unit}` : ''}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageWrapper>
  );
}
