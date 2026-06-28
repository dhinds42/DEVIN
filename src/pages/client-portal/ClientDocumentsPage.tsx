import { useState, useRef } from 'react';
import {
  FolderOpen, Upload, FileText, X, CheckCircle2,
  Download, AlertCircle, Image, Film, Archive,
} from 'lucide-react';
import { useClientPortalData } from '../../hooks/useClientPortal';
import { supabase } from '../../lib/supabase';
import type { DocumentType } from '../../types';

const DOC_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'financial_statement',    label: 'Financial Statement' },
  { value: 'safety_report',         label: 'Safety Report' },
  { value: 'compliance_certificate', label: 'Compliance Certificate' },
  { value: 'insurance_policy',      label: 'Insurance Policy' },
  { value: 'fleet_record',          label: 'Fleet Record' },
  { value: 'employment_record',     label: 'Employment Record' },
  { value: 'contract',              label: 'Contract' },
  { value: 'other',                 label: 'Other' },
];

const REQUIRED_DOCS: DocumentType[] = [
  'financial_statement',
  'safety_report',
  'compliance_certificate',
  'insurance_policy',
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ mimeType }: { mimeType?: string }) {
  if (!mimeType) return <FileText size={16} className="text-slate-400" />;
  if (mimeType.startsWith('image/')) return <Image size={16} className="text-primary-400" />;
  if (mimeType.startsWith('video/')) return <Film size={16} className="text-accent-400" />;
  if (mimeType.includes('zip') || mimeType.includes('rar')) return <Archive size={16} className="text-warning-400" />;
  return <FileText size={16} className="text-slate-400" />;
}

export default function ClientDocumentsPage() {
  const { documents, loading, uploadDocument } = useClientPortalData();
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<DocumentType>('other');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submittedTypes = new Set(documents.map(d => d.document_type));

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadError(null);
    try {
      await uploadDocument(selectedFile, docType);
      setUploadSuccess(true);
      setShowUpload(false);
      setSelectedFile(null);
      setDocType('other');
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Documents</h1>
          <p className="text-slate-500 mt-1 text-sm">Upload and manage your organization's documents</p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="btn-primary gap-2 text-sm py-2.5 px-4 self-start sm:self-auto"
        >
          <Upload size={15} /> Upload Document
        </button>
      </div>

      {uploadSuccess && (
        <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-success-600" />
          <p className="text-sm font-medium text-success-700">Document uploaded successfully!</p>
        </div>
      )}

      {/* Required checklist */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Required Documents</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {REQUIRED_DOCS.map(dt => {
            const submitted = submittedTypes.has(dt);
            return (
              <div key={dt} className={`flex items-center gap-2.5 p-3 rounded-xl border ${
                submitted ? 'bg-success-50 border-success-200' : 'bg-slate-50 border-slate-200'
              }`}>
                {submitted
                  ? <CheckCircle2 size={16} className="text-success-500 shrink-0" />
                  : <div className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />}
                <span className={`text-sm font-medium capitalize ${submitted ? 'text-success-700' : 'text-slate-600'}`}>
                  {dt.replace(/_/g, ' ')}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Documents list */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">All Documents</h3>
          <FolderOpen size={16} className="text-slate-400" />
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center">
            <FolderOpen size={36} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-semibold text-slate-700">No documents yet</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">Upload documents to share with your consultant</p>
            <button onClick={() => setShowUpload(true)} className="btn-primary text-sm gap-2">
              <Upload size={14} /> Upload First Document
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {documents.map(doc => (
              <div key={doc.id} className="px-5 py-4 flex items-center gap-3 hover:bg-slate-50 transition-colors">
                <div className="p-2 bg-slate-100 rounded-lg shrink-0">
                  <FileIcon mimeType={doc.mime_type} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{doc.file_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-400 capitalize">{doc.document_type.replace(/_/g, ' ')}</span>
                    {doc.file_size && (
                      <span className="text-xs text-slate-300">·</span>
                    )}
                    {doc.file_size && (
                      <span className="text-xs text-slate-400">{formatBytes(doc.file_size)}</span>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-400">
                    {new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <span className={`text-xs font-semibold capitalize ${doc.status === 'active' ? 'text-success-600' : 'text-slate-400'}`}>
                    {doc.status}
                  </span>
                </div>
                <button
                  className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors shrink-0"
                  title="Download"
                  onClick={async () => {
                    const { data } = await supabase.storage.from('documents').createSignedUrl(doc.file_path, 60);
                    if (data?.signedUrl) { const a = document.createElement('a'); a.href = data.signedUrl; a.download = doc.file_name; a.click(); }
                  }}
                >
                  <Download size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Upload Document</h3>
              <button onClick={() => { setShowUpload(false); setSelectedFile(null); setUploadError(null); }}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {uploadError && (
                <div className="bg-error-50 border border-error-200 rounded-xl p-3 flex items-center gap-2 text-sm text-error-700">
                  <AlertCircle size={15} /> {uploadError}
                </div>
              )}

              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  dragOver ? 'border-primary-400 bg-primary-50' :
                  selectedFile ? 'border-success-400 bg-success-50' : 'border-slate-200 hover:border-primary-300 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={e => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                />
                {selectedFile ? (
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle2 size={20} className="text-success-500" />
                    <span className="text-sm font-medium text-success-700 truncate max-w-48">{selectedFile.name}</span>
                  </div>
                ) : (
                  <>
                    <Upload size={24} className="mx-auto text-slate-400 mb-2" />
                    <p className="text-sm font-medium text-slate-700">Drop file here or click to browse</p>
                    <p className="text-xs text-slate-400 mt-1">PDF, Excel, Word, images up to 50MB</p>
                  </>
                )}
              </div>

              <div>
                <label className="input-label">Document Type</label>
                <select
                  className="input-field"
                  value={docType}
                  onChange={e => setDocType(e.target.value as DocumentType)}
                >
                  {DOC_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3 px-5 pb-5">
              <button
                onClick={() => { setShowUpload(false); setSelectedFile(null); setUploadError(null); }}
                className="btn-ghost flex-1"
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                className="btn-primary flex-1 gap-2"
                disabled={!selectedFile || uploading}
              >
                {uploading ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Uploading…</>
                ) : (
                  <><Upload size={14} /> Upload</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
