import { useState, useMemo } from 'react';
import {
  FolderOpen, Upload, Search, Filter, Download, Eye,
  Clock, Layers, CheckCircle2, AlertCircle, FileText,
  Image, Film, File, Archive, LayoutList, LayoutGrid,
  Brain, Loader2, ChevronDown, X,
} from 'lucide-react';
import type { DocRecord, DocVersion, DocumentCategory, ReviewStatus } from '../../types/documents';
import {
  CATEGORY_LABELS, CATEGORY_COLORS, CATEGORY_DOT,
  REVIEW_LABELS, REVIEW_STYLES, AI_LABELS, AI_STYLES,
  formatBytes,
} from '../../types/documents';
import { useDocuments } from '../../hooks/useDocuments';
import UploadModal from '../../components/documents/UploadModal';
import PreviewModal from '../../components/documents/PreviewModal';
import VersionHistoryModal from '../../components/documents/VersionHistoryModal';
import { supabase } from '../../lib/supabase';

type ViewMode = 'list' | 'grid';

const ALL_CATEGORIES: (DocumentCategory | 'all')[] = [
  'all', 'financial', 'operations', 'fleet', 'safety',
  'compliance', 'workforce', 'technology', 'customer', 'other',
];

function FileIcon({ mime, size = 18 }: { mime?: string | null; size?: number }) {
  if (!mime) return <FileText size={size} className="text-navy-400" />;
  if (mime.startsWith('image/')) return <Image size={size} className="text-primary-500" />;
  if (mime.startsWith('video/')) return <Film size={size} className="text-warning-500" />;
  if (mime === 'application/pdf') return <FileText size={size} className="text-error-500" />;
  return <File size={size} className="text-navy-400" />;
}

