import { useState } from 'react';
import {
  FolderOpen, Plus, X, Search, FileText, CheckCircle, Clock,
  Eye, Trash2, RefreshCw, Tag, Calendar, AlertCircle, Send,
  ArrowRight,
} from 'lucide-react';
import {
  useSourceFileRegistry, SOURCE_CATEGORIES,
  type SourceFileRegistryEntry,
} from '../../hooks/useSourceLibrary';
import { useSourceLibrary } from '../../hooks/useSourceLibrary';

// ── Constants ─────────────────────────────────────────────────────────────────

const FILE_TYPES  = ['pdf','xlsx','csv','json','docx','api','html','other'];
const MODES       = ['trucking','logistics_3pl','freight_brokerage','warehousing','nemt','last_mile','transit','school_transport','rail','maritime','aviation','intermodal','all_modes'];
const STATUSES    = ['pending','in_review','approved','rejected','extracted'] as const;

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending:   { label: 'Pending',   color: 'bg-amber-100 text-amber-700',   icon: Clock },
  in_review: { label: 'In Review', color: 'bg-blue-100 text-blue-700',     icon: Eye },
  approved:  { label: 'Approved',  color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  rejected:  { label: 'Rejected',  color: 'bg-red-100 text-red-700',       icon: AlertCircle },
  extracted: { label: 'Extracted', color: 'bg-violet-100 text-violet-700', icon: Tag },
};

const PIPELINE_STEPS = [
  'Benchmark Import Center',
  'Supabase Storage',
  'Benchmark Extraction Agent',
  'Import Staging',
  'Data Quality Agent',
  'Approval Queue',
  'Benchmark Metrics',
  'Report Engine',
];

// ── Sub-components ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: 'bg-slate-100 text-slate-600', icon: Clock };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.color}`}>
      <Icon size={9} />{cfg.label}
    </span>
  );
}

