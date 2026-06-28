import { BarChart3, TrendingUp, ExternalLink } from 'lucide-react';

const BENCHMARK_SOURCES = [
  { name: 'FMCSA', description: 'Federal Motor Carrier Safety Administration — safety and compliance data', url: '#' },
  { name: 'BLS', description: 'Bureau of Labor Statistics — workforce and employment data', url: '#' },
  { name: 'FRED', description: 'Federal Reserve Economic Data — financial and economic indicators', url: '#' },
  { name: 'Census', description: 'U.S. Census Bureau — industry and market data', url: '#' },
  { name: 'BEA', description: 'Bureau of Economic Analysis — GDP and economic performance', url: '#' },
  { name: 'NHTSA', description: 'National Highway Traffic Safety Administration — vehicle safety data', url: '#' },
];

export default function BenchmarksPage() {
  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Industry Benchmarks</h1>
        <p className="text-navy-500 mt-1">
          Compare your health scores against industry standards and peer performance data.
        </p>
      </div>

      {/* Data Sources */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-navy-900 mb-4">Data Sources</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BENCHMARK_SOURCES.map((source) => (
            <div
              key={source.name}
              className="p-4 rounded-lg border border-navy-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-navy-900">{source.name}</h3>
                  <p className="text-sm text-navy-500 mt-1">{source.description}</p>
                </div>
                <ExternalLink size={16} className="text-navy-400" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Placeholder */}
      <div className="card p-12 text-center">
        <BarChart3 size={48} className="mx-auto text-navy-300 mb-4" />
        <h3 className="text-lg font-semibold text-navy-700">Benchmark Comparison Engine</h3>
        <p className="text-navy-500 mt-2 max-w-md mx-auto">
          Complete an assessment to unlock benchmark comparisons. Your scores will be compared against
          industry percentiles from authoritative data sources.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2 text-primary-600">
          <TrendingUp size={18} />
          <span className="text-sm font-medium">Coming with your first completed assessment</span>
        </div>
      </div>
    </div>
  );
}
