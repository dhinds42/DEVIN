import { useState } from 'react';
import {
  BookOpen, Plus, X, Search, Filter, ToggleLeft, ToggleRight, Trash2,
  ChevronDown, ChevronRight, FileText, Database, CheckCircle, AlertCircle,
  Tag, Calendar, TrendingUp, Globe, Edit2,
} from 'lucide-react';
import {
  useSourceLibrary, SOURCE_GROUPS, SOURCE_CATEGORIES,
  type SourceLibraryEntry,
} from '../../hooks/useSourceLibrary';

// ── Constants ─────────────────────────────────────────────────────────────────

const SOURCE_TYPES = ['research_report','white_paper','government_database','api','survey','market_data','checklist','manual_entry','client_data','calculated'];
const FREQUENCIES  = ['annual','quarterly','monthly','weekly','daily','on_demand','one_time'];
const FILE_TYPES   = ['pdf','xlsx','csv','json','docx','api','html','other'];
const MODES        = ['trucking','logistics_3pl','freight_brokerage','warehousing','nemt','last_mile','transit','school_transport','rail','maritime','aviation','intermodal','all_modes'];

const GROUP_COLORS: Record<string, string> = {
  'ATRI Research Reports':                             'bg-blue-100 text-blue-700',
  'ExxonMobil Land Fuels White Paper':                  'bg-amber-100 text-amber-700',
  'Transportation Data Sources Master Reference':       'bg-emerald-100 text-emerald-700',
  'Fuel Benchmark Source References':                   'bg-orange-100 text-orange-700',
  'Production UX / QA Checklists':                     'bg-violet-100 text-violet-700',
  'Software Validation / Senior Development Checklists':'bg-slate-200 text-slate-700',
};

const BLANK: Partial<SourceLibraryEntry> = {
  active_status: true, extraction_priority: 5, confidence_score: 7.0, source_type: 'research_report',
};

// ── Sub-components ────────────────────────────────────────────────────────────

