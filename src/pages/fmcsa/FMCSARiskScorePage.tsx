import { useState, useMemo } from 'react';
import { Activity, Search, AlertTriangle } from 'lucide-react';
import { useCrashFacts, useBasicFacts, computeCarrierRiskScores, type FMCSARiskScore } from '../../hooks/useFMCSA';

export default function FMCSARiskScorePage() {
  const { facts: crashes, loading: crashLoading } = useCrashFacts();
  const { facts: basics, loading: basicsLoading } = useBasicFacts();
  const [dotSearch, setDotSearch] = useState('');

  const loading = crashLoading || basicsLoading;

  const riskScores = useMemo(() => computeCarrierRiskScores(crashes, basics), [crashes, basics]);

  const filtered = useMemo(() =>
    riskScores.filter(r => !dotSearch || r.dot_number.includes(dotSearch)),
    [riskScores, dotSearch]
  );

  const stats = useMemo(() => ({
    scored: riskScores.filter(r => r.risk_score !== null).length,
    high: riskScores.filter(r => (r.risk_score ?? 0) >= 70).length,
    medium: riskScores.filter(r => {
      const score = r.risk_score ?? 0;
      return score >= 40 && score < 70;
    }).length,
    low: riskScores.filter(r => {
      const score = r.risk_score ?? 0;
      return score > 0 && score < 40;
    }).length,
  }), [riskScores]);

  const getRiskColor = (score: number | null) => {
    if (score === null) return 'bg-slate-100 text-slate-600';
    if (score >= 70) return 'bg-red-100 text-red-700';
    if (score >= 40) return 'bg-amber-100 text-amber-700';
    return 'bg-emerald-100 text-emerald-700';
  };

  const getRiskBgColor = (score: number | null) => {
    if (score === null) return 'bg-slate-50';
    if (score >= 70) return 'bg-red-50';
    if (score >= 40) return 'bg-amber-50';
    return 'bg-emerald-50';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">FMCSA Risk Score View</h1>
          </div>
          <p className="text-slate-500 text-sm">Composite carrier risk assessment based on crashes and violations</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Carriers Scored</p>
          <p className="text-2xl font-bold text-slate-900">{stats.scored}</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-xs text-red-600 mb-1">High Risk ≥70</p>
          <p className="text-2xl font-bold text-red-700">{stats.high}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-xs text-amber-600 mb-1">Medium Risk 40-69</p>
          <p className="text-2xl font-bold text-amber-700">{stats.medium}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-emerald-600 mb-1">Low Risk &lt;40</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.low}</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex gap-4 items-center">
        <div className="relative flex-1 min-w-56">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by DOT number..."
            value={dotSearch}
            onChange={e => setDotSearch(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-8 text-center">
          <AlertTriangle size={24} className="mx-auto text-slate-400 mb-2" />
          <p className="text-slate-600">No data available</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700 w-12">Rank</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">DOT Number</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Risk Score</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Crashes</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Fatal</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Driver OOS %</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Veh OOS %</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">HOS Viol %</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Unsafe Drv %</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Veh Maint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((score, idx) => (
                  <tr key={score.dot_number} className={`${getRiskBgColor(score.risk_score)} transition-colors hover:brightness-95`}>
                    <td className="px-4 py-3 text-right font-bold text-slate-600">{idx + 1}</td>
                    <td className="px-4 py-3 text-slate-900 font-medium">{score.dot_number}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`inline-block px-2 py-1 text-xs font-bold rounded ${getRiskColor(score.risk_score)}`}>
                          {score.risk_score !== null ? Math.round(score.risk_score) : 'N/A'}
                        </span>
                        <div className="w-16 bg-slate-300 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              score.risk_score === null ? 'bg-slate-400' :
                              score.risk_score >= 70 ? 'bg-red-500' :
                              score.risk_score >= 40 ? 'bg-amber-500' :
                              'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min((score.risk_score ?? 0) / 100 * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">{score.crash_count}</td>
                    <td className={`px-4 py-3 text-right font-medium ${score.fatal_crash_count > 0 ? 'bg-red-100 text-red-700' : 'text-slate-900'}`}>
                      {score.fatal_crash_count}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">
                      {score.driver_oos_rate !== null ? `${(score.driver_oos_rate * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">
                      {score.vehicle_oos_rate !== null ? `${(score.vehicle_oos_rate * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">
                      {score.hos_violation_rate !== null ? `${(score.hos_violation_rate * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">
                      {score.unsafe_driving_violation_rate !== null ? `${(score.unsafe_driving_violation_rate * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">
                      {score.veh_maint_measure !== null ? score.veh_maint_measure.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <p className="text-xs font-mono text-slate-600 leading-relaxed">
          <span className="font-semibold text-slate-700">Score Formula:</span> 20% Driver OOS Rate + 20% Vehicle OOS Rate + 15% HOS Viol Rate + 15% Unsafe Driving Rate + 15% Veh Maint Viol Rate + 15% Veh Maint Measure (normalized 0–100)
        </p>
      </div>
    </div>
  );
}
