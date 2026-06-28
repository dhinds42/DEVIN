import { useState, useMemo, useCallback, useRef } from 'react';
import {
  Database, CheckCircle, XCircle, Clock, AlertTriangle,
  RefreshCw, Eye, Download, BarChart2, Layers, Shield,
  Plus, X, Flag, TrendingUp, Search, CheckCircle2,
  ArrowRight, Edit3, Save, UploadCloud, FileCheck,
  ChevronDown, ChevronRight, Inbox,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, EmptyState, TabNav,
} from '../../components/benchmark/BenchmarkShared';
import {
  useBenchmarkImportStaging,
  type StagingRecord,
  type EditableFields,
} from '../../hooks/useBenchmarkImportStaging';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ConfidencePill({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const cls = pct >= 80 ? 'bg-success-100 text-success-700'
    : pct >= 50 ? 'bg-warning-100 text-warning-700'
    : 'bg-error-100 text-error-700';
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold tabular-nums ${cls}`}>{pct}%</span>;
}

function QualityBar({ score }: { score: number }) {
  const cls = score >= 70 ? 'bg-success-500' : score >= 45 ? 'bg-warning-400' : 'bg-error-400';
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-14 h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${cls}`} style={{ width: `${Math.min(score, 100)}%` }} />
      </div>
      <span className="text-[10px] text-navy-500 tabular-nums">{Math.round(score)}</span>
    </div>
  );
}

function StagingBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; dot: string }> = {
    pending:  { cls: 'bg-navy-100 text-navy-600',       dot: 'bg-navy-400' },
    approved: { cls: 'bg-success-100 text-success-700', dot: 'bg-success-500' },
    rejected: { cls: 'bg-error-100 text-error-700',     dot: 'bg-error-500' },
    imported: { cls: 'bg-blue-100 text-blue-700',       dot: 'bg-blue-500' },
  };
  const s = map[status] ?? map.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${s.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

function ReviewBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:      'bg-warning-100 text-warning-700',
    needs_review: 'bg-amber-100 text-amber-700',
    approved:     'bg-success-100 text-success-700',
    rejected:     'bg-error-100 text-error-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

// ── Edit / Review Drawer ──────────────────────────────────────────────────────

function RecordDrawer({ record, onClose, onApprove, onReject, onSave }: {
  record: StagingRecord;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason?: string) => void;
  onSave: (fields: EditableFields) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [form, setForm] = useState<EditableFields>({
    metric_name:        record.metric_name,
    metric_definition:  record.metric_definition ?? '',
    benchmark_value:    record.benchmark_value ?? '',
    unit:               record.unit ?? '',
    transportation_mode: record.transportation_mode ?? '',
    industry_segment:   record.industry_segment ?? '',
    geography:          record.geography ?? '',
    reporting_period:   record.reporting_period ?? '',
    table_reference:    record.table_reference ?? '',
    review_notes:       record.review_notes ?? '',
  });

  const set = <K extends keyof EditableFields>(k: K, v: EditableFields[K]) =>
    setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    await onSave(form);
    setSaving(false);
    setEditing(false);
  };

  const MODULE6_FIELDS = [
    { key: 'staging_id',        label: 'staging_id',         value: record.staging_id,                         editable: false },
    { key: 'file_id',           label: 'file_id',            value: record.file_id,                            editable: false },
    { key: 'source_id',         label: 'source_id',          value: record.source_id ?? '—',                   editable: false },
    { key: 'source_name',       label: 'source_name',        value: record.source_name,                        editable: false },
    { key: 'report_name',       label: 'report_name',        value: record.report_name,                        editable: false },
    { key: 'report_year',       label: 'report_year',        value: record.report_year ?? '—',                 editable: false },
    { key: 'metric_name',       label: 'metric_name',        value: record.metric_name,        field: 'metric_name' as keyof EditableFields },
    { key: 'metric_definition', label: 'metric_definition',  value: record.metric_definition ?? '—', field: 'metric_definition' as keyof EditableFields },
    { key: 'benchmark_value',   label: 'benchmark_value',    value: record.benchmark_value ?? '—',  field: 'benchmark_value' as keyof EditableFields },
    { key: 'unit',              label: 'unit',               value: record.unit ?? '—',             field: 'unit' as keyof EditableFields },
    { key: 'transportation_mode', label: 'transportation_mode', value: record.transportation_mode ?? '—', field: 'transportation_mode' as keyof EditableFields },
    { key: 'industry_segment',  label: 'industry_segment',   value: record.industry_segment ?? '—', field: 'industry_segment' as keyof EditableFields },
    { key: 'geography',         label: 'geography',          value: record.geography ?? '—',        field: 'geography' as keyof EditableFields },
    { key: 'reporting_period',  label: 'reporting_period',   value: record.reporting_period ?? '—', field: 'reporting_period' as keyof EditableFields },
    { key: 'confidence_score',  label: 'confidence_score',   value: <ConfidencePill key="c" score={record.confidence_score} />, editable: false },
    { key: 'extraction_method', label: 'extraction_method',  value: record.extraction_method,      editable: false },
    { key: 'review_status',     label: 'review_status',      value: <ReviewBadge key="r" status={record.review_status} />,    editable: false },
    { key: 'approved_by',       label: 'approved_by',        value: record.approved_by ?? '—',                editable: false },
    { key: 'approved_at',       label: 'approved_at',        value: record.approved_at ? fmt(record.approved_at) : '—', editable: false },
    { key: 'rejection_reason',  label: 'rejection_reason',   value: record.rejection_reason ?? '—',           editable: false },
  ];

  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-lg bg-white shadow-2xl overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-navy-100 p-5 flex items-center justify-between z-10">
          <div>
            <h3 className="font-bold text-navy-900 leading-tight">{record.metric_name}</h3>
            <p className="text-xs text-navy-500">{record.source_name} · {record.report_name}</p>
          </div>
          <div className="flex items-center gap-2">
            {record.staging_status === 'pending' && !editing && (
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-navy-200 text-navy-600 hover:bg-navy-50 text-xs font-medium">
                <Edit3 size={12} />Edit
              </button>
            )}
            <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-3">
            <StagingBadge status={record.staging_status} />
            <ReviewBadge status={record.review_status} />
            {record.quality_issues && record.quality_issues.length > 0 && (
              <span className="flex items-center gap-1 text-xs text-amber-700">
                <AlertTriangle size={11} />{record.quality_issues.length} issue{record.quality_issues.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {record.quality_issues && record.quality_issues.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs font-semibold text-amber-800 mb-1">Quality Issues</p>
              <ul className="text-xs text-amber-700 space-y-0.5">
                {record.quality_issues.map((q, i) => <li key={i} className="font-mono">• {q}</li>)}
              </ul>
            </div>
          )}

          <div className="bg-navy-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-navy-700 uppercase tracking-wide">MODULE 6 Fields</p>
              {editing && (
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditing(false)} className="text-xs text-navy-500 hover:text-navy-700">Cancel</button>
                  <button onClick={handleSave} disabled={saving}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-600 text-white text-xs font-semibold disabled:opacity-60">
                    {saving ? <RefreshCw size={11} className="animate-spin" /> : <Save size={11} />}Save
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              {MODULE6_FIELDS.map(f => (
                <div key={f.key} className="flex items-start justify-between gap-4 py-1.5 border-b border-navy-100 last:border-0">
                  <span className="text-[11px] text-navy-500 font-mono shrink-0 w-36">{f.label}</span>
                  <div className="flex-1 text-right">
                    {editing && f.field ? (
                      <input
                        className="w-full text-xs border border-navy-200 rounded px-2 py-0.5 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-primary-400"
                        value={String(form[f.field] ?? '')}
                        onChange={e => set(f.field!, e.target.value as EditableFields[typeof f.field])}
                      />
                    ) : (
                      <span className="text-xs text-navy-900">{f.value as React.ReactNode}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-navy-50 rounded-lg text-center">
              <p className="text-[10px] text-navy-500 uppercase tracking-wide mb-1.5">Confidence</p>
              <ConfidencePill score={record.confidence_score} />
            </div>
            <div className="p-3 bg-navy-50 rounded-lg text-center">
              <p className="text-[10px] text-navy-500 uppercase tracking-wide mb-1.5">Data Quality</p>
              <QualityBar score={record.data_quality_score} />
            </div>
          </div>

          {record.staging_status === 'pending' && (
            <div className="space-y-2 pt-2">
              <button onClick={onApprove}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-success-50 border border-success-200 text-success-700 hover:bg-success-100 text-sm font-semibold transition-colors">
                <CheckCircle size={14} />Approve for Import
              </button>
              {!showReject ? (
                <button onClick={() => setShowReject(true)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-error-200 text-error-700 hover:bg-error-50 text-sm font-medium transition-colors">
                  <XCircle size={14} />Reject Record
                </button>
              ) : (
                <div className="space-y-2 p-3 bg-error-50 rounded-lg border border-error-200">
                  <p className="text-xs font-semibold text-error-800">Rejection reason</p>
                  <textarea className="input-field w-full text-sm h-14 resize-none"
                    placeholder="Reason for rejection…"
                    value={rejectNote} onChange={e => setRejectNote(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={() => setShowReject(false)} className="flex-1 btn-ghost text-sm">Cancel</button>
                    <button onClick={() => onReject(rejectNote || undefined)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-error-600 text-white hover:bg-error-700 text-sm font-semibold">
                      <XCircle size={13} />Confirm
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {record.staging_status === 'approved' && (
            <div className="flex items-center gap-2 p-3 bg-success-50 border border-success-200 rounded-lg">
              <CheckCircle size={14} className="text-success-600 shrink-0" />
              <p className="text-xs text-success-800">Approved by <strong>{record.approved_by ?? 'admin'}</strong>{record.approved_at ? ` on ${fmt(record.approved_at)}` : ''}. Ready for import to Benchmark History.</p>
            </div>
          )}

          {record.staging_status === 'imported' && (
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <FileCheck size={14} className="text-blue-600 shrink-0" />
              <p className="text-xs text-blue-800">This record has been imported into Benchmark History.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Staging Queue Tab ─────────────────────────────────────────────────────────

function StagingQueueTab() {
  const { records, loading, approve, reject, edit, batchApprove, batchReject, reload } = useBenchmarkImportStaging();
  const [selected, setSelected] = useState<StagingRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterReview, setFilterReview] = useState('all');
  const [filterConf, setFilterConf] = useState('all');
  const [batchWorking, setBatchWorking] = useState(false);

  const sources = useMemo(() => [...new Set(records.map(r => r.source_name))].sort(), [records]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      const matchQ = !q || r.metric_name.toLowerCase().includes(q) || r.source_name.toLowerCase().includes(q);
      const matchSt = filterStatus === 'all' || r.staging_status === filterStatus;
      const matchRv = filterReview === 'all' || r.review_status === filterReview;
      const matchC = filterConf === 'all'
        || (filterConf === 'high' && r.confidence_score >= 0.8)
        || (filterConf === 'medium' && r.confidence_score >= 0.5 && r.confidence_score < 0.8)
        || (filterConf === 'low' && r.confidence_score < 0.5);
      return matchQ && matchSt && matchRv && matchC;
    });
  }, [records, search, filterStatus, filterReview, filterConf]);

  const pendingFiltered = filtered.filter(r => r.staging_status === 'pending');

  const toggleSelect = (id: string) => setSelectedIds(prev => {
    const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n;
  });

  const toggleAll = () => {
    if (selectedIds.size === pendingFiltered.length && pendingFiltered.length > 0) setSelectedIds(new Set());
    else setSelectedIds(new Set(pendingFiltered.map(r => r.staging_id)));
  };

  const handleBatchApprove = async () => {
    if (!selectedIds.size) return;
    setBatchWorking(true);
    await batchApprove([...selectedIds]);
    setSelectedIds(new Set());
    setBatchWorking(false);
  };

  const handleBatchReject = async () => {
    if (!selectedIds.size) return;
    setBatchWorking(true);
    await batchReject([...selectedIds]);
    setSelectedIds(new Set());
    setBatchWorking(false);
  };

  const handleApprove = useCallback(async (id: string) => {
    await approve(id);
    setSelected(prev => prev?.staging_id === id ? { ...prev, staging_status: 'approved', review_status: 'approved' } : prev);
  }, [approve]);

  const handleReject = useCallback(async (id: string, reason?: string) => {
    await reject(id, reason);
    setSelected(null);
  }, [reject]);

  const handleSave = useCallback(async (id: string, fields: EditableFields) => {
    await edit(id, fields);
    setSelected(prev => prev?.staging_id === id ? { ...prev, ...fields } : prev);
  }, [edit]);

  return (
    <div className="space-y-4">
      {selected && (
        <RecordDrawer record={selected} onClose={() => setSelected(null)}
          onApprove={() => handleApprove(selected.staging_id)}
          onReject={reason => handleReject(selected.staging_id, reason)}
          onSave={fields => handleSave(selected.staging_id, fields)} />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input className="input-field pl-8 py-2 text-sm w-52" placeholder="Search metrics or sources…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2 text-xs w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Status</option>
          {['pending','approved','rejected','imported'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterReview} onChange={e => setFilterReview(e.target.value)}>
          <option value="all">All Review</option>
          {['pending','needs_review','approved','rejected'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterConf} onChange={e => setFilterConf(e.target.value)}>
          <option value="all">All Confidence</option>
          <option value="high">High ≥80%</option>
          <option value="medium">Medium 50–79%</option>
          <option value="low">Low &lt;50%</option>
        </select>
        <button onClick={reload} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500 transition-colors"><RefreshCw size={14} /></button>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <button onClick={handleBatchApprove} disabled={batchWorking}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-600 hover:bg-success-700 text-white text-xs font-semibold disabled:opacity-60">
              {batchWorking ? <RefreshCw size={12} className="animate-spin" /> : <CheckCircle size={12} />}
              Approve {selectedIds.size}
            </button>
            <button onClick={handleBatchReject} disabled={batchWorking}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-error-300 text-error-700 hover:bg-error-50 text-xs font-semibold disabled:opacity-60">
              <XCircle size={12} />Reject {selectedIds.size}
            </button>
          </div>
        )}
        {!selectedIds.size && <span className="ml-auto text-xs text-navy-400">{filtered.length.toLocaleString()} records</span>}
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-navy-400 text-sm">Loading staging records…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Inbox} title="No staging records found"
            description="Run extraction on uploaded benchmark files to populate the staging environment." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[1100px]">
              <thead className="bg-navy-50 border-b border-navy-100">
                <tr>
                  <th className="px-4 py-3 w-8">
                    <input type="checkbox" className="rounded"
                      checked={selectedIds.size === pendingFiltered.length && pendingFiltered.length > 0}
                      onChange={toggleAll} />
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">metric_name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">source_name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">benchmark_value</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">unit</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">transport_mode</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">reporting_period</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">confidence</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">quality</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">staging_status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">review_status</th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {filtered.map(r => (
                  <tr key={r.staging_id}
                    className={`hover:bg-navy-50/40 transition-colors cursor-pointer ${r.staging_status === 'approved' ? 'bg-success-50/20' : r.staging_status === 'rejected' ? 'bg-error-50/20' : r.staging_status === 'imported' ? 'bg-blue-50/20' : ''}`}
                    onClick={() => setSelected(r)}>
                    <td className="px-4 py-2.5" onClick={e => { e.stopPropagation(); if (r.staging_status === 'pending') toggleSelect(r.staging_id); }}>
                      {r.staging_status === 'pending' && (
                        <input type="checkbox" className="rounded" checked={selectedIds.has(r.staging_id)} onChange={() => toggleSelect(r.staging_id)} />
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-navy-900 text-xs max-w-[180px] truncate">{r.metric_name}</p>
                      {r.review_status === 'needs_review' && <Flag size={9} className="text-amber-500 mt-0.5" />}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="text-xs text-navy-700">{r.source_name}</p>
                      <p className="text-[10px] text-navy-400">{r.report_year ?? '—'}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono text-navy-700">{r.benchmark_value ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-navy-500">{r.unit ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-navy-500 capitalize">{r.transportation_mode ?? '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-navy-500">{r.reporting_period ?? '—'}</td>
                    <td className="px-4 py-2.5"><ConfidencePill score={r.confidence_score} /></td>
                    <td className="px-4 py-2.5"><QualityBar score={r.data_quality_score} /></td>
                    <td className="px-4 py-2.5"><StagingBadge status={r.staging_status} /></td>
                    <td className="px-4 py-2.5"><ReviewBadge status={r.review_status} /></td>
                    <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        {r.staging_status === 'pending' && (
                          <button onClick={e => { e.stopPropagation(); handleApprove(r.staging_id); }} title="Approve"
                            className="p-1.5 rounded hover:bg-success-100 text-success-600"><CheckCircle size={12} /></button>
                        )}
                        <button onClick={e => { e.stopPropagation(); setSelected(r); }} title="View / Edit"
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

// ── By Source Tab ─────────────────────────────────────────────────────────────

function BySourceTab() {
  const { grouped, approve, batchApprove } = useBenchmarkImportStaging();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);

  const sources = Object.entries(grouped).sort((a, b) => b[1].length - a[1].length);

  const handleApproveAll = async (sourceName: string, ids: string[]) => {
    setWorking(sourceName);
    await batchApprove(ids);
    setWorking(null);
  };

  return (
    <div className="space-y-3">
      {sources.length === 0 ? (
        <EmptyState icon={Database} title="No records in staging"
          description="Extract benchmark files to populate the staging environment." />
      ) : sources.map(([source, recs]) => {
        const pending = recs.filter(r => r.staging_status === 'pending');
        const approved = recs.filter(r => r.staging_status === 'approved');
        const isOpen = expanded === source;

        return (
          <div key={source} className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
            <button onClick={() => setExpanded(isOpen ? null : source)}
              className="w-full flex items-center gap-4 p-4 hover:bg-navy-50/50 transition-colors text-left">
              <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center shrink-0">
                <Database size={16} className="text-navy-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-navy-900">{source}</p>
                <p className="text-xs text-navy-500">{recs.length} records · {recs[0]?.report_name}</p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-center">
                  <p className="text-base font-bold text-warning-700">{pending.length}</p>
                  <p className="text-[10px] text-navy-400">pending</p>
                </div>
                <div className="text-center">
                  <p className="text-base font-bold text-success-700">{approved.length}</p>
                  <p className="text-[10px] text-navy-400">approved</p>
                </div>
                {pending.length > 0 && (
                  <button
                    onClick={e => { e.stopPropagation(); handleApproveAll(source, pending.map(r => r.staging_id)); }}
                    disabled={working === source}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-50 border border-success-200 text-success-700 hover:bg-success-100 text-xs font-semibold disabled:opacity-60 transition-colors"
                  >
                    {working === source ? <RefreshCw size={11} className="animate-spin" /> : <CheckCircle size={11} />}
                    Approve All ({pending.length})
                  </button>
                )}
                {isOpen ? <ChevronDown size={15} className="text-navy-400" /> : <ChevronRight size={15} className="text-navy-400" />}
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-navy-100">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[700px]">
                    <thead className="bg-navy-50/70">
                      <tr>
                        <th className="text-left px-4 py-2 font-semibold text-navy-600">metric_name</th>
                        <th className="text-left px-4 py-2 font-semibold text-navy-600">benchmark_value</th>
                        <th className="text-left px-4 py-2 font-semibold text-navy-600">unit</th>
                        <th className="text-left px-4 py-2 font-semibold text-navy-600">reporting_period</th>
                        <th className="text-left px-4 py-2 font-semibold text-navy-600">confidence</th>
                        <th className="text-left px-4 py-2 font-semibold text-navy-600">staging_status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-50">
                      {recs.map(r => (
                        <tr key={r.staging_id} className="hover:bg-navy-50/40">
                          <td className="px-4 py-2 font-medium text-navy-800 max-w-[200px] truncate">{r.metric_name}</td>
                          <td className="px-4 py-2 font-mono text-navy-700">{r.benchmark_value ?? '—'}</td>
                          <td className="px-4 py-2 text-navy-500">{r.unit ?? '—'}</td>
                          <td className="px-4 py-2 text-navy-500">{r.reporting_period ?? '—'}</td>
                          <td className="px-4 py-2"><ConfidencePill score={r.confidence_score} /></td>
                          <td className="px-4 py-2"><StagingBadge status={r.staging_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Import to History Tab ─────────────────────────────────────────────────────

function ImportTab() {
  const { records, stats, importApproved, reload } = useBenchmarkImportStaging();
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);

  const approved = records.filter(r => r.staging_status === 'approved');
  const already = records.filter(r => r.staging_status === 'imported');

  const handleImport = async () => {
    setImporting(true);
    setResult(null);
    const res = await importApproved();
    setResult(res);
    setImporting(false);
    if (res.imported > 0) reload();
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Staged',  value: stats.total,    icon: Layers,       color: 'text-navy-600',    bg: 'bg-navy-100' },
          { label: 'Ready to Import', value: approved.length, icon: CheckCircle,  color: 'text-success-600', bg: 'bg-success-100' },
          { label: 'Already Imported', value: already.length, icon: FileCheck,    color: 'text-blue-600',    bg: 'bg-blue-100' },
          { label: 'Rejected',       value: stats.rejected, icon: XCircle,      color: 'text-error-600',   bg: 'bg-error-100' },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.bg} shrink-0`}><s.icon size={16} className={s.color} /></div>
            <div>
              <p className="text-xl font-bold text-navy-900">{s.value}</p>
              <p className="text-xs text-navy-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {result && (
        <div className={`flex items-start gap-3 p-4 rounded-xl border ${result.errors.length === 0 ? 'bg-success-50 border-success-200' : 'bg-warning-50 border-warning-200'}`}>
          {result.errors.length === 0
            ? <CheckCircle size={16} className="text-success-600 shrink-0 mt-0.5" />
            : <AlertTriangle size={16} className="text-warning-600 shrink-0 mt-0.5" />}
          <div>
            <p className="text-sm font-semibold text-navy-900">
              {result.imported} record{result.imported !== 1 ? 's' : ''} imported to Benchmark History
            </p>
            {result.errors.length > 0 && (
              <ul className="text-xs text-warning-700 mt-1">
                {result.errors.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="card p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="font-semibold text-navy-800 mb-1">Import Approved Records to Benchmark History</h3>
            <p className="text-sm text-navy-500 max-w-lg">
              This will copy all <strong className="text-navy-800">{approved.length} approved</strong> staging records into the Benchmark History table and mark them as imported.
              Records already imported will be skipped.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs text-navy-500">
              {[
                { label: 'Staging', cls: 'bg-warning-100 text-warning-700' },
                null,
                { label: 'Approved', cls: 'bg-success-100 text-success-700' },
                null,
                { label: 'Import', cls: 'bg-blue-100 text-blue-700' },
                null,
                { label: 'Benchmark History', cls: 'bg-navy-800 text-white' },
              ].map((step, i) =>
                step
                  ? <span key={i} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${step.cls}`}>{step.label}</span>
                  : <ArrowRight key={i} size={11} className="text-navy-300" />
              )}
            </div>
          </div>
          <button
            onClick={handleImport}
            disabled={importing || approved.length === 0}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {importing ? <RefreshCw size={15} className="animate-spin" /> : <UploadCloud size={15} />}
            {importing ? 'Importing…' : `Import ${approved.length} Records`}
          </button>
        </div>
      </div>

      {approved.length > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-navy-800 mb-4">Records Queued for Import ({approved.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[700px]">
              <thead className="bg-success-50 border-b border-success-100">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">metric_name</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">source_name</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">benchmark_value</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">unit</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">transport_mode</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">confidence</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-success-800">approved_by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {approved.slice(0, 50).map(r => (
                  <tr key={r.staging_id} className="hover:bg-navy-50/40">
                    <td className="px-4 py-2 font-medium text-navy-800 max-w-[180px] truncate">{r.metric_name}</td>
                    <td className="px-4 py-2 text-navy-600">{r.source_name}</td>
                    <td className="px-4 py-2 font-mono text-navy-700">{r.benchmark_value ?? '—'}</td>
                    <td className="px-4 py-2 text-navy-500">{r.unit ?? '—'}</td>
                    <td className="px-4 py-2 text-navy-500 capitalize">{r.transportation_mode ?? '—'}</td>
                    <td className="px-4 py-2"><ConfidencePill score={r.confidence_score} /></td>
                    <td className="px-4 py-2 text-navy-500">{r.approved_by ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {approved.length > 50 && (
              <p className="text-xs text-navy-400 px-4 py-2 border-t border-navy-100">+{approved.length - 50} more</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Schema Tab ────────────────────────────────────────────────────────────────

function SchemaTab() {
  const FIELDS = [
    { name: 'staging_id',        type: 'uuid',       pk: true,  req: true,  desc: 'Primary key — unique identifier for each staging record' },
    { name: 'file_id',           type: 'uuid',       pk: false, req: true,  desc: 'References benchmark_file_uploads.id — source file' },
    { name: 'source_id',         type: 'uuid?',      pk: false, req: false, desc: 'References benchmark_sources.id — data source' },
    { name: 'source_name',       type: 'text',       pk: false, req: true,  desc: 'Name of the organization that published the benchmark' },
    { name: 'report_name',       type: 'text',       pk: false, req: true,  desc: 'Full title of the source document' },
    { name: 'report_year',       type: 'integer?',   pk: false, req: false, desc: 'Year the report was published' },
    { name: 'metric_name',       type: 'text',       pk: false, req: true,  desc: 'Name of the extracted benchmark metric' },
    { name: 'metric_definition', type: 'text?',      pk: false, req: false, desc: 'Definition or description of the metric' },
    { name: 'benchmark_value',   type: 'text?',      pk: false, req: false, desc: 'Raw extracted value (e.g., "1.92", "78%")' },
    { name: 'unit',              type: 'text?',      pk: false, req: false, desc: 'Unit of measurement (e.g., $/mile, %, mph)' },
    { name: 'transportation_mode', type: 'text?',    pk: false, req: false, desc: 'Transportation segment (truckload, ltl, rail…)' },
    { name: 'industry_segment',  type: 'text?',      pk: false, req: false, desc: 'Industry vertical or sub-segment' },
    { name: 'geography',         type: 'text?',      pk: false, req: false, desc: 'Geographic scope (National, Regional, State)' },
    { name: 'reporting_period',  type: 'text?',      pk: false, req: false, desc: 'Time period the data covers (e.g., Q4 2023, FY 2023)' },
    { name: 'confidence_score',  type: 'numeric',    pk: false, req: true,  desc: 'AI confidence score 0.0–1.0' },
    { name: 'extraction_method', type: 'text',       pk: false, req: true,  desc: 'How the record was produced (claude_pdf_extraction, csv_parse…)' },
    { name: 'review_status',     type: 'text',       pk: false, req: true,  desc: 'pending | needs_review | approved | rejected' },
    { name: 'approved_by',       type: 'text?',      pk: false, req: false, desc: 'User ID or name who approved the record' },
    { name: 'approved_at',       type: 'timestamptz?', pk: false, req: false, desc: 'When the record was approved' },
    { name: 'rejection_reason',  type: 'text?',      pk: false, req: false, desc: 'Free-text reason for rejection' },
  ];

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h3 className="font-semibold text-navy-800 mb-1">benchmark_import_staging</h3>
        <p className="text-xs text-navy-500 mb-4">Canonical MODULE 6 table schema. Accessible via the <code className="bg-navy-100 px-1 py-0.5 rounded font-mono">benchmark_import_staging_m6</code> view for proper field naming.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Field</th>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Type</th>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Required</th>
                <th className="text-left px-4 py-2.5 font-semibold text-navy-700">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {FIELDS.map(f => (
                <tr key={f.name} className="hover:bg-navy-50/50">
                  <td className="px-4 py-2.5">
                    <span className="font-mono text-primary-700">{f.name}</span>
                    {f.pk && <span className="ml-1.5 text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-semibold uppercase">PK</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`font-mono px-1.5 py-0.5 rounded text-[10px] ${f.type.endsWith('?') ? 'bg-navy-100 text-navy-500' : 'bg-primary-100 text-primary-700'}`}>
                      {f.type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {f.req
                      ? <span className="text-success-600 font-semibold text-[10px]">YES</span>
                      : <span className="text-navy-400 text-[10px]">optional</span>}
                  </td>
                  <td className="px-4 py-2.5 text-navy-600">{f.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { status: 'pending',      color: 'bg-navy-100 text-navy-700',     desc: 'Extracted and staged, awaiting review decision' },
          { status: 'needs_review', color: 'bg-amber-100 text-amber-700',   desc: 'Flagged by AI quality checks — requires manual inspection' },
          { status: 'approved',     color: 'bg-success-100 text-success-700', desc: 'Approved by reviewer — ready to import to Benchmark History' },
          { status: 'rejected',     color: 'bg-error-100 text-error-700',   desc: 'Rejected — will not be promoted to benchmark data' },
          { status: 'imported',     color: 'bg-blue-100 text-blue-700',     desc: 'Successfully promoted to benchmark_history table' },
        ].map(s => (
          <div key={s.status} className="p-4 bg-white rounded-xl border border-navy-100 shadow-sm">
            <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold mb-2 ${s.color}`}>{s.status}</span>
            <p className="text-xs text-navy-600">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Page Shell ────────────────────────────────────────────────────────────────

export default function BenchmarkImportStagingPage() {
  const [tab, setTab] = useState('queue');
  const { stats } = useBenchmarkImportStaging();

  const statCards = [
    { label: 'Total Staged',    value: stats.total,          icon: Layers,       color: 'text-navy-600',    bg: 'bg-navy-100' },
    { label: 'Pending Review',  value: stats.pending,        icon: Clock,        color: 'text-warning-600', bg: 'bg-warning-100' },
    { label: 'Needs Review',    value: stats.needs_review,   icon: Flag,         color: 'text-amber-600',   bg: 'bg-amber-100' },
    { label: 'Approved',        value: stats.approved,       icon: CheckCircle,  color: 'text-success-600', bg: 'bg-success-100' },
    { label: 'Imported',        value: stats.imported,       icon: FileCheck,    color: 'text-blue-600',    bg: 'bg-blue-100' },
    { label: 'Avg Confidence',  value: `${Math.round(stats.avg_confidence * 100)}%`, icon: TrendingUp, color: 'text-primary-600', bg: 'bg-primary-100' },
  ];

  return (
    <PageWrapper>
      <SectionHeader
        title="Import Staging Environment"
        description="Review, edit, approve, and import extracted benchmark records before they enter the production Benchmark History."
      />

      <div className="flex items-start gap-3 p-4 bg-navy-50 border border-navy-200 rounded-xl">
        <Shield size={15} className="text-navy-600 shrink-0 mt-0.5" />
        <div className="text-xs text-navy-700">
          <span className="font-semibold">Staging gate:</span> All extracted records are held here until manually approved.
          Records with quality issues are flagged <span className="font-semibold text-amber-700">needs_review</span>.
          Only <span className="font-semibold text-success-700">approved</span> records can be promoted to Benchmark History.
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

      <TabNav
        tabs={[
          { key: 'queue',  label: 'Staging Queue',   count: stats.total },
          { key: 'source', label: 'By Source' },
          { key: 'import', label: 'Import to History', count: stats.approved },
          { key: 'schema', label: 'Schema' },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="mt-6">
        {tab === 'queue'  && <StagingQueueTab />}
        {tab === 'source' && <BySourceTab />}
        {tab === 'import' && <ImportTab />}
        {tab === 'schema' && <SchemaTab />}
      </div>
    </PageWrapper>
  );
}
