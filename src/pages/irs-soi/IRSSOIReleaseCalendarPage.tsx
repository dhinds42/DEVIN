import { useState } from 'react';
import { Clock, CheckCircle2, AlertTriangle, Calendar } from 'lucide-react';
import { useReleaseCalendar, MONITORING_STATUS_STYLES, RELEVANCE_STYLES } from '../../hooks/useIRSSOI';

export default function IRSSOIReleaseCalendarPage() {
  const { releases, loading, stats } = useReleaseCalendar();
  const [statusFilter, setStatusFilter] = useState('');
  const [relevanceFilter, setRelevanceFilter] = useState('');

  const filtered = releases.filter(r => {
    if (statusFilter && r.monitoring_status !== statusFilter) return false;
    if (relevanceFilter && r.tbhi_relevance !== relevanceFilter) return false;
    return true;
  });

  const statuses = [...new Set(releases.map(r => r.monitoring_status).filter(Boolean))];
  const relevances = [...new Set(releases.map(r => r.tbhi_relevance).filter(Boolean))];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Clock size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Release Calendar</h1>
          </div>
          <p className="text-slate-500 text-sm">Scheduled and historical IRS SOI data release tracking</p>
        </div>
      </div>

      {/* Summary widgets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Releases</p>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-emerald-600 mb-1">Active</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-xs text-blue-600 mb-1">High Relevance</p>
          <p className="text-2xl font-bold text-blue-700">{stats.highRelevance}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Showing</p>
          <p className="text-2xl font-bold text-slate-900">{filtered.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setStatusFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${!statusFilter ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
            All Statuses
          </button>
          {statuses.map(s => (
            <button key={s} onClick={() => setStatusFilter(statusFilter === s ? '' : s!)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          {relevances.map(rel => (
            <button key={rel} onClick={() => setRelevanceFilter(relevanceFilter === rel ? '' : rel!)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${relevanceFilter === rel ? 'bg-slate-700 text-white border-slate-700' : `border ${RELEVANCE_STYLES[rel!] ?? 'bg-white text-slate-600 border-slate-200'} hover:opacity-80`}`}>
              {rel} relevance
            </button>
          ))}
        </div>
      </div>

      {/* Calendar grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-10 text-center">
          <Calendar size={28} className="mx-auto text-slate-300 mb-2" />
          <p className="text-slate-500">No releases match current filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(r => (
            <div key={r.release_id} className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 text-sm leading-tight">{r.program_name ?? 'Unnamed Program'}</p>
                  {r.program_content && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{r.program_content}</p>
                  )}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded border flex-shrink-0 ${MONITORING_STATUS_STYLES[r.monitoring_status ?? ''] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                  {r.monitoring_status ?? 'unknown'}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Program Year</span>
                  <span className="font-mono font-semibold text-slate-800">{r.program_year ?? '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Planned Release</span>
                  <span className="font-mono text-slate-700">
                    {r.planned_release_date ? new Date(r.planned_release_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                  </span>
                </div>
                {r.source_priority !== null && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Priority</span>
                    <span className={`font-semibold ${r.source_priority <= 2 ? 'text-blue-600' : r.source_priority <= 4 ? 'text-amber-600' : 'text-slate-500'}`}>
                      P{r.source_priority}
                    </span>
                  </div>
                )}
                {r.tbhi_relevance && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">TBHI Relevance</span>
                    <span className={`px-1.5 py-0.5 rounded border text-xs ${RELEVANCE_STYLES[r.tbhi_relevance] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {r.tbhi_relevance}
                    </span>
                  </div>
                )}
              </div>

              {r.notes && (
                <p className="mt-3 text-xs text-slate-500 border-t border-slate-100 pt-3 line-clamp-2">{r.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
