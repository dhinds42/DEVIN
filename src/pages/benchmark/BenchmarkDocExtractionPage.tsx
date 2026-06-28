import { useState } from 'react';
import {
  FileText, Cpu, CheckCircle2, XCircle, Clock, AlertTriangle,
  RefreshCw, ChevronDown, ChevronUp, Play, ThumbsUp, BarChart2,
  Search, Filter, Zap,
} from 'lucide-react';
import { useDocumentExtraction } from '../../hooks/useDocumentExtraction';
import type { ExtractionDocument, ExtractionJob, ExtractResult } from '../../hooks/useDocumentExtraction';

// ── Status helpers ────────────────────────────────────────────

const AI_STATUS_CONFIG = {
  pending:    { label: 'Not Extracted', icon: Clock,        color: 'text-navy-500 bg-navy-50 border-navy-200'     },
  processing: { label: 'Processing…',  icon: RefreshCw,     color: 'text-blue-700 bg-blue-50 border-blue-200'     },
  complete:   { label: 'Extracted',    icon: CheckCircle2,  color: 'text-success-700 bg-success-50 border-success-200' },
  failed:     { label: 'Failed',       icon: XCircle,       color: 'text-red-700 bg-red-50 border-red-200'        },
} as const;

const JOB_STATUS_COLOR: Record<string, string> = {
  awaiting_approval: 'text-amber-700 bg-amber-50 border-amber-200',
  completed:         'text-success-700 bg-success-50 border-success-200',
  failed:            'text-red-700 bg-red-50 border-red-200',
  running:           'text-blue-700 bg-blue-50 border-blue-200',
};

function StatusBadge({ status }: { status: string }) {
  const cfg = AI_STATUS_CONFIG[status as keyof typeof AI_STATUS_CONFIG];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.color}`}>
      <Icon size={12} className={status === 'processing' ? 'animate-spin' : ''} />
      {cfg.label}
    </span>
  );
}

// ── Result toast / inline banner ─────────────────────────────

function ResultBanner({ result, onDismiss }: { result: ExtractResult; onDismiss: () => void }) {
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${
      result.success ? 'bg-success-50 border-success-200' : 'bg-red-50 border-red-200'
    }`}>
      {result.success
        ? <CheckCircle2 size={18} className="text-success-600 flex-shrink-0 mt-0.5" />
        : <XCircle size={18} className="text-red-600 flex-shrink-0 mt-0.5" />}
      <div className="flex-1 min-w-0">
        {result.success ? (
          <p className="text-sm font-semibold text-success-800">
            Extracted {result.metricsInserted} metrics from &ldquo;{result.documentTitle ?? 'document'}&rdquo;
            {result.transportationMode && result.transportationMode !== 'all' && (
              <span className="ml-1 font-normal text-success-700">· {result.transportationMode}</span>
            )}
          </p>
        ) : (
          <p className="text-sm font-semibold text-red-800">Extraction failed: {result.error}</p>
        )}
        {result.success && result.tokens && (
          <p className="text-xs text-success-700 mt-0.5">
            {result.tokens.input.toLocaleString()} input · {result.tokens.output.toLocaleString()} output
            {result.tokens.cacheRead > 0 && ` · ${result.tokens.cacheRead.toLocaleString()} cached`}
            · {((result.durationMs ?? 0) / 1000).toFixed(1)}s
          </p>
        )}
        {result.warnings && result.warnings.length > 0 && (
          <p className="text-xs text-amber-700 mt-1">
            {result.warnings.length} warning{result.warnings.length > 1 ? 's' : ''}: {result.warnings[0]}
          </p>
        )}
      </div>
      <button onClick={onDismiss} className="text-navy-400 hover:text-navy-700 transition-colors flex-shrink-0">
        <XCircle size={16} />
      </button>
    </div>
  );
}

// ── Job detail drawer ─────────────────────────────────────────

