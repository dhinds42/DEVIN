import { useState, useMemo, useCallback, useRef } from 'react';
import {
  Upload, FileText, FileSpreadsheet, File, Code, Database,
  CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw,
  Eye, Trash2, Play, HardDrive, BarChart2, Archive,
  Plus, X, ArrowRight, Shield, Flag, FolderArchive, Layers,
  ChevronDown, ChevronRight, GitBranch,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  PageWrapper, SectionHeader, EmptyState, TabNav,
} from '../../components/benchmark/BenchmarkShared';
import {
  useBenchmarkFileUploads,
  type BenchmarkFileUpload,
  MODULE4_BUCKETS,
} from '../../hooks/useBenchmarkFileUploads';
import { useBenchmarkSources } from '../../hooks/useBenchmarkSources';

// ── Constants ─────────────────────────────────────────────────────────────────

const ACCEPTED_TYPES = '.pdf,.xlsx,.xls,.csv,.docx,.doc,.json,.xml';
const MAX_FILE_MB = 100;

const FILE_TYPE_META: Record<string, { icon: typeof FileText; color: string; bg: string; label: string }> = {
  pdf:  { icon: FileText,        color: 'text-red-600',     bg: 'bg-red-50',     label: 'PDF' },
  xlsx: { icon: FileSpreadsheet, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Excel' },
  xls:  { icon: FileSpreadsheet, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Excel' },
  csv:  { icon: Database,        color: 'text-blue-600',    bg: 'bg-blue-50',    label: 'CSV' },
  docx: { icon: FileText,        color: 'text-blue-700',    bg: 'bg-blue-50',    label: 'Word' },
  json: { icon: Code,            color: 'text-amber-600',   bg: 'bg-amber-50',   label: 'JSON' },
  xml:  { icon: Code,            color: 'text-orange-600',  bg: 'bg-orange-50',  label: 'XML' },
};

const TRANSPORT_MODES = [
  'truckload', 'ltl', 'intermodal', 'rail', 'air', 'ocean', 'parcel', 'multimodal', 'last-mile', 'other',
];

const BUCKET_META: Record<string, { icon: typeof HardDrive; color: string; bg: string; description: string }> = {
  'benchmark-source-files':   { icon: Database,     color: 'text-primary-600',  bg: 'bg-primary-100',  description: 'Primary upload destination for benchmark source documents' },
  'extracted-benchmark-data': { icon: CheckCircle,  color: 'text-success-600',  bg: 'bg-success-100',  description: 'Processed extraction output from the automated pipeline' },
  'benchmark-archives':       { icon: FolderArchive,color: 'text-navy-600',     bg: 'bg-navy-100',     description: 'Archived historical versions of source files' },
  'rejected-imports':         { icon: XCircle,      color: 'text-error-600',    bg: 'bg-error-100',    description: 'Files that failed quality checks or review' },
  'source-audit-files':       { icon: Shield,       color: 'text-amber-600',    bg: 'bg-amber-100',    description: 'Files flagged for compliance or audit trail' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtSize(bytes: number | null) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function FileTypeIcon({ type, size = 15 }: { type: string; size?: number }) {
  const meta = FILE_TYPE_META[type] ?? { icon: File, color: 'text-navy-500', bg: 'bg-navy-100', label: type };
  const Icon = meta.icon;
  return <Icon size={size} className={meta.color} />;
}

function ExtractionBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    pending:    { cls: 'bg-navy-100 text-navy-600',       label: 'Pending' },
    processing: { cls: 'bg-blue-100 text-blue-700',       label: 'Processing…' },
    extracted:  { cls: 'bg-success-100 text-success-700', label: 'Extracted' },
    failed:     { cls: 'bg-error-100 text-error-700',     label: 'Failed' },
    skipped:    { cls: 'bg-navy-100 text-navy-400',       label: 'Skipped' },
  };
  const s = map[status] ?? map.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${s.cls}`}>
      {status === 'processing' && <RefreshCw size={10} className="animate-spin" />}
      {s.label}
    </span>
  );
}

function ReviewBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:   'bg-warning-100 text-warning-700',
    in_review: 'bg-blue-100 text-blue-700',
    approved:  'bg-success-100 text-success-700',
    rejected:  'bg-error-100 text-error-700',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

function BucketBadge({ bucket }: { bucket: string }) {
  const meta = BUCKET_META[bucket];
  if (!meta) return <span className="text-xs text-navy-400">{bucket}</span>;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${meta.bg} ${meta.color}`}>
      <Icon size={10} />
      {MODULE4_BUCKETS.find(b => b.id === bucket)?.label ?? bucket}
    </span>
  );
}

// ── Upload Modal ──────────────────────────────────────────────────────────────

