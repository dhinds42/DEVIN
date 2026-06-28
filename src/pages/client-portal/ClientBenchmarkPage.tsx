import { ChevronRight, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useTransportationModes } from '../../hooks/useEngineData';
import { BenchmarkComparisonEngine } from '../../components/engines/BenchmarkAndDataEngines';

export default function ClientBenchmarkPage() {
  const { data: modes } = useTransportationModes();
  const [selectedMode, setSelectedMode] = useState<string | undefined>();

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <span>Portal</span><ChevronRight size={11} /><span className="text-slate-600 font-medium">Benchmark Comparison</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Benchmark Comparison</h1>
            <p className="text-slate-500 mt-1 text-sm">
              See how your organisation compares to industry percentiles across key performance metrics.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-primary-50 border border-primary-200 rounded-xl px-3 py-2 shrink-0">
            <TrendingUp size={13} className="text-primary-600" />
            <span className="text-xs font-semibold text-primary-700">Live Benchmarks</span>
          </div>
        </div>
      </div>

      {/* Mode filter */}
      {modes.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setSelectedMode(undefined)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              !selectedMode ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Modes
          </button>
          {modes.map(m => (
            <button
              key={m.id}
              onClick={() => setSelectedMode(m.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize ${
                selectedMode === m.code ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {/* Engine renders all content from benchmark_metrics table */}
      <BenchmarkComparisonEngine transportationMode={selectedMode} />
    </div>
  );
}
