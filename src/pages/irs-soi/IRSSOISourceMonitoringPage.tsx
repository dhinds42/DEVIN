import { useState } from 'react';
import { Database, ToggleLeft, ToggleRight, Search, RefreshCw } from 'lucide-react';
import { useSOISourceCatalog } from '../../hooks/useIRSSOI';

export default function IRSSOISourceMonitoringPage() {
  const { sources, loading, stats, refresh, toggleActive } = useSOISourceCatalog();
  const [search, setSearch] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);

  const filtered = sources.filter(s =>
    !search ||
    s.source_name.toLowerCase().includes(search.toLowerCase()) ||
    (s.program_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const handleToggle = async (id: string, current: boolean) => {
    setToggling(id);
    await toggleActive(id, current);
    setToggling(null);
  };

  const freqColor: Record<string, string> = {
    annual: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    biennial: 'bg-blue-100 text-blue-700 border-blue-200',
    irregular: 'bg-amber-100 text-amber-700 border-amber-200',
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Source Monitoring</h1>
          </div>
          <p className="text-slate-500 text-sm">IRS SOI source catalog — active status and data scope management</p>
        </div>
        <button onClick={refresh} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-blue-300 transition-colors">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Sources</p>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-emerald-600 mb-1">Active</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Inactive</p>
          <p className="text-2xl font-bold text-slate-600">{stats.total - stats.active}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Showing</p>
          <p className="text-2xl font-bold text-slate-900">{filtered.length}</p>
        </div>
      </div>

      {/* Frequency breakdown */}
      {stats.byFrequency.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {stats.byFrequency.map(f => (
            <div key={f.frequency} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${freqColor[f.frequency] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {f.frequency} <span className="opacity-70">({f.count})</span>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search sources..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Source Name</th>
                <th className="px-4 py-3 text-left font-semibold">Program</th>
                <th className="px-4 py-3 text-left font-semibold">Year</th>
                <th className="px-4 py-3 text-left font-semibold">Frequency</th>
                <th className="px-4 py-3 text-left font-semibold">Scope</th>
                <th className="px-4 py-3 text-left font-semibold">Relevance</th>
                <th className="px-4 py-3 text-center font-semibold">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(s => (
                <tr key={s.soi_source_id} className={`hover:bg-slate-50 transition-colors ${!s.active_status ? 'opacity-60' : ''}`}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{s.source_name}</p>
                    {s.file_name && <p className="text-xs text-slate-400 font-mono mt-0.5">{s.file_name}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.program_name ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600 font-mono">{s.program_year ?? '—'}</td>
                  <td className="px-4 py-3">
                    {s.update_frequency ? (
                      <span className={`text-xs px-2 py-0.5 rounded border ${freqColor[s.update_frequency] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {s.update_frequency}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs max-w-xs truncate">{s.data_scope ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs max-w-xs truncate">{s.transportation_relevance ?? '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      disabled={toggling === s.soi_source_id}
                      onClick={() => handleToggle(s.soi_source_id, s.active_status)}
                      className="transition-colors hover:opacity-80">
                      {s.active_status
                        ? <ToggleRight size={22} className="text-emerald-500" />
                        : <ToggleLeft size={22} className="text-slate-400" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-8 text-center text-slate-500 text-sm">No sources match your search</div>
          )}
        </div>
      )}
    </div>
  );
}
