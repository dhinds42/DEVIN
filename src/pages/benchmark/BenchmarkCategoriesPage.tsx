import { useState } from 'react';
import { GitBranch, Plus, Search, Filter } from 'lucide-react';
import { useBenchmarkCategories } from '../../hooks/useBenchmarkData';
import { useBenchmarkSources } from '../../hooks/useBenchmarkSources';
import {
  StatCard, StatusBadge, EmptyState, SectionHeader,
  PageWrapper, DataTable, SearchInput,
} from '../../components/benchmark/BenchmarkShared';
import { ASSESSMENT_CATEGORY_LABELS, type AssessmentCategory } from '../../types';

const CATEGORY_COLORS: Record<string, string> = {
  operations: 'bg-blue-100 text-blue-700',
  financial_performance: 'bg-green-100 text-green-700',
  fleet_management: 'bg-orange-100 text-orange-700',
  compliance: 'bg-red-100 text-red-700',
  safety: 'bg-rose-100 text-rose-700',
  workforce: 'bg-purple-100 text-purple-700',
  technology: 'bg-cyan-100 text-cyan-700',
  customer_performance: 'bg-teal-100 text-teal-700',
  profitability: 'bg-emerald-100 text-emerald-700',
  leadership: 'bg-indigo-100 text-indigo-700',
  growth_readiness: 'bg-amber-100 text-amber-700',
  business_resilience: 'bg-slate-100 text-slate-700',
};

export default function BenchmarkCategoriesPage() {
  const { categories, loading } = useBenchmarkCategories();
  const { sources } = useBenchmarkSources();
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filtered = categories.filter(c => {
    const matchSearch = search === '' ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase());
    const matchSource = filterSource === 'all' || c.source_id === filterSource;
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchSearch && matchSource && matchStatus;
  });

  const activeCount = categories.filter(c => c.status === 'active').length;
  const sourceCount = new Set(categories.map(c => c.source_id)).size;
  const categoryTypeCount = new Set(categories.map(c => c.category)).size;

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Categories"
        description="Organizational categories grouping benchmark metrics by domain area."
        action={
          <button className="btn-primary gap-2" disabled>
            <Plus size={18} />
            Add Category
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Categories" value={categories.length} icon={GitBranch} iconBg="bg-accent-100" iconColor="text-accent-600" accent />
        <StatCard title="Active" value={activeCount} icon={GitBranch} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Unique Domains" value={categoryTypeCount} icon={Filter} iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="Sources Covered" value={sourceCount} icon={Search} iconBg="bg-navy-100" iconColor="text-navy-500" />
      </div>

      {/* Category Domain Summary */}
      <div className="card p-6">
        <h2 className="text-sm font-semibold text-navy-900 mb-4">Coverage by Domain</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {Object.entries(ASSESSMENT_CATEGORY_LABELS).map(([key, label]) => {
            const count = categories.filter(c => c.category === key).length;
            return (
              <div key={key} className={`rounded-xl p-3 ${count > 0 ? 'bg-primary-50 border border-primary-200' : 'bg-navy-50 border border-navy-100'}`}>
                <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold mb-2 ${CATEGORY_COLORS[key] ?? 'bg-navy-100 text-navy-700'}`}>
                  {key.replace(/_/g, ' ').toUpperCase()}
                </span>
                <p className="text-lg font-bold text-navy-900">{count}</p>
                <p className="text-xs text-navy-500 truncate">{label}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search categories…" />
        <div className="flex gap-2 items-center flex-wrap">
          <select
            className="input-field py-2 text-sm max-w-[180px]"
            value={filterSource}
            onChange={e => setFilterSource(e.target.value)}
          >
            <option value="all">All Sources</option>
            {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select
            className="input-field py-2 text-sm max-w-[160px]"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="deprecated">Deprecated</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <DataTable
        headers={['Category', 'Domain', 'Source', 'Weight', 'Sort Order', 'Status']}
        loading={loading}
        rows={8}
      >
        {filtered.length === 0 && !loading ? (
          <tr>
            <td colSpan={6}>
              <EmptyState
                icon={GitBranch}
                title="No categories found"
                description="Benchmark categories are created when you import data or configure benchmark sources."
              />
            </td>
          </tr>
        ) : (
          filtered.map(cat => {
            const src = sources.find(s => s.id === cat.source_id);
            return (
              <tr key={cat.id} className="hover:bg-navy-50/50 transition-colors">
                <td className="px-6 py-4">
                  <p className="font-medium text-navy-900">{cat.name}</p>
                  {cat.description && (
                    <p className="text-xs text-navy-400 mt-0.5 max-w-xs truncate">{cat.description}</p>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${CATEGORY_COLORS[cat.category] ?? 'bg-navy-100 text-navy-700'}`}>
                    {ASSESSMENT_CATEGORY_LABELS[cat.category as AssessmentCategory] ?? cat.category}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {src ? (
                    <span className="font-mono text-xs font-semibold bg-navy-100 text-navy-700 px-2 py-1 rounded">
                      {src.code}
                    </span>
                  ) : <span className="text-navy-300 text-xs">—</span>}
                </td>
                <td className="px-6 py-4 text-navy-700 font-semibold">{cat.weight.toFixed(1)}×</td>
                <td className="px-6 py-4 text-navy-500 text-xs">{cat.sort_order}</td>
                <td className="px-6 py-4">
                  <StatusBadge status={cat.status} />
                </td>
              </tr>
            );
          })
        )}
      </DataTable>
    </PageWrapper>
  );
}
