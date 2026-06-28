import { useState } from 'react';
import {
  Fuel, BarChart3, Leaf, Zap, AlertTriangle, CheckCircle, Activity,
  Database, Globe, TrendingDown, TrendingUp, ChevronDown, ChevronRight,
  FlaskConical, BookOpen, Layers, RefreshCw, ExternalLink, Info, X,
} from 'lucide-react';
import {
  useFuelBenchmarkSources, useFuelFactors, useFuelBaselines,
  useFuelPerformanceMetrics, calculateFuelScore,
  type ScoringMode, type FuelScoreInput,
} from '../../hooks/useFuelBenchmarkEngine';

// ── Constants ─────────────────────────────────────────────────────────────────

const FUEL_TYPES = ['diesel','renewable_diesel','biodiesel_b100','gasoline','cng','lng','propane','hydrogen','electricity','jet_fuel','bunker_fuel_hfo','vlsfo'];
const SCORING_MODES: { value: ScoringMode; label: string; desc: string }[] = [
  { value: 'fuel_only',       label: 'Fuel Only',          desc: 'Fuel intensity & cost metrics only' },
  { value: 'fuel_co2',        label: 'Fuel + CO2',         desc: 'Adds CO2 intensity scoring' },
  { value: 'fuel_co2_nox_pm', label: 'Fuel + CO2 + NOx/PM', desc: 'Full suite with air quality proxies' },
];