function UploadModal({ onClose, onUpload }: {
  onClose: () => void;
  onUpload: (file: File, meta: {
    source_name: string; report_name: string; report_year: number | null;
    transportation_mode: string | null; notes: string | null; uploaded_by: string | null;
  }) => Promise<void>;
}) {
  const { sources } = useBenchmarkSources();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [form, setForm] = useState({
    source_name: '', report_name: '', report_year: new Date().getFullYear().toString(),
    transportation_mode: '', uploaded_by: 'admin', notes: '',
  });

  const set = <K extends keyof typeof form>(k: K, v: string) => setForm(p => ({ ...p, [k]: v }));

  const pickFile = (f: File) => {
    const mb = f.size / 1048576;
    if (mb > MAX_FILE_MB) { setFileError(`File exceeds ${MAX_FILE_MB} MB limit`); return; }
    setFileError(null);
    setFile(f);
    if (!form.report_name) {
      const base = f.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ');
      set('report_name', base);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) pickFile(f);
  };

  const handleSubmit = async () => {
    if (!file || !form.source_name || !form.report_name) return;
    setSaving(true);
    try {
      await onUpload(file, {
        source_name: form.source_name,
        report_name: form.report_name,
        report_year: form.report_year ? parseInt(form.report_year) : null,
        transportation_mode: form.transportation_mode || null,
        notes: form.notes || null,
        uploaded_by: form.uploaded_by || null,
      });
      onClose();
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setSaving(false);
    }
  };

  const ext = file?.name.split('.').pop()?.toLowerCase() ?? '';
  const meta = FILE_TYPE_META[ext];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <Upload size={14} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-navy-900">Upload Benchmark File</h3>
              <p className="text-xs text-navy-500">Routed to benchmark-source-files bucket</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragOver ? 'border-primary-400 bg-primary-50' : file ? 'border-success-400 bg-success-50' : 'border-navy-200 hover:border-primary-300 hover:bg-navy-50'
            }`}
          >
            <input ref={fileRef} type="file" className="hidden" accept={ACCEPTED_TYPES}
              onChange={e => e.target.files?.[0] && pickFile(e.target.files[0])} />
            {file ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-center gap-2">
                  {meta && <div className={`p-2 rounded-lg ${meta.bg}`}><meta.icon size={20} className={meta.color} /></div>}
                  <div className="text-left">
                    <p className="font-semibold text-navy-900">{file.name}</p>
                    <p className="text-xs text-navy-500">{fmtSize(file.size)} · {meta?.label ?? ext.toUpperCase()}</p>
                  </div>
                </div>
                <p className="text-xs text-success-600 font-medium">Click to change file</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-center gap-4 mb-1">
                  {(['pdf', 'xlsx', 'csv', 'docx', 'json', 'xml'] as const).map(t => {
                    const m = FILE_TYPE_META[t];
                    return (
                      <div key={t} className="flex flex-col items-center gap-1">
                        <div className={`p-1.5 rounded-lg ${m.bg}`}><m.icon size={14} className={m.color} /></div>
                        <span className="text-[9px] text-navy-400 uppercase tracking-wide">{t}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-sm font-medium text-navy-700">Drop file here or click to browse</p>
                <p className="text-xs text-navy-400">PDF, Excel (XLSX/XLS), CSV, Word, JSON, XML — up to {MAX_FILE_MB} MB</p>
              </div>
            )}
          </div>
          {fileError && <p className="text-xs text-error-600">{fileError}</p>}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Source Name *</label>
              <input className="input-field" value={form.source_name} onChange={e => set('source_name', e.target.value)}
                placeholder="e.g. ATRI, DAT Freight" list="sources-list" />
              <datalist id="sources-list">{sources.map(s => <option key={s.id} value={s.name} />)}</datalist>
            </div>
            <div>
              <label className="input-label">Report Name *</label>
              <input className="input-field" value={form.report_name} onChange={e => set('report_name', e.target.value)}
                placeholder="e.g. Operational Cost Study 2024" />
            </div>
            <div>
              <label className="input-label">Report Year</label>
              <input className="input-field" type="number" min="2000" max="2099"
                value={form.report_year} onChange={e => set('report_year', e.target.value)} />
            </div>
            <div>
              <label className="input-label">Transportation Mode</label>
              <select className="input-field" value={form.transportation_mode} onChange={e => set('transportation_mode', e.target.value)}>
                <option value="">— Select mode —</option>
                {TRANSPORT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Uploaded By</label>
              <select className="input-field" value={form.uploaded_by} onChange={e => set('uploaded_by', e.target.value)}>
                <option value="admin">Admin</option>
                <option value="consultant">Consultant</option>
                <option value="client">Client</option>
                <option value="system">System / Automated</option>
              </select>
            </div>
            <div>
              <label className="input-label">Notes</label>
              <input className="input-field" value={form.notes} onChange={e => set('notes', e.target.value)}
                placeholder="Optional notes" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="btn-ghost" disabled={saving}>Cancel</button>
            <button onClick={handleSubmit} disabled={!file || !form.source_name || !form.report_name || saving}
              className="btn-primary flex items-center gap-2 disabled:opacity-50">
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Upload size={14} />}
              {saving ? 'Uploading…' : 'Upload File'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Action Confirm Modal ──────────────────────────────────────────────────────

function ConfirmModal({ title, message, confirmLabel, confirmClass, onConfirm, onClose, withNote }: {
  title: string; message: string; confirmLabel: string; confirmClass: string;
  onConfirm: (note?: string) => void; onClose: () => void; withNote?: boolean;
}) {
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="p-6 space-y-4">
          <h3 className="font-bold text-navy-900">{title}</h3>
          <p className="text-sm text-navy-600">{message}</p>
          {withNote && (
            <textarea className="input-field text-sm w-full h-20 resize-none"
              placeholder="Optional note…" value={note} onChange={e => setNote(e.target.value)} />
          )}
          <div className="flex justify-end gap-3">
            <button onClick={onClose} className="btn-ghost">Cancel</button>
            <button onClick={() => onConfirm(note || undefined)} className={`btn-primary ${confirmClass}`}>
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Detail Drawer ─────────────────────────────────────────────────────────────

function DetailDrawer({ upload, onClose, onApprove, onReject, onExtract, onDelete, onArchive, onAudit }: {
  upload: BenchmarkFileUpload; onClose: () => void;
  onApprove: () => void; onReject: (reason?: string) => void;
  onExtract: () => void; onDelete: () => void;
  onArchive: () => void; onAudit: (note?: string) => void;
}) {
  const meta = FILE_TYPE_META[upload.file_type] ?? { icon: File, color: 'text-navy-500', bg: 'bg-navy-100', label: upload.file_type.toUpperCase() };
  const Icon = meta.icon;
  const [confirm, setConfirm] = useState<null | 'reject' | 'delete' | 'archive' | 'audit'>(null);

  return (
    <>
      {confirm === 'reject' && (
        <ConfirmModal title="Reject File" message="This will move the file to the rejected-imports bucket."
          confirmLabel="Reject" confirmClass="bg-error-600 hover:bg-error-700 text-white border-error-600"
          withNote onConfirm={n => { onReject(n); setConfirm(null); }} onClose={() => setConfirm(null)} />
      )}
      {confirm === 'delete' && (
        <ConfirmModal title="Delete File" message="This permanently deletes the file and its record. This cannot be undone."
          confirmLabel="Delete" confirmClass="bg-error-600 hover:bg-error-700 text-white border-error-600"
          onConfirm={() => { onDelete(); setConfirm(null); }} onClose={() => setConfirm(null)} />
      )}
      {confirm === 'archive' && (
        <ConfirmModal title="Archive File" message="Move to benchmark-archives bucket. The file remains accessible."
          confirmLabel="Archive" confirmClass=""
          onConfirm={() => { onArchive(); setConfirm(null); }} onClose={() => setConfirm(null)} />
      )}
      {confirm === 'audit' && (
        <ConfirmModal title="Flag for Audit" message="Copy to source-audit-files bucket and mark this record."
          confirmLabel="Flag for Audit" confirmClass="bg-amber-600 hover:bg-amber-700 text-white border-amber-600"
          withNote onConfirm={n => { onAudit(n); setConfirm(null); }} onClose={() => setConfirm(null)} />
      )}

      <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
        <div className="w-full max-w-md bg-white shadow-2xl overflow-y-auto" onClick={e => e.stopPropagation()}>
          <div className="sticky top-0 bg-white border-b border-navy-100 p-5 flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${meta.bg} flex items-center justify-center`}>
                <Icon size={18} className={meta.color} />
              </div>
              <div>
                <h3 className="font-bold text-navy-900 leading-tight">{upload.report_name}</h3>
                <p className="text-xs text-navy-500">{upload.source_name}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
          </div>

          <div className="p-5 space-y-5">
            {upload.audit_flag && (
              <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <Flag size={13} className="text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-amber-800">Flagged for Audit</p>
                  {upload.audit_note && <p className="text-xs text-amber-700 mt-0.5">{upload.audit_note}</p>}
                </div>
              </div>
            )}

            {upload.archived_at && (
              <div className="flex items-center gap-2 p-3 bg-navy-50 border border-navy-200 rounded-lg">
                <Archive size={13} className="text-navy-600 shrink-0" />
                <p className="text-xs text-navy-700">Archived {fmt(upload.archived_at)} by {upload.archived_by ?? 'admin'}</p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Upload', content: <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${upload.upload_status === 'uploaded' ? 'bg-success-100 text-success-700' : upload.upload_status === 'failed' ? 'bg-error-100 text-error-700' : 'bg-navy-100 text-navy-600'}`}>{upload.upload_status}</span> },
                { label: 'Extraction', content: <ExtractionBadge status={upload.extraction_status} /> },
                { label: 'Review', content: <ReviewBadge status={upload.review_status} /> },
              ].map(s => (
                <div key={s.label} className="p-3 bg-navy-50 rounded-lg text-center">
                  <p className="text-[10px] text-navy-500 uppercase tracking-wide mb-1">{s.label}</p>
                  {s.content}
                </div>
              ))}
            </div>

            <div className="space-y-1">
              {[
                ['Type', <span key="t" className="flex items-center gap-1.5 justify-end"><FileTypeIcon type={upload.file_type} />{meta.label}</span>],
                ['Size', fmtSize(upload.file_size_bytes)],
                ['Year', upload.report_year ?? '—'],
                ['Mode', upload.transportation_mode ?? '—'],
                ['Bucket', <BucketBadge key="b" bucket={upload.storage_bucket} />],
                ['Path', <span key="p" className="font-mono text-[10px] break-all">{upload.storage_path}</span>],
                ['Uploaded By', upload.uploaded_by ?? '—'],
                ['Uploaded', fmt(upload.uploaded_at)],
                ['Records Est.', upload.extracted_records?.toLocaleString() ?? '—'],
              ].map(([label, val]) => (
                <div key={String(label)} className="flex items-start justify-between gap-4 py-1.5 border-b border-navy-50">
                  <span className="text-xs text-navy-500 shrink-0">{String(label)}</span>
                  <span className="text-xs text-navy-900 text-right">{val as React.ReactNode}</span>
                </div>
              ))}
            </div>

            {upload.notes && (
              <div className="p-3 bg-navy-50 rounded-lg">
                <p className="text-xs text-navy-500 mb-1">Notes</p>
                <p className="text-sm text-navy-700">{upload.notes}</p>
              </div>
            )}

            {upload.extraction_error && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-xs font-semibold text-amber-700 mb-1">Extraction Note</p>
                <p className="text-xs text-amber-800">{upload.extraction_error}</p>
              </div>
            )}

            <div className="space-y-2 pt-2">
              {upload.upload_status === 'uploaded' && upload.extraction_status === 'pending' && (
                <button onClick={onExtract} className="w-full btn-primary flex items-center justify-center gap-2">
                  <Play size={14} />Run Extraction
                </button>
              )}
              {upload.extraction_status === 'failed' && (
                <button onClick={onExtract} className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-warning-300 text-warning-700 hover:bg-warning-50 text-sm font-medium">
                  <RefreshCw size={14} />Retry Extraction
                </button>
              )}
              {upload.review_status === 'pending' && upload.extraction_status === 'extracted' && (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={onApprove} className="flex items-center justify-center gap-2 py-2 rounded-lg bg-success-50 border border-success-200 text-success-700 hover:bg-success-100 text-sm font-medium">
                    <CheckCircle size={14} />Approve
                  </button>
                  <button onClick={() => setConfirm('reject')} className="flex items-center justify-center gap-2 py-2 rounded-lg bg-error-50 border border-error-200 text-error-700 hover:bg-error-100 text-sm font-medium">
                    <XCircle size={14} />Reject
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {upload.storage_bucket !== 'benchmark-archives' && (
                  <button onClick={() => setConfirm('archive')} className="flex items-center justify-center gap-2 py-2 rounded-lg border border-navy-200 text-navy-600 hover:bg-navy-50 text-sm font-medium">
                    <Archive size={14} />Archive
                  </button>
                )}
                {!upload.audit_flag && (
                  <button onClick={() => setConfirm('audit')} className="flex items-center justify-center gap-2 py-2 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 text-sm font-medium">
                    <Flag size={14} />Flag Audit
                  </button>
                )}
              </div>

              <button onClick={() => setConfirm('delete')} className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-error-200 text-error-700 hover:bg-error-50 text-sm font-medium">
                <Trash2 size={14} />Delete File & Record
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Uploads Tab ───────────────────────────────────────────────────────────────

function UploadsTab() {
  const { uploads, loading, uploading, stats, uploadFile, triggerExtraction, approve, reject, archive, flagForAudit, remove, reload } = useBenchmarkFileUploads();
  const [showUpload, setShowUpload] = useState(false);
  const [selected, setSelected] = useState<BenchmarkFileUpload | null>(null);
  const [filterBucket, setFilterBucket] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterReview, setFilterReview] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return uploads.filter(u => {
      const matchQ = !q || u.source_name.toLowerCase().includes(q) || u.report_name.toLowerCase().includes(q);
      const matchB = filterBucket === 'all' || u.storage_bucket === filterBucket;
      const matchS = filterStatus === 'all' || u.extraction_status === filterStatus;
      const matchR = filterReview === 'all' || u.review_status === filterReview;
      const matchT = filterType === 'all' || u.file_type === filterType;
      return matchQ && matchB && matchS && matchR && matchT;
    });
  }, [uploads, search, filterBucket, filterStatus, filterReview, filterType]);

  const handleExtract = useCallback(async (id: string) => {
    await triggerExtraction(id);
    setSelected(prev => prev?.id === id ? { ...prev, extraction_status: 'processing' } : prev);
  }, [triggerExtraction]);

  const handleApprove = useCallback(async (id: string) => {
    await approve(id);
    setSelected(prev => prev?.id === id ? { ...prev, review_status: 'approved' } : prev);
  }, [approve]);

  const handleReject = useCallback(async (id: string, reason?: string) => {
    await reject(id, reason);
    setSelected(null);
  }, [reject]);

  const handleArchive = useCallback(async (id: string) => {
    await archive(id);
    setSelected(prev => prev?.id === id ? { ...prev, storage_bucket: 'benchmark-archives', archived_at: new Date().toISOString() } : prev);
  }, [archive]);

  const handleAudit = useCallback(async (id: string, note?: string) => {
    await flagForAudit(id, note);
    setSelected(prev => prev?.id === id ? { ...prev, audit_flag: true, audit_note: note ?? null, storage_bucket: 'source-audit-files' } : prev);
  }, [flagForAudit]);

  const handleDelete = useCallback(async (id: string) => {
    await remove(id);
    setSelected(null);
  }, [remove]);

  const statCards = [
    { label: 'Total Files',      value: stats.total,                            color: 'text-primary-600', bg: 'bg-primary-100', icon: Layers },
    { label: 'Extracted',        value: stats.extracted,                        color: 'text-success-600', bg: 'bg-success-100', icon: CheckCircle },
    { label: 'Awaiting Review',  value: stats.awaitingReview,                   color: 'text-blue-600',    bg: 'bg-blue-100',    icon: Clock },
    { label: 'Archived',         value: stats.archived,                         color: 'text-navy-600',    bg: 'bg-navy-100',    icon: Archive },
    { label: 'Flagged',          value: stats.flagged,                          color: 'text-amber-600',   bg: 'bg-amber-100',   icon: Flag },
    { label: 'Failed',           value: stats.failed,                           color: 'text-error-600',   bg: 'bg-error-100',   icon: AlertTriangle },
  ];

  return (
    <div className="space-y-5">
      {showUpload && (
        <UploadModal onClose={() => setShowUpload(false)}
          onUpload={async (file, meta) => { await uploadFile(file, meta); }} />
      )}
      {selected && (
        <DetailDrawer upload={selected} onClose={() => setSelected(null)}
          onExtract={() => handleExtract(selected.id)}
          onApprove={() => handleApprove(selected.id)}
          onReject={reason => handleReject(selected.id, reason)}
          onArchive={() => handleArchive(selected.id)}
          onAudit={note => handleAudit(selected.id, note)}
          onDelete={() => handleDelete(selected.id)} />
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.bg} shrink-0`}><s.icon size={15} className={s.color} /></div>
            <div className="min-w-0">
              <p className="text-lg font-bold text-navy-900">{s.value}</p>
              <p className="text-[11px] text-navy-500 leading-tight">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input className="input-field w-52 py-2 text-sm" placeholder="Search source or report…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input-field py-2 text-xs w-auto" value={filterBucket} onChange={e => setFilterBucket(e.target.value)}>
          <option value="all">All Buckets</option>
          {MODULE4_BUCKETS.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Extraction</option>
          {['pending','processing','extracted','failed','skipped'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterReview} onChange={e => setFilterReview(e.target.value)}>
          <option value="all">All Reviews</option>
          {['pending','in_review','approved','rejected'].map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="all">All Types</option>
          {['pdf','xlsx','xls','csv','docx','json','xml'].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </select>
        <button onClick={reload} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500 hover:text-navy-700 transition-colors">
          <RefreshCw size={14} />
        </button>
        <button onClick={() => setShowUpload(true)} disabled={uploading}
          className="btn-primary ml-auto flex items-center gap-2 text-sm disabled:opacity-50">
          {uploading ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
          Upload File
        </button>
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-navy-400 text-sm">Loading uploads…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Upload} title="No files found"
            description="Upload PDF, Excel, CSV, Word, JSON, or XML benchmark source files."
            action={<button onClick={() => setShowUpload(true)} className="btn-primary flex items-center gap-2 mx-auto"><Upload size={14} />Upload First File</button>} />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">File</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Year</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Bucket</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Extraction</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Review</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Size</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {filtered.map(u => (
                <tr key={u.id} onClick={() => setSelected(u)}
                  className="hover:bg-navy-50/40 transition-colors cursor-pointer">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileTypeIcon type={u.file_type} />
                      <div>
                        <p className="font-medium text-navy-900 leading-tight">{u.report_name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-navy-400 uppercase">{u.file_type}</span>
                          {u.audit_flag && <Flag size={9} className="text-amber-500" />}
                          {u.archived_at && <Archive size={9} className="text-navy-400" />}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-navy-700">{u.source_name}</td>
                  <td className="px-4 py-3 text-navy-600">{u.report_year ?? '—'}</td>
                  <td className="px-4 py-3"><BucketBadge bucket={u.storage_bucket} /></td>
                  <td className="px-4 py-3"><ExtractionBadge status={u.extraction_status} /></td>
                  <td className="px-4 py-3"><ReviewBadge status={u.review_status} /></td>
                  <td className="px-4 py-3 text-xs text-navy-400">{fmtSize(u.file_size_bytes)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      {u.upload_status === 'uploaded' && u.extraction_status === 'pending' && (
                        <button onClick={() => handleExtract(u.id)} title="Run extraction"
                          className="p-1.5 rounded hover:bg-primary-100 text-primary-600"><Play size={13} /></button>
                      )}
                      {u.review_status === 'pending' && u.extraction_status === 'extracted' && (
                        <button onClick={() => handleApprove(u.id)} title="Approve"
                          className="p-1.5 rounded hover:bg-success-100 text-success-600"><CheckCircle size={13} /></button>
                      )}
                      <button onClick={() => setSelected(u)} title="View details"
                        className="p-1.5 rounded hover:bg-navy-100 text-navy-500"><Eye size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Storage Buckets Tab ───────────────────────────────────────────────────────

function BucketsTab() {
  const { uploads } = useBenchmarkFileUploads();
  const [expanded, setExpanded] = useState<string | null>(null);

  const bucketData = MODULE4_BUCKETS.map(b => {
    const rows = uploads.filter(u => u.storage_bucket === b.id);
    const totalBytes = rows.reduce((s, u) => s + (u.file_size_bytes ?? 0), 0);
    const byType: Record<string, number> = {};
    rows.forEach(r => { byType[r.file_type] = (byType[r.file_type] ?? 0) + 1; });
    return { ...b, count: rows.length, bytes: totalBytes, byType, rows };
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3">
        {bucketData.map(b => {
          const meta = BUCKET_META[b.id];
          const Icon = meta?.icon ?? HardDrive;
          const isOpen = expanded === b.id;
          return (
            <div key={b.id} className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
              <button
                onClick={() => setExpanded(isOpen ? null : b.id)}
                className="w-full flex items-center gap-4 p-5 hover:bg-navy-50/50 transition-colors text-left"
              >
                <div className={`p-3 rounded-xl ${meta?.bg ?? 'bg-navy-100'} shrink-0`}>
                  <Icon size={20} className={meta?.color ?? 'text-navy-600'} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="font-semibold text-navy-900">{b.label}</h3>
                    <span className="text-xs text-navy-400 font-mono bg-navy-100 px-2 py-0.5 rounded">{b.id}</span>
                  </div>
                  <p className="text-xs text-navy-500">{b.description}</p>
                </div>
                <div className="flex items-center gap-6 shrink-0">
                  <div className="text-right">
                    <p className="text-lg font-bold text-navy-900">{b.count}</p>
                    <p className="text-[11px] text-navy-500">files</p>
                  </div>
                  {b.bytes > 0 && (
                    <div className="text-right">
                      <p className="text-sm font-semibold text-navy-700">{fmtSize(b.bytes)}</p>
                      <p className="text-[11px] text-navy-500">stored</p>
                    </div>
                  )}
                  {isOpen ? <ChevronDown size={16} className="text-navy-400" /> : <ChevronRight size={16} className="text-navy-400" />}
                </div>
              </button>

              {isOpen && b.count > 0 && (
                <div className="border-t border-navy-100">
                  <div className="p-4 bg-navy-50/50 flex flex-wrap gap-3">
                    {Object.entries(b.byType).map(([type, count]) => {
                      const tm = FILE_TYPE_META[type];
                      return (
                        <div key={type} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${tm?.bg ?? 'bg-navy-100'} border-navy-100`}>
                          <FileTypeIcon type={type} size={12} />
                          <span className="text-xs font-medium text-navy-700">{type.toUpperCase()}</span>
                          <span className="text-xs text-navy-500">×{count}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="divide-y divide-navy-50">
                    {b.rows.slice(0, 5).map(r => (
                      <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                        <FileTypeIcon type={r.file_type} size={13} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-navy-800 truncate">{r.report_name}</p>
                          <p className="text-xs text-navy-400">{r.source_name} · {r.report_year ?? '—'}</p>
                        </div>
                        <ExtractionBadge status={r.extraction_status} />
                        <span className="text-xs text-navy-400">{fmtSize(r.file_size_bytes)}</span>
                      </div>
                    ))}
                    {b.rows.length > 5 && (
                      <div className="px-5 py-2.5 text-xs text-navy-400">+{b.rows.length - 5} more files</div>
                    )}
                  </div>
                </div>
              )}
              {isOpen && b.count === 0 && (
                <div className="border-t border-navy-100 p-6 text-center text-sm text-navy-400">No files in this bucket</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-navy-800 mb-4">Supported File Types</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {Object.entries(FILE_TYPE_META).map(([type, meta]) => (
            <div key={type} className={`flex flex-col items-center gap-2 p-3 rounded-xl border border-navy-100 ${meta.bg}`}>
              <meta.icon size={22} className={meta.color} />
              <div className="text-center">
                <p className="font-semibold text-navy-900 text-xs">{meta.label}</p>
                <p className="text-[10px] text-navy-400">.{type}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-navy-800 mb-3">Ingestion Pipeline</h3>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { label: 'Upload', cls: 'bg-primary-100 text-primary-700' },
            null,
            { label: 'Extraction', cls: 'bg-blue-100 text-blue-700' },
            null,
            { label: 'Review', cls: 'bg-warning-100 text-warning-700' },
            null,
            { label: 'Approved', cls: 'bg-success-100 text-success-700' },
            null,
            { label: 'Benchmark DB', cls: 'bg-navy-800 text-white' },
          ].map((step, i) =>
            step
              ? <span key={i} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${step.cls}`}>{step.label}</span>
              : <ArrowRight key={i} size={13} className="text-navy-300" />
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'Rejected', desc: 'Moved to rejected-imports bucket', cls: 'bg-error-50 text-error-700 border-error-200' },
            { label: 'Archived', desc: 'Moved to benchmark-archives bucket', cls: 'bg-navy-50 text-navy-700 border-navy-200' },
            { label: 'Audit Flagged', desc: 'Copied to source-audit-files bucket', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
          ].map(s => (
            <div key={s.label} className={`flex items-center gap-2 p-2.5 rounded-lg border ${s.cls}`}>
              <span className="text-xs font-semibold">{s.label}:</span>
              <span className="text-xs">{s.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Analytics Tab ─────────────────────────────────────────────────────────────

function AnalyticsTab() {
  const { uploads } = useBenchmarkFileUploads();

  const byType = useMemo(() => {
    const counts: Record<string, number> = {};
    uploads.forEach(u => { counts[u.file_type] = (counts[u.file_type] ?? 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [uploads]);

  const byBucket = useMemo(() => {
    const counts: Record<string, number> = {};
    uploads.forEach(u => { counts[u.storage_bucket] = (counts[u.storage_bucket] ?? 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [uploads]);

  const bySource = useMemo(() => {
    const counts: Record<string, { total: number; approved: number; bytes: number }> = {};
    uploads.forEach(u => {
      counts[u.source_name] = counts[u.source_name] ?? { total: 0, approved: 0, bytes: 0 };
      counts[u.source_name].total++;
      if (u.review_status === 'approved') counts[u.source_name].approved++;
      counts[u.source_name].bytes += u.file_size_bytes ?? 0;
    });
    return Object.entries(counts).sort((a, b) => b[1].total - a[1].total).slice(0, 12);
  }, [uploads]);

  const byYear = useMemo(() => {
    const counts: Record<string, number> = {};
    uploads.forEach(u => { const y = String(u.report_year ?? 'Unknown'); counts[y] = (counts[y] ?? 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[0].localeCompare(a[0]));
  }, [uploads]);

  const totalBytes = uploads.reduce((s, u) => s + (u.file_size_bytes ?? 0), 0);
  const totalExtracted = uploads.reduce((s, u) => s + (u.extracted_records ?? 0), 0);
  const approvalRate = uploads.length > 0 ? Math.round((uploads.filter(u => u.review_status === 'approved').length / uploads.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Files',       value: uploads.length },
          { label: 'Total Storage',     value: fmtSize(totalBytes) },
          { label: 'Records Extracted', value: totalExtracted.toLocaleString() },
          { label: 'Approval Rate',     value: `${approvalRate}%` },
        ].map(s => (
          <div key={s.label} className="card p-5 text-center">
            <p className="text-2xl font-bold text-navy-900">{s.value}</p>
            <p className="text-xs text-navy-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card p-5">
          <h3 className="font-semibold text-navy-800 mb-4 flex items-center gap-2">
            <BarChart2 size={14} className="text-primary-600" />Files by Type
          </h3>
          {byType.length === 0 ? (
            <p className="text-xs text-navy-400 text-center py-4">No data yet</p>
          ) : (
            <div className="space-y-3">
              {byType.map(([type, count]) => {
                const pct = uploads.length > 0 ? Math.round((count / uploads.length) * 100) : 0;
                const meta = FILE_TYPE_META[type];
                return (
                  <div key={type} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        {meta && <meta.icon size={11} className={meta.color} />}
                        {type.toUpperCase()}
                      </span>
                      <span className="text-navy-500">{count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 bg-navy-100 rounded-full">
                      <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-navy-800 mb-4 flex items-center gap-2">
            <HardDrive size={14} className="text-navy-600" />Files by Bucket
          </h3>
          {byBucket.length === 0 ? (
            <p className="text-xs text-navy-400 text-center py-4">No data yet</p>
          ) : (
            <div className="space-y-3">
              {byBucket.map(([bucket, count]) => {
                const pct = uploads.length > 0 ? Math.round((count / uploads.length) * 100) : 0;
                const bMeta = BUCKET_META[bucket];
                const BIcon = bMeta?.icon ?? HardDrive;
                const label = MODULE4_BUCKETS.find(b => b.id === bucket)?.label ?? bucket;
                return (
                  <div key={bucket} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        <BIcon size={11} className={bMeta?.color ?? 'text-navy-500'} />
                        {label}
                      </span>
                      <span className="text-navy-500">{count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 bg-navy-100 rounded-full">
                      <div className={`h-full rounded-full transition-all ${bMeta?.bg ?? 'bg-navy-400'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-navy-800 mb-4 flex items-center gap-2">
            <Clock size={14} className="text-warning-600" />Files by Year
          </h3>
          {byYear.length === 0 ? (
            <p className="text-xs text-navy-400 text-center py-4">No data yet</p>
          ) : (
            <div className="space-y-3">
              {byYear.map(([year, count]) => {
                const pct = uploads.length > 0 ? Math.round((count / uploads.length) * 100) : 0;
                return (
                  <div key={year} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{year}</span>
                      <span className="text-navy-500">{count}</span>
                    </div>
                    <div className="h-1.5 bg-navy-100 rounded-full">
                      <div className="h-full bg-warning-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-navy-800 mb-4 flex items-center gap-2">
          <Database size={14} className="text-accent-600" />Files by Source
        </h3>
        {bySource.length === 0 ? (
          <p className="text-xs text-navy-400 text-center py-6">No data yet</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {bySource.map(([source, { total, approved, bytes }]) => (
              <div key={source} className="flex items-center justify-between p-3 bg-navy-50 rounded-lg">
                <div className="min-w-0">
                  <p className="font-semibold text-navy-800 text-sm truncate">{source}</p>
                  <p className="text-xs text-navy-400">{fmtSize(bytes)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-navy-500">{total} files</span>
                  {approved > 0 && (
                    <span className="bg-success-100 text-success-700 px-1.5 py-0.5 rounded text-[10px] font-medium">{approved} approved</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Page Shell ────────────────────────────────────────────────────────────────

export default function BenchmarkFileIngestionPage() {
  const [tab, setTab] = useState('uploads');
  const { stats } = useBenchmarkFileUploads();

  return (
    <PageWrapper>
      <SectionHeader
        title="File Ingestion Center"
        description="Upload and process PDF, Excel, CSV, Word, JSON, and XML benchmark source files across 5 dedicated storage buckets."
        action={
          <Link to="/benchmarks/import" className="btn-ghost flex items-center gap-2 text-sm">
            Import Center <ArrowRight size={14} />
          </Link>
        }
      />

      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
        <HardDrive size={15} className="text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-800">
          <span className="font-semibold">5 Storage Buckets Active: </span>
          benchmark-source-files · extracted-benchmark-data · benchmark-archives · rejected-imports · source-audit-files.
          Files are encrypted in transit and stored privately — JWT required for access.
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 bg-navy-50 border border-navy-200 rounded-xl">
        <GitBranch size={14} className="text-navy-600 shrink-0" />
        <div className="flex items-center gap-2 flex-wrap text-xs text-navy-600">
          {['Upload', 'Extract', 'Review', 'Approve', 'Archive'].map((step, i, arr) => (
            <>
              <span key={step} className="font-medium">{step}</span>
              {i < arr.length - 1 && <ArrowRight key={`arr-${i}`} size={11} className="text-navy-400" />}
            </>
          ))}
          <span className="text-navy-400 mx-1">or</span>
          <span className="font-medium text-error-600">Reject</span>
          <span className="text-navy-400">/</span>
          <span className="font-medium text-amber-600">Flag for Audit</span>
        </div>
      </div>

      <TabNav
        tabs={[
          { key: 'uploads',   label: 'File Uploads',      count: stats.total },
          { key: 'buckets',   label: 'Storage Buckets',   count: MODULE4_BUCKETS.length },
          { key: 'analytics', label: 'Analytics' },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="mt-6">
        {tab === 'uploads'   && <UploadsTab />}
        {tab === 'buckets'   && <BucketsTab />}
        {tab === 'analytics' && <AnalyticsTab />}
      </div>
    </PageWrapper>
  );
}
