import { useState, useMemo } from 'react';
import { ShieldAlert, Search, AlertTriangle, CheckCircle } from 'lucide-react';
import { useCrashFacts, useBasicFacts } from '../../hooks/useFMCSA';

export default function FMCSADataQualityPage() {
  const { facts: crashes, loading: crashLoading } = useCrashFacts();
  const { facts: basics, loading: basicsLoading } = useBasicFacts();
  const [activeTab, setActiveTab] = useState<'crash' | 'basic'>('crash');
  const [search, setSearch] = useState('');

  const loading = crashLoading || basicsLoading;

  const crashDqIssues = useMemo(() =>
    crashes.filter(c => c.dq_dot_missing || c.dq_date_missing || c.dq_duplicate_flag),
    [crashes]
  );

  const basicDqIssues = useMemo(() =>
    basics.filter(b => b.dq_oos_exceeds_insp || b.dq_viol_exceeds_insp || b.dq_missing_denominator),
    [basics]
  );

  const filteredCrash = useMemo(() =>
    crashDqIssues.filter(c => !search || c.dot_number.includes(search) || c.report_number?.includes(search)),
    [crashDqIssues, search]
  );

  const filteredBasic = useMemo(() =>
    basicDqIssues.filter(b => !search || b.dot_number.includes(search)),
    [basicDqIssues, search]
  );

  const stats = useMemo(() => ({
    totalCrashRecords: crashes.length,
    crashDqIssues: crashDqIssues.length,
    missingDot: crashes.filter(c => c.dq_dot_missing).length,
    missingDate: crashes.filter(c => c.dq_date_missing).length,
    duplicates: crashes.filter(c => c.dq_duplicate_flag).length,
    basicDqIssues: basicDqIssues.length,
  }), [crashes, crashDqIssues, basicDqIssues]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">FMCSA Data Quality Review</h1>
          </div>
          <p className="text-slate-500 text-sm">Identify and review data quality issues across crash and BASIC data</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Crash Records</p>
          <p className="text-2xl font-bold text-slate-900">{stats.totalCrashRecords}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Crash DQ Issues</p>
          <p className="text-2xl font-bold text-red-600">{stats.crashDqIssues}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Missing DOT</p>
          <p className="text-2xl font-bold text-amber-600">{stats.missingDot}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Missing Date</p>
          <p className="text-2xl font-bold text-amber-600">{stats.missingDate}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Duplicate Reports</p>
          <p className="text-2xl font-bold text-amber-600">{stats.duplicates}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">BASIC DQ Issues</p>
          <p className="text-2xl font-bold text-blue-600">{stats.basicDqIssues}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex gap-4 items-center">
        <div className="relative flex-1 min-w-56">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by DOT or Report number..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('crash')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'crash'
                ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Crash Data Quality ({stats.crashDqIssues})
          </button>
          <button
            onClick={() => setActiveTab('basic')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'basic'
                ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            BASIC Data Quality ({stats.basicDqIssues})
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : activeTab === 'crash' ? (
          filteredCrash.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle size={24} className="mx-auto text-emerald-500 mb-2" />
              <p className="text-slate-600">No crash DQ issues found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">DOT Number</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Report Number</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Missing DOT</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Missing Date</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Duplicate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredCrash.map(crash => (
                    <tr key={crash.crash_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-slate-900 font-medium">{crash.dot_number}</td>
                      <td className="px-4 py-3 text-slate-700">{crash.report_number || '—'}</td>
                      <td className="px-4 py-3 text-slate-700">{crash.report_date || '—'}</td>
                      <td className="px-4 py-3">
                        {crash.dq_dot_missing && (
                          <span className="inline-block bg-red-100 text-red-700 text-xs font-medium px-2 py-1 rounded">
                            Missing
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {crash.dq_date_missing && (
                          <span className="inline-block bg-red-100 text-red-700 text-xs font-medium px-2 py-1 rounded">
                            Missing
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {crash.dq_duplicate_flag && (
                          <span className="inline-block bg-amber-100 text-amber-700 text-xs font-medium px-2 py-1 rounded">
                            Duplicate
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredBasic.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle size={24} className="mx-auto text-emerald-500 mb-2" />
            <p className="text-slate-600">No BASIC DQ issues found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">DOT Number</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">OOS Exceeds Insp</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Viol Exceeds Insp</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Missing Denominator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBasic.map(basic => (
                  <tr key={basic.measure_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-900 font-medium">{basic.dot_number}</td>
                    <td className="px-4 py-3">
                      {basic.dq_oos_exceeds_insp && (
                        <span className="inline-block bg-red-100 text-red-700 text-xs font-medium px-2 py-1 rounded">
                          OOS exceeds
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {basic.dq_viol_exceeds_insp && (
                        <span className="inline-block bg-red-100 text-red-700 text-xs font-medium px-2 py-1 rounded">
                          Viol exceeds
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {basic.dq_missing_denominator && (
                        <span className="inline-block bg-blue-100 text-blue-700 text-xs font-medium px-2 py-1 rounded">
                          Missing denom
                        </span>
                      )}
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