const ENGINE_CONNECTIONS = [
  { name: 'Scoring Engine',         path: '/engines/scoring',        icon: BarChart3,   color: 'text-blue-600',    bg: 'bg-blue-50' },
  { name: 'Benchmark Engine',       path: '/benchmarks',             icon: Database,    color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { name: 'Normalization Engine',   path: '/engines/normalization',  icon: Layers,      color: 'text-amber-600',   bg: 'bg-amber-50' },
  { name: 'Report Engine',          path: '/engines/report',         icon: BookOpen,    color: 'text-violet-600',  bg: 'bg-violet-50' },
  { name: 'Source Audit Dashboard', path: '/benchmarks/source-audit', icon: FlaskConical, color: 'text-sky-600',  bg: 'bg-sky-50' },
  { name: 'Data Quality Agent',     path: '/benchmarks/quality-engine', icon: CheckCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
];

const TABS = ['Overview','Sources','Emission Factors','Energy Factors','Baselines','Score Calculator'] as const;
type Tab = typeof TABS[number];

// ── Helpers ───────────────────────────────────────────────────────────────────

function ScorePill({ score, size = 'sm' }: { score: number; size?: 'sm' | 'lg' }) {
  const color = score >= 85 ? 'bg-emerald-100 text-emerald-700' :
                score >= 70 ? 'bg-blue-100 text-blue-700' :
                score >= 50 ? 'bg-amber-100 text-amber-700' :
                              'bg-red-100 text-red-700';
  return (
    <span className={`inline-block font-bold rounded-full ${color} ${size === 'lg' ? 'text-3xl px-5 py-2' : 'text-sm px-2.5 py-0.5'}`}>
      {score}
    </span>
  );
}

function StatCard({ label, value, unit, color, icon: Icon, sub }:
  { label: string; value: string | number; unit?: string; color?: string; icon?: React.ElementType; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3">
      {Icon && (
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${color?.replace('text-', 'bg-')?.replace('-600', '-50') ?? 'bg-blue-50'}`}>
          <Icon size={18} className={color ?? 'text-blue-600'} />
        </div>
      )}
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className={`text-xl font-bold ${color ?? 'text-slate-900'}`}>{value}{unit && <span className="text-sm font-normal text-slate-400 ml-1">{unit}</span>}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Tab: Overview ─────────────────────────────────────────────────────────────

function OverviewTab({ sourcesCount, emissionCount, energyCount, baselineCount }: {
  sourcesCount: number; emissionCount: number; energyCount: number; baselineCount: number;
}) {
  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Benchmark Sources" value={sourcesCount} icon={Globe}       color="text-blue-600" />
        <StatCard label="Emission Factors"  value={emissionCount} icon={Leaf}        color="text-emerald-600" />
        <StatCard label="Energy Factors"    value={energyCount}   icon={Zap}         color="text-amber-600" />
        <StatCard label="Vehicle Baselines" value={baselineCount} icon={BarChart3}   color="text-violet-600" />
      </div>

      {/* Engine connections */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
          <Activity size={15} className="text-slate-500" /> Connected Engines & Modules
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ENGINE_CONNECTIONS.map(c => {
            const Icon = c.icon;
            return (
              <div key={c.name} className={`flex items-center gap-3 p-3 rounded-xl border border-slate-200 ${c.bg}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${c.bg}`}>
                  <Icon size={16} className={c.color} />
                </div>
                <span className={`text-xs font-semibold ${c.color}`}>{c.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scoring modes */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 mb-4">Scoring Modes</h3>
        <div className="space-y-3">
          {SCORING_MODES.map(m => (
            <div key={m.value} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <CheckCircle size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-800">{m.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{m.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="flex items-start gap-2">
            <Info size={14} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-700">
              <strong>Aggregation Rule:</strong> Never average trip intensities directly. Always aggregate
              total numerator (gallons/energy/emissions) and total denominator (miles) first, then calculate intensity.
              Disabled metrics automatically renormalize composite weights.
            </p>
          </div>
        </div>
      </div>

      {/* Supported fuel types */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 mb-3">Supported Fuel Types</h3>
        <div className="flex flex-wrap gap-2">
          {FUEL_TYPES.map(f => (
            <span key={f} className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-medium border border-slate-200">
              {f.replace(/_/g, ' ').toUpperCase()}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Tab: Sources ──────────────────────────────────────────────────────────────

function SourcesTab() {
  const { sources, loading, refresh } = useFuelBenchmarkSources();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const byCategory = sources.reduce<Record<string, typeof sources>>((acc, s) => {
    const cat = s.tbhi_category ?? 'General';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {});

  if (loading) return <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">{sources.length} fuel benchmark sources across {Object.keys(byCategory).length} categories</p>
        <button className="btn-secondary text-sm flex items-center gap-1.5" onClick={refresh}><RefreshCw size={13} />Refresh</button>
      </div>
      {Object.entries(byCategory).map(([cat, items]) => {
        const isOpen = !collapsed.has(cat);
        return (
          <div key={cat} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <button className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              onClick={() => setCollapsed(p => { const n = new Set(p); n.has(cat) ? n.delete(cat) : n.add(cat); return n; })}>
              <div className="flex items-center gap-3">
                {isOpen ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
                <span className="text-sm font-semibold text-slate-900">{cat}</span>
              </div>
              <span className="text-xs text-slate-400">{items.length} sources</span>
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 divide-y divide-slate-50">
                {items.map(s => (
                  <div key={s.source_id} className="px-5 py-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900">{s.source_name}</span>
                        {s.api_key_required && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">API Key</span>
                        )}
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">{s.data_format?.toUpperCase()}</span>
                        {s.update_frequency && (
                          <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-medium">{s.update_frequency}</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{s.publisher}</p>
                      {s.notes && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{s.notes}</p>}
                      {s.fuel_types_supported && s.fuel_types_supported.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {s.fuel_types_supported.slice(0, 5).map(f => (
                            <span key={f} className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">{f.replace(/_/g,' ')}</span>
                          ))}
                          {s.fuel_types_supported.length > 5 && (
                            <span className="text-[10px] text-slate-400">+{s.fuel_types_supported.length - 5} more</span>
                          )}
                        </div>
                      )}
                    </div>
                    {s.website_url && (
                      <a href={s.website_url} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-blue-50 rounded text-blue-400 flex-shrink-0">
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Tab: Emission Factors ─────────────────────────────────────────────────────

function EmissionFactorsTab() {
  const { emissionFactors, loading } = useFuelFactors();
  const [showWTW, setShowWTW] = useState(false);

  const filtered = emissionFactors.filter(f => showWTW ? f.well_to_wheel_flag : f.tank_to_wheel_flag);

  if (loading) return <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <button className={`btn-sm ${!showWTW ? 'btn-primary' : 'btn-secondary'} text-sm`} onClick={() => setShowWTW(false)}>
          Tank-to-Wheel (TTW)
        </button>
        <button className={`btn-sm ${showWTW ? 'btn-primary' : 'btn-secondary'} text-sm`} onClick={() => setShowWTW(true)}>
          Well-to-Wheel (WTW)
        </button>
        <span className="text-xs text-slate-400">{filtered.length} factors shown</span>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Fuel Type','Region','CO2 (kg/unit)','CH4 (kg/unit)','N2O (kg/unit)','NOx (kg/unit)','PM (kg/unit)','Unit Basis','Source','Year'].map(h => (
                  <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(f => (
                <tr key={f.factor_id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-3 py-2.5 font-medium text-slate-900 whitespace-nowrap">{f.fuel_type.replace(/_/g,' ')}</td>
                  <td className="px-3 py-2.5 text-slate-500">{f.region}</td>
                  <td className="px-3 py-2.5 font-mono text-sm text-emerald-700">{f.co2_factor?.toFixed(3)}</td>
                  <td className="px-3 py-2.5 font-mono text-sm text-slate-600">{f.ch4_factor?.toFixed(6)}</td>
                  <td className="px-3 py-2.5 font-mono text-sm text-slate-600">{f.n2o_factor?.toFixed(6)}</td>
                  <td className="px-3 py-2.5 font-mono text-sm text-amber-700">{f.nox_factor?.toFixed(6)}</td>
                  <td className="px-3 py-2.5 font-mono text-sm text-rose-700">{f.pm_factor?.toFixed(7)}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-400">{f.unit_basis}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{f.source_name}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-400">{f.effective_year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Tab: Energy Factors ───────────────────────────────────────────────────────

function EnergyFactorsTab() {
  const { energyFactors, loading } = useFuelFactors();

  if (loading) return <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {['Fuel Type','Region','Energy Basis','LHV','HHV','Unit','Source','Year'].map(h => (
                <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {energyFactors.map(f => (
              <tr key={f.factor_id} className="hover:bg-slate-50 transition-colors">
                <td className="px-3 py-2.5 font-medium text-slate-900">{f.fuel_type.replace(/_/g,' ')}</td>
                <td className="px-3 py-2.5 text-slate-500">{f.region}</td>
                <td className="px-3 py-2.5 text-xs text-slate-400">{f.energy_basis}</td>
                <td className="px-3 py-2.5 font-mono text-sm text-amber-700">{f.lhv_value?.toLocaleString()}</td>
                <td className="px-3 py-2.5 font-mono text-sm text-blue-600">{f.hhv_value?.toLocaleString()}</td>
                <td className="px-3 py-2.5 text-xs text-slate-400">{f.unit}</td>
                <td className="px-3 py-2.5 text-xs text-slate-500">{f.source_name}</td>
                <td className="px-3 py-2.5 text-xs text-slate-400">{f.effective_year}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Tab: Baselines ────────────────────────────────────────────────────────────

function BaselinesTab() {
  const { byClass, loading } = useFuelBaselines();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  if (loading) return <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>;

  return (
    <div className="space-y-4">
      {Object.entries(byClass).map(([cls, items]) => {
        const isOpen = !collapsed.has(cls);
        return (
          <div key={cls} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <button className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              onClick={() => setCollapsed(p => { const n = new Set(p); n.has(cls) ? n.delete(cls) : n.add(cls); return n; })}>
              <div className="flex items-center gap-3">
                {isOpen ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
                <span className="text-sm font-semibold text-slate-900">{cls}</span>
              </div>
              <span className="text-xs text-slate-400">{items.length} metrics</span>
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      {['Metric','Fuel','Route','P50','P75','P80','P90','Unit','Confidence','Source'].map(h => (
                        <th key={h} className="text-left px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {items.map(b => (
                      <tr key={b.baseline_id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-3 py-2 text-slate-800 font-medium text-xs">{b.metric_name.replace(/_/g,' ')}</td>
                        <td className="px-3 py-2 text-xs text-slate-500">{b.fuel_type.replace(/_/g,' ')}</td>
                        <td className="px-3 py-2 text-xs text-slate-400">{b.route_category ?? '—'}</td>
                        <td className="px-3 py-2 font-mono text-xs text-blue-700">{b.p50_value?.toFixed(4)}</td>
                        <td className="px-3 py-2 font-mono text-xs text-slate-600">{b.p75_value?.toFixed(4)}</td>
                        <td className="px-3 py-2 font-mono text-xs text-slate-600">{b.p80_value?.toFixed(4)}</td>
                        <td className="px-3 py-2 font-mono text-xs text-amber-700">{b.p90_value?.toFixed(4)}</td>
                        <td className="px-3 py-2 text-xs text-slate-400">{b.unit}</td>
                        <td className="px-3 py-2 text-xs">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${b.confidence_score >= 9 ? 'bg-emerald-100 text-emerald-700' : b.confidence_score >= 8 ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                            {b.confidence_score}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-400">{b.source_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Tab: Score Calculator ─────────────────────────────────────────────────────

function ScoreCalculatorTab() {
  const [input, setInput] = useState<FuelScoreInput>({
    totalGallons: 0, totalMiles: 0, mode: 'fuel_co2', fuelType: 'diesel',
  });
  const [result, setResult] = useState<ReturnType<typeof calculateFuelScore> | null>(null);

  const run = () => {
    if (input.totalGallons > 0 && input.totalMiles > 0) {
      setResult(calculateFuelScore(input));
    }
  };

  const set = (k: keyof FuelScoreInput, v: unknown) => setInput(p => ({ ...p, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
          <FlaskConical size={15} className="text-slate-500" /> Fuel & Emissions Score Calculator
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <label className="input-label">Total Gallons Used</label>
            <input type="number" className="input-field" value={input.totalGallons || ''} onChange={e => set('totalGallons', Number(e.target.value))} placeholder="e.g. 50000" />
          </div>
          <div>
            <label className="input-label">Total Miles Traveled</label>
            <input type="number" className="input-field" value={input.totalMiles || ''} onChange={e => set('totalMiles', Number(e.target.value))} placeholder="e.g. 300000" />
          </div>
          <div>
            <label className="input-label">Total Fuel Cost ($)</label>
            <input type="number" className="input-field" value={input.totalFuelCostUsd || ''} onChange={e => set('totalFuelCostUsd', Number(e.target.value))} placeholder="e.g. 187500" />
          </div>
          <div>
            <label className="input-label">Fuel Type</label>
            <select className="input-field" value={input.fuelType ?? 'diesel'} onChange={e => set('fuelType', e.target.value)}>
              {FUEL_TYPES.map(f => <option key={f} value={f}>{f.replace(/_/g,' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Scoring Mode</label>
            <select className="input-field" value={input.mode ?? 'fuel_co2'} onChange={e => set('mode', e.target.value as ScoringMode)}>
              {SCORING_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700">
          <strong>Aggregation Rule Applied:</strong> Fuel intensity = total gallons / total miles (not an average of trip intensities).
          CO2 intensity = fuel intensity x emission factor. Weights auto-renormalize by scoring mode.
        </div>

        <div className="mt-4 flex justify-end">
          <button className="btn-primary flex items-center gap-2" onClick={run} disabled={!input.totalGallons || !input.totalMiles}>
            <Activity size={15} /> Calculate Scores
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-700">Score Results</h3>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className={`px-2 py-0.5 rounded-full font-medium text-[10px] ${result.confidence === 'high' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {result.confidence.toUpperCase()} confidence
              </span>
              <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase">{result.mode.replace(/_/g,' ')}</span>
            </div>
          </div>

          {/* Composite score */}
          <div className="flex items-center gap-5 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-center">
              <p className="text-xs text-slate-500 mb-1">Composite Score</p>
              <ScorePill score={result.compositeScore} size="lg" />
            </div>
            <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center">
                <p className="text-xs text-slate-500">Fuel Score</p>
                <ScorePill score={result.fuelScore} />
              </div>
              {result.mode !== 'fuel_only' && (
                <div className="text-center">
                  <p className="text-xs text-slate-500">CO2 Score</p>
                  <ScorePill score={result.co2Score} />
                </div>
              )}
              {result.mode === 'fuel_co2_nox_pm' && (
                <>
                  <div className="text-center">
                    <p className="text-xs text-slate-500">NOx Score</p>
                    <ScorePill score={result.noxScore} />
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-500">PM Score</p>
                    <ScorePill score={result.pmScore} />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Intensity metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {result.fuelIntensity != null && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">Fuel Intensity</p>
                <p className="text-lg font-bold text-blue-700">{result.fuelIntensity.toFixed(4)} <span className="text-xs font-normal text-slate-400">gal/mi</span></p>
                <p className="text-xs text-slate-400">Benchmark P50: 0.1580</p>
                {result.fuelVariance != null && (
                  <p className={`text-xs font-medium mt-0.5 flex items-center gap-1 ${result.fuelVariance < 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {result.fuelVariance < 0 ? <TrendingDown size={10} /> : <TrendingUp size={10} />}
                    {result.fuelVariance > 0 ? '+' : ''}{result.fuelVariance.toFixed(4)} vs P50
                  </p>
                )}
              </div>
            )}
            {result.co2Intensity != null && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">CO2 Intensity</p>
                <p className="text-lg font-bold text-emerald-700">{result.co2Intensity.toFixed(3)} <span className="text-xs font-normal text-slate-400">kg CO2/mi</span></p>
                <p className="text-xs text-slate-400">Benchmark P50: 1.608</p>
              </div>
            )}
            {result.fuelCostPerMile != null && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">Fuel Cost Per Mile</p>
                <p className="text-lg font-bold text-amber-700">${result.fuelCostPerMile.toFixed(3)} <span className="text-xs font-normal text-slate-400">/mi</span></p>
                <p className="text-xs text-slate-400">Benchmark P50: $0.595</p>
              </div>
            )}
            {result.noxProxy != null && result.mode === 'fuel_co2_nox_pm' && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">NOx Proxy</p>
                <p className="text-lg font-bold text-orange-700">{(result.noxProxy * 1e6).toFixed(2)} <span className="text-xs font-normal text-slate-400">μg/mi</span></p>
              </div>
            )}
            {result.pmProxy != null && result.mode === 'fuel_co2_nox_pm' && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">PM2.5 Proxy</p>
                <p className="text-lg font-bold text-rose-700">{(result.pmProxy * 1e9).toFixed(2)} <span className="text-xs font-normal text-slate-400">ng/mi</span></p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function FuelEmissionsEnginePage() {
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const { sources } = useFuelBenchmarkSources();
  const { emissionFactors, energyFactors } = useFuelFactors();
  const { baselines } = useFuelBaselines();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Fuel size={20} className="text-white" />
            </div>
            Fuel & Emissions Benchmark Engine
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Fuel cost, efficiency, energy intensity, emissions, and decarbonization benchmarking across all transport modes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-semibold border border-emerald-200">
            Phase 24
          </span>
          <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium border border-slate-200">
            TBHI Engine v1.0
          </span>
        </div>
      </div>

      {/* Quick stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-emerald-600 text-white rounded-xl p-4">
          <p className="text-xs text-emerald-100">Benchmark Sources</p>
          <p className="text-2xl font-bold">{sources.length}</p>
        </div>
        <div className="bg-blue-600 text-white rounded-xl p-4">
          <p className="text-xs text-blue-100">Emission Factors</p>
          <p className="text-2xl font-bold">{emissionFactors.length}</p>
        </div>
        <div className="bg-amber-600 text-white rounded-xl p-4">
          <p className="text-xs text-amber-100">Energy Factors</p>
          <p className="text-2xl font-bold">{energyFactors.length}</p>
        </div>
        <div className="bg-violet-600 text-white rounded-xl p-4">
          <p className="text-xs text-violet-100">Vehicle Baselines</p>
          <p className="text-2xl font-bold">{baselines.length}</p>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-5">
          {activeTab === 'Overview' && (
            <OverviewTab
              sourcesCount={sources.length}
              emissionCount={emissionFactors.length}
              energyCount={energyFactors.length}
              baselineCount={baselines.length}
            />
          )}
          {activeTab === 'Sources'           && <SourcesTab />}
          {activeTab === 'Emission Factors'  && <EmissionFactorsTab />}
          {activeTab === 'Energy Factors'    && <EnergyFactorsTab />}
          {activeTab === 'Baselines'         && <BaselinesTab />}
          {activeTab === 'Score Calculator'  && <ScoreCalculatorTab />}
        </div>
      </div>
    </div>
  );
}
