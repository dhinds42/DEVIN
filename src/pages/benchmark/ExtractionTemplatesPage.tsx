import { useState } from 'react';
import { FileCode2, Search, Plus, Edit2, Trash2, ToggleLeft, ToggleRight, ChevronDown, ChevronRight, Zap, FileText, AlertCircle } from 'lucide-react';
import { useExtractionTemplates, type ExtractionTemplate } from '../../hooks/useExtractionTemplates';

const FILE_TYPE_COLORS: Record<string, string> = {
  pdf: 'bg-red-100 text-red-700',
  xlsx: 'bg-green-100 text-green-700',
  csv: 'bg-blue-100 text-blue-700',
  html: 'bg-orange-100 text-orange-700',
};

const CONFIDENCE_COLOR = (v: number) =>
  v >= 8 ? 'text-emerald-600' : v >= 6 ? 'text-amber-600' : 'text-red-600';

const EMPTY: Partial<ExtractionTemplate> = {
  template_name: '', source_group: '', source_name: '', report_type: '',
  file_type: 'pdf', confidence_threshold: 7, active_status: true, version: '1.0', notes: '',
};

export default function ExtractionTemplatesPage() {
  const { templates, loading, saving, stats, create, update, toggleActive, remove } = useExtractionTemplates();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: Partial<ExtractionTemplate> }>({ open: false, mode: 'add', data: EMPTY });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [error, setError] = useState('');

  const groups = [...new Set(templates.map(t => t.source_group).filter(Boolean))] as string[];

  const filtered = templates.filter(t => {
    const q = search.toLowerCase();
    const matchSearch = !q || t.template_name.toLowerCase().includes(q) || (t.source_name ?? '').toLowerCase().includes(q);
    const matchGroup = !groupFilter || t.source_group === groupFilter;
    const matchType = !typeFilter || t.file_type === typeFilter;
    return matchSearch && matchGroup && matchType;
  });

  const byGroup = groups.reduce<Record<string, ExtractionTemplate[]>>((acc, g) => {
    acc[g] = filtered.filter(t => t.source_group === g);
    return acc;
  }, {});

  const toggleGroup = (g: string) =>
    setExpandedGroups(prev => { const s = new Set(prev); if (s.has(g)) s.delete(g); else s.add(g); return s; });

  const openAdd = () => setModal({ open: true, mode: 'add', data: { ...EMPTY } });
  const openEdit = (t: ExtractionTemplate) => setModal({ open: true, mode: 'edit', data: { ...t } });
  const closeModal = () => { setModal(m => ({ ...m, open: false })); setError(''); };

  const handleSave = async () => {
    if (!modal.data.template_name?.trim()) { setError('Template name is required.'); return; }
    if (!modal.data.confidence_threshold || modal.data.confidence_threshold < 0 || modal.data.confidence_threshold > 10) {
      setError('Confidence threshold must be 0–10.'); return;
    }
    const result = modal.mode === 'add'
      ? await create(modal.data)
      : await update(modal.data.template_id!, modal.data);
    if (result.error) { setError(result.error.message); return; }
    closeModal();
  };

  const handleDelete = async (id: string) => { await remove(id); setDeleteConfirm(null); };

  const detail = detailId ? templates.find(t => t.template_id === detailId) : null;

  const fileTypes = [...new Set(templates.map(t => t.file_type).filter(Boolean))] as string[];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileCode2 size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Extraction Templates</h1>
          </div>
          <p className="text-slate-500 text-sm">PDF / document extraction rules for benchmark source files — Phase 25</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Template
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Templates', value: stats.total, color: 'text-slate-700' },
          { label: 'Active', value: stats.active, color: 'text-emerald-600' },
          { label: 'Source Groups', value: stats.byGroup.length, color: 'text-blue-600' },
          { label: 'Avg Confidence', value: `${stats.avgConfidence}/10`, color: CONFIDENCE_COLOR(stats.avgConfidence) },
        ].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Group Distribution */}
      {stats.byGroup.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Templates by Source Group</p>
          <div className="flex flex-wrap gap-2">
            {stats.byGroup.map(({ group, count }) => (
              <button key={group} onClick={() => setGroupFilter(groupFilter === group ? '' : group)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  groupFilter === group ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                }`}>
                {group} <span className="opacity-70">({count})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search templates…"
            className="input-field pl-9 text-sm" />
        </div>
        <select value={groupFilter} onChange={e => setGroupFilter(e.target.value)} className="input-field text-sm min-w-48">
          <option value="">All Groups</option>
          {groups.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="input-field text-sm min-w-32">
          <option value="">All Types</option>
          {fileTypes.map(ft => <option key={ft} value={ft}>{ft.toUpperCase()}</option>)}
        </select>
      </div>

      {/* Template Groups */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {groups.filter(g => (byGroup[g]?.length ?? 0) > 0).map(group => {
            const groupTemplates = byGroup[group] ?? [];
            const isOpen = expandedGroups.has(group);
            return (
              <div key={group} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => toggleGroup(group)}
                  className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                  <span className="font-semibold text-slate-800 flex-1 text-left">{group}</span>
                  <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{groupTemplates.length} templates</span>
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2.5 text-left font-semibold">Template</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Type</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Version</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Confidence</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {groupTemplates.map(t => (
                          <tr key={t.template_id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <button onClick={() => setDetailId(detailId === t.template_id ? null : t.template_id)}
                                className="font-medium text-blue-700 hover:text-blue-900 text-left">
                                {t.template_name}
                              </button>
                              {t.source_name && <p className="text-xs text-slate-400 mt-0.5">{t.source_name}</p>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded font-semibold uppercase ${FILE_TYPE_COLORS[t.file_type ?? ''] ?? 'bg-slate-100 text-slate-600'}`}>
                                {t.file_type ?? '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-500 text-xs">{t.version ?? '—'}</td>
                            <td className="px-4 py-3">
                              <span className={`font-bold ${CONFIDENCE_COLOR(t.confidence_threshold)}`}>
                                {t.confidence_threshold}/10
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.active_status ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                {t.active_status ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button onClick={() => toggleActive(t.template_id, !t.active_status)}
                                  className="p-1.5 hover:bg-slate-100 rounded transition-colors text-slate-400">
                                  {t.active_status ? <ToggleRight size={16} className="text-emerald-600" /> : <ToggleLeft size={16} />}
                                </button>
                                <button onClick={() => openEdit(t)} className="p-1.5 hover:bg-blue-50 rounded transition-colors text-slate-400 hover:text-blue-600">
                                  <Edit2 size={14} />
                                </button>
                                <button onClick={() => setDeleteConfirm(t.template_id)} className="p-1.5 hover:bg-red-50 rounded transition-colors text-slate-400 hover:text-red-600">
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Inline detail panel */}
                    {detail && groupTemplates.some(t => t.template_id === detail.template_id) && (
                      <div className="mx-4 mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                        <div className="flex items-center gap-2 mb-3">
                          <Zap size={14} className="text-blue-600" />
                          <p className="text-sm font-semibold text-blue-800">{detail.template_name} — Extraction Rules</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-slate-600 mb-1">Expected Metrics</p>
                            <pre className="bg-white border border-blue-100 rounded p-2 overflow-auto max-h-40 text-slate-700 text-xs">
                              {JSON.stringify(detail.expected_metrics_json, null, 2) ?? 'None'}
                            </pre>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-600 mb-1">Extraction Rules</p>
                            <pre className="bg-white border border-blue-100 rounded p-2 overflow-auto max-h-40 text-slate-700 text-xs">
                              {JSON.stringify(detail.extraction_rules_json, null, 2) ?? 'None'}
                            </pre>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-600 mb-1">Required Fields</p>
                            <pre className="bg-white border border-blue-100 rounded p-2 overflow-auto max-h-40 text-slate-700 text-xs">
                              {JSON.stringify(detail.required_fields_json, null, 2) ?? 'None'}
                            </pre>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-600 mb-1">Output Schema</p>
                            <pre className="bg-white border border-blue-100 rounded p-2 overflow-auto max-h-40 text-slate-700 text-xs">
                              {JSON.stringify(detail.output_schema_json, null, 2) ?? 'None'}
                            </pre>
                          </div>
                        </div>
                        {detail.notes && (
                          <p className="mt-3 text-xs text-slate-600 bg-white border border-blue-100 rounded p-2">{detail.notes}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <FileText size={40} className="mb-3 opacity-40" />
              <p className="font-medium">No templates found</p>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">
              {modal.mode === 'add' ? 'New Extraction Template' : 'Edit Template'}
            </h2>
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <AlertCircle size={15} className="text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="input-label">Template Name *</label>
                <input className="input-field" value={modal.data.template_name ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, template_name: e.target.value } }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Source Group</label>
                  <input className="input-field" value={modal.data.source_group ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, source_group: e.target.value } }))} />
                </div>
                <div>
                  <label className="input-label">Source Name</label>
                  <input className="input-field" value={modal.data.source_name ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, source_name: e.target.value } }))} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="input-label">Report Type</label>
                  <input className="input-field" value={modal.data.report_type ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, report_type: e.target.value } }))} />
                </div>
                <div>
                  <label className="input-label">File Type</label>
                  <select className="input-field" value={modal.data.file_type ?? 'pdf'} onChange={e => setModal(m => ({ ...m, data: { ...m.data, file_type: e.target.value } }))}>
                    {['pdf', 'xlsx', 'csv', 'html'].map(ft => <option key={ft} value={ft}>{ft.toUpperCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="input-label">Version</label>
                  <input className="input-field" value={modal.data.version ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, version: e.target.value } }))} />
                </div>
              </div>
              <div>
                <label className="input-label">Confidence Threshold (0–10)</label>
                <input type="number" min={0} max={10} step={0.5} className="input-field"
                  value={modal.data.confidence_threshold ?? 7}
                  onChange={e => setModal(m => ({ ...m, data: { ...m.data, confidence_threshold: parseFloat(e.target.value) } }))} />
              </div>
              <div>
                <label className="input-label">Notes</label>
                <textarea className="input-field" rows={2} value={modal.data.notes ?? ''}
                  onChange={e => setModal(m => ({ ...m, data: { ...m.data, notes: e.target.value } }))} />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={modal.data.active_status ?? true}
                  onChange={e => setModal(m => ({ ...m, data: { ...m.data, active_status: e.target.checked } }))}
                  className="w-4 h-4 rounded text-blue-600" />
                <span className="text-sm text-slate-700">Active</span>
              </label>
            </div>
            <div className="mt-6 flex gap-3 justify-end">
              <button onClick={closeModal} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : modal.mode === 'add' ? 'Create Template' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Delete Template?</h2>
            <p className="text-slate-500 text-sm mb-5">This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
