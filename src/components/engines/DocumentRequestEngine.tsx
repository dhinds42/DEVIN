import { useState } from 'react';
import {
  CheckCircle2, Circle, Upload, FileText, AlertCircle, Info, Database,
  ChevronDown, ChevronRight, Sparkles, RefreshCw, Tag, BarChart2, Star, Shield,
} from 'lucide-react';
import { useDocumentRequirements, type DocumentRequirement } from '../../hooks/useEngineData';
import type { Document } from '../../types';

interface Props {
  modeId?: string;
  assessmentType?: string;
  organizationId?: string;
  assessmentId?: string;
  documents?: Document[];
  onUpload?: (file: File, docType: string) => Promise<void>;
  readOnly?: boolean;
}

// ─── Category ordering ─────────────────────────────────────────────────────────

const CATEGORY_ORDER = [
  'Financial', 'Operations', 'Fleet', 'Safety',
  'Compliance', 'Workforce', 'Technology', 'Customer',
  'Growth', 'Strategy', 'Leadership', 'Business Resilience',
];

const CATEGORY_META: Record<string, { color: string; bg: string; border: string }> = {
  Financial:           { color: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200' },
  Operations:          { color: 'text-blue-700',    bg: 'bg-blue-50',     border: 'border-blue-200' },
  Fleet:               { color: 'text-slate-700',   bg: 'bg-slate-100',   border: 'border-slate-200' },
  Safety:              { color: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200' },
  Compliance:          { color: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200' },
  Workforce:           { color: 'text-yellow-700',  bg: 'bg-yellow-50',   border: 'border-yellow-200' },
  Technology:          { color: 'text-sky-700',     bg: 'bg-sky-50',      border: 'border-sky-200' },
  Customer:            { color: 'text-teal-700',    bg: 'bg-teal-50',     border: 'border-teal-200' },
  Growth:              { color: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200' },
  Strategy:            { color: 'text-fuchsia-700', bg: 'bg-fuchsia-50',  border: 'border-fuchsia-200' },
  Leadership:          { color: 'text-indigo-700',  bg: 'bg-indigo-50',   border: 'border-indigo-200' },
  'Business Resilience': { color: 'text-rose-700', bg: 'bg-rose-50',     border: 'border-rose-200' },
};

const REVIEW_LABELS: Record<string, string> = {
  monthly: 'Monthly review',
  quarterly: 'Quarterly review',
  annual: 'Annual review',
};

// ─── Single requirement row ────────────────────────────────────────────────────

function RequirementRow({ req, matchingDocs, onUpload, readOnly }: {
  req: DocumentRequirement;
  matchingDocs: Document[];
  onUpload?: (file: File, docType: string) => Promise<void>;
  readOnly: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitted = matchingDocs.length > 0;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpload) return;
    setUploading(true);
    setError(null);
    try { await onUpload(file, req.document_type); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Upload failed'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  return (
    <div className={`p-4 rounded-xl border transition-all ${
      submitted
        ? 'bg-emerald-50/60 border-emerald-200'
        : req.is_required
        ? 'bg-white border-slate-200'
        : 'bg-slate-50/60 border-slate-100'
    }`}>
      <div className="flex items-start gap-3">
        {/* Status icon */}
        <div className={`mt-0.5 shrink-0 ${submitted ? 'text-emerald-500' : 'text-slate-300'}`}>
          {submitted ? <CheckCircle2 size={17} /> : <Circle size={17} />}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Name + badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className={`text-sm font-semibold ${submitted ? 'text-emerald-800' : 'text-slate-800'}`}>
              {req.name}
            </p>
            {req.is_required && !submitted && (
              <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                Required
              </span>
            )}
            {!req.is_required && (
              <span className="text-[10px] text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                Optional
              </span>
            )}
            {req.ai_extraction_enabled && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-sky-600 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded">
                <Sparkles size={8} />AI Extract
              </span>
            )}
            {req.benchmark_enabled && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                <BarChart2 size={8} />Benchmark
              </span>
            )}
            {req.scoring_enabled && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                <Star size={8} />Scored
              </span>
            )}
            {req.version_tracking_enabled && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                <Shield size={8} />Versioned
              </span>
            )}
            {submitted && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                Submitted
              </span>
            )}
          </div>

          {/* Description */}
          {req.description && (
            <p className="text-xs text-slate-500 leading-relaxed">{req.description}</p>
          )}

          {/* Instructions */}
          {req.instructions && (
            <div className="flex items-start gap-1.5">
              <Info size={11} className="text-slate-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-400">{req.instructions}</p>
            </div>
          )}

          {/* Metadata row */}
          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            {req.deadline_days != null && !submitted && (
              <span className="text-[10px] text-amber-600 font-semibold">
                Due within {req.deadline_days} days
              </span>
            )}
            {req.review_frequency && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                <RefreshCw size={8} />
                {REVIEW_LABELS[req.review_frequency] ?? req.review_frequency}
              </span>
            )}
            {req.related_metric && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-slate-400">
                <Tag size={8} />
                {req.related_metric}
              </span>
            )}
            {req.accepted_formats && req.accepted_formats.length > 0 && (
              <span className="text-[10px] text-slate-400">
                {req.accepted_formats.join(', ')}
              </span>
            )}
          </div>

          {/* Uploaded docs */}
          {matchingDocs.length > 0 && (
            <div className="space-y-0.5 pt-1">
              {matchingDocs.map(doc => (
                <div key={doc.id} className="flex items-center gap-1.5 text-xs text-emerald-700">
                  <FileText size={11} />
                  <span className="truncate">{doc.file_name}</span>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <AlertCircle size={11} />{error}
            </p>
          )}
        </div>

        {/* Upload button */}
        {!readOnly && !submitted && onUpload && (
          <label className={`shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
            uploading
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-primary-50 text-primary-600 hover:bg-primary-100 border border-primary-200'
          }`}>
            {uploading
              ? <div className="w-3.5 h-3.5 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin" />
              : <Upload size={12} />}
            {uploading ? 'Uploading…' : 'Upload'}
            <input
              type="file"
              className="hidden"
              disabled={uploading}
              onChange={handleFile}
              accept={req.accepted_formats?.join(',') || undefined}
            />
          </label>
        )}
      </div>
    </div>
  );
}

// ─── Category section ──────────────────────────────────────────────────────────

function CategorySection({ category, requirements, documents, onUpload, readOnly }: {
  category: string;
  requirements: DocumentRequirement[];
  documents: Document[];
  onUpload?: (file: File, docType: string) => Promise<void>;
  readOnly: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const meta = CATEGORY_META[category] ?? { color: 'text-slate-700', bg: 'bg-slate-100', border: 'border-slate-200' };

  const getMatchingDocs = (req: DocumentRequirement) =>
    documents.filter(d => d.document_type === req.document_type && d.status !== 'deleted');

  const submittedCount = requirements.filter(r => getMatchingDocs(r).length > 0).length;
  const requiredCount = requirements.filter(r => r.is_required).length;
  const requiredDone = requirements.filter(r => r.is_required && getMatchingDocs(r).length > 0).length;
  const allRequiredDone = requiredCount > 0 && requiredDone === requiredCount;

  return (
    <div className={`rounded-2xl border overflow-hidden ${allRequiredDone ? 'border-emerald-200' : 'border-slate-200'}`}>
      {/* Category header */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${meta.bg} ${meta.color} border ${meta.border}`}>
            {category}
          </span>
          <span className="text-sm font-bold text-slate-800">{requirements.length} documents</span>
          {allRequiredDone && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
              <CheckCircle2 size={11} />All required complete
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span className="font-bold text-emerald-600">{submittedCount}</span>
            <span>/</span>
            <span>{requirements.length}</span>
            <span className="text-slate-400">submitted</span>
          </div>
          {expanded ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
        </div>
      </button>

      {/* Documents list */}
      {expanded && (
        <div className="px-4 pb-4 pt-1 space-y-2 bg-slate-50/50 border-t border-slate-100">
          {requirements.map(req => (
            <RequirementRow
              key={req.id}
              req={req}
              matchingDocs={getMatchingDocs(req)}
              onUpload={onUpload}
              readOnly={readOnly}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main engine ───────────────────────────────────────────────────────────────

export function DocumentRequestEngine({
  modeId, assessmentType, documents = [], onUpload, readOnly = false,
}: Props) {
  const { requirements, loading } = useDocumentRequirements(modeId);
  const [filter, setFilter] = useState<'all' | 'required' | 'optional' | 'pending' | 'submitted'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const getMatchingDocs = (req: DocumentRequirement) =>
    documents.filter(d => d.document_type === req.document_type && d.status !== 'deleted');

  // Filter by assessment_type if provided
  const scopedReqs = assessmentType
    ? requirements.filter(r => r.assessment_type === assessmentType || r.assessment_type === 'health_check')
    : requirements;

  const filtered = scopedReqs.filter(r => {
    const done = getMatchingDocs(r).length > 0;
    if (filter === 'required') return r.is_required;
    if (filter === 'optional') return !r.is_required;
    if (filter === 'pending') return !done;
    if (filter === 'submitted') return done;
    return true;
  }).filter(r => categoryFilter === 'All' || r.document_category === categoryFilter);

  // Stats
  const totalRequired = scopedReqs.filter(r => r.is_required).length;
  const totalRequiredDone = scopedReqs.filter(r => r.is_required && getMatchingDocs(r).length > 0).length;
  const totalOptional = scopedReqs.filter(r => !r.is_required).length;
  const totalSubmitted = scopedReqs.filter(r => getMatchingDocs(r).length > 0).length;
  const aiEnabled = scopedReqs.filter(r => r.ai_extraction_enabled).length;
  const benchmarkEnabled = scopedReqs.filter(r => r.benchmark_enabled).length;

  // Group by category (preserve CATEGORY_ORDER, include any categories not in the list at end)
  const presentCategories = [
    ...CATEGORY_ORDER.filter(cat => filtered.some(r => r.document_category === cat)),
    ...Array.from(new Set(filtered.map(r => r.document_category)))
      .filter(cat => !CATEGORY_ORDER.includes(cat)),
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  if (requirements.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No document requirements configured</p>
        <p className="text-xs text-slate-400 mt-1">
          Add entries to the <code className="bg-slate-100 px-1 rounded">document_requirements</code> table.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
          <p className="text-2xl font-black text-slate-900">{totalRequiredDone}/{totalRequired}</p>
          <p className="text-xs text-slate-500 mt-0.5">Required Docs</p>
          <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: totalRequired > 0 ? `${(totalRequiredDone / totalRequired) * 100}%` : '0%' }}
            />
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
          <p className="text-2xl font-black text-emerald-600">{totalSubmitted}</p>
          <p className="text-xs text-slate-500 mt-0.5">Submitted</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
          <p className="text-2xl font-black text-slate-900">{totalOptional}</p>
          <p className="text-xs text-slate-500 mt-0.5">Optional</p>
        </div>
        <div className="bg-sky-50 rounded-xl border border-sky-200 p-3 text-center">
          <div className="flex items-center justify-center gap-1">
            <Sparkles size={14} className="text-sky-600" />
            <p className="text-2xl font-black text-sky-700">{aiEnabled}</p>
          </div>
          <p className="text-xs text-sky-600 mt-0.5">AI-Ready</p>
        </div>
        <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-3 text-center">
          <div className="flex items-center justify-center gap-1">
            <BarChart2 size={14} className="text-emerald-600" />
            <p className="text-2xl font-black text-emerald-700">{benchmarkEnabled}</p>
          </div>
          <p className="text-xs text-emerald-600 mt-0.5">Benchmarked</p>
        </div>
      </div>

      {/* Category filter tabs */}
      <div className="flex gap-1 flex-wrap">
        {['All', ...CATEGORY_ORDER].map(cat => {
          const count = cat === 'All' ? scopedReqs.length : scopedReqs.filter(r => r.document_category === cat).length;
          if (cat !== 'All' && count === 0) return null;
          const meta = cat !== 'All' ? (CATEGORY_META[cat] ?? null) : null;
          return (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? meta
                    ? `${meta.bg} ${meta.color} border ${meta.border}`
                    : 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat} <span className="opacity-60">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['all', 'required', 'optional', 'pending', 'submitted'] as const).map(t => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
              filter === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Category-grouped document sections */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-sm text-slate-400">
          No documents match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {presentCategories.map(cat => {
            const catReqs = filtered.filter(r => r.document_category === cat);
            if (catReqs.length === 0) return null;
            return (
              <CategorySection
                key={cat}
                category={cat}
                requirements={catReqs}
                documents={documents}
                onUpload={onUpload}
                readOnly={readOnly}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
