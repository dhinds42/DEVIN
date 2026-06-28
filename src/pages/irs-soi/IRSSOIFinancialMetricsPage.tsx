import { useState, useMemo } from 'react';
import { BarChart3, Search, Filter, TrendingUp, TrendingDown } from 'lucide-react';
import { useSOIFinancialFacts, computeFinancialRatios } from '../../hooks/useIRSSOI';

const RATIO_LABELS: Record<string, string> = {
  net_income_margin: 'Net Income Margin',
  deduction_ratio: 'Deduction Ratio',
  cogs_ratio: 'COGS Ratio',
  interest_burden_ratio: 'Interest Burden',
  net_worth_ratio: 'Net Worth Ratio',
  operating_ratio: 'Operating Ratio',
};

function RatioBar({ value, max }: { value: number | null; max: number }) {
  if (value === null) return <span className="text-slate-400 text-xs">—</span>;
  const pct = Math.min(Math.abs(value) / max * 100, 100);
  const isNeg = value < 0;
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 bg-slate-200 rounded-full h-1.5">
        <div className={`h-1.5 rounded-full ${isNeg ? 'bg-red-400' : 'bg-blue-400'}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-mono ${isNeg ? 'text-red-600' : 'text-slate-700'}`}>
        {value.toFixed(1)}%
      </span>
    </div>
  );
}

export default function IRSSOIFinancialMetricsPage() {
  const { facts, loading, stats } = useSOIFinancialFacts(2000);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const ratios = useMemo(() => computeFinancialRatios(facts), [facts]);

  const filtered = useMemo(() => {
    return ratios.filter(r => {
      if (yearFilter && String(r.year) !== yearFilter) return false;
      if (search && !r.industry_classification.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [ratios, search, yearFilter]);

  const maxValues = useMemo(() => ({
    net_income_margin: Math.max(1, ...filtered.map(r => Math.abs(r.net_income_margin ?? 0))),
    deduction_ratio: Math.max(1, ...filtered.map(r => Math.abs(r.deduction_ratio ?? 0))),
    cogs_ratio: Math.max(1, ...filtered.map(r => Math.abs(r.cogs_ratio ?? 0))),
    interest_burden_ratio: Math.max(1, ...filtered.map(r => Math.abs(r.interest_burden_ratio ?? 0))),
    net_worth_ratio: Math.max(1, ...filtered.map(r => Math.abs(r.net_worth_ratio ?? 0))),
    operating_ratio: Math.max(1, ...filtered.map(r => Math.abs(r.operating_ratio ?? 0))),
  }), [filtered]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Financial Metrics</h1>
          </div>
          <p className="text-slate-500 text-sm">IRS SOI-derived financial ratios by industry and year</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Industries</p>
          <p className="text-2xl font-bold text-slate-900">{stats.industries.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Tax Years</p>
          <p className="text-2xl font-bold text-slate-900">{stats.years.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Ratio Rows</p>
          <p className="text-2xl font-bold text-slate-900">{ratios.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Filtered</p>
          <p className="text-2xl font-bold text-blue-600">{filtered.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative min-w-56">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search industry..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="relative">
          <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select value={yearFilter} onChange={e => setYearFilter(e.target.value)}
            className="pl-9 pr-8 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            <option value="">All Years</option>
            {stats.years.map(y => <option key={y} value={String(y)}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-10 text-center">
          <BarChart3 size={28} className="mx-auto text-slate-300 mb-2" />
          <p className="text-slate-500">No financial data available. Upload a CSV from the Import Dashboard.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Industry</th>
                  <th className="px-4 py-3 text-center font-semibold">Year</th>
                  {Object.keys(RATIO_LABELS).map(k => (
                    <th key={k} className="px-4 py-3 text-left font-semibold">{RATIO_LABELS[k]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">{r.industry_classification}</td>
                    <td className="px-4 py-3 text-center text-slate-600 font-mono">{r.year}</td>
                    <td className="px-4 py-3">
                      <RatioBar value={r.net_income_margin} max={maxValues.net_income_margin} />
                    </td>
                    <td className="px-4 py-3">
                      <RatioBar value={r.deduction_ratio} max={maxValues.deduction_ratio} />
                    </td>
                    <td className="px-4 py-3">
                      <RatioBar value={r.cogs_ratio} max={maxValues.cogs_ratio} />
                    </td>
                    <td className="px-4 py-3">
                      <RatioBar value={r.interest_burden_ratio} max={maxValues.interest_burden_ratio} />
                    </td>
                    <td className="px-4 py-3">
                      <RatioBar value={r.net_worth_ratio} max={maxValues.net_worth_ratio} />
                    </td>
                    <td className="px-4 py-3">
                      <RatioBar value={r.operating_ratio} max={maxValues.operating_ratio} />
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
          <span className="font-semibold text-slate-700">Ratio Definitions:</span>
          {' '}Net Income Margin = Net Income / Total Receipts · Deduction Ratio = Total Deductions / Total Receipts · COGS Ratio = COGS / Total Receipts · Interest Burden = Interest Paid / Total Receipts · Net Worth Ratio = Net Worth / Total Assets · Operating Ratio = Total Deductions / Total Receipts
        </p>
      </div>
    </div>
  );
}
