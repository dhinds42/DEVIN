import { useState, useMemo } from 'react';
import { BarChart3, Search, AlertTriangle } from 'lucide-react';
import { useBasicFacts } from '../../hooks/useFMCSA';

export default function FMCSABasicMeasuresPage() {
  const { facts, loading } = useBasicFacts();
  const [dotSearch, setDotSearch] = useState('');
  const [dqOnly, setDqOnly] = useState(false);

  const measures = ['veh_maint_measure', 'hos_driv_measure', 'unsafe_driv_measure', 'driv_fit_measure', 'contr_subst_measure'] as const;
  const measureLabels = {
    veh_maint_measure: 'Vehicle Maintenance',
    hos_driv_measure: 'Hours of Service',
    unsafe_driv_measure: 'Unsafe Driving',
    driv_fit_measure: 'Driver Fitness',
    contr_subst_measure: 'Controlled Substance',
  };

  const avgMeasures = useMemo(() => {
    const filtered = facts.filter(f => !!f[measures[0]]);
    if (!filtered.length) return measures.reduce((a, m) => ({ ...a, [m]: null }), {});
    return measures.reduce((a, m) => {
      const vals = filtered.map(f => f[m] as number).filter(v => v !== null);
      a[m] = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
      return a;
    }, {} as Record<string, number | null>);
  }, [facts]);

  const filtered = useMemo(() => {
    return facts.filter(f => {
      const matchDot = !dotSearch || f.dot_number.includes(dotSearch);
      const hasDq = f.dq_oos_exceeds_insp || f.dq_viol_exceeds_insp || f.dq_missing_denominator;
      const matchDq = !dqOnly || hasDq;
      return matchDot && matchDq;
    });
  }, [facts, dotSearch, dqOnly]);

  const getMeasureColor = (value: number | null) => {
    if (value === null) return 'bg-slate-100';
    if (value < 33) return 'bg-emerald-100';
    if (value < 66) return 'bg-amber-100';
    return 'bg-red-100';
  };

  const getMeasureTextColor = (value: number | null) => {
    if (value === null) return 'text-slate-600';
    if (value < 33) return 'text-emerald-700';
    if (value < 66) return 'text-amber-700';
    return 'text-red-700';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">FMCSA BASIC Measures Review</h1>
          </div>
          <p className="text-slate-500 text-sm">Vehicle Maintenance, HOS, and Safety Metrics across all carriers</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {measures.map(measure => (
          <div key={measure} className={`${getMeasureColor(avgMeasures[measure])} border border-slate-200 rounded-xl p-4 transition-colors`}>
            <p className="text-xs text-slate-600 mb-2">{measureLabels[measure]}</p>
            <p className={`text-2xl font-bold ${getMeasureTextColor(avgMeasures[measure])}`}>
              {avgMeasures[measure] !== null ? avgMeasures[measure].toFixed(1) : 'N/A'}
            </p>
            <div className="w-full bg-slate-300 rounded-full h-1.5 mt-2">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  avgMeasures[measure] === null ? 'bg-slate-400' :
                  avgMeasures[measure] < 33 ? 'bg-emerald-500' :
                  avgMeasures[measure] < 66 ? 'bg-amber-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${Math.min((avgMeasures[measure] ?? 0) / 100 * 100, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex gap-4 items-center flex-wrap">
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
        <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-700">
          <input
            type="checkbox"
            checked={dqOnly}
            onChange={e => setDqOnly(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300"
          />
          DQ Issues Only
        </label>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-8 text-center">
          <AlertTriangle size={24} className="mx-auto text-slate-400 mb-2" />
          <p className="text-slate-600">No records found</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">DOT Number</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Veh Maint</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">HOS</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Unsafe Drv</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Driver Fit</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Contr Subst</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Total Insp</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Driver Insp</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Veh Insp</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">DQ Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map(fact => {
                  const dqCount = (fact.dq_oos_exceeds_insp ? 1 : 0) + (fact.dq_viol_exceeds_insp ? 1 : 0) + (fact.dq_missing_denominator ? 1 : 0);
                  return (
                    <tr key={fact.measure_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-slate-900 font-medium">{fact.dot_number}</td>
                      <td className={`px-4 py-3 text-right font-medium ${getMeasureTextColor(fact.veh_maint_measure)}`}>
                        {fact.veh_maint_measure?.toFixed(1) ?? '—'}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium ${getMeasureTextColor(fact.hos_driv_measure)}`}>
                        {fact.hos_driv_measure?.toFixed(1) ?? '—'}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium ${getMeasureTextColor(fact.unsafe_driv_measure)}`}>
                        {fact.unsafe_driv_measure?.toFixed(1) ?? '—'}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium ${getMeasureTextColor(fact.driv_fit_measure)}`}>
                        {fact.driv_fit_measure?.toFixed(1) ?? '—'}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium ${getMeasureTextColor(fact.contr_subst_measure)}`}>
                        {fact.contr_subst_measure?.toFixed(1) ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-900">{fact.insp_total ?? '—'}</td>
                      <td className="px-4 py-3 text-right text-slate-900">{fact.driver_insp_total ?? '—'}</td>
                      <td className="px-4 py-3 text-right text-slate-900">{fact.vehicle_insp_total ?? '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {fact.dq_oos_exceeds_insp && <span className="inline-block w-2 h-2 bg-red-500 rounded-full" title="OOS exceeds" />}
                          {fact.dq_viol_exceeds_insp && <span className="inline-block w-2 h-2 bg-amber-500 rounded-full" title="Viol exceeds" />}
                          {fact.dq_missing_denominator && <span className="inline-block w-2 h-2 bg-blue-500 rounded-full" title="Missing denom" />}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
