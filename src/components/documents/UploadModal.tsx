import { useState, useRef } from 'react';
import {
  X, Upload, CheckCircle2, AlertCircle, FileText,
  Plus, Loader2,
} from 'lucide-react';
import type { DocumentCategory, DocumentType } from '../../types/documents';
import {
  CATEGORY_LABELS, DOC_TYPE_OPTIONS,
} from '../../types/documents';
import type { UploadMeta } from '../../hooks/useDocuments';
import { validateUpload, ALLOWED_TYPES_LABEL } from '../../lib/uploadSecurity';

interface UploadModalProps {
  onClose: () => void;
  onUpload: (files: File[], meta: UploadMeta) => Promise<void>;
  uploading: boolean;
  defaultCategory?: DocumentCategory;
}

interface PendingFile {
  file: File;
  category: DocumentCategory;
  document_type: DocumentType;
  description: string;
  tags: string;
  validationError?: string;
}

export default function UploadModal({ onClose, onUpload, uploading, defaultCategory }: UploadModalProps) {
  const [dragOver, setDragOver] = useState(false);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const newEntries: PendingFile[] = Array.from(files).map(f => {
      const validation = validateUpload(f, 'document');
      return {
        file: f,
        category: defaultCategory ?? 'other',
        document_type: 'other',
        description: '',
        tags: '',
        validationError: validation.valid ? undefined : validation.error,
      };
    });
    setPending(prev => [...prev, ...newEntries]);
  };

  const updatePending = (i: number, patch: Partial<PendingFile>) => {
    setPending(prev => prev.map((p, idx) => idx === i ? { ...p, ...patch } : p));
  };

  const removePending = (i: number) => {
    setPending(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async () => {
    if (pending.length === 0) return;

    const invalid = pending.find(p => p.validationError);
    if (invalid) {
      setError(`Cannot upload: ${invalid.validationError}`);
      return;
    }

    setError(null);
    try {
      for (const p of pending) {
        await onUpload([p.file], {
          category: p.category,
          document_type: p.document_type,
          description: p.description || undefined,
          tags: p.tags ? p.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        });
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    }
  };

  const hasInvalid = pending.some(p => p.validationError);

  return (
    <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100">
          <h2 className="text-lg font-bold text-navy-900">Upload Documents</h2>
          <button onClick={onClose} disabled={uploading}
            className="p-2 text-navy-400 hover:text-navy-700 hover:bg-navy-50 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-error-50 border border-error-200 rounded-xl text-sm text-error-700">
              <AlertCircle size={15} className="flex-shrink-0" /> {error}
            </div>
          )}

          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragOver
                ? 'border-primary-400 bg-primary-50 scale-[1.01]'
                : 'border-navy-200 hover:border-primary-300 hover:bg-navy-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={e => addFiles(e.target.files)}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.csv,.txt,.json,.xml"
            />
            <Upload size={28} className={`mx-auto mb-3 ${dragOver ? 'text-primary-500' : 'text-navy-400'}`} />
            <p className="text-sm font-semibold text-navy-700">Drop files here or click to browse</p>
            <p className="text-xs text-navy-400 mt-1">{ALLOWED_TYPES_LABEL} · max 25 MB per file</p>
          </div>

          {/* File list */}
          {pending.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-navy-700">{pending.length} file{pending.length > 1 ? 's' : ''} selected</p>
              {pending.map((p, i) => (
                <div key={i} className={`border rounded-xl p-4 space-y-3 ${p.validationError ? 'border-error-300 bg-error-50' : 'border-navy-100'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${p.validationError ? 'bg-error-100' : 'bg-primary-50'}`}>
                        <FileText size={16} className={p.validationError ? 'text-error-500' : 'text-primary-500'} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy-800 truncate">{p.file.name}</p>
                        <p className="text-xs text-navy-400">
                          {p.file.size < 1048576
                            ? `${(p.file.size / 1024).toFixed(1)} KB`
                            : `${(p.file.size / 1048576).toFixed(1)} MB`}
                        </p>
                        {p.validationError && (
                          <p className="text-xs text-error-600 mt-0.5">{p.validationError}</p>
                        )}
                      </div>
                    </div>
                    <button onClick={() => removePending(i)}
                      className="p-1 text-navy-300 hover:text-error-500 transition-colors flex-shrink-0">
                      <X size={14} />
                    </button>
                  </div>

                  {!p.validationError && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="input-label">Category</label>
                          <select
                            className="input-field py-2 text-sm"
                            value={p.category}
                            onChange={e => updatePending(i, { category: e.target.value as DocumentCategory })}
                          >
                            {(Object.keys(CATEGORY_LABELS) as DocumentCategory[]).map(c => (
                              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="input-label">Document Type</label>
                          <select
                            className="input-field py-2 text-sm"
                            value={p.document_type}
                            onChange={e => updatePending(i, { document_type: e.target.value as DocumentType })}
                          >
                            {DOC_TYPE_OPTIONS.map(o => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="input-label">Description (optional)</label>
                        <input
                          type="text"
                          className="input-field py-2 text-sm"
                          placeholder="Brief description of this document…"
                          value={p.description}
                          onChange={e => updatePending(i, { description: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="input-label">Tags (comma-separated)</label>
                        <input
                          type="text"
                          className="input-field py-2 text-sm"
                          placeholder="e.g. 2025, Q4, audit"
                          value={p.tags}
                          onChange={e => updatePending(i, { tags: e.target.value })}
                        />
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Add more files button */}
          {pending.length > 0 && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-navy-200 rounded-xl text-sm text-navy-500 hover:border-primary-300 hover:text-primary-600 transition-colors"
            >
              <Plus size={15} /> Add more files
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-navy-100">
          <button onClick={onClose} disabled={uploading} className="btn-ghost">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={pending.length === 0 || uploading || hasInvalid}
            className="btn-primary gap-2"
          >
            {uploading ? (
              <><Loader2 size={15} className="animate-spin" /> Uploading…</>
            ) : (
              <><CheckCircle2 size={15} /> Upload {pending.length > 0 ? `${pending.length} File${pending.length > 1 ? 's' : ''}` : 'Files'}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
