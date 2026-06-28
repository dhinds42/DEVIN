import { useState } from 'react';
import { Clock, Filter, Download, ArrowUpDown, GitCommit } from 'lucide-react';
import { useBenchmarkHistory } from '../../hooks/useBenchmarkData';
import { useBenchmarkSources } from '../../hooks/useBenchmarkSources';
import { useBenchmarkMetrics } from '../../hooks/useBenchmarkData';
import {
  StatCard, StatusBadge, EmptyState, SectionHeader,
  PageWrapper, DataTable, SearchInput,
} from '../../components/benchmark/BenchmarkShared';

type SortKey = 'period' | 'p50' | 'source' | 'created_at';

export default function BenchmarkHistoryPage() {
  const { history, loading } = useBenchmarkHistory();
  const { sources } = useBenchmarkSources();
  const { metrics } = useBenchmarkMetrics();
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());
  const [showCompare, setShowCompare] = useState(false);

  const years = [...new Set(history.map(h => h.period_year))].sort((a, b) => b - a);

  const filtered = history.filter(h => {
    const src = sources.find(s => s.id === h.source_id);
    const metric = metrics.find(m => m.id === h.metric_id);
    const matchSearch = search === '' ||
      (src?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (metric?.metric_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      String(h.period_year).includes(search);
    const matchSource = filterSource === 'all' || h.source_id === filterSource;
    const matchStatus = filterStatus === 'all' || h.status === filterStatus;
    const matchYear = filterYear === 'all' || h.period_year === parseInt(filterYear);
    return matchSearch && matchSource && matchStatus && matchYear;
  }).sort((a, b) => {
    let av: number, bv: number;
    if (sortKey === 'period') { av = a.period_year * 10 + a.period_quarter; bv = b.period_year * 10 + b.period_quarter; }
    else if (sortKey === 'p50') { av = a.percentile_50; bv = b.percentile_50; }
    else { av = new Date(a.created_at).getTime(); bv = new Date(b.created_at).getTime(); }
    return sortDir === 'asc' ? av - bv : bv - av;
  });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const toggleCompare = (id: string) => {
    setCompareIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); }
      else if (next.size < 4) { next.add(id); }
      return next;
    });
  };

  const compareRecords = history.filter(h => compareIds.has(h.id));

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark History"
        description="Full versioned log of all benchmark records across periods and sources."
        action={
          compareIds.size >= 2 ? (
            <button onClick={() => setShowCompare(true)} className="btn-primary gap-2">
              <GitCommit size={16} />
              Compare {compareIds.size} Records
            </button>
          ) : undefined
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Records" value={history.length} icon={Clock} iconBg="bg-primary-100" iconColor="text-primary-600" accent />
        <StatCard title="Active" value={history.filter(h => h.status === 'active').length} icon={Clock} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Draft" value={history.filter(h => h.status === 'draft').length} icon={Clock} iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Years Covered" value={years.length} icon={Filter} iconBg="bg-navy-100" iconColor="text-navy-500" />
      </div>

      {/* Compare hint */}
      {compareIds.size > 0 && compareIds.size < 2 && (
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 text-sm text-primary-700 flex items-center gap-2">
          <GitCommit size={16} />
          Select at least 2 records to compare. {compareIds.size} selected.
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3 flex-wrap">
        <SearchInput value={search} onChange={setSearch} placeholder="Search source, metric, year…" />
        <select className="input-field py-2 text-sm max-w-[180px]" value={filterSource} onChange={e => setFilterSource(e.target.value)}>
          <option value="all">All Sources</option>
          {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input-field py-2 text-sm max-w-[160px]" value={filterYear} onChange={e => setFilterYear(e.target.value)}>
          <option value="all">All Years</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className="input-field py-2 text-sm max-w-[160px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="deprecated">Deprecated</option>
        </select>
        <button className="btn-ghost gap-2 py-2 text-sm">
          <Download size={15} />
          Export CSV
        </button>
      </div>

      {/* Table */}
      <DataTable
        headers={['', 'Source', 'Metric', 'Period', 'P25', 'P50 ↕', 'P75', 'P90', 'Sample', 'Status', 'Imported']}
        loading={loading}
        rows={8}
      >
        {filtered.length === 0 && !loading ? (
          <tr>
            <td colSpan={11}>
              <EmptyState
                icon={Clock}
                title="No records found"
                description="Adjust your filters or import benchmark data."
              />
            </td>
          </tr>
        ) : (
          filtered.map(record => {
            const src = sources.find(s => s.id === record.source_id);
            const metric = metrics.find(m => m.id === record.metric_id);
            const isSelected = compareIds.has(record.id);
            return (
              <tr
                key={record.id}
                className={`hover:bg-navy-50/50 transition-colors ${isSelected ? 'bg-primary-50/30' : ''}`}
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleCompare(record.id)}
                    className="w-4 h-4 rounded border-navy-300 text-primary-600"
                  />
                </td>
                <td className="px-4 py-3">
                  <span className="font-mono text-xs font-semibold bg-navy-100 text-navy-700 px-2 py-0.5 rounded">
                    {src?.code ?? '—'}
                  </span>
                </td>
                <td className="px-4 py-3 text-navy-700 text-xs max-w-[140px] truncate">
                  {metric?.metric_name ?? <span className="text-navy-300 italic">unknown</span>}
                </td>
                <td className="px-4 py-3 text-navy-700 font-medium text-xs">
                  Q{record.period_quarter} {record.period_year}
                </td>
                <td className="px-4 py-3 text-navy-500 text-xs">{record.percentile_25}</td>
                <td className="px-4 py-3 font-bold text-navy-900">
                  <button onClick={() => toggleSort('p50')} className="flex items-center gap-1">
                    {record.percentile_50}
                    {sortKey === 'p50' && <ArrowUpDown size={10} className="text-primary-500" />}
                  </button>
                </td>
                <td className="px-4 py-3 text-navy-500 text-xs">{record.percentile_75}</td>
                <td className="px-4 py-3 text-navy-500 text-xs">{record.percentile_90}</td>
                <td className="px-4 py-3 text-navy-500 text-xs">{record.sample_size?.toLocaleString() ?? '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={record.status} /></td>
                <td className="px-4 py-3 text-navy-400 text-xs">
                  {new Date(record.created_at).toLocaleDateString()}
                </td>
              </tr>
            );
          })
        )}
      </DataTable>

      {/* Version Compare Modal */}
      {showCompare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowCompare(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] overflow-y-auto animate-scale-in">
            <div className="p-6 border-b border-navy-100">
              <h2 className="text-lg font-semibold text-navy-900">Benchmark Comparison</h2>
              <p className="text-sm text-navy-500">Side-by-side comparison of selected records.</p>
            </div>
            <div className="p-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-navy-100">
                    <th className="text-left py-3 pr-4 text-xs font-semibold text-navy-500 uppercase">Metric</th>
                    {compareRecords.map(r => {
                      const src = sources.find(s => s.id === r.source_id);
                      return (
                        <th key={r.id} className="text-center py-3 px-4 text-xs font-semibold text-navy-700">
                          {src?.code ?? '—'}<br />
                          <span className="font-normal text-navy-400">Q{r.period_quarter} {r.period_year}</span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-50">
                  {['percentile_25', 'percentile_50', 'percentile_75', 'percentile_90', 'mean_value', 'sample_size'].map(field => (
                    <tr key={field} className="hover:bg-navy-50">
                      <td className="py-3 pr-4 text-navy-600 text-xs font-medium capitalize">
                        {field.replace(/_/g, ' ')}
                      </td>
                      {compareRecords.map(r => {
                        const val = (r as unknown as Record<string, number | null>)[field];
                        const vals = compareRecords.map(cr => (cr as unknown as Record<string, number | null>)[field]).filter((v): v is number => v != null);
                        const max = Math.max(...vals);
                        const isMax = val === max && vals.length > 1;
                        return (
                          <td key={r.id} className={`py-3 px-4 text-center font-semibold ${isMax ? 'text-success-600' : 'text-navy-900'}`}>
                            {val != null ? (field === 'sample_size' ? Number(val).toLocaleString() : val) : '—'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-6 border-t border-navy-100 flex justify-end">
              <button onClick={() => setShowCompare(false)} className="btn-ghost">Close</button>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
