import { useState, useMemo } from 'react';
import { Truck, Search, AlertTriangle } from 'lucide-react';
import { useCrashFacts, useBasicFacts } from '../../hooks/useFMCSA';

export default function FMCSACarrierSafetyPage() {
  const { facts: crashes, loading: crashLoading } = useCrashFacts();
  const { facts: basics, loading: basicsLoading } = useBasicFacts();
  const [dotSearch, setDotSearch] = useState('');

  const loading = crashLoading || basicsLoading;

  const carrierSummary = useMemo(() => {
    const allDots = new Set([...crashes.map(c => c.dot_number), ...basics.map(b => b.dot_number)]);
    return Array.from(allDots).map(dot => {
      const dotCrashes = crashes.filter(c => c.dot_number === dot);
      const dotBasics = basics.filter(b => b.dot_number === dot);
      const latestBasic = dotBasics[dotBasics.length - 1];

      const driverInsp = latestBasic?.driver_insp_total ?? 0;
      const vehicleInsp = latestBasic?.vehicle_insp_total ?? 0;

      const hasFatal = dotCrashes.some(c => (c.fatalities ?? 0) > 0);
      const driverOosRate = driverInsp > 0 ? ((latestBasic?.driver_oos_insp_total ?? 0) / driverInsp) * 100 : null;
      const vehicleOosRate = vehicleInsp > 0 ? ((latestBasic?.vehicle_oos_insp_total ?? 0) / vehicleInsp) * 100 : null;

      const dqIssues = dotBasics.filter(b => b.dq_oos_exceeds_insp || b.dq_viol_exceeds_insp || b.dq_missing_denominator).length;

      return {
        dot_number: dot,
        crashes: dotCrashes.length,
        fatal: dotCrashes.filter(c => (c.fatalities ?? 0) > 0).length,
        injury: dotCrashes.filter(c => (c.injuries ?? 0) > 0).length,
        towAway: dotCrashes.filter(c => c.tow_away).length,
        hazmat: dotCrashes.filter(c => c.hazmat_released).length,
        driverInsp: latestBasic?.driver_insp_total ?? 0,
        vehicleInsp: latestBasic?.vehicle_insp_total ?? 0,
        driverOos: latestBasic?.driver_oos_insp_total ?? 0,
        vehicleOos: latestBasic?.vehicle_oos_insp_total ?? 0,
        driverOosRate,
        vehicleOosRate,
        dqIssues,
        hasFatal,
      };
    }).sort((a, b) => (b.crashes !== 0 ? 1 : 0) - (a.crashes !== 0 ? 1 : 0));
  }, [crashes, basics]);

  const filtered = useMemo(() => {
    return carrierSummary.filter(c => !dotSearch || c.dot_number.includes(dotSearch));
  }, [carrierSummary, dotSearch]);

  const stats = useMemo(() => ({
    totalCarriers: carrierSummary.length,
    withCrashes: carrierSummary.filter(c => c.crashes > 0).length,
    withOos: carrierSummary.filter(c => c.driverOos > 0 || c.vehicleOos > 0).length,
    withDq: carrierSummary.filter(c => c.dqIssues > 0).length,
  }), [carrierSummary]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Truck size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">FMCSA Carrier Safety Summary</h1>
          </div>
          <p className="text-slate-500 text-sm">Aggregated crash and BASIC measure data per DOT number</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Carriers</p>
          <p className="text-2xl font-bold text-slate-900">{stats.totalCarriers}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Carriers with Crashes</p>
          <p className="text-2xl font-bold text-red-600">{stats.withCrashes}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Carriers with OOS Records</p>
          <p className="text-2xl font-bold text-amber-600">{stats.withOos}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Carriers with DQ Issues</p>
          <p className="text-2xl font-bold text-blue-600">{stats.withDq}</p>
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
          <p className="text-slate-600">No records found</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">DOT Number</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Crashes</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Fatal</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Injury</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Tow-Away</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Hazmat</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Driver Insp</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Veh Insp</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Driver OOS</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Veh OOS</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">DQ Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map(carrier => (
                  <tr key={carrier.dot_number} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-900 font-medium">{carrier.dot_number}</td>
                    <td className={`px-4 py-3 text-right ${carrier.crashes > 0 ? 'text-red-600 font-medium' : 'text-slate-900'}`}>
                      {carrier.crashes}
                    </td>
                    <td className={`px-4 py-3 text-right font-medium ${carrier.fatal > 0 ? 'bg-red-50 text-red-700' : 'text-slate-900'}`}>
                      {carrier.fatal}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">{carrier.injury}</td>
                    <td className="px-4 py-3 text-right text-slate-900">{carrier.towAway}</td>
                    <td className="px-4 py-3 text-right text-slate-900">{carrier.hazmat}</td>
                    <td className="px-4 py-3 text-right text-slate-900">{carrier.driverInsp}</td>
                    <td className="px-4 py-3 text-right text-slate-900">{carrier.vehicleInsp}</td>
                    <td className="px-4 py-3 text-right text-slate-900">{carrier.driverOos}</td>
                    <td className={`px-4 py-3 text-right font-medium ${carrier.vehicleOosRate && carrier.vehicleOosRate > 20 ? 'bg-amber-50 text-amber-700' : 'text-slate-900'}`}>
                      {carrier.vehicleOos}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${carrier.dqIssues > 0 ? 'bg-blue-100 text-blue-700' : 'text-slate-600'}`}>
                        {carrier.dqIssues}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
