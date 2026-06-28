import { useState, useMemo, useCallback } from 'react';
import {
  Cpu, Play, CheckCircle, XCircle, Clock, AlertTriangle,
  RefreshCw, Eye, Download, FileText, FileSpreadsheet,
  Database, Code, File, BarChart2, Shield, ChevronDown,
  ChevronRight, X, Flag, Layers, TrendingUp, Search,
  CheckCircle2, Filter, Zap, ArrowRight,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, EmptyState, TabNav,
} from '../../components/benchmark/BenchmarkShared';
import {
  useBenchmarkExtractionEngine,
  type ExtractionRecord,
  type ExtractionSummary,
} from '../../hooks/useBenchmarkExtractionEngine';

// ── Constants ─────────────────────────────────────────────────────────────────

const FILE_TYPE_ICONS: Record<string, { icon: typeof FileText; color: string }> = {
  pdf:  { icon: FileText,        color: 'text-red-600' },
  xlsx: { icon: FileSpreadsheet, color: 'text-emerald-600' },
  xls:  { icon: FileSpreadsheet, color: 'text-emerald-600' },
  csv:  { icon: Database,        color: 'text-blue-600' },
  docx: { icon: FileText,        color: 'text-blue-700' },
  json: { icon: Code,            color: 'text-amber-600' },
  xml:  { icon: Code,            color: 'text-orange-600' },
};

const SOURCE_TYPE_LABELS: Record<string, string> = {
  atri:     'ATRI',
  ata:      'ATA',
  trb:      'TRB Research',
  excel:    'Excel Workbook',
  csv:      'CSV Data',
  internal: 'Internal',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtSize(bytes: number | null) {
  if (!bytes) return '—';
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function ConfidencePill({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const cls = pct >= 80 ? 'bg-success-100 text-success-700' : pct >= 50 ? 'bg-warning-100 text-warning-700' : 'bg-error-100 text-error-700';
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold tabular-nums ${cls}`}>{pct}%</span>;
}

function QualityBar({ score }: { score: number }) {
  const cls = score >= 70 ? 'bg-success-500' : score >= 45 ? 'bg-warning-400' : 'bg-error-400';
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-16 h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${cls}`} style={{ width: `${Math.min(score, 100)}%` }} />
      </div>
      <span className="text-[10px] text-navy-500 tabular-nums">{Math.round(score)}</span>
    </div>
  );
}

function ExtractionStatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string; dot: string }> = {
    pending:    { cls: 'bg-navy-100 text-navy-600',       label: 'Pending',    dot: 'bg-navy-400' },
    processing: { cls: 'bg-blue-100 text-blue-700',       label: 'Processing', dot: 'bg-blue-500 animate-pulse' },
    extracted:  { cls: 'bg-success-100 text-success-700', label: 'Extracted',  dot: 'bg-success-500' },
    failed:     { cls: 'bg-error-100 text-error-700',     label: 'Failed',     dot: 'bg-error-500' },
    skipped:    { cls: 'bg-navy-100 text-navy-400',       label: 'Skipped',    dot: 'bg-navy-300' },
  };
  const s = map[status] ?? map.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${s.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function StagingBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:  'bg-navy-100 text-navy-600',
    approved: 'bg-success-100 text-success-700',
    rejected: 'bg-error-100 text-error-700',
    imported: 'bg-blue-100 text-blue-700',
  };
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>{status}</span>;
}

function ReviewBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:      'bg-warning-100 text-warning-700',
    needs_review: 'bg-amber-100 text-amber-700',
    approved:     'bg-success-100 text-success-700',
    rejected:     'bg-error-100 text-error-700',
  };
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>{status.replace('_', ' ')}</span>;
}

// ── Record Detail Drawer ──────────────────────────────────────────────────────