function GroupBadge({ group }: { group: string }) {
  const cls = GROUP_COLORS[group] ?? 'bg-slate-100 text-slate-600';
  const short = group.replace('Transportation Data Sources ', '').replace('Software Validation / ', '').replace('Production ', '');
  return <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${cls}`}>{short}</span>;
}

function StatCard({ label, value, sub, color }: { label: string; value: number | string; sub?: string; color?: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <p className="text-xs text-slate-500 font-medium">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color ?? 'text-slate-900'}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}

interface FormModalProps {
  initial: Partial<SourceLibraryEntry>;
  onSave: (p: Partial<SourceLibraryEntry>) => void;
  onClose: () => void;
  saving: boolean;
}
function FormModal({ initial, onSave, onClose, saving }: FormModalProps) {
  const [form, setForm] = useState<Partial<SourceLibraryEntry>>(initial);
  const set = (k: keyof SourceLibraryEntry, v: unknown) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">{form.source_library_id ? 'Edit Source' : 'Add Source'}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400"><X size={16} /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="input-label">Source Name *</label>
            <input className="input-field" value={form.source_name ?? ''} onChange={e => set('source_name', e.target.value)} />
          </div>
          <div>
            <label className="input-label">Source Group *</label>
            <select className="input-field" value={form.source_group ?? ''} onChange={e => set('source_group', e.target.value)}>
              <option value="">— select —</option>
              {SOURCE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Publisher</label>
            <input className="input-field" value={form.publisher ?? ''} onChange={e => set('publisher', e.target.value)} />
          </div>
          <div>
            <label className="input-label">Source Type</label>
            <select className="input-field" value={form.source_type ?? 'research_report'} onChange={e => set('source_type', e.target.value)}>
              {SOURCE_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">File Type</label>
            <select className="input-field" value={form.file_type ?? ''} onChange={e => set('file_type', e.target.value)}>
              <option value="">— select —</option>
              {FILE_TYPES.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Transportation Mode</label>
            <select className="input-field" value={form.transportation_mode ?? ''} onChange={e => set('transportation_mode', e.target.value)}>
              <option value="">— select —</option>
              {MODES.map(m => <option key={m} value={m}>{m.replace(/_/g,' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Benchmark Category</label>
            <select className="input-field" value={form.benchmark_category ?? ''} onChange={e => set('benchmark_category', e.target.value)}>
              <option value="">— select —</option>
              {SOURCE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Source Year</label>
            <input type="number" className="input-field" value={form.source_year ?? ''} onChange={e => set('source_year', Number(e.target.value))} placeholder="2024" />
          </div>
          <div>
            <label className="input-label">Update Frequency</label>
            <select className="input-field" value={form.update_frequency ?? ''} onChange={e => set('update_frequency', e.target.value)}>
              <option value="">— select —</option>
              {FREQUENCIES.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Extraction Priority (1–10)</label>
            <input type="number" min={1} max={10} className="input-field" value={form.extraction_priority ?? 5} onChange={e => set('extraction_priority', Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">Confidence Score (0–10)</label>
            <input type="number" min={0} max={10} step={0.1} className="input-field" value={form.confidence_score ?? 7.0} onChange={e => set('confidence_score', Number(e.target.value))} />
          </div>
          <div className="col-span-2">
            <label className="input-label">Storage Path</label>
            <input className="input-field" value={form.storage_path ?? ''} onChange={e => set('storage_path', e.target.value)} placeholder="benchmarks/atri/report.pdf" />
          </div>
          <div className="col-span-2">
            <label className="input-label">Notes</label>
            <textarea className="input-field resize-none" rows={2} value={form.notes ?? ''} onChange={e => set('notes', e.target.value)} />
          </div>
          <div className="col-span-2 flex items-center gap-3">
            <label className="input-label mb-0">Active</label>
            <button type="button" onClick={() => set('active_status', !form.active_status)} className={`text-xl ${form.active_status ? 'text-emerald-500' : 'text-slate-300'}`}>
              {form.active_status ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
            </button>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-slate-100">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving || !form.source_name || !form.source_group} onClick={() => onSave(form)}>
            {saving ? 'Saving…' : 'Save Source'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SourceLibraryPage() {
  const { entries, loading, saving, stats, create, update, toggleActive, remove, refresh } = useSourceLibrary();
  const [search, setSearch] = useState('');
  const [filterGroup, setFilterGroup] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterActive, setFilterActive] = useState<'all'|'active'|'inactive'>('all');
  const [modal, setModal] = useState<Partial<SourceLibraryEntry> | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = entries.filter(e => {
    const q = search.toLowerCase();
    if (q && !e.source_name.toLowerCase().includes(q) && !(e.publisher ?? '').toLowerCase().includes(q)) return false;
    if (filterGroup && e.source_group !== filterGroup) return false;
    if (filterCategory && e.benchmark_category !== filterCategory) return false;
    if (filterActive === 'active' && !e.active_status) return false;
    if (filterActive === 'inactive' && e.active_status) return false;
    return true;
  });

  const grouped = SOURCE_GROUPS.reduce<Record<string, SourceLibraryEntry[]>>((acc, g) => {
    acc[g] = filtered.filter(e => e.source_group === g);
    return acc;
  }, {});

  const handleSave = async (payload: Partial<SourceLibraryEntry>) => {
    if (payload.source_library_id) await update(payload.source_library_id, payload);
    else await create(payload);
    setModal(null);
  };

  const toggleGroup = (g: string) => setCollapsedGroups(prev => {
    const next = new Set(prev);
    next.has(g) ? next.delete(g) : next.add(g);
    return next;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen size={24} className="text-blue-600" /> Source Library
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Central registry of all TBHI™ benchmark source publications</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setModal(BLANK)}>
          <Plus size={15} /> Add Source
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Sources" value={stats.total} color="text-blue-600" />
        <StatCard label="Active" value={stats.active} color="text-emerald-600" />
        <StatCard label="Source Groups" value={SOURCE_GROUPS.length} />
        <StatCard label="Categories" value={stats.byCategory.length} sub="with data" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input-field pl-9 py-2 text-sm" placeholder="Search sources…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2 text-sm" value={filterGroup} onChange={e => setFilterGroup(e.target.value)}>
          <option value="">All Groups</option>
          {SOURCE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className="input-field py-2 text-sm" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
          <option value="">All Categories</option>
          {SOURCE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="input-field py-2 text-sm w-32" value={filterActive} onChange={e => setFilterActive(e.target.value as 'all'|'active'|'inactive')}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button className="btn-secondary text-sm py-2 flex items-center gap-1.5" onClick={refresh}>
          <Filter size={13} /> Refresh
        </button>
      </div>

      {/* Grouped Content */}
      {loading ? (
        <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>
      ) : (
        <div className="space-y-4">
          {SOURCE_GROUPS.map(group => {
            const groupEntries = grouped[group] ?? [];
            const isCollapsed = collapsedGroups.has(group);
            return (
              <div key={group} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <button
                  className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                  onClick={() => toggleGroup(group)}
                >
                  <div className="flex items-center gap-3">
                    {isCollapsed ? <ChevronRight size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                    <GroupBadge group={group} />
                    <span className="text-sm font-semibold text-slate-900">{group}</span>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">{groupEntries.length} source{groupEntries.length !== 1 ? 's' : ''}</span>
                </button>

                {!isCollapsed && groupEntries.length === 0 && (
                  <div className="px-4 pb-4 text-center text-sm text-slate-400">No sources in this group match your filters.</div>
                )}

                {!isCollapsed && groupEntries.length > 0 && (
                  <div className="border-t border-slate-100 divide-y divide-slate-50">
                    {groupEntries.map(entry => (
                      <div key={entry.source_library_id} className={`p-4 flex items-start gap-4 ${!entry.active_status ? 'opacity-50' : ''}`}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-900">{entry.source_name}</span>
                            {entry.benchmark_category && (
                              <span className="text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                                <Tag size={9} />{entry.benchmark_category}
                              </span>
                            )}
                            {entry.file_type && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-mono uppercase">{entry.file_type}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-500 flex-wrap">
                            {entry.publisher && <span className="flex items-center gap-1"><Globe size={10} />{entry.publisher}</span>}
                            {entry.source_year && <span className="flex items-center gap-1"><Calendar size={10} />{entry.source_year}</span>}
                            {entry.update_frequency && <span className="flex items-center gap-1"><TrendingUp size={10} />{entry.update_frequency}</span>}
                            <span className="flex items-center gap-1">
                              <Database size={10} />Priority {entry.extraction_priority}/10
                            </span>
                            <span className="flex items-center gap-1">
                              {entry.confidence_score >= 9 ? <CheckCircle size={10} className="text-emerald-500" /> : <AlertCircle size={10} className="text-amber-500" />}
                              Confidence {entry.confidence_score}
                            </span>
                          </div>
                          {entry.notes && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{entry.notes}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            className={`p-1.5 rounded-lg transition-colors ${entry.active_status ? 'text-emerald-500 hover:bg-emerald-50' : 'text-slate-300 hover:bg-slate-100'}`}
                            title={entry.active_status ? 'Deactivate' : 'Activate'}
                            onClick={() => toggleActive(entry.source_library_id, !entry.active_status)}
                          >
                            {entry.active_status ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                          </button>
                          <button className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition-colors" onClick={() => setModal(entry)} title="Edit">
                            <Edit2 size={14} />
                          </button>
                          <button className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition-colors" onClick={() => setConfirmDelete(entry.source_library_id)} title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <BookOpen size={40} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium">No sources found</p>
              <p className="text-sm mt-1">Try adjusting your filters or add a new source.</p>
            </div>
          )}
        </div>
      )}

      {/* Category Distribution */}
      {!loading && stats.byCategory.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-700 mb-4">Sources by Category</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {stats.byCategory.map(({ category, count }) => (
              <button
                key={category}
                className={`text-left p-3 rounded-lg border transition-colors ${filterCategory === category ? 'bg-blue-50 border-blue-300' : 'border-slate-200 hover:bg-slate-50'}`}
                onClick={() => setFilterCategory(filterCategory === category ? '' : category)}
              >
                <p className="text-xs font-semibold text-slate-700 leading-tight">{category}</p>
                <p className="text-lg font-bold text-blue-600 mt-1">{count}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {modal && (
        <FormModal initial={modal} onSave={handleSave} onClose={() => setModal(null)} saving={saving} />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-slate-900 mb-2">Delete Source?</h3>
            <p className="text-sm text-slate-500 mb-5">This will permanently remove the source and cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors"
                onClick={() => { remove(confirmDelete); setConfirmDelete(null); }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