interface FormModalProps {
  initial: Partial<SourceFileRegistryEntry>;
  libraryOptions: { id: string; name: string }[];
  onSave: (p: Partial<SourceFileRegistryEntry>) => void;
  onClose: () => void;
  saving: boolean;
}
function FormModal({ initial, libraryOptions, onSave, onClose, saving }: FormModalProps) {
  const [form, setForm] = useState<Partial<SourceFileRegistryEntry>>(initial);
  const set = (k: keyof SourceFileRegistryEntry, v: unknown) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Register File</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400"><X size={16} /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="input-label">File Name *</label>
            <input className="input-field" value={form.file_name ?? ''} onChange={e => set('file_name', e.target.value)} placeholder="atri_cost_report_2023.pdf" />
          </div>
          <div>
            <label className="input-label">Report Title</label>
            <input className="input-field" value={form.report_title ?? ''} onChange={e => set('report_title', e.target.value)} />
          </div>
          <div>
            <label className="input-label">Publisher</label>
            <input className="input-field" value={form.publisher ?? ''} onChange={e => set('publisher', e.target.value)} />
          </div>
          <div>
            <label className="input-label">Source Library Link</label>
            <select className="input-field" value={form.source_library_id ?? ''} onChange={e => set('source_library_id', e.target.value)}>
              <option value="">— none —</option>
              {libraryOptions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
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
            <label className="input-label">Report Year</label>
            <input type="number" className="input-field" value={form.report_year ?? ''} onChange={e => set('report_year', Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">Transportation Mode</label>
            <select className="input-field" value={form.transportation_mode ?? ''} onChange={e => set('transportation_mode', e.target.value)}>
              <option value="">— select —</option>
              {MODES.map(m => <option key={m} value={m}>{m.replace(/_/g,' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Source Category</label>
            <select className="input-field" value={form.source_category ?? ''} onChange={e => set('source_category', e.target.value)}>
              <option value="">— select —</option>
              {SOURCE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Review Status</label>
            <select className="input-field" value={form.review_status ?? 'pending'} onChange={e => set('review_status', e.target.value)}>
              {STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s]?.label ?? s}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="input-label">Storage Path</label>
            <input className="input-field" value={form.storage_path ?? ''} onChange={e => set('storage_path', e.target.value)} placeholder="benchmarks/atri/cost_report_2023.pdf" />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-slate-100">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving || !form.file_name} onClick={() => onSave(form)}>
            {saving ? 'Saving…' : 'Register File'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SourceFileRegistryPage() {
  const { files, loading, saving, stats, create, updateStatus, remove, refresh } = useSourceFileRegistry();
  const { entries: libraryEntries } = useSourceLibrary();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [modal, setModal] = useState<Partial<SourceFileRegistryEntry> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const libraryOptions = libraryEntries.map(e => ({ id: e.source_library_id, name: e.source_name }));

  const filtered = files.filter(f => {
    const q = search.toLowerCase();
    if (q && !f.file_name.toLowerCase().includes(q) && !(f.report_title ?? '').toLowerCase().includes(q)) return false;
    if (filterStatus && f.review_status !== filterStatus) return false;
    if (filterCategory && f.source_category !== filterCategory) return false;
    return true;
  });

  const handleSave = async (payload: Partial<SourceFileRegistryEntry>) => {
    await create(payload);
    setModal(null);
  };

  const nextStatus = (current: string): string => {
    const map: Record<string, string> = { pending: 'in_review', in_review: 'approved', approved: 'extracted' };
    return map[current] ?? current;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FolderOpen size={24} className="text-blue-600" /> Source File Registry
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Track and manage all source files through the benchmark ingestion pipeline</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setModal({ review_status: 'pending' })}>
          <Plus size={15} /> Register File
        </button>
      </div>

      {/* Pipeline Visualization */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Ingestion Pipeline</h3>
        <div className="flex items-center gap-1 flex-wrap">
          {PIPELINE_STEPS.map((step, i) => (
            <div key={step} className="flex items-center gap-1">
              <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg font-medium whitespace-nowrap border border-blue-100">{step}</span>
              {i < PIPELINE_STEPS.length - 1 && <ArrowRight size={12} className="text-slate-300 flex-shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STATUSES.map(s => {
          const count = stats[s] ?? 0;
          const cfg = STATUS_CONFIG[s];
          return (
            <button
              key={s}
              className={`bg-white rounded-xl border p-3 text-left transition-all ${filterStatus === s ? 'border-blue-400 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'}`}
              onClick={() => setFilterStatus(filterStatus === s ? '' : s)}
            >
              <p className="text-xs text-slate-500">{cfg.label}</p>
              <p className="text-xl font-bold text-slate-900 mt-0.5">{count}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input-field pl-9 py-2 text-sm" placeholder="Search files…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
        </select>
        <select className="input-field py-2 text-sm" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
          <option value="">All Categories</option>
          {SOURCE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="btn-secondary text-sm py-2 flex items-center gap-1.5" onClick={refresh}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* File Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <FolderOpen size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">No files registered</p>
            <p className="text-sm mt-1">Register source files to begin the ingestion pipeline.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">File</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Source / Category</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Year</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(f => (
                  <tr key={f.file_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <FileText size={14} className="text-blue-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-slate-900 leading-tight">{f.report_title ?? f.file_name}</p>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">{f.file_name}</p>
                          {f.source_library?.source_name && (
                            <p className="text-xs text-blue-500 mt-0.5">{f.source_library.source_name}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        {f.source_category && (
                          <span className="text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full font-medium flex items-center gap-1 w-fit">
                            <Tag size={9} />{f.source_category}
                          </span>
                        )}
                        {f.transportation_mode && (
                          <p className="text-xs text-slate-400">{f.transportation_mode.replace(/_/g,' ')}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-600 flex items-center gap-1">
                        {f.report_year ? <><Calendar size={11} className="text-slate-400" />{f.report_year}</> : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={f.review_status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {new Date(f.uploaded_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        {f.review_status !== 'extracted' && f.review_status !== 'rejected' && (
                          <button
                            className="text-[10px] bg-blue-600 text-white px-2 py-1 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1"
                            title={`Advance to ${nextStatus(f.review_status)}`}
                            onClick={() => updateStatus(f.file_id, nextStatus(f.review_status))}
                          >
                            <Send size={9} /> Advance
                          </button>
                        )}
                        <button
                          className="p-1.5 hover:bg-red-50 rounded-lg text-red-400 transition-colors"
                          title="Remove"
                          onClick={() => setConfirmDelete(f.file_id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <FormModal
          initial={modal}
          libraryOptions={libraryOptions}
          onSave={handleSave}
          onClose={() => setModal(null)}
          saving={saving}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-slate-900 mb-2">Remove File?</h3>
            <p className="text-sm text-slate-500 mb-5">This will remove the file registration record. The stored file will not be deleted.</p>
            <div className="flex gap-3 justify-end">
              <button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors"
                onClick={() => { remove(confirmDelete); setConfirmDelete(null); }}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