function JobDetail({ job, onApprove }: { job: ExtractionJob; onApprove: () => void }) {
  const [approving, setApproving] = useState(false);
  const extracted = job.ai_extracted_data;
  const metrics = Array.isArray(extracted?.metrics) ? extracted.metrics as Array<Record<string, unknown>> : [];

  const handleApprove = async () => {
    setApproving(true);
    try { await onApprove(); } finally { setApproving(false); }
  };

  return (
    <div className="border-t border-navy-100 px-5 pb-5 pt-4 space-y-4 bg-navy-50/30">
      {/* Summary */}
      {extracted?.summary && (
        <p className="text-sm text-navy-700 italic">{String(extracted.summary)}</p>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Metrics Extracted', value: job.records_imported },
          { label: 'Avg Confidence',    value: job.ai_confidence_avg != null ? `${Math.round(job.ai_confidence_avg)}%` : '—' },
          { label: 'Processing Time',  value: job.processing_time_ms != null ? `${(job.processing_time_ms / 1000).toFixed(1)}s` : '—' },
          { label: 'Year',             value: extracted?.reporting_year ?? '—' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-lg px-3 py-2 border border-navy-100">
            <p className="text-base font-bold text-navy-900">{String(s.value)}</p>
            <p className="text-xs text-navy-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Metrics preview table */}
      {metrics.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-navy-600 uppercase tracking-wide mb-2">
            Extracted Metrics ({metrics.length})
          </p>
          <div className="bg-white rounded-xl border border-navy-100 overflow-hidden">
            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-navy-50 border-b border-navy-100">
                  <tr>
                    {['Metric', 'Category', 'Value', 'P25', 'P50', 'P75', 'Confidence'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold text-navy-500 uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((m, i) => (
                    <tr key={i} className="border-b border-navy-50 hover:bg-navy-50/50 transition-colors">
                      <td className="px-3 py-2 font-medium text-navy-800 whitespace-nowrap max-w-[180px] truncate">
                        {String(m.metric_name ?? m.metric_key ?? '—')}
                      </td>
                      <td className="px-3 py-2 text-navy-500 whitespace-nowrap">
                        {String(m.category ?? '—').replace(/_/g, ' ')}
                      </td>
                      <td className="px-3 py-2 text-navy-700 font-mono whitespace-nowrap">
                        {m.industry_median != null ? String(m.industry_median) : m.industry_average != null ? String(m.industry_average) : '—'}
                        {m.unit ? ` ${m.unit}` : ''}
                      </td>
                      <td className="px-3 py-2 text-navy-500 font-mono">{m.percentile_25 != null ? String(m.percentile_25) : '—'}</td>
                      <td className="px-3 py-2 text-navy-500 font-mono">{m.percentile_50 != null ? String(m.percentile_50) : '—'}</td>
                      <td className="px-3 py-2 text-navy-500 font-mono">{m.percentile_75 != null ? String(m.percentile_75) : '—'}</td>
                      <td className="px-3 py-2">
                        <span className={`font-semibold ${
                          (m.confidence_score as number ?? 0) >= 80 ? 'text-success-600' :
                          (m.confidence_score as number ?? 0) >= 60 ? 'text-amber-600' : 'text-red-600'
                        }`}>
                          {m.confidence_score != null ? `${m.confidence_score}%` : '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Warnings */}
      {job.warning_messages && job.warning_messages.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <p className="text-xs font-semibold text-amber-700 mb-1">Warnings</p>
          {job.warning_messages.map((w, i) => (
            <p key={i} className="text-xs text-amber-700">{w}</p>
          ))}
        </div>
      )}

      {/* Notes */}
      {extracted?.extraction_notes && (
        <p className="text-xs text-navy-500 italic">{String(extracted.extraction_notes)}</p>
      )}

      {/* Approve */}
      {job.status === 'awaiting_approval' && !job.approved_at && (
        <div className="flex justify-end">
          <button
            onClick={handleApprove}
            disabled={approving}
            className="btn-primary gap-2 text-sm disabled:opacity-50"
          >
            {approving
              ? <><RefreshCw size={14} className="animate-spin" /> Publishing…</>
              : <><ThumbsUp size={14} /> Approve & Publish Metrics</>}
          </button>
        </div>
      )}

      {job.status === 'completed' && job.approved_at && (
        <div className="flex items-center gap-2 text-xs text-success-700">
          <CheckCircle2 size={13} />
          Published on {new Date(job.approved_at).toLocaleDateString()}
        </div>
      )}
    </div>
  );
}

// ── Document row ──────────────────────────────────────────────

interface DocRowProps {
  doc: ExtractionDocument;
  job?: ExtractionJob;
  isProcessing: boolean;
  onExtract: () => void;
  onApprove: (jobId: string) => void;
}

function DocumentRow({ doc, job, isProcessing, onExtract, onApprove }: DocRowProps) {
  const [expanded, setExpanded] = useState(false);

  const canExtract = doc.ai_status !== 'processing' && !isProcessing;
  const hasJob = !!job;
  const jobStatusColor = job ? (JOB_STATUS_COLOR[job.status] ?? 'text-navy-500 bg-navy-50 border-navy-200') : '';

  const ext = doc.file_name.split('.').pop()?.toUpperCase() ?? 'FILE';

  return (
    <>
      <tr
        className="border-b border-navy-50 hover:bg-navy-50/30 transition-colors cursor-pointer"
        onClick={() => hasJob && setExpanded(e => !e)}
      >
        {/* File */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-50 border border-primary-100 flex items-center justify-center flex-shrink-0">
              <FileText size={15} className="text-primary-600" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy-900 truncate max-w-[220px]">{doc.file_name}</p>
              <p className="text-xs text-navy-400 font-mono">{ext}</p>
            </div>
          </div>
        </td>

        {/* Category */}
        <td className="px-4 py-3">
          <span className="text-xs text-navy-600 capitalize bg-navy-100 px-2 py-0.5 rounded">
            {doc.category.replace(/_/g, ' ')}
          </span>
        </td>

        {/* AI Status */}
        <td className="px-4 py-3">
          <StatusBadge status={isProcessing ? 'processing' : doc.ai_status} />
        </td>

        {/* Metrics */}
        <td className="px-4 py-3 text-center">
          {doc.extraction_metrics_count != null && doc.extraction_metrics_count > 0 ? (
            <span className="text-sm font-bold text-navy-800">{doc.extraction_metrics_count}</span>
          ) : (
            <span className="text-sm text-navy-400">—</span>
          )}
        </td>

        {/* Job status */}
        <td className="px-4 py-3">
          {job && (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${jobStatusColor}`}>
              {job.status.replace(/_/g, ' ')}
            </span>
          )}
        </td>

        {/* Uploaded */}
        <td className="px-4 py-3 text-xs text-navy-500 font-mono whitespace-nowrap">
          {new Date(doc.created_at).toLocaleDateString()}
        </td>

        {/* Actions */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={e => { e.stopPropagation(); onExtract(); }}
              disabled={!canExtract}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors disabled:opacity-40"
            >
              {isProcessing || doc.ai_status === 'processing'
                ? <><RefreshCw size={11} className="animate-spin" /> Processing</>
                : <><Zap size={11} /> Extract</>}
            </button>
            {hasJob && (
              <button onClick={e => { e.stopPropagation(); setExpanded(v => !v); }} className="text-navy-400 hover:text-navy-700 transition-colors">
                {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>
        </td>
      </tr>

      {expanded && job && (
        <tr className="border-b border-navy-100">
          <td colSpan={7} className="p-0">
            <JobDetail job={job} onApprove={() => onApprove(job.id)} />
          </td>
        </tr>
      )}
    </>
  );
}

// ── Page stats bar ────────────────────────────────────────────

function StatsBar({ documents }: { documents: ExtractionDocument[] }) {
  const total    = documents.length;
  const extracted = documents.filter(d => d.ai_status === 'complete').length;
  const pending   = documents.filter(d => d.ai_status === 'pending').length;
  const failed    = documents.filter(d => d.ai_status === 'failed').length;
  const totalMetrics = documents.reduce((s, d) => s + (d.extraction_metrics_count ?? 0), 0);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'Total Documents', value: total,        icon: FileText,     color: 'text-navy-600'    },
        { label: 'Extracted',       value: extracted,    icon: CheckCircle2, color: 'text-success-600' },
        { label: 'Pending',         value: pending,      icon: Clock,        color: 'text-amber-600'   },
        { label: 'Metrics Stored',  value: totalMetrics, icon: BarChart2,    color: 'text-primary-600' },
      ].map(s => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="card px-4 py-3 flex items-center gap-3">
            <div className={`p-2 rounded-lg bg-navy-50 ${s.color}`}><Icon size={16} /></div>
            <div>
              <p className="text-lg font-bold text-navy-900">{s.value}</p>
              <p className="text-xs text-navy-500">{s.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────

export default function BenchmarkDocExtractionPage() {
  const {
    documents, loading, error, processingIds,
    extractDocument, approveJob, jobForDocument, refresh,
  } = useDocumentExtraction();

  const [lastResult, setLastResult] = useState<ExtractResult | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const handleExtract = async (docId: string) => {
    setLastResult(null);
    const result = await extractDocument(docId);
    setLastResult(result);
  };

  const filtered = documents.filter(d => {
    if (filterStatus !== 'all' && d.ai_status !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return d.file_name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
            <Cpu size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Document Extraction</h1>
            <p className="text-navy-500 text-sm mt-0.5">
              AI-powered extraction of benchmark metrics from uploaded reports
            </p>
          </div>
        </div>
        <button onClick={refresh} className="btn-secondary gap-2 self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-primary-50 border border-primary-200 rounded-xl px-4 py-3 text-sm text-primary-800">
        <strong>How it works:</strong> Upload transportation benchmark reports via the{' '}
        <a href="/documents" className="underline font-medium hover:text-primary-900">Documents</a> page,
        then click <strong>Extract</strong> to run Claude Opus 4.7 analysis. Extracted metrics are stored
        in the benchmark database pending your approval.
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {lastResult && (
        <ResultBanner result={lastResult} onDismiss={() => setLastResult(null)} />
      )}

      {loading ? (
        <div className="flex items-center justify-center h-48 gap-3">
          <RefreshCw size={20} className="text-primary-500 animate-spin" />
          <span className="text-navy-500 font-medium">Loading documents…</span>
        </div>
      ) : (
        <>
          <StatsBar documents={documents} />

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by filename or category…"
                className="input pl-9 w-full"
              />
            </div>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-44">
              <option value="all">All statuses</option>
              <option value="pending">Not extracted</option>
              <option value="processing">Processing</option>
              <option value="complete">Extracted</option>
              <option value="failed">Failed</option>
            </select>
            <div className="flex items-center gap-2 text-xs text-navy-500 flex-shrink-0">
              <Filter size={14} />
              <span>{filtered.length} of {documents.length}</span>
            </div>
          </div>

          {/* Table */}
          <div className="card overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-12 text-center">
                <FileText size={32} className="text-navy-300 mx-auto mb-3" />
                <p className="text-navy-600 font-medium">No documents found</p>
                <p className="text-navy-400 text-sm mt-1">
                  Upload benchmark reports via the Documents page to get started.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-navy-50 border-b border-navy-100">
                      {['Document', 'Category', 'AI Status', 'Metrics', 'Job Status', 'Uploaded', ''].map(h => (
                        <th
                          key={h}
                          className={`px-4 py-3 text-xs font-semibold text-navy-500 uppercase tracking-wide ${
                            h === 'Metrics' ? 'text-center' : 'text-left'
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(doc => (
                      <DocumentRow
                        key={doc.id}
                        doc={doc}
                        job={jobForDocument(doc.id)}
                        isProcessing={processingIds.has(doc.id)}
                        onExtract={() => handleExtract(doc.id)}
                        onApprove={approveJob}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
