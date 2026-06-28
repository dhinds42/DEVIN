import { useState, useEffect } from 'react';
import {
  X, Download, FileText, Image, Film, File, ExternalLink,
  Loader2, AlertCircle,
} from 'lucide-react';
import type { DocRecord } from '../../types/documents';
import {
  CATEGORY_LABELS, CATEGORY_COLORS, REVIEW_LABELS, REVIEW_STYLES,
  AI_LABELS, AI_STYLES, formatBytes,
} from '../../types/documents';
import { supabase } from '../../lib/supabase';

interface PreviewModalProps {
  doc: DocRecord;
  onClose: () => void;
  onDownload: (doc: DocRecord) => void;
}

function getFileCategory(mime?: string | null) {
  if (!mime) return 'other';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  return 'other';
}

function FileTypeIcon({ mime, size = 20 }: { mime?: string | null; size?: number }) {
  const fc = getFileCategory(mime);
  if (fc === 'image') return <Image size={size} className="text-primary-500" />;
  if (fc === 'video') return <Film size={size} className="text-accent-500" />;
  if (fc === 'pdf') return <FileText size={size} className="text-error-500" />;
  return <File size={size} className="text-navy-400" />;
}

export default function PreviewModal({ doc, onClose, onDownload }: PreviewModalProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loadingUrl, setLoadingUrl] = useState(true);
  const [urlError, setUrlError] = useState<string | null>(null);

  const fileCategory = getFileCategory(doc.mime_type);
  const canPreview = fileCategory === 'pdf' || fileCategory === 'image';

  useEffect(() => {
    if (!canPreview) { setLoadingUrl(false); return; }
    supabase.storage
      .from('documents')
      .createSignedUrl(doc.file_path, 3600)
      .then(({ data, error }) => {
        if (error || !data?.signedUrl) setUrlError('Could not generate preview URL.');
        else setSignedUrl(data.signedUrl);
        setLoadingUrl(false);
      });
  }, [doc.file_path, canPreview]);

  return (
    <div className="fixed inset-0 z-50 bg-navy-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-navy-100">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <FileTypeIcon mime={doc.mime_type} />
            <div className="min-w-0">
              <p className="font-bold text-navy-900 truncate">{doc.file_name}</p>
              <p className="text-xs text-navy-400 mt-0.5">
                v{doc.version_number} · {doc.file_size ? formatBytes(doc.file_size) : 'Unknown size'} · {doc.mime_type ?? 'Unknown type'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => onDownload(doc)}
              className="btn-secondary gap-2 py-2 px-4 text-sm"
            >
              <Download size={14} /> Download
            </button>
            <button onClick={onClose} className="p-2 text-navy-400 hover:text-navy-700 hover:bg-navy-50 rounded-lg transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Preview pane */}
          <div className="flex-1 bg-navy-50 flex items-center justify-center overflow-hidden">
            {canPreview ? (
              loadingUrl ? (
                <div className="text-center">
                  <Loader2 size={28} className="mx-auto text-primary-500 animate-spin mb-3" />
                  <p className="text-sm text-navy-500">Loading preview…</p>
                </div>
              ) : urlError ? (
                <div className="text-center p-6">
                  <AlertCircle size={28} className="mx-auto text-error-400 mb-3" />
                  <p className="text-sm text-navy-600">{urlError}</p>
                </div>
              ) : fileCategory === 'pdf' && signedUrl ? (
                <iframe
                  src={signedUrl}
                  title={doc.file_name}
                  className="w-full h-full border-0"
                  style={{ minHeight: 500 }}
                />
              ) : fileCategory === 'image' && signedUrl ? (
                <img
                  src={signedUrl}
                  alt={doc.file_name}
                  className="max-w-full max-h-full object-contain p-4"
                />
              ) : null
            ) : (
              <div className="text-center p-10">
                <div className="w-20 h-20 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4">
                  <FileTypeIcon mime={doc.mime_type} size={36} />
                </div>
                <p className="font-semibold text-navy-700 mb-1">{doc.file_name}</p>
                <p className="text-sm text-navy-400 mb-5">Preview not available for this file type.</p>
                <button onClick={() => onDownload(doc)} className="btn-primary gap-2 text-sm">
                  <Download size={14} /> Download to view
                </button>
                {signedUrl && (
                  <a href={signedUrl} target="_blank" rel="noreferrer"
                    className="btn-ghost gap-2 text-sm mt-2">
                    <ExternalLink size={14} /> Open in new tab
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Metadata panel */}
          <aside className="w-72 border-l border-navy-100 overflow-y-auto p-5 space-y-5 flex-shrink-0">
            <div>
              <p className="text-xs font-semibold text-navy-400 uppercase tracking-wider mb-2">Details</p>
              <dl className="space-y-2.5">
                <MetaRow label="Category">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${CATEGORY_COLORS[doc.category]}`}>
                    {CATEGORY_LABELS[doc.category]}
                  </span>
                </MetaRow>
                <MetaRow label="Type">
                  <span className="text-sm text-navy-700 capitalize">
                    {doc.document_type.replace(/_/g, ' ')}
                  </span>
                </MetaRow>
                <MetaRow label="Version">
                  <span className="text-sm font-mono text-navy-700">v{doc.version_number}</span>
                </MetaRow>
                <MetaRow label="Size">
                  <span className="text-sm text-navy-700">{doc.file_size ? formatBytes(doc.file_size) : '—'}</span>
                </MetaRow>
                <MetaRow label="Uploaded">
                  <span className="text-sm text-navy-700">
                    {new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </MetaRow>
              </dl>
            </div>

            <div>
              <p className="text-xs font-semibold text-navy-400 uppercase tracking-wider mb-2">Status</p>
              <dl className="space-y-2.5">
                <MetaRow label="Review">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${REVIEW_STYLES[doc.review_status]}`}>
                    {REVIEW_LABELS[doc.review_status]}
                  </span>
                </MetaRow>
                <MetaRow label="AI Analysis">
                  <span className={`text-xs font-semibold ${AI_STYLES[doc.ai_status]}`}>
                    {AI_LABELS[doc.ai_status]}
                  </span>
                </MetaRow>
              </dl>
            </div>

            {doc.description && (
              <div>
                <p className="text-xs font-semibold text-navy-400 uppercase tracking-wider mb-1">Description</p>
                <p className="text-sm text-navy-600">{doc.description}</p>
              </div>
            )}

            {doc.tags.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-navy-400 uppercase tracking-wider mb-2">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {doc.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-navy-100 text-navy-600 text-xs rounded-full">{tag}</span>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-xs text-navy-400 flex-shrink-0">{label}</dt>
      <dd className="flex justify-end">{children}</dd>
    </div>
  );
}
