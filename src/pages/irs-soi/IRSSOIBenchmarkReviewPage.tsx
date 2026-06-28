import { useState, useMemo } from 'react';
import { TrendingUp, Filter, Search, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { useSOIFinancialFacts } from '../../hooks/useIRSSOI';

export default function IRSSOIBenchmarkReviewPage() {
  const { facts, loading, stats } = useSOIFinancialFacts(2000);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [approvedFilter, setApprovedFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [dqFilter, setDqFilter] = useState(false);

  const filtered = useMemo(() => {
    return facts.filter(f => {
      if (yearFilter && String(f.year) !== yearFilter) return false;
      if (approvedFilter === 'approved' && !f.is_approved) return false;
      if (approvedFilter === 'pending' && f.is_approved) return false;
      if (dqFilter && !f.dq_year_missing && !f.dq_metric_name_missing && !f.dq_non_numeric_value) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!(f.industry_classification ?? '').toLowerCase().includes(q) &&
            !f.metric_name.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [facts, yearFilter, approvedFilter, dqFilter, search]);

  const approvedCount = filtered.filter(f => f.is_approved).length;
  const pendingCount = filtered.filter(f => !f.is_approved).length;
  const dqCount = filtered.filter(f => f.dq_year_missing || f.dq_metric_name_missing || f.dq_non_numeric_value).length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Benchmark Review</h1>
          </div>
          <p className="text-slate-500 text-sm">Approve or flag IRS SOI financial facts for benchmark use</p>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Facts</p>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-emerald-600 mb-1">Approved</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.approved}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-xs text-amber-600 mb-1">DQ Issues</p>
          <p className="text-2xl font-bold text-amber-700">{stats.dqIssues}</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-xs text-blue-600 mb-1">Historical</p>
          <p className="text-2xl font-bold text-blue-700">{stats.historical}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option value="">All Years</option>
          {stats.years.map(y => <option key={y} value={String(y)}>{y}</option>)}
        </select>
        <div className="flex gap-1">
          {(['all', 'approved', 'pending'] as const).map(v => (
            <button key={v} onClick={() => setApprovedFilter(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors capitalize ${approvedFilter === v ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
              {v}
            </button>
          ))}
        </div>
        <button onClick={() => setDqFilter(!dqFilter)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${dqFilter ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300'}`}>
          <Filter size={12} />
          DQ Issues Only
        </button>
      </div>

      {/* Results summary bar */}
      <div className="flex items-center gap-4 text-sm text-slate-600">
        <span><strong className="text-slate-900">{filtered.length}</strong> rows</span>
        <span className="text-emerald-600"><CheckCircle2 size={14} className="inline mr-1" />{approvedCount} approved</span>
        <span className="text-slate-500"><XCircle size={14} className="inline mr-1" />{pendingCount} pending</span>
        {dqCount > 0 && <span className="text-amber-600"><AlertTriangle size={14} className="inline mr-1" />{dqCount} DQ issues</span>}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-10 text-center">
          <TrendingUp size={28} className="mx-auto text-slate-300 mb-2" />
          <p className="text-slate-500">No facts match current filters</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Industry</th>
                  <th className="px-4 py-3 text-left font-semibold">Division</th>
                  <th className="px-4 py-3 text-center font-semibold">Year</th>
                  <th className="px-4 py-3 text-left font-semibold">Metric</th>
                  <th className="px-4 py-3 text-right font-semibold">Value</th>
                  <th className="px-4 py-3 text-left font-semibold">Unit</th>
                  <th className="px-4 py-3 text-center font-semibold">DQ</th>
                  <th className="px-4 py-3 text-center font-semibold">Hist</th>
                  <th className="px-4 py-3 text-center font-semibold">Approved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.slice(0, 100).map(f => {
                  const hasDQ = f.dq_year_missing || f.dq_metric_name_missing || f.dq_non_numeric_value;
                  const dqLabels = [
                    f.dq_year_missing ? 'year' : '',
                    f.dq_metric_name_missing ? 'metric' : '',
                    f.dq_non_numeric_value ? 'value' : '',
                  ].filter(Boolean).join(', ');
                  return (
                    <tr key={f.fact_id} className={`hover:bg-slate-50 transition-colors ${f.is_stale ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-2.5 text-slate-800 max-w-[180px] truncate">{f.industry_classification ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs max-w-[120px] truncate">{f.industry_division ?? '—'}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-slate-600">{f.year ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-700 max-w-[180px] truncate">{f.metric_name}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                        {f.metric_value !== null ? f.metric_value.toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 text-xs">{f.unit ?? '—'}</td>
                      <td className="px-4 py-2.5 text-center">
                        {hasDQ ? (
                          <span title={dqLabels} className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200">
                            <AlertTriangle size={10} />
                            {dqLabels}
                          </span>
                        ) : (
                          <span className="text-xs text-emerald-600">OK</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {f.is_historical
                          ? <span className="text-xs text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded border border-blue-200">hist</span>
                          : <span className="text-xs text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {f.is_approved
                          ? <CheckCircle2 size={15} className="mx-auto text-emerald-600" />
                          : <XCircle size={15} className="mx-auto text-slate-300" />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length > 100 && (
              <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500 text-center">
                Showing 100 of {filtered.length} rows
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
