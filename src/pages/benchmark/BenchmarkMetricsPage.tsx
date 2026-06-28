import { useState } from 'react';
import { BarChart2, Plus, Edit2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useBenchmarkMetrics } from '../../hooks/useBenchmarkData';
import {
  StatCard, StatusBadge, EmptyState, SectionHeader,
  PageWrapper, DataTable, SearchInput,
} from '../../components/benchmark/BenchmarkShared';
import PermissionGate from '../../components/auth/PermissionGate';
import type { BenchmarkMetric } from '../../types';

const DATA_TYPES = ['numeric', 'percentage', 'ratio', 'text'];

interface MetricForm {
  metric_key: string;
  metric_name: string;
  description: string;
  unit: string;
  data_type: string;
  higher_is_better: boolean;
  sort_order: number;
  status: string;
}

const DEFAULT_METRIC_FORM: MetricForm = {
  metric_key: '', metric_name: '', description: '', unit: '',
  data_type: 'numeric', higher_is_better: true, sort_order: 0, status: 'active',
};

export default function BenchmarkMetricsPage() {
  const { metrics, loading, updateMetric } = useBenchmarkMetrics();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<MetricForm>(DEFAULT_METRIC_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = metrics.filter(m => {
    const matchSearch = search === '' ||
      m.metric_name.toLowerCase().includes(search.toLowerCase()) ||
      m.metric_key.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || m.data_type === filterType;
    const matchStatus = filterStatus === 'all' || m.status === filterStatus;
    return matchSearch && matchType && matchStatus;
  });

  const openEdit = (m: BenchmarkMetric) => {
    setEditId(m.id);
    setForm({
      metric_key: m.metric_key,
      metric_name: m.metric_name,
      description: m.description ?? '',
      unit: m.unit ?? '',
      data_type: m.data_type,
      higher_is_better: m.higher_is_better,
      sort_order: m.sort_order,
      status: m.status,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.metric_key.trim() || !form.metric_name.trim()) {
      setError('Key and Name are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: Partial<BenchmarkMetric> = {
        metric_key: form.metric_key.trim(),
        metric_name: form.metric_name.trim(),
        description: form.description || undefined,
        unit: form.unit || undefined,
        data_type: form.data_type as BenchmarkMetric['data_type'],
        higher_is_better: form.higher_is_better,
        sort_order: form.sort_order,
        status: form.status as BenchmarkMetric['status'],
      };
      if (editId) await updateMetric(editId, payload);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save metric.');
    } finally {
      setSaving(false);
    }
  };

  const activeCount = metrics.filter(m => m.status === 'active').length;
  const percentageCount = metrics.filter(m => m.data_type === 'percentage').length;
  const numericCount = metrics.filter(m => m.data_type === 'numeric').length;

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Metrics"
        description="Individual KPIs tracked and compared across transportation businesses."
        action={
          <PermissionGate permission="benchmark:create">
            <button onClick={() => { setEditId(null); setForm(DEFAULT_METRIC_FORM); setError(null); setModalOpen(true); }} className="btn-primary gap-2">
              <Plus size={18} />
              Add Metric
            </button>
          </PermissionGate>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Metrics" value={metrics.length} icon={BarChart2} iconBg="bg-success-100" iconColor="text-success-600" accent />
        <StatCard title="Active" value={activeCount} icon={BarChart2} iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="Numeric" value={numericCount} icon={TrendingUp} iconBg="bg-accent-100" iconColor="text-accent-600" />
        <StatCard title="Percentage" value={percentageCount} icon={Minus} iconBg="bg-navy-100" iconColor="text-navy-500" />
      </div>

      {/* Data type distribution */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-navy-900 mb-3">Metric Types Distribution</h3>
        <div className="flex gap-3 flex-wrap">
          {DATA_TYPES.map(type => {
            const count = metrics.filter(m => m.data_type === type).length;
            const pct = metrics.length > 0 ? Math.round((count / metrics.length) * 100) : 0;
            return (
              <div key={type} className="flex-1 min-w-[120px] p-4 bg-navy-50 rounded-xl">
                <p className="text-2xl font-bold text-navy-900">{count}</p>
                <p className="text-xs font-medium text-navy-600 capitalize mt-0.5">{type}</p>
                <div className="mt-2 h-1.5 bg-navy-200 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-navy-400 mt-1">{pct}%</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search metrics…" />
        <div className="flex gap-2 flex-wrap">
          <select className="input-field py-2 text-sm max-w-[160px]" value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="all">All Types</option>
            {DATA_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
          <select className="input-field py-2 text-sm max-w-[160px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="deprecated">Deprecated</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <DataTable
        headers={['Metric', 'Key', 'Type', 'Unit', 'Direction', 'Status', 'Actions']}
        loading={loading}
        rows={8}
      >
        {filtered.length === 0 && !loading ? (
          <tr>
            <td colSpan={7}>
              <EmptyState
                icon={BarChart2}
                title="No metrics found"
                description="Metrics are defined per benchmark category and source."
              />
            </td>
          </tr>
        ) : (
          filtered.map(metric => (
            <>
              <tr
                key={metric.id}
                className="hover:bg-navy-50/50 transition-colors cursor-pointer"
                onClick={() => setExpandedId(expandedId === metric.id ? null : metric.id)}
              >
                <td className="px-6 py-4">
                  <p className="font-medium text-navy-900">{metric.metric_name}</p>
                  {metric.description && expandedId !== metric.id && (
                    <p className="text-xs text-navy-400 mt-0.5 max-w-xs truncate">{metric.description}</p>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className="font-mono text-xs bg-navy-100 text-navy-700 px-2 py-1 rounded">
                    {metric.metric_key}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-medium capitalize text-navy-600 bg-navy-100 px-2 py-0.5 rounded">
                    {metric.data_type}
                  </span>
                </td>
                <td className="px-6 py-4 text-navy-500 text-sm">{metric.unit ?? '—'}</td>
                <td className="px-6 py-4">
                  {metric.higher_is_better ? (
                    <span className="flex items-center gap-1 text-success-600 text-xs font-medium">
                      <TrendingUp size={13} /> Higher Better
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-warning-600 text-xs font-medium">
                      <TrendingDown size={13} /> Lower Better
                    </span>
                  )}
                </td>
                <td className="px-6 py-4"><StatusBadge status={metric.status} /></td>
                <td className="px-6 py-4">
                  <PermissionGate permission="benchmark:update">
                    <button
                      onClick={e => { e.stopPropagation(); openEdit(metric); }}
                      className="p-1.5 text-navy-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      <Edit2 size={15} />
                    </button>
                  </PermissionGate>
                </td>
              </tr>
              {expandedId === metric.id && (
                <tr className="bg-navy-50/50">
                  <td colSpan={7} className="px-6 py-3">
                    <div className="text-sm text-navy-700">
                      {metric.description && <p className="mb-1"><strong>Description:</strong> {metric.description}</p>}
                      <p><strong>Category:</strong> {(metric as { benchmark_categories?: { name?: string } }).benchmark_categories?.name ?? '—'}</p>
                      <p className="mt-1"><strong>Sort Order:</strong> {metric.sort_order}</p>
                    </div>
                  </td>
                </tr>
              )}
            </>
          ))
        )}
      </DataTable>

      {/* Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="p-6 border-b border-navy-100">
              <h2 className="text-lg font-semibold text-navy-900">{editId ? 'Edit Metric' : 'Add Metric'}</h2>
            </div>
            <div className="p-6 space-y-4">
              {error && <div className="bg-error-50 border border-error-200 rounded-lg p-3 text-sm text-error-700">{error}</div>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Metric Name <span className="text-error-500">*</span></label>
                  <input className="input-field" value={form.metric_name} onChange={e => setForm(f => ({ ...f, metric_name: e.target.value }))} />
                </div>
                <div>
                  <label className="input-label">Metric Key <span className="text-error-500">*</span></label>
                  <input className="input-field font-mono" value={form.metric_key} onChange={e => setForm(f => ({ ...f, metric_key: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="input-label">Description</label>
                <textarea className="input-field resize-none" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Data Type</label>
                  <select className="input-field" value={form.data_type} onChange={e => setForm(f => ({ ...f, data_type: e.target.value }))}>
                    {DATA_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Unit</label>
                  <input className="input-field" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="%, $, days…" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="hib"
                  checked={form.higher_is_better}
                  onChange={e => setForm(f => ({ ...f, higher_is_better: e.target.checked }))}
                  className="w-4 h-4 rounded border-navy-300 text-primary-600"
                />
                <label htmlFor="hib" className="text-sm font-medium text-navy-700">Higher value is better</label>
              </div>
              <div>
                <label className="input-label">Status</label>
                <select className="input-field" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="deprecated">Deprecated</option>
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-navy-100 flex gap-3 justify-end">
              <button onClick={() => setModalOpen(false)} className="btn-ghost" disabled={saving}>Cancel</button>
              <button onClick={handleSave} className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Metric'}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
