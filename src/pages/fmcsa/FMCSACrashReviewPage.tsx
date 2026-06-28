import { useState, useMemo } from 'react';
import {
  AlertTriangle, CheckCircle2, Loader, ChevronLeft, ChevronRight,
  Copy, Clock, X,
} from 'lucide-react';
import { useCrashFacts } from '../../hooks/useFMCSA';

export default function FMCSACrashReviewPage() {
  const { facts, loading, stats } = useCrashFacts(10000);
  const [searchDot, setSearchDot] = useState('');
  const [searchReport, setSearchReport] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [dqOnly, setDqOnly] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);

  const pageSize = 50;

  const uniqueStates = useMemo(() => {
    const states = new Set(facts.map(f => f.report_state).filter((s): s is string => Boolean(s)));
    return Array.from(states).sort();
  }, [facts]);

  const filtered = useMemo(() => {
    return facts.filter(f => {
      if (searchDot && !f.dot_number.includes(searchDot)) return false;
      if (searchReport && !f.report_number?.includes(searchReport)) return false;
      if (stateFilter && f.report_state !== stateFilter) return false;
      if (dateFrom && f.report_date && f.report_date < dateFrom) return false;
      if (dateTo && f.report_date && f.report_date > dateTo) return false;
      if (dqOnly && !f.dq_dot_missing && !f.dq_date_missing && !f.dq_duplicate_flag) return false;
      return true;
    });
  }, [facts, searchDot, searchReport, stateFilter, dateFrom, dateTo, dqOnly]);

  const pageCount = Math.ceil(filtered.length / pageSize);
  const paginatedFacts = filtered.slice(pageIdx * pageSize, (pageIdx + 1) * pageSize);

  const handlePrevPage = () => setPageIdx(Math.max(0, pageIdx - 1));
  const handleNextPage = () => setPageIdx(Math.min(pageCount - 1, pageIdx + 1));

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-96 gap-3">
        <Loader size={20} className="text-blue-600 animate-spin" />
        <span className="text-slate-600 text-sm">Loading crash records...</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={24} className="text-amber-600" />
            <h1 className="text-2xl font-bold text-slate-900">FMCSA Crash Review</h1>
          </div>
          <p className="text-slate-500 text-sm">Review and filter imported crash records</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Crashes</p>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Fatal Crashes</p>
          <p className="text-2xl font-bold text-red-600">{stats.fatal}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Injury Crashes</p>
          <p className="text-2xl font-bold text-orange-600">{stats.injury}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Tow-Away</p>
          <p className="text-2xl font-bold text-blue-600">{stats.towAway}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Hazmat Released</p>
          <p className="text-2xl font-bold text-red-600">{stats.hazmat}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">DQ Issues</p>
          <p className="text-2xl font-bold text-red-600">{stats.dqIssues}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Filters</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">DOT Number</label>
            <input
              type="text"
              placeholder="Search DOT..."
              value={searchDot}
              onChange={e => { setSearchDot(e.target.value); setPageIdx(0); }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Report Number</label>
            <input
              type="text"
              placeholder="Search report..."
              value={searchReport}
              onChange={e => { setSearchReport(e.target.value); setPageIdx(0); }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => { setDateFrom(e.target.value); setPageIdx(0); }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={e => { setDateTo(e.target.value); setPageIdx(0); }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">State</label>
            <select
              value={stateFilter}
              onChange={e => { setStateFilter(e.target.value); setPageIdx(0); }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All States</option>
              {uniqueStates.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={dqOnly}
                onChange={e => { setDqOnly(e.target.checked); setPageIdx(0); }}
                className="w-4 h-4 rounded border-slate-300 text-blue-600"
              />
              <span className="text-sm font-medium text-slate-700">Show DQ Issues Only</span>
            </label>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <AlertTriangle size={32} className="mx-auto mb-3 text-slate-400" />
          <p className="text-slate-600 font-medium">No crash records found</p>
          <p className="text-slate-500 text-sm mt-1">Adjust your filters to see results</p>
        </div>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">DOT Number</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Report #</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">State</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Date</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-600">Fatalities</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-600">Injuries</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-600">Tow</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-600">Hazmat</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-slate-600">Not Prev</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">DQ Flags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paginatedFacts.map(fact => (
                    <tr key={fact.crash_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-slate-900 font-mono text-xs">{fact.dot_number}</td>
                      <td className="px-6 py-4 text-slate-700">{fact.report_number || '—'}</td>
                      <td className="px-6 py-4 text-slate-700">{fact.report_state || '—'}</td>
                      <td className="px-6 py-4 text-slate-700 text-xs">
                        {fact.report_date ? new Date(fact.report_date).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-semibold ${(fact.fatalities ?? 0) > 0 ? 'bg-red-100 text-red-700' : 'text-slate-400'}`}>
                          {fact.fatalities ?? 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-semibold ${(fact.injuries ?? 0) > 0 ? 'bg-orange-100 text-orange-700' : 'text-slate-400'}`}>
                          {fact.injuries ?? 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {fact.tow_away ? (
                          <CheckCircle2 size={16} className="mx-auto text-blue-600" />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {fact.hazmat_released ? (
                          <CheckCircle2 size={16} className="mx-auto text-red-600" />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {fact.not_preventable ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold bg-blue-100 text-blue-700">
                            P
                          </span>
                        ) : fact.not_preventable === false ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold bg-slate-100 text-slate-700">
                            N
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-start gap-1">
                          {fact.dq_dot_missing && (
                            <div title="DOT number missing" className="w-5 h-5 rounded flex items-center justify-center bg-red-100">
                              <X size={12} className="text-red-700" />
                            </div>
                          )}
                          {fact.dq_date_missing && (
                            <div title="Date missing" className="w-5 h-5 rounded flex items-center justify-center bg-amber-100">
                              <Clock size={12} className="text-amber-700" />
                            </div>
                          )}
                          {fact.dq_duplicate_flag && (
                            <div title="Duplicate flag" className="w-5 h-5 rounded flex items-center justify-center bg-orange-100">
                              <Copy size={12} className="text-orange-700" />
                            </div>
                          )}
                          {!fact.dq_dot_missing && !fact.dq_date_missing && !fact.dq_duplicate_flag && (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 px-4">
            <button
              onClick={handlePrevPage}
              disabled={pageIdx === 0}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <div className="text-sm text-slate-600">
              Showing {paginatedFacts.length > 0 ? pageIdx * pageSize + 1 : 0}–{Math.min((pageIdx + 1) * pageSize, filtered.length)} of {filtered.length} records
            </div>
            <button
              onClick={handleNextPage}
              disabled={pageIdx >= pageCount - 1}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
