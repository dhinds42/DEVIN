import { useState, useMemo } from 'react';
import {
  Database, Plus, Edit2, Search, ChevronDown, ChevronRight,
  AlertCircle, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { useMetricCatalog, type MetricCatalogEntry } from '../../hooks/useTenantManagement';

const POLICY_COLOR: Record<string, string> = {
  error: 'bg-red-50 text-red-700 border-red-200',
  warn_and_use_fallback: 'bg-amber-50 text-amber-700 border-amber-200',
  use_fallback: 'bg-blue-50 text-blue-700 border-blue-200',
  skip: 'bg-slate-100 text-slate-500 border-slate-200',
};

const EMPTY: Partial<MetricCatalogEntry> = {
  metric_slug: '', metric_name: '', metric_group: '',
  unit: '', description: '', numerator_field: '', denominator_field: '',
  missing_denominator_policy: 'error', is_ratio_metric: false, active_status: true,
};

export default function MetricCatalogPage() {
  const { metrics, loading, saving, byGroup, create, update } = useMetricCatalog();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [policyFilter, setPolicyFilter] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: Partial<MetricCatalogEntry> }>({ open: false, mode: 'add', data: EMPTY });
  const [error, setError] = useState('');

  const groups = Object.keys(byGroup);

  const filtered = useMemo(() => metrics.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = !q || m.metric_name.toLowerCase().includes(q) || m.metric_slug.toLowerCase().includes(q);
    const matchGroup = !groupFilter || m.metric_group === groupFilter;
    const matchPolicy = !policyFilter || m.missing_denominator_policy === policyFilter;
    return matchSearch && matchGroup && matchPolicy;
  }), [metrics, search, groupFilter, policyFilter]);

  const filteredByGroup = useMemo(() => groups.reduce<Record<string, MetricCatalogEntry[]>>((acc, g) => {
    acc[g] = filtered.filter(m => m.metric_group === g || (g === 'Uncategorized' && !m.metric_group));
    return acc;
  }, {}), [filtered, groups]);

  const toggleGroup = (g: string) =>
    setExpandedGroups(prev => { const s = new Set(prev); s.has(g) ? s.delete(g) : s.add(g); return s; });

  const openAdd = () => setModal({ open: true, mode: 'add', data: { ...EMPTY } });
  const openEdit = (m: MetricCatalogEntry) => setModal({ open: true, mode: 'edit', data: { ...m } });
  const closeModal = () => { setModal(mo => ({ ...mo, open: false })); setError(''); };

  const handleSave = async () => {
    if (!modal.data.metric_slug?.trim()) { setError('Slug is required.'); return; }
    if (!modal.data.metric_name?.trim()) { setError('Name is required.'); return; }
    const result = modal.mode === 'add'
      ? await create(modal.data)
      : await update(modal.data.metric_id!, modal.data);
    if (result.error) { setError(result.error.message); return; }
    closeModal();
  };

  const activeCount = metrics.filter(m => m.active_status).length;
  const ratioCount = metrics.filter(m => m.is_ratio_metric).length;

  const policies = [...new Set(metrics.map(m => m.missing_denominator_policy))];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Metric Catalog</h1>
          </div>
          <p className="text-slate-500 text-sm">Canonical metric definitions with denominator policies — Phase 28</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Metric
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Metrics', value: metrics.length, color: 'text-slate-700' },
          { label: 'Active', value: activeCount, color: 'text-emerald-600' },
          { label: 'Ratio Metrics', value: ratioCount, color: 'text-blue-600' },
          { label: 'Groups', value: groups.length, color: 'text-slate-600' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search metrics…" className="input-field pl-9 text-sm" />
        </div>
        <select value={groupFilter} onChange={e => setGroupFilter(e.target.value)} className="input-field text-sm min-w-44">
          <option value="">All Groups</option>
          {groups.map(g => <option key={g} value={g === 'Uncategorized' ? '' : g}>{g}</option>)}
        </select>
        <select value={policyFilter} onChange={e => setPolicyFilter(e.target.value)} className="input-field text-sm min-w-48">
          <option value="">All Policies</option>
          {policies.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {/* Metrics by Group */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {groups.filter(g => (filteredByGroup[g]?.length ?? 0) > 0).map(group => {
            const groupMetrics = filteredByGroup[group] ?? [];
            const isOpen = expandedGroups.has(group);
            return (
              <div key={group} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => toggleGroup(group)}
                  className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                  <span className="font-semibold text-slate-800 flex-1 text-left">{group}</span>
                  <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{groupMetrics.length} metrics</span>
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2.5 text-left font-semibold">Metric</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Slug</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Unit</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Ratio</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Missing Denom. Policy</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Edit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {groupMetrics.map(m => (
                          <tr key={m.metric_id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-800">{m.metric_name}</p>
                              {m.description && <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{m.description}</p>}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-blue-700">{m.metric_slug}</td>
                            <td className="px-4 py-3 text-slate-500 text-xs">{m.unit ?? '—'}</td>
                            <td className="px-4 py-3">
                              {m.is_ratio_metric ? (
                                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">Ratio</span>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded border font-medium ${POLICY_COLOR[m.missing_denominator_policy] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                {m.missing_denominator_policy.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.active_status ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                {m.active_status ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button onClick={() => openEdit(m)} className="p-1.5 hover:bg-blue-50 rounded text-slate-400 hover:text-blue-600 transition-colors">
                                <Edit2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <Database size={40} className="mx-auto mb-3 opacity-40" />
              <p>No metrics found</p>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">
              {modal.mode === 'add' ? 'Add Metric' : 'Edit Metric'}
            </h2>
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <AlertCircle size={15} className="text-red-500 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Name *</label>
                  <input className="input-field" value={modal.data.metric_name ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, metric_name: e.target.value } }))} />
                </div>
                <div>
                  <label className="input-label">Slug *</label>
                  <input className="input-field font-mono" value={modal.data.metric_slug ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, metric_slug: e.target.value } }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Group</label>
                  <input className="input-field" value={modal.data.metric_group ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, metric_group: e.target.value } }))} />
                </div>
                <div>
                  <label className="input-label">Unit</label>
                  <input className="input-field" value={modal.data.unit ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, unit: e.target.value } }))} />
                </div>
              </div>
              <div>
                <label className="input-label">Description</label>
                <textarea className="input-field" rows={2} value={modal.data.description ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, description: e.target.value } }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Numerator Field</label>
                  <input className="input-field font-mono text-xs" value={modal.data.numerator_field ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, numerator_field: e.target.value } }))} />
                </div>
                <div>
                  <label className="input-label">Denominator Field</label>
                  <input className="input-field font-mono text-xs" value={modal.data.denominator_field ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, denominator_field: e.target.value } }))} />
                </div>
              </div>
              <div>
                <label className="input-label">Missing Denominator Policy</label>
                <select className="input-field" value={modal.data.missing_denominator_policy ?? 'error'} onChange={e => setModal(m => ({ ...m, data: { ...m.data, missing_denominator_policy: e.target.value } }))}>
                  {['error', 'warn_and_use_fallback', 'use_fallback', 'skip'].map(p => (
                    <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={modal.data.is_ratio_metric ?? false} onChange={e => setModal(m => ({ ...m, data: { ...m.data, is_ratio_metric: e.target.checked } }))} className="w-4 h-4 rounded" />
                  <span className="text-sm text-slate-700">Ratio Metric</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={modal.data.active_status ?? true} onChange={e => setModal(m => ({ ...m, data: { ...m.data, active_status: e.target.checked } }))} className="w-4 h-4 rounded" />
                  <span className="text-sm text-slate-700">Active</span>
                </label>
              </div>
            </div>
            <div className="mt-6 flex gap-3 justify-end">
              <button onClick={closeModal} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : modal.mode === 'add' ? 'Add Metric' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
