import { useState, useEffect, useRef } from 'react';
import {
  X, Clock, Download, Upload, Loader2, CheckCircle2,
  AlertCircle, ChevronDown,
} from 'lucide-react';
import type { DocRecord, DocVersion } from '../../types/documents';
import { formatBytes } from '../../types/documents';

interface VersionHistoryModalProps {
  doc: DocRecord;
  onClose: () => void;
  onDownloadVersion: (version: DocVersion) => void;
  loadVersions: (docId: string) => Promise<DocVersion[]>;
  uploadVersion: (doc: DocRecord, file: File, notes: string) => Promise<void>;
  uploading: boolean;
}

export default function VersionHistoryModal({
  doc, onClose, onDownloadVersion, loadVersions, uploadVersion, uploading,
}: VersionHistoryModalProps) {
  const [versions, setVersions] = useState<DocVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadVersions(doc.id).then(v => {
      setVersions(v);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [doc.id, loadVersions]);

  const handleUploadVersion = async () => {
    if (!newFile) return;
    setError(null);
    try {
      await uploadVersion(doc, newFile, notes);
      const refreshed = await loadVersions(doc.id);
      setVersions(refreshed);
      setShowUpload(false);
      setNewFile(null);
      setNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleDownloadVersion = async (v: DocVersion) => {
    try {
      onDownloadVersion(v);
    } catch { /* ignore download errors */ }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Version History</h2>
            <p className="text-xs text-navy-400 mt-0.5 truncate max-w-64">{doc.file_name}</p>
          </div>
          <button onClick={onClose} className="p-2 text-navy-400 hover:text-navy-700 hover:bg-navy-50 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-error-50 border border-error-200 rounded-xl text-sm text-error-700">
              <AlertCircle size={14} /> {error}
            </div>
          )}

          {/* Current version banner */}
          <div className="flex items-center gap-3 p-4 bg-primary-50 border border-primary-200 rounded-xl">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-primary-700">v{doc.version_number}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-primary-800">{doc.file_name}</p>
              <p className="text-xs text-primary-600 mt-0.5">
                Current · {doc.file_size ? formatBytes(doc.file_size) : '—'} · {new Date(doc.updated_at).toLocaleDateString()}
              </p>
            </div>
            <span className="px-2 py-0.5 bg-primary-200 text-primary-800 text-xs font-bold rounded-full flex-shrink-0">
              Current
            </span>
          </div>

          {/* Past versions */}
          {loading ? (
            <div className="flex items-center justify-center py-8 gap-2">
              <Loader2 size={18} className="text-primary-500 animate-spin" />
              <span className="text-sm text-navy-500">Loading history…</span>
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-6">
              <Clock size={28} className="mx-auto text-navy-300 mb-2" />
              <p className="text-sm text-navy-500">No previous versions</p>
              <p className="text-xs text-navy-400 mt-1">Upload a new version to start tracking history.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-navy-500 uppercase tracking-wider">Previous Versions</p>
              {versions.map(v => (
                <div key={v.id} className="flex items-center gap-3 p-3.5 border border-navy-100 rounded-xl hover:bg-navy-50 transition-colors">
                  <div className="w-8 h-8 bg-navy-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-navy-600">v{v.version_number}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-800 truncate">{v.file_name}</p>
                    <p className="text-xs text-navy-400 mt-0.5">
                      {v.file_size ? formatBytes(v.file_size) : '—'} · {new Date(v.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                    {v.notes && <p className="text-xs text-navy-500 mt-0.5 italic">"{v.notes}"</p>}
                  </div>
                  <button
                    onClick={() => handleDownloadVersion(v)}
                    className="p-1.5 text-navy-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors flex-shrink-0"
                  >
                    <Download size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Upload new version section */}
          <div className="border border-navy-100 rounded-xl overflow-hidden">
            <button
              onClick={() => setShowUpload(p => !p)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-navy-50 transition-colors"
            >
              <span className="text-sm font-semibold text-navy-800 flex items-center gap-2">
                <Upload size={15} className="text-primary-500" />
                Upload New Version
              </span>
              <ChevronDown size={15} className={`text-navy-400 transition-transform ${showUpload ? 'rotate-180' : ''}`} />
            </button>

            {showUpload && (
              <div className="px-4 pb-4 space-y-3 border-t border-navy-100 pt-3">
                <div
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) setNewFile(f); }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                    dragOver ? 'border-primary-400 bg-primary-50' :
                    newFile ? 'border-success-400 bg-success-50' : 'border-navy-200 hover:border-primary-300'
                  }`}
                >
                  <input ref={fileInputRef} type="file" className="hidden" onChange={e => e.target.files?.[0] && setNewFile(e.target.files[0])} />
                  {newFile ? (
                    <div className="flex items-center justify-center gap-2">
                      <CheckCircle2 size={16} className="text-success-500" />
                      <span className="text-sm font-medium text-success-700 truncate max-w-48">{newFile.name}</span>
                    </div>
                  ) : (
                    <>
                      <Upload size={18} className="mx-auto text-navy-400 mb-1.5" />
                      <p className="text-sm text-navy-500">Drop file or click to select</p>
                    </>
                  )}
                </div>

                <div>
                  <label className="input-label">Version Notes</label>
                  <input
                    type="text"
                    className="input-field py-2 text-sm"
                    placeholder="What changed in this version?"
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>

                <button
                  onClick={handleUploadVersion}
                  disabled={!newFile || uploading}
                  className="btn-primary w-full gap-2 py-2.5 text-sm"
                >
                  {uploading
                    ? <><Loader2 size={14} className="animate-spin" /> Uploading…</>
                    : <><Upload size={14} /> Publish v{doc.version_number + 1}</>
                  }
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