export default function DocumentsPage() {
  const [activeCategory, setActiveCategory] = useState<DocumentCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [filterReview, setFilterReview] = useState<ReviewStatus | 'all'>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocRecord | null>(null);
  const [versionDoc, setVersionDoc] = useState<DocRecord | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [reviewMenuId, setReviewMenuId] = useState<string | null>(null);

  const { docs, loading, uploading, uploadFiles, downloadDoc, archiveDoc, updateReviewStatus, loadVersions, uploadVersion } = useDocuments();

  // Counts per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: docs.length };
    for (const d of docs) counts[d.category] = (counts[d.category] ?? 0) + 1;
    return counts;
  }, [docs]);

  // Filtered docs
  const filteredDocs = useMemo(() => {
    return docs.filter(d => {
      if (activeCategory !== 'all' && d.category !== activeCategory) return false;
      if (filterReview !== 'all' && d.review_status !== filterReview) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!d.file_name.toLowerCase().includes(q) &&
            !d.document_type.toLowerCase().includes(q) &&
            !(d.description?.toLowerCase().includes(q)) &&
            !d.tags.some(t => t.toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [docs, activeCategory, filterReview, search]);

  // Stats
  const stats = useMemo(() => ({
    total: docs.length,
    pendingReview: docs.filter(d => d.review_status === 'pending').length,
    approved: docs.filter(d => d.review_status === 'approved').length,
    aiProcessing: docs.filter(d => d.ai_status === 'processing').length,
  }), [docs]);

  const handleArchive = async (id: string) => {
    setArchivingId(id);
    try { await archiveDoc(id); } finally { setArchivingId(null); }
  };

  const handleDownloadVersion = async (version: DocVersion) => {
    const { data } = await supabase.storage.from('documents').createSignedUrl(version.file_path, 3600);
    if (!data?.signedUrl) return;
    const a = document.createElement('a');
    a.href = data.signedUrl;
    a.download = version.file_name;
    a.click();
  };

  return (
    <div className="flex h-full min-h-screen bg-navy-50">

      {/* ── Category Sidebar ──────────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-r border-navy-100 flex-shrink-0">
        <div className="px-5 py-5 border-b border-navy-100">
          <h2 className="font-bold text-navy-900 text-base">Documents</h2>
          <p className="text-xs text-navy-400 mt-0.5">{stats.total} total files</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {ALL_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeCategory === cat
                  ? 'bg-primary-50 text-primary-700 border border-primary-200'
                  : 'text-navy-600 hover:bg-navy-50 hover:text-navy-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {cat !== 'all' && (
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${CATEGORY_DOT[cat]}`} />
                )}
                {cat === 'all' && <FolderOpen size={14} className="flex-shrink-0 text-navy-400" />}
                <span className="capitalize">{cat === 'all' ? 'All Documents' : CATEGORY_LABELS[cat]}</span>
              </div>
              {categoryCounts[cat] > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                  activeCategory === cat ? 'bg-primary-100 text-primary-700' : 'bg-navy-100 text-navy-500'
                }`}>
                  {categoryCounts[cat]}
                </span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">

        {/* Stats bar */}
        <div className="bg-white border-b border-navy-100 px-6 py-4">
          <div className="flex flex-wrap items-center gap-6">
            <StatPill icon={<FolderOpen size={15} className="text-navy-400" />} label="Total" value={stats.total} color="text-navy-900" />
            <StatPill icon={<Clock size={15} className="text-warning-500" />} label="Pending Review" value={stats.pendingReview} color="text-warning-700" />
            <StatPill icon={<CheckCircle2 size={15} className="text-success-500" />} label="Approved" value={stats.approved} color="text-success-700" />
            <StatPill icon={<Brain size={15} className="text-primary-500" />} label="AI Processing" value={stats.aiProcessing} color="text-primary-700" />
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white border-b border-navy-100 px-6 py-3 flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              placeholder="Search files, types, tags…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-navy-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-600">
                <X size={13} />
              </button>
            )}
          </div>

          {/* Review filter */}
          <div className="relative">
            <div className="flex items-center gap-2 px-3 py-2 border border-navy-200 rounded-lg text-sm text-navy-600 bg-white cursor-pointer hover:border-navy-300 transition-colors">
              <Filter size={13} />
              <select
                value={filterReview}
                onChange={e => setFilterReview(e.target.value as ReviewStatus | 'all')}
                className="bg-transparent outline-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* View toggle */}
          <div className="flex border border-navy-200 rounded-lg overflow-hidden">
            <button onClick={() => setViewMode('list')} className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-primary-50 text-primary-600' : 'text-navy-400 hover:bg-navy-50'}`}>
              <LayoutList size={16} />
            </button>
            <button onClick={() => setViewMode('grid')} className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-primary-50 text-primary-600' : 'text-navy-400 hover:bg-navy-50'}`}>
              <LayoutGrid size={16} />
            </button>
          </div>

          <button onClick={() => setShowUpload(true)} className="btn-primary gap-2 py-2 text-sm">
            <Upload size={15} /> Upload
          </button>
        </div>

        {/* Document list/grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20 gap-3">
              <Loader2 size={24} className="text-primary-500 animate-spin" />
              <span className="text-navy-500 font-medium">Loading documents…</span>
            </div>
          ) : filteredDocs.length === 0 ? (
            <EmptyState
              hasFilter={search !== '' || filterReview !== 'all'}
              onUpload={() => setShowUpload(true)}
              onClearFilter={() => { setSearch(''); setFilterReview('all'); }}
            />
          ) : viewMode === 'list' ? (
            <div className="card overflow-hidden">
              <div className="divide-y divide-navy-50">
                {filteredDocs.map(doc => (
                  <DocumentRow
                    key={doc.id}
                    doc={doc}
                    archiving={archivingId === doc.id}
                    reviewMenuOpen={reviewMenuId === doc.id}
                    onPreview={() => setPreviewDoc(doc)}
                    onDownload={() => downloadDoc(doc)}
                    onArchive={() => handleArchive(doc.id)}
                    onVersionHistory={() => setVersionDoc(doc)}
                    onToggleReviewMenu={() => setReviewMenuId(reviewMenuId === doc.id ? null : doc.id)}
                    onUpdateReview={status => { updateReviewStatus(doc.id, status); setReviewMenuId(null); }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredDocs.map(doc => (
                <DocumentCard
                  key={doc.id}
                  doc={doc}
                  onPreview={() => setPreviewDoc(doc)}
                  onDownload={() => downloadDoc(doc)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onUpload={uploadFiles}
          uploading={uploading}
          defaultCategory={activeCategory !== 'all' ? activeCategory : undefined}
        />
      )}
      {previewDoc && (
        <PreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onDownload={downloadDoc}
        />
      )}
      {versionDoc && (
        <VersionHistoryModal
          doc={versionDoc}
          onClose={() => setVersionDoc(null)}
          onDownloadVersion={handleDownloadVersion}
          loadVersions={loadVersions}
          uploadVersion={uploadVersion}
          uploading={uploading}
        />
      )}
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatPill({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-xs text-navy-500">{label}</span>
      <span className={`text-base font-bold ${color}`}>{value}</span>
    </div>
  );
}

interface DocRowProps {
  doc: DocRecord;
  archiving: boolean;
  reviewMenuOpen: boolean;
  onPreview: () => void;
  onDownload: () => void;
  onArchive: () => void;
  onVersionHistory: () => void;
  onToggleReviewMenu: () => void;
  onUpdateReview: (s: ReviewStatus) => void;
}

function DocumentRow({
  doc, archiving, reviewMenuOpen,
  onPreview, onDownload, onArchive, onVersionHistory, onToggleReviewMenu, onUpdateReview,
}: DocRowProps) {
  const REVIEW_OPTIONS: ReviewStatus[] = ['pending', 'under_review', 'approved', 'rejected'];
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-navy-50/60 transition-colors group">
      {/* Icon */}
      <div className="p-2 bg-navy-50 rounded-lg flex-shrink-0">
        <FileIcon mime={doc.mime_type} />
      </div>

      {/* Name + meta */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-navy-900 truncate">{doc.file_name}</p>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${CATEGORY_COLORS[doc.category]}`}>
            {CATEGORY_LABELS[doc.category]}
          </span>
          {doc.version_number > 1 && (
            <span className="text-xs font-mono text-navy-400 flex-shrink-0">v{doc.version_number}</span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
          <span className="text-xs text-navy-400 capitalize">{doc.document_type.replace(/_/g, ' ')}</span>
          {doc.file_size && <span className="text-xs text-navy-400">{formatBytes(doc.file_size)}</span>}
          <span className="text-xs text-navy-400">{new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          {doc.tags.slice(0, 2).map(t => (
            <span key={t} className="text-xs px-1.5 py-0.5 bg-navy-100 text-navy-500 rounded-full">{t}</span>
          ))}
        </div>
      </div>

      {/* Status badges */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Review status — clickable dropdown */}
        <div className="relative">
          <button
            onClick={onToggleReviewMenu}
            className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${REVIEW_STYLES[doc.review_status]} hover:opacity-80`}
          >
            {REVIEW_LABELS[doc.review_status]}
            <ChevronDown size={11} />
          </button>
          {reviewMenuOpen && (
            <div className="absolute right-0 top-full mt-1 z-10 bg-white border border-navy-100 rounded-xl shadow-lg py-1 min-w-36">
              {REVIEW_OPTIONS.map(opt => (
                <button key={opt} onClick={() => onUpdateReview(opt)}
                  className={`w-full text-left px-3 py-2 text-xs font-medium hover:bg-navy-50 transition-colors ${doc.review_status === opt ? 'text-primary-700 font-bold' : 'text-navy-700'}`}
                >
                  {REVIEW_LABELS[opt]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* AI status */}
        <div className={`flex items-center gap-1 text-xs font-medium ${AI_STYLES[doc.ai_status]}`}>
          <Brain size={11} />
          <span className="hidden sm:inline">{AI_LABELS[doc.ai_status]}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <ActionBtn onClick={onPreview} title="Preview"><Eye size={14} /></ActionBtn>
        <ActionBtn onClick={onDownload} title="Download"><Download size={14} /></ActionBtn>
        <ActionBtn onClick={onVersionHistory} title="Version History"><Layers size={14} /></ActionBtn>
        <ActionBtn onClick={onArchive} title="Archive" disabled={archiving}>
          {archiving ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
        </ActionBtn>
      </div>
    </div>
  );
}

function ActionBtn({ onClick, title, disabled, children }: {
  onClick: () => void; title: string; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className="p-1.5 text-navy-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function DocumentCard({ doc, onPreview, onDownload }: {
  doc: DocRecord; onPreview: () => void; onDownload: () => void;
}) {
  return (
    <div className="card p-4 flex flex-col gap-3 group cursor-pointer hover:border-primary-200 hover:shadow-md"
      onClick={onPreview}>
      <div className="flex items-start justify-between">
        <div className="p-3 bg-navy-50 rounded-xl">
          <FileIcon mime={doc.mime_type} size={22} />
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDownload(); }}
          className="p-1.5 text-navy-300 hover:text-primary-600 transition-colors opacity-0 group-hover:opacity-100"
        >
          <Download size={14} />
        </button>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-navy-900 truncate">{doc.file_name}</p>
        <p className="text-xs text-navy-400 mt-0.5">{doc.file_size ? formatBytes(doc.file_size) : '—'}</p>
      </div>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${CATEGORY_COLORS[doc.category]}`}>
          {CATEGORY_LABELS[doc.category]}
        </span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${REVIEW_STYLES[doc.review_status]}`}>
          {REVIEW_LABELS[doc.review_status]}
        </span>
      </div>
    </div>
  );
}

function EmptyState({ hasFilter, onUpload, onClearFilter }: {
  hasFilter: boolean; onUpload: () => void; onClearFilter: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      {hasFilter ? (
        <>
          <AlertCircle size={36} className="text-navy-300 mb-4" />
          <p className="text-lg font-bold text-navy-700">No matching documents</p>
          <p className="text-navy-400 text-sm mt-1 mb-4">Try adjusting your search or filters.</p>
          <button onClick={onClearFilter} className="btn-secondary py-2 px-4 text-sm">Clear filters</button>
        </>
      ) : (
        <>
          <div className="w-20 h-20 bg-primary-50 rounded-2xl flex items-center justify-center mb-5">
            <FolderOpen size={36} className="text-primary-400" />
          </div>
          <p className="text-xl font-bold text-navy-800">No documents yet</p>
          <p className="text-navy-400 mt-2 mb-6 max-w-sm text-sm">Upload financial statements, safety reports, compliance certificates, and other business documents.</p>
          <button onClick={onUpload} className="btn-primary gap-2">
            <Upload size={16} /> Upload First Document
          </button>
        </>
      )}
    </div>
  );
}