function RecordDrawer({ record, onClose, onApprove, onReject }: {
  record: ExtractionRecord;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason?: string) => void;
}) {
  const [rejectNote, setRejectNote] = useState('');
  const [showReject, setShowReject] = useState(false);

  const outputFields = [
    ['source_name',       record.source_name],
    ['report_name',       record.report_name],
    ['report_year',       record.report_year ?? '—'],
    ['metric_name',       record.metric_name],
    ['metric_definition', record.metric_description ?? '—'],
    ['benchmark_value',   record.extracted_value ?? record.value_raw ?? '—'],
    ['unit',              record.unit ?? '—'],
    ['transportation_mode', record.transportation_mode ?? '—'],
    ['industry_segment',  record.industry_segment ?? '—'],
    ['geography',         record.geography ?? '—'],
    ['reporting_period',  record.reporting_period ?? record.period_label ?? '—'],
    ['page_number',       record.page_number ?? '—'],
    ['table_reference',   record.table_reference ?? (record.table_number != null ? `Table ${record.table_number}` : '—')],
    ['confidence_score',  <ConfidencePill key="cs" score={record.confidence_score} />],
  ];

  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-lg bg-white shadow-2xl overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-navy-100 p-5 flex items-center justify-between z-10">
          <div>
            <h3 className="font-bold text-navy-900 leading-tight">{record.metric_name}</h3>
            <p className="text-xs text-navy-500">{record.source_name} · {record.report_name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-3">
            <StagingBadge status={record.staging_status} />
            <ReviewBadge status={record.review_status} />
            <span className="text-xs text-navy-400 font-mono ml-auto">{record.extraction_method}</span>
          </div>

          {record.quality_issues && record.quality_issues.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs font-semibold text-amber-800 mb-1 flex items-center gap-1"><AlertTriangle size={11} />Quality Issues</p>
              <ul className="text-xs text-amber-700 space-y-0.5">
                {record.quality_issues.map((q, i) => <li key={i} className="font-mono">• {q}</li>)}
              </ul>
            </div>
          )}

          <div className="bg-navy-50 rounded-xl p-4">
            <p className="text-xs font-semibold text-navy-700 mb-3 uppercase tracking-wide">MODULE 5 Output Fields</p>
            <div className="space-y-1.5">
              {outputFields.map(([label, val]) => (
                <div key={String(label)} className="flex items-start justify-between gap-4 py-1 border-b border-navy-100 last:border-0">
                  <span className="text-[11px] text-navy-500 font-mono shrink-0">{String(label)}</span>
                  <span className="text-xs text-navy-900 text-right">{val as React.ReactNode}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-navy-50 rounded-lg text-center">
              <p className="text-[10px] text-navy-500 uppercase tracking-wide mb-1">Data Quality</p>
              <QualityBar score={record.data_quality_score} />
            </div>
            <div className="p-3 bg-navy-50 rounded-lg text-center">
              <p className="text-[10px] text-navy-500 uppercase tracking-wide mb-1">Confidence</p>
              <ConfidencePill score={record.confidence_score} />
            </div>
          </div>

          {record.review_notes && (
            <div className="p-3 bg-navy-50 rounded-lg">
              <p className="text-xs text-navy-500 mb-1">Review Notes</p>
              <p className="text-sm text-navy-700">{record.review_notes}</p>
            </div>
          )}

          {record.staging_status === 'pending' && (
            <div className="space-y-2 pt-2">
              <button onClick={onApprove}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-success-50 border border-success-200 text-success-700 hover:bg-success-100 text-sm font-semibold">
                <CheckCircle size={14} />Approve Record
              </button>
              {!showReject ? (
                <button onClick={() => setShowReject(true)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-error-200 text-error-700 hover:bg-error-50 text-sm font-medium">
                  <XCircle size={14} />Reject Record
                </button>
              ) : (
                <div className="space-y-2">
                  <textarea className="input-field w-full text-sm h-16 resize-none"
                    placeholder="Rejection reason (optional)"
                    value={rejectNote} onChange={e => setRejectNote(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={() => setShowReject(false)} className="flex-1 btn-ghost text-sm">Cancel</button>
                    <button onClick={() => onReject(rejectNote || undefined)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-error-600 text-white hover:bg-error-700 text-sm font-semibold">
                      <XCircle size={13} />Confirm Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Extraction Jobs Tab ───────────────────────────────────────────────────────

function ExtractionJobsTab() {
  const { summaries, loading, triggerExtraction, reload } = useBenchmarkExtractionEngine();
  const [triggering, setTriggering] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return summaries.filter(s => {
      const matchQ = !q || s.source_name.toLowerCase().includes(q) || s.report_name.toLowerCase().includes(q);
      const matchS = filterStatus === 'all' || s.extraction_status === filterStatus;
      return matchQ && matchS;
    });
  }, [summaries, search, filterStatus]);

  const handleTrigger = async (uploadId: string) => {
    setTriggering(uploadId);
    await triggerExtraction(uploadId);
    setTriggering(null);
  };

  if (loading) return <div className="p-12 text-center text-navy-400 text-sm">Loading extraction jobs…</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input className="input-field pl-8 py-2 text-sm w-56" placeholder="Search source or report…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2 text-xs w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          {['pending','processing','extracted','failed','skipped'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={reload} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500 transition-colors">
          <RefreshCw size={14} />
        </button>
        <span className="ml-auto text-xs text-navy-400">{filtered.length} job{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Cpu} title="No extraction jobs"
          description="Upload benchmark files in the File Ingestion Center to start extraction." />
      ) : (
        <div className="space-y-2">
          {filtered.map(s => {
            const ftMeta = FILE_TYPE_ICONS[s.file_type] ?? { icon: File, color: 'text-navy-500' };
            const FtIcon = ftMeta.icon;
            const isOpen = expanded === s.upload_id;
            const isRunning = triggering === s.upload_id || s.extraction_status === 'processing';
            const canExtract = s.extraction_status === 'pending' || s.extraction_status === 'failed';

            return (
              <div key={s.upload_id} className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
                <div className="flex items-center gap-4 p-4">
                  <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center shrink-0">
                    <FtIcon size={16} className={ftMeta.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-navy-900 text-sm leading-tight">{s.report_name}</p>
                      <span className="text-[10px] font-mono text-navy-400 bg-navy-100 px-1.5 py-0.5 rounded">{s.file_type.toUpperCase()}</span>
                    </div>
                    <p className="text-xs text-navy-500 mt-0.5">{s.source_name} · {s.report_year ?? '—'} · {fmtSize(s.file_size_bytes)}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-center hidden sm:block">
                      <p className="text-lg font-bold text-navy-900">{s.total_staged}</p>
                      <p className="text-[10px] text-navy-400">records</p>
                    </div>
                    {s.avg_confidence != null && (
                      <div className="hidden sm:block">
                        <ConfidencePill score={s.avg_confidence} />
                        <p className="text-[10px] text-navy-400 text-center mt-0.5">avg conf</p>
                      </div>
                    )}
                    <ExtractionStatusBadge status={s.extraction_status} />

                    {canExtract && (
                      <button
                        onClick={() => handleTrigger(s.upload_id)}
                        disabled={isRunning}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold disabled:opacity-60 transition-colors"
                      >
                        {isRunning ? <RefreshCw size={12} className="animate-spin" /> : <Play size={12} />}
                        {isRunning ? 'Running…' : 'Extract'}
                      </button>
                    )}
                    {s.extraction_status === 'processing' && !canExtract && (
                      <div className="flex items-center gap-1.5 text-blue-600 text-xs font-medium">
                        <RefreshCw size={12} className="animate-spin" />Running
                      </div>
                    )}

                    <button onClick={() => setExpanded(isOpen ? null : s.upload_id)}
                      className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400 transition-colors">
                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-navy-100 p-4 bg-navy-50/50">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Total Staged',  value: s.total_staged,       color: 'text-navy-900' },
                        { label: 'Approved',       value: s.approved_count,     color: 'text-success-700' },
                        { label: 'Needs Review',   value: s.needs_review_count, color: 'text-amber-700' },
                        { label: 'Avg Quality',    value: s.avg_quality_score != null ? `${Math.round(s.avg_quality_score)}/100` : '—', color: 'text-navy-700' },
                      ].map(st => (
                        <div key={st.label} className="bg-white rounded-lg p-3 text-center border border-navy-100">
                          <p className={`text-base font-bold ${st.color}`}>{st.value}</p>
                          <p className="text-[10px] text-navy-400 mt-0.5">{st.label}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-navy-500">
                      <span>Uploaded {fmt(s.uploaded_at)}</span>
                      <span>·</span>
                      <span>{s.storage_bucket}</span>
                      <span>·</span>
                      <span className="capitalize">{s.transportation_mode ?? 'all modes'}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Extracted Records Tab ─────────────────────────────────────────────────────

function ExtractedRecordsTab() {
  const { records, loadingRecords, summaries, approveRecord, rejectRecord, batchApprove } = useBenchmarkExtractionEngine();
  const [selected, setSelected] = useState<ExtractionRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [filterStaging, setFilterStaging] = useState('all');
  const [filterReview, setFilterReview] = useState('all');
  const [filterConf, setFilterConf] = useState('all');
  const [batchWorking, setBatchWorking] = useState(false);

  const sources = useMemo(() => [...new Set(records.map(r => r.source_name))].sort(), [records]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      const matchQ = !q || r.metric_name.toLowerCase().includes(q) || r.source_name.toLowerCase().includes(q) || r.report_name.toLowerCase().includes(q);
      const matchSrc = filterSource === 'all' || r.source_name === filterSource;
      const matchSt = filterStaging === 'all' || r.staging_status === filterStaging;
      const matchRv = filterReview === 'all' || r.review_status === filterReview;
      const matchC = filterConf === 'all'
        || (filterConf === 'high' && r.confidence_score >= 0.8)
        || (filterConf === 'medium' && r.confidence_score >= 0.5 && r.confidence_score < 0.8)
        || (filterConf === 'low' && r.confidence_score < 0.5);
      return matchQ && matchSrc && matchSt && matchRv && matchC;
    });
  }, [records, search, filterSource, filterStaging, filterReview, filterConf]);

  const allFilteredPending = filtered.filter(r => r.staging_status === 'pending');

  const toggleSelect = (id: string) => setSelectedIds(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  const toggleAll = () => {
    if (selectedIds.size === allFilteredPending.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(allFilteredPending.map(r => r.id)));
  };

  const handleBatchApprove = async () => {
    if (selectedIds.size === 0) return;
    setBatchWorking(true);
    await batchApprove([...selectedIds]);
    setSelectedIds(new Set());
    setBatchWorking(false);
  };

  const handleApprove = useCallback(async (id: string) => {
    await approveRecord(id);
    setSelected(prev => prev?.id === id ? { ...prev, staging_status: 'approved', review_status: 'approved' } : prev);
  }, [approveRecord]);

  const handleReject = useCallback(async (id: string, reason?: string) => {
    await rejectRecord(id, reason);
    setSelected(null);
  }, [rejectRecord]);

  return (
    <div className="space-y-4">
      {selected && (
        <RecordDrawer record={selected} onClose={() => setSelected(null)}
          onApprove={() => handleApprove(selected.id)}
          onReject={reason => handleReject(selected.id, reason)} />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input className="input-field pl-8 py-2 text-sm w-52" placeholder="Search metrics…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2 text-xs w-auto" value={filterSource} onChange={e => setFilterSource(e.target.value)}>
          <option value="all">All Sources</option>
          {sources.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterStaging} onChange={e => setFilterStaging(e.target.value)}>
          <option value="all">All Status</option>
          {['pending','approved','rejected','imported'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterReview} onChange={e => setFilterReview(e.target.value)}>
          <option value="all">All Review</option>
          {['pending','needs_review','approved','rejected'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterConf} onChange={e => setFilterConf(e.target.value)}>
          <option value="all">All Confidence</option>
          <option value="high">High ≥ 80%</option>
          <option value="medium">Medium 50–79%</option>
          <option value="low">Low &lt; 50%</option>
        </select>

        {selectedIds.size > 0 && (
          <button onClick={handleBatchApprove} disabled={batchWorking}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-600 hover:bg-success-700 text-white text-xs font-semibold ml-auto disabled:opacity-60">
            {batchWorking ? <RefreshCw size={12} className="animate-spin" /> : <CheckCircle size={12} />}
            Approve {selectedIds.size} Selected
          </button>
        )}
        <span className="ml-auto text-xs text-navy-400">{filtered.length.toLocaleString()} records</span>
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loadingRecords ? (
          <div className="p-12 text-center text-navy-400 text-sm">Loading records…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Database} title="No extraction records found"
            description="Run extraction on uploaded files to populate this view." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[1000px]">
              <thead className="bg-navy-50 border-b border-navy-100">
                <tr>
                  <th className="px-4 py-3 w-8">
                    <input type="checkbox" className="rounded"
                      checked={selectedIds.size === allFilteredPending.length && allFilteredPending.length > 0}
                      onChange={toggleAll} />
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Value</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Unit</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Mode</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Period</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Confidence</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Quality</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                  <th className="px-4 py-3 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {filtered.map(r => (
                  <tr key={r.id} className={`hover:bg-navy-50/40 transition-colors cursor-pointer ${r.staging_status === 'approved' ? 'bg-success-50/30' : r.staging_status === 'rejected' ? 'bg-error-50/30' : ''}`}
                    onClick={() => setSelected(r)}>
                    <td className="px-4 py-2.5" onClick={e => { e.stopPropagation(); if (r.staging_status === 'pending') toggleSelect(r.id); }}>
                      {r.staging_status === 'pending' && (
                        <input type="checkbox" className="rounded" checked={selectedIds.has(r.id)} onChange={() => toggleSelect(r.id)} />
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-navy-900 text-xs leading-tight max-w-[200px] truncate">{r.metric_name}</p>
                      {r.review_status === 'needs_review' && <Flag size={9} className="text-amber-500 mt-0.5" />}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="text-xs text-navy-700">{r.source_name}</p>
                      <p className="text-[10px] text-navy-400">{r.report_year ?? '—'}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono text-navy-700">{r.extracted_value ?? r.value_raw ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-navy-500">{r.unit ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-navy-500 capitalize">{r.transportation_mode ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-navy-500">{r.reporting_period ?? r.period_label ?? '—'}</td>
                    <td className="px-4 py-2.5"><ConfidencePill score={r.confidence_score} /></td>
                    <td className="px-4 py-2.5"><QualityBar score={r.data_quality_score} /></td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col gap-1">
                        <StagingBadge status={r.staging_status} />
                      </div>
                    </td>
                    <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        {r.staging_status === 'pending' && (
                          <button onClick={e => { e.stopPropagation(); handleApprove(r.id); }} title="Approve"
                            className="p-1.5 rounded hover:bg-success-100 text-success-600"><CheckCircle size={12} /></button>
                        )}
                        <button onClick={e => { e.stopPropagation(); setSelected(r); }} title="View"
                          className="p-1.5 rounded hover:bg-navy-100 text-navy-500"><Eye size={12} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Review Queue Tab ──────────────────────────────────────────────────────────

function ReviewQueueTab() {
  const { records, approveRecord, rejectRecord } = useBenchmarkExtractionEngine();
  const [selected, setSelected] = useState<ExtractionRecord | null>(null);
  const [working, setWorking] = useState<string | null>(null);

  const queue = useMemo(() =>
    records.filter(r => r.review_status === 'needs_review' && r.staging_status === 'pending')
      .sort((a, b) => a.confidence_score - b.confidence_score),
    [records]
  );

  const handleApprove = async (id: string) => {
    setWorking(id);
    await approveRecord(id);
    setWorking(null);
    setSelected(prev => prev?.id === id ? null : prev);
  };

  const handleReject = async (id: string, reason?: string) => {
    setWorking(id);
    await rejectRecord(id, reason);
    setWorking(null);
    setSelected(null);
  };

  return (
    <div className="space-y-4">
      {selected && (
        <RecordDrawer record={selected} onClose={() => setSelected(null)}
          onApprove={() => handleApprove(selected.id)}
          onReject={reason => handleReject(selected.id, reason)} />
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl flex-1">
          <Flag size={14} className="text-amber-600 shrink-0" />
          <p className="text-xs text-amber-800">
            <span className="font-semibold">{queue.length} records</span> require manual review — confidence below threshold, missing required fields, or quality issues detected.
          </p>
        </div>
      </div>

      {queue.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="Review queue is clear"
          description="All extracted records have been reviewed or no records require review." />
      ) : (
        <div className="space-y-2">
          {queue.map(r => (
            <div key={r.id} className="bg-white rounded-xl border border-amber-200 shadow-sm p-4">
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="font-semibold text-navy-900 text-sm">{r.metric_name}</p>
                    <ConfidencePill score={r.confidence_score} />
                  </div>
                  <p className="text-xs text-navy-500">{r.source_name} · {r.report_name} · {r.report_year ?? '—'}</p>

                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      ['Value', r.extracted_value ?? r.value_raw ?? '—'],
                      ['Unit', r.unit ?? '—'],
                      ['Mode', r.transportation_mode ?? '—'],
                      ['Period', r.reporting_period ?? '—'],
                    ].map(([l, v]) => (
                      <div key={l} className="bg-navy-50 rounded-lg p-2">
                        <p className="text-[9px] text-navy-400 uppercase tracking-wide">{l}</p>
                        <p className="text-xs font-medium text-navy-800 mt-0.5 truncate">{v}</p>
                      </div>
                    ))}
                  </div>

                  {r.quality_issues && r.quality_issues.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {r.quality_issues.slice(0, 4).map((q, i) => (
                        <span key={i} className="text-[10px] font-mono bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">{q}</span>
                      ))}
                      {r.quality_issues.length > 4 && <span className="text-[10px] text-navy-400">+{r.quality_issues.length - 4} more</span>}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button onClick={() => setSelected(r)} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500 transition-colors"><Eye size={14} /></button>
                  <button onClick={() => handleApprove(r.id)} disabled={working === r.id}
                    className="p-2 hover:bg-success-100 rounded-lg text-success-600 transition-colors disabled:opacity-50">
                    {working === r.id ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                  </button>
                  <button onClick={() => handleReject(r.id)} disabled={working === r.id}
                    className="p-2 hover:bg-error-100 rounded-lg text-error-600 transition-colors disabled:opacity-50">
                    <XCircle size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Export Tab ────────────────────────────────────────────────────────────────

function ExportTab() {
  const { summaries, records, buildExportJSON } = useBenchmarkExtractionEngine();
  const [selectedUpload, setSelectedUpload] = useState<string>('all');
  const [onlyApproved, setOnlyApproved] = useState(false);
  const [preview, setPreview] = useState(false);

  const exportData = useMemo(() =>
    buildExportJSON(selectedUpload === 'all' ? undefined : selectedUpload, onlyApproved),
    [buildExportJSON, selectedUpload, onlyApproved]
  );

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `benchmark-extractions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fieldDefs = [
    { field: 'source_name',        type: 'string',  desc: 'Name of the data source organization' },
    { field: 'report_name',        type: 'string',  desc: 'Full title of the source report' },
    { field: 'report_year',        type: 'integer', desc: 'Year the report was published' },
    { field: 'metric_name',        type: 'string',  desc: 'Name of the benchmark metric' },
    { field: 'metric_definition',  type: 'string?', desc: 'Definition or description of the metric' },
    { field: 'benchmark_value',    type: 'string',  desc: 'Raw extracted value (may include symbols)' },
    { field: 'unit',               type: 'string?', desc: 'Unit of measurement (e.g., $/mile, %)' },
    { field: 'transportation_mode', type: 'string?', desc: 'Transportation segment (truckload, ltl, rail…)' },
    { field: 'industry_segment',   type: 'string?', desc: 'Industry vertical or segment' },
    { field: 'geography',          type: 'string?', desc: 'Geographic scope (National, Regional, State…)' },
    { field: 'reporting_period',   type: 'string?', desc: 'Time period the data covers (e.g., Q4 2023)' },
    { field: 'page_number',        type: 'integer?', desc: 'Source page number (PDF sources)' },
    { field: 'table_reference',    type: 'string?', desc: 'Table identifier in source document' },
    { field: 'confidence_score',   type: 'float',   desc: 'AI confidence score 0.0–1.0' },
  ];

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h3 className="font-semibold text-navy-800 mb-4 flex items-center gap-2">
          <Download size={15} className="text-primary-600" />Export Configuration
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="input-label">Source File</label>
            <select className="input-field" value={selectedUpload} onChange={e => setSelectedUpload(e.target.value)}>
              <option value="all">All Files ({records.length} records)</option>
              {summaries.filter(s => s.total_staged > 0).map(s => (
                <option key={s.upload_id} value={s.upload_id}>
                  {s.report_name} ({s.total_staged} records)
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded" checked={onlyApproved} onChange={e => setOnlyApproved(e.target.checked)} />
              <span className="text-sm text-navy-700">Approved records only</span>
            </label>
          </div>
          <div className="flex items-end gap-2 pb-1">
            <button onClick={() => setPreview(!preview)}
              className="btn-ghost flex items-center gap-2 text-sm">
              <Eye size={14} />{preview ? 'Hide' : 'Preview'} JSON
            </button>
            <button onClick={handleDownload} disabled={exportData.length === 0}
              className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
              <Download size={14} />Download
            </button>
          </div>
        </div>

        <div className="p-3 bg-navy-50 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-navy-700">
            <FileText size={14} className="text-primary-600" />
            <span className="font-semibold">{exportData.length.toLocaleString()} records</span> ready to export
          </div>
          <span className="text-xs text-navy-400 font-mono">benchmark-extractions.json</span>
        </div>

        {preview && exportData.length > 0 && (
          <div className="mt-4 bg-navy-900 rounded-xl p-4 overflow-x-auto max-h-80">
            <pre className="text-xs text-green-300 font-mono">
              {JSON.stringify(exportData.slice(0, 3), null, 2)}
              {exportData.length > 3 && `\n// ... ${exportData.length - 3} more records`}
            </pre>
          </div>
        )}
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-navy-800 mb-4 flex items-center gap-2">
          <Database size={14} className="text-navy-600" />MODULE 5 Output Schema
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Field</th>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Type</th>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {fieldDefs.map(f => (
                <tr key={f.field} className="hover:bg-navy-50/50">
                  <td className="px-4 py-2.5 font-mono text-primary-700">{f.field}</td>
                  <td className="px-4 py-2.5">
                    <span className={`font-mono px-1.5 py-0.5 rounded text-[10px] ${f.type.endsWith('?') ? 'bg-navy-100 text-navy-500' : 'bg-primary-100 text-primary-700'}`}>
                      {f.type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-navy-600">{f.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Page Shell ────────────────────────────────────────────────────────────────

export default function BenchmarkExtractionEnginePage() {
  const [tab, setTab] = useState('jobs');
  const { stats, reload } = useBenchmarkExtractionEngine();

  const statCards = [
    { label: 'Total Jobs',      value: stats.totalJobs,    icon: Layers,       color: 'text-primary-600',  bg: 'bg-primary-100' },
    { label: 'Extracted',       value: stats.extracted,    icon: CheckCircle,  color: 'text-success-600',  bg: 'bg-success-100' },
    { label: 'Total Records',   value: stats.totalRecords, icon: Database,     color: 'text-blue-600',     bg: 'bg-blue-100' },
    { label: 'Approved',        value: stats.approved,     icon: CheckCircle2, color: 'text-success-600',  bg: 'bg-success-100' },
    { label: 'Needs Review',    value: stats.needsReview,  icon: Flag,         color: 'text-amber-600',    bg: 'bg-amber-100' },
    { label: 'Avg Confidence',  value: `${stats.avgConfidence}%`, icon: TrendingUp, color: 'text-navy-600', bg: 'bg-navy-100' },
  ];

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Extraction Engine"
        description="AI-powered extraction of tables, metrics, and benchmark values from PDF, Excel, CSV, Word, JSON, and XML source files."
        action={
          <button onClick={reload} className="btn-ghost flex items-center gap-2 text-sm">
            <RefreshCw size={14} />Refresh
          </button>
        }
      />

      <div className="flex items-start gap-3 p-4 bg-navy-900 border border-navy-700 rounded-xl">
        <Zap size={15} className="text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-navy-300">
          <span className="font-semibold text-white">AI Extraction Active</span>
          {' '}— Claude AI extracts structured benchmark data from PDFs and Office documents. CSV, JSON, and XML are parsed deterministically.
          Extracted records flow through a 9-step pipeline: download → detect → extract → stage → quality check → review → approve → export.
        </div>
      </div>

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

      <div className="flex items-center gap-2 text-xs text-navy-500 p-3 bg-navy-50 rounded-xl overflow-x-auto">
        {[
          { label: 'Upload', color: 'bg-primary-100 text-primary-700' },
          { label: 'Download File', color: 'bg-blue-100 text-blue-700' },
          { label: 'Detect Type', color: 'bg-navy-200 text-navy-700' },
          { label: 'AI Extract', color: 'bg-amber-100 text-amber-700' },
          { label: 'Stage Records', color: 'bg-navy-200 text-navy-700' },
          { label: 'Quality Check', color: 'bg-navy-200 text-navy-700' },
          { label: 'Review', color: 'bg-warning-100 text-warning-700' },
          { label: 'Approve', color: 'bg-success-100 text-success-700' },
          { label: 'Export JSON', color: 'bg-primary-100 text-primary-700' },
        ].map((step, i, arr) => (
          <>
            <span key={step.label} className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${step.color}`}>{step.label}</span>
            {i < arr.length - 1 && <ArrowRight key={`a${i}`} size={11} className="text-navy-300 shrink-0" />}
          </>
        ))}
      </div>

      <TabNav
        tabs={[
          { key: 'jobs',    label: 'Extraction Jobs',     count: stats.totalJobs },
          { key: 'records', label: 'Extracted Records',   count: stats.totalRecords },
          { key: 'review',  label: 'Review Queue',        count: stats.needsReview },
          { key: 'export',  label: 'Export JSON' },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="mt-6">
        {tab === 'jobs'    && <ExtractionJobsTab />}
        {tab === 'records' && <ExtractedRecordsTab />}
        {tab === 'review'  && <ReviewQueueTab />}
        {tab === 'export'  && <ExportTab />}
      </div>
    </PageWrapper>
  );
}
