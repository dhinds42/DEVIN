import { useState, useMemo } from 'react';
import {
  CheckCircle, XCircle, Clock, AlertTriangle, RefreshCw,
  ChevronDown, ChevronRight, ThumbsUp, ThumbsDown, RotateCcw,
  Database, Layers, Archive, ArrowRight, BarChart2, Filter,
  X, Check, ClipboardCheck,
} from 'lucide-react';
import {
  useApprovalQueue, useStagingLookups,
  type StagingRecord, type PromoteAssignment,
} from '../../hooks/useBenchmarkImportPipeline';
import { PageWrapper, SectionHeader, EmptyState, TabNav } from '../../components/benchmark/BenchmarkShared';
import { Link } from 'react-router-dom';

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string | null) {
  if (!iso) return '—';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function QualityDot({ score }: { score: number | null }) {
  if (score === null) return <span className="text-navy-300 text-xs">—</span>;
  const pct = Math.round(score);
  const color = pct >= 70 ? 'bg-success-500' : pct >= 45 ? 'bg-warning-500' : 'bg-error-500';
  const text = pct >= 70 ? 'text-success-700' : pct >= 45 ? 'text-warning-700' : 'text-error-700';
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-2 h-2 rounded-full ${color}`} />
      <span className={`text-xs font-semibold ${text}`}>{pct}</span>
    </div>
  );
}

function ReviewBadge({ status }: { status: string | null }) {
  if (status === 'needs_review') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-700 ring-1 ring-orange-200">
      <AlertTriangle size={10} />Needs Review
    </span>
  );
  if (status === 'approved') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-success-100 text-success-700">
      <Check size={10} />Approved
    </span>
  );
  if (status === 'rejected') return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-error-100 text-error-700">
      <X size={10} />Rejected
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-warning-100 text-warning-700">
      <Clock size={10} />Pending
    </span>
  );
}

// ── Reject / Send-back Modal ──────────────────────────────────────────────────

function ActionModal({
  record, mode, onConfirm, onClose,
}: {
  record: StagingRecord;
  mode: 'reject' | 'send_back';
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const isReject = mode === 'reject';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-4">
          {isReject
            ? <XCircle size={20} className="text-error-600 shrink-0" />
            : <RotateCcw size={20} className="text-warning-600 shrink-0" />
          }
          <div>
            <h3 className="font-bold text-navy-900">{isReject ? 'Reject Record' : 'Send Back for Re-extraction'}</h3>
            <p className="text-xs text-navy-500 mt-0.5">{record.metric_name} — {record.source_name}</p>
          </div>
        </div>
        <label className="block text-xs font-semibold text-navy-600 mb-1">
          {isReject ? 'Rejection Reason *' : 'Notes for re-extraction (optional)'}
        </label>
        <textarea
          className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 placeholder:text-navy-300 focus:outline-none focus:ring-2 focus:ring-primary-300 min-h-[80px] resize-none"
          placeholder={isReject ? 'e.g. Value out of expected range, metric name unclear…' : 'e.g. Extraction missed column headers, re-run with better context…'}
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-sm text-navy-600 hover:bg-navy-100 rounded-lg transition-colors">Cancel</button>
          <button
            onClick={() => (!isReject || reason.trim()) && onConfirm(reason.trim())}
            disabled={isReject && !reason.trim()}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-50 ${
              isReject ? 'bg-error-600 hover:bg-error-700' : 'bg-warning-500 hover:bg-warning-600'
            }`}
          >
            {isReject ? 'Confirm Rejection' : 'Send Back'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Promote Drawer ────────────────────────────────────────────────────────────

const TRANSPORT_MODES = ['Truckload (TL)', 'Less-than-Truckload (LTL)', 'Intermodal', 'Rail', 'Air Freight', 'Ocean Freight', 'Parcel', 'Last Mile', 'Drayage', 'Flatbed', 'Refrigerated', 'All Modes'];

function PromoteDrawer({
  record, categories, indicators, peerGroups, onPromote, onClose, saving,
}: {
  record: StagingRecord;
  categories: { id: string; category_name: string | null; name: string | null }[];
  indicators: { id: string; indicator_name: string; indicator_code: string }[];
  peerGroups: { peer_group_id: string; peer_group_name: string }[];
  onPromote: (a: PromoteAssignment) => Promise<void>;
  onClose: () => void;
  saving: boolean;
}) {
  const [assignment, setAssignment] = useState<PromoteAssignment>({
    metric_name: record.metric_name,
    metric_description: record.metric_description ?? '',
    extracted_value: record.extracted_value ?? record.value_raw ?? '',
    unit: record.unit ?? '',
    transportation_mode: record.transportation_mode ?? '',
    category_id: record.category_id ?? null,
    indicator_id: record.indicator_id ?? null,
    peer_group_id: record.peer_group_id ?? null,
  });

  const set = (k: keyof PromoteAssignment, v: string | null) =>
    setAssignment(prev => ({ ...prev, [k]: v }));

  const missingEntry = record.quality_issues?.find(i => i.startsWith('required_fields_missing:'));
  const missingFields = missingEntry ? missingEntry.split(':')[1].split(',') : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-navy-100 flex items-center justify-between bg-navy-50">
          <div>
            <h2 className="font-bold text-navy-900 text-base">Promote to Benchmark</h2>
            <p className="text-xs text-navy-500 mt-0.5">Review and assign before approving</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-navy-200 rounded-lg text-navy-500 transition-colors"><X size={16} /></button>
        </div>

        {/* Missing fields warning */}
        {missingFields.length > 0 && (
          <div className="mx-5 mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <p className="text-xs font-semibold text-orange-700 mb-1.5 flex items-center gap-1.5">
              <AlertTriangle size={12} />Missing Required Fields — fill in before approving
            </p>
            <div className="flex flex-wrap gap-1.5">
              {missingFields.map(f => (
                <span key={f} className="text-xs px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded font-medium">
                  {f.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Form */}
        <div className="flex-1 p-5 space-y-4 overflow-y-auto">
          {/* Metric name */}
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1">Metric Name *</label>
            <input
              className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
              value={assignment.metric_name ?? ''}
              onChange={e => set('metric_name', e.target.value)}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1">Description</label>
            <textarea
              className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300 min-h-[60px] resize-none"
              value={assignment.metric_description ?? ''}
              onChange={e => set('metric_description', e.target.value)}
            />
          </div>

          {/* Value + Unit row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-navy-600 mb-1">Value *</label>
              <input
                className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm font-mono text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
                value={assignment.extracted_value ?? ''}
                onChange={e => set('extracted_value', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-600 mb-1">Unit *</label>
              <input
                className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
                placeholder="e.g. $/mile, %, days"
                value={assignment.unit ?? ''}
                onChange={e => set('unit', e.target.value)}
              />
            </div>
          </div>

          {/* Transport mode */}
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1">Transportation Mode</label>
            <select
              className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
              value={assignment.transportation_mode ?? ''}
              onChange={e => set('transportation_mode', e.target.value)}
            >
              <option value="">— Select mode —</option>
              {TRANSPORT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1">Category</label>
            <select
              className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
              value={assignment.category_id ?? ''}
              onChange={e => set('category_id', e.target.value || null)}
            >
              <option value="">— Unassigned —</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.category_name ?? c.name ?? c.id}</option>
              ))}
            </select>
          </div>

          {/* Indicator */}
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1">Indicator (from dictionary)</label>
            <select
              className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
              value={assignment.indicator_id ?? ''}
              onChange={e => set('indicator_id', e.target.value || null)}
            >
              <option value="">— Unassigned —</option>
              {indicators.map(i => (
                <option key={i.id} value={i.id}>[{i.indicator_code}] {i.indicator_name}</option>
              ))}
            </select>
          </div>

          {/* Peer group */}
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1">Peer Group</label>
            <select
              className="w-full border border-navy-200 rounded-lg px-3 py-2 text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
              value={assignment.peer_group_id ?? ''}
              onChange={e => set('peer_group_id', e.target.value || null)}
            >
              <option value="">— Unassigned —</option>
              {peerGroups.map(p => (
                <option key={p.peer_group_id} value={p.peer_group_id}>{p.peer_group_name}</option>
              ))}
            </select>
          </div>

          {/* Extracted context (read-only) */}
          <div className="p-3 bg-navy-50 rounded-lg space-y-1.5 text-xs text-navy-600">
            <p className="font-semibold text-navy-700 mb-2">Extracted Context (read-only)</p>
            {[
              ['Source', record.source_name],
              ['Report', record.report_name],
              ['Period', record.reporting_period],
              ['Geography', record.geography],
              ['Industry Segment', record.industry_segment],
              ['Page #', record.page_number],
              ['Table #', record.table_number],
              ['Confidence', record.confidence_score != null ? `${Math.round(record.confidence_score * 100)}%` : null],
              ['Method', record.extraction_method],
            ].map(([label, val]) => val != null && (
              <div key={String(label)} className="flex justify-between">
                <span className="text-navy-400">{label}</span>
                <span className="font-medium text-navy-700">{String(val)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="p-5 border-t border-navy-100 bg-navy-50 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm text-navy-600 hover:bg-navy-200 rounded-lg transition-colors">Cancel</button>
          <button
            onClick={() => onPromote(assignment)}
            disabled={saving || !assignment.metric_name?.trim()}
            className="px-5 py-2 text-sm font-semibold text-white bg-success-600 hover:bg-success-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? <RefreshCw size={13} className="animate-spin" /> : <CheckCircle size={13} />}
            Approve & Promote
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ message, type }: { message: string; type: 'success' | 'error' }) {
  return (
    <div className={`fixed bottom-5 right-5 z-[60] px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 ${
      type === 'success' ? 'bg-success-600 text-white' : 'bg-error-600 text-white'
    }`}>
      {type === 'success' ? <CheckCircle size={15} /> : <XCircle size={15} />}
      {message}
    </div>
  );
}

// ── Review Queue Tab ──────────────────────────────────────────────────────────

function ReviewQueueTab() {
  const { queue, loading, saving, stats, promoteRecord, rejectRecord, sendBackToExtraction, batchPromote, load } = useApprovalQueue();
  const { categories, indicators, peerGroups, loading: lookupsLoading } = useStagingLookups();
  const [filter, setFilter] = useState<'all' | 'pending' | 'needs_review'>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [promoteTarget, setPromoteTarget] = useState<StagingRecord | null>(null);
  const [actionTarget, setActionTarget] = useState<{ record: StagingRecord; mode: 'reject' | 'send_back' } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return queue.filter(r => {
      const matchQ = !q || r.metric_name.toLowerCase().includes(q) || r.source_name.toLowerCase().includes(q);
      const matchF = filter === 'all'
        || (filter === 'needs_review' && r.review_status === 'needs_review')
        || (filter === 'pending' && r.review_status !== 'needs_review');
      return matchQ && matchF;
    });
  }, [queue, filter, search]);

  const toggleSelect = (id: string) => {
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };

  const handlePromote = async (assignment: PromoteAssignment) => {
    if (!promoteTarget) return;
    try {
      await promoteRecord(promoteTarget.id, assignment);
      setPromoteTarget(null);
      showToast('Record promoted to benchmark metrics', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Promotion failed', 'error');
    }
  };

  const handleAction = async (reason: string) => {
    if (!actionTarget) return;
    try {
      if (actionTarget.mode === 'reject') {
        await rejectRecord(actionTarget.record.id, reason);
        showToast('Record rejected and archived', 'success');
      } else {
        await sendBackToExtraction(actionTarget.record.id, reason);
        showToast('Record sent back for re-extraction', 'success');
      }
      setActionTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleBatchPromote = async () => {
    const ids = [...selected];
    const results = await batchPromote(ids, {});
    const failed = results.filter(r => !r.success).length;
    setSelected(new Set());
    if (failed > 0) showToast(`${ids.length - failed} promoted, ${failed} failed`, 'error');
    else showToast(`${ids.length} records promoted successfully`, 'success');
  };

  return (
    <div className="space-y-5">
      {toast && <Toast {...toast} />}

      {promoteTarget && !lookupsLoading && (
        <PromoteDrawer
          record={promoteTarget}
          categories={categories}
          indicators={indicators}
          peerGroups={peerGroups}
          onPromote={handlePromote}
          onClose={() => setPromoteTarget(null)}
          saving={saving}
        />
      )}

      {actionTarget && (
        <ActionModal
          record={actionTarget.record}
          mode={actionTarget.mode}
          onConfirm={handleAction}
          onClose={() => setActionTarget(null)}
        />
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'In Queue',     value: stats.inQueue,       cls: 'text-warning-600',  bg: 'bg-warning-100' },
          { label: 'Needs Review', value: stats.needsReview,   cls: 'text-orange-600',   bg: 'bg-orange-100' },
          { label: 'Promoted',     value: stats.promoted,      cls: 'text-success-600',  bg: 'bg-success-100' },
          { label: 'Rejected',     value: stats.rejected,      cls: 'text-error-600',    bg: 'bg-error-100' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-navy-100 shadow-sm p-4 flex items-center gap-3">
            <div className={`p-2.5 rounded-lg ${s.bg}`}>
              <BarChart2 size={17} className={s.cls} />
            </div>
            <div>
              <p className="text-2xl font-bold text-navy-900">{s.value}</p>
              <p className="text-xs text-navy-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <input
            className="border border-navy-200 rounded-lg pl-3 pr-8 py-2 text-sm text-navy-800 placeholder:text-navy-300 focus:outline-none focus:ring-2 focus:ring-primary-300 w-52"
            placeholder="Search metric or source…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-600">
              <X size={13} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 bg-navy-100 rounded-lg p-1">
          {([
            { key: 'all',          label: `All (${stats.inQueue})` },
            { key: 'needs_review', label: `Needs Review (${stats.needsReview})` },
            { key: 'pending',      label: `Ready (${stats.readyToApprove})` },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                filter === f.key ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-500 hover:text-navy-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button onClick={load} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500 transition-colors" title="Refresh">
          <RefreshCw size={14} />
        </button>
        {selected.size > 0 && (
          <button
            onClick={handleBatchPromote}
            disabled={saving}
            className="ml-auto flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-success-600 hover:bg-success-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <ThumbsUp size={13} />Promote {selected.size} Selected
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-navy-400 text-sm">Loading queue…</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Queue is empty"
            description="All records have been reviewed, or no records match the current filter."
            action={
              <Link to="/benchmarks/ingestion-workflow" className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium mt-2">
                Go to Ingestion Workflow <ArrowRight size={13} />
              </Link>
            }
          />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={() => setSelected(selected.size === filtered.length ? new Set() : new Set(filtered.map(r => r.id)))}
                    className="rounded"
                  />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Value</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Quality</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {filtered.map(r => (
                <>
                  <tr
                    key={r.id}
                    className={`hover:bg-navy-50/50 transition-colors ${selected.has(r.id) ? 'bg-primary-50/30' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} className="rounded" />
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <div className="font-medium text-navy-900 truncate leading-tight">{r.metric_name}</div>
                      {r.transportation_mode && (
                        <div className="text-[11px] text-navy-400 mt-0.5">{r.transportation_mode}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-navy-800 whitespace-nowrap">
                      {r.extracted_value ?? (r.value_numeric !== null ? r.value_numeric.toLocaleString() : r.value_raw) ?? <span className="text-navy-300 italic">—</span>}
                      {r.unit && <span className="text-xs text-navy-400 ml-1">{r.unit}</span>}
                    </td>
                    <td className="px-4 py-3 text-navy-600 max-w-[140px] truncate">
                      <span>{r.source_name}</span>
                      {r.report_year && <span className="text-navy-400 ml-1">({r.report_year})</span>}
                    </td>
                    <td className="px-4 py-3">
                      <QualityDot score={r.data_quality_score} />
                    </td>
                    <td className="px-4 py-3">
                      <ReviewBadge status={r.review_status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setPromoteTarget(r)}
                          disabled={saving}
                          title="Approve & Promote"
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-success-50 text-success-700 hover:bg-success-100 transition-colors"
                        >
                          <ThumbsUp size={11} />Approve
                        </button>
                        <button
                          onClick={() => setActionTarget({ record: r, mode: 'reject' })}
                          disabled={saving}
                          title="Reject"
                          className="p-1.5 rounded hover:bg-error-100 text-error-600 transition-colors"
                        >
                          <ThumbsDown size={13} />
                        </button>
                        <button
                          onClick={() => setActionTarget({ record: r, mode: 'send_back' })}
                          disabled={saving}
                          title="Send back for re-extraction"
                          className="p-1.5 rounded hover:bg-warning-100 text-warning-600 transition-colors"
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                          className="p-1.5 rounded hover:bg-navy-100 text-navy-400 transition-colors"
                        >
                          {expanded === r.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expanded === r.id && (
                    <tr key={`${r.id}-exp`} className="bg-navy-50/60">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="grid grid-cols-3 gap-5 text-xs">
                          <div>
                            <p className="font-semibold text-navy-700 mb-2">Extracted Data</p>
                            {[
                              ['Period',          r.reporting_period ?? r.period_label],
                              ['Geography',       r.geography],
                              ['Industry',        r.industry_segment],
                              ['Percentile',      r.percentile_label],
                              ['Page #',          r.page_number],
                              ['Table #',         r.table_number],
                              ['Extraction',      r.extraction_method],
                            ].map(([k, v]) => v != null && (
                              <div key={String(k)} className="flex justify-between py-0.5 border-b border-navy-100">
                                <span className="text-navy-400">{k}</span>
                                <span className="font-medium text-navy-700">{String(v)}</span>
                              </div>
                            ))}
                            {r.metric_description && (
                              <div className="mt-2 text-navy-600 leading-snug">{r.metric_description}</div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-navy-700 mb-2">Quality Issues</p>
                            {(() => {
                              const missingEntry = r.quality_issues?.find(i => i.startsWith('required_fields_missing:'));
                              const missingFields = missingEntry ? missingEntry.split(':')[1].split(',') : [];
                              const others = (r.quality_issues ?? []).filter(i => !i.startsWith('required_fields_missing:'));
                              return (
                                <>
                                  {missingFields.length > 0 && (
                                    <div className="mb-2 p-2 bg-orange-50 border border-orange-200 rounded">
                                      <p className="font-semibold text-orange-700 mb-1">Missing Required</p>
                                      {missingFields.map(f => (
                                        <div key={f} className="flex items-center gap-1 text-orange-700">
                                          <AlertTriangle size={9} />{f.replace(/_/g, ' ')}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {others.length > 0
                                    ? others.map(i => (
                                        <div key={i} className="flex items-center gap-1.5 py-0.5 text-warning-700">
                                          <AlertTriangle size={10} />{i.replace(/_/g, ' ')}
                                        </div>
                                      ))
                                    : missingFields.length === 0 && <p className="text-success-600">No issues</p>
                                  }
                                </>
                              );
                            })()}
                          </div>
                          <div>
                            <p className="font-semibold text-navy-700 mb-2">Assignments</p>
                            {[
                              ['Category ID',   r.category_id],
                              ['Indicator ID',  r.indicator_id],
                              ['Peer Group ID', r.peer_group_id],
                              ['Send Back Reason', r.send_back_reason],
                            ].map(([k, v]) => v != null && (
                              <div key={String(k)} className="flex justify-between py-0.5 border-b border-navy-100">
                                <span className="text-navy-400">{k}</span>
                                <span className="font-medium text-navy-700 max-w-[140px] text-right truncate">{String(v)}</span>
                              </div>
                            ))}
                            <button
                              onClick={() => setPromoteTarget(r)}
                              className="mt-3 w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-lg font-medium transition-colors text-xs"
                            >
                              <Filter size={11} />Edit Assignments
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Promoted Tab ──────────────────────────────────────────────────────────────

function PromotedTab() {
  const { promoted, loading } = useApprovalQueue();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return promoted.filter(r => !q || r.metric_name.toLowerCase().includes(q) || r.source_name.toLowerCase().includes(q));
  }, [promoted, search]);

  return (
    <div className="space-y-5">
      <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-3">
        <CheckCircle size={18} className="text-success-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-success-800">{promoted.length} records promoted to benchmark metrics</p>
          <p className="text-xs text-success-600 mt-0.5">Each promoted record created a new entry in benchmark_metrics and benchmark_history.</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          className="border border-navy-200 rounded-lg px-3 py-2 text-sm w-52 focus:outline-none focus:ring-2 focus:ring-primary-300"
          placeholder="Search promoted…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-navy-400 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Database} title="No promoted records" description="Approved records will appear here once promoted." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Value</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Mode</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Promoted</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {filtered.map(r => (
                <tr key={r.id} className="hover:bg-navy-50/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-navy-900">{r.metric_name}</div>
                    {r.metric_category && <div className="text-[11px] text-navy-400">{r.metric_category}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-sm text-navy-800">
                    {r.extracted_value ?? r.value_raw ?? '—'}
                    {r.unit && <span className="text-xs text-navy-400 ml-1">{r.unit}</span>}
                  </td>
                  <td className="px-4 py-3 text-navy-600">
                    {r.source_name}
                    {r.report_year && <span className="text-navy-400 ml-1">({r.report_year})</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-500">{r.transportation_mode ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-navy-400">{timeAgo(r.promoted_at)}</td>
                  <td className="px-4 py-3 text-[11px] font-mono text-navy-400 truncate max-w-[120px]">
                    {r.promoted_metric_id ? (
                      <span title={r.promoted_metric_id}>{r.promoted_metric_id.slice(0, 8)}…</span>
                    ) : '—'}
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

// ── Archived Tab ──────────────────────────────────────────────────────────────

function ArchivedTab() {
  const { archived, loading, sendBackToExtraction, load } = useApprovalQueue();
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const rejected = archived.filter(r => r.staging_status === 'rejected');
  const sentBack = archived.filter(r => r.staging_status === 'sent_back');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return archived.filter(r => !q || r.metric_name.toLowerCase().includes(q) || r.source_name.toLowerCase().includes(q));
  }, [archived, search]);

  const handleRequeue = async (id: string) => {
    try {
      await sendBackToExtraction(id, 'Re-queued from archive');
      showToast('Record re-queued for extraction', 'success');
      load();
    } catch {
      showToast('Failed to re-queue', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {toast && <Toast {...toast} />}

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-error-100"><XCircle size={17} className="text-error-600" /></div>
          <div>
            <p className="text-2xl font-bold text-navy-900">{rejected.length}</p>
            <p className="text-xs text-navy-500">Rejected</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-warning-100"><RotateCcw size={17} className="text-warning-600" /></div>
          <div>
            <p className="text-2xl font-bold text-navy-900">{sentBack.length}</p>
            <p className="text-xs text-navy-500">Sent Back</p>
          </div>
        </div>
      </div>

      <input
        className="border border-navy-200 rounded-lg px-3 py-2 text-sm w-52 focus:outline-none focus:ring-2 focus:ring-primary-300"
        placeholder="Search archived…"
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-navy-400 text-sm">Loading…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Archive} title="No archived records" description="Rejected and sent-back records will appear here." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Value</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Outcome</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Reason</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {filtered.map(r => (
                <tr key={r.id} className="hover:bg-navy-50/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-navy-900">{r.metric_name}</div>
                    <div className="text-[11px] text-navy-400">{r.source_name} · {r.report_year ?? '—'}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-navy-600">
                    {r.extracted_value ?? r.value_raw ?? '—'}
                    {r.unit && <span className="text-navy-400 ml-1">{r.unit}</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-500">{r.source_name}</td>
                  <td className="px-4 py-3">
                    {r.staging_status === 'rejected' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-error-100 text-error-700">
                        <XCircle size={10} />Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-warning-100 text-warning-700">
                        <RotateCcw size={10} />Sent Back
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-500 max-w-[200px]">
                    <span className="line-clamp-2">{r.rejection_reason ?? r.send_back_reason ?? '—'}</span>
                  </td>
                  <td className="px-4 py-3">
                    {r.staging_status === 'sent_back' && (
                      <button
                        onClick={() => handleRequeue(r.id)}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
                      >
                        <RotateCcw size={10} />Re-queue
                      </button>
                    )}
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

// ── Page Shell ────────────────────────────────────────────────────────────────

export default function BenchmarkImportApprovalQueuePage() {
  const [tab, setTab] = useState('queue');
  const { stats } = useApprovalQueue();

  return (
    <PageWrapper>
      <SectionHeader
        title="Import Approval Queue"
        description="Review extracted benchmark metrics from ingested files. Assign categories, indicators, and peer groups before promoting to benchmark_metrics."
        action={
          <div className="flex items-center gap-2">
            <Link to="/benchmarks/ingestion-workflow" className="flex items-center gap-1.5 px-3 py-2 text-sm text-navy-600 hover:bg-navy-100 rounded-lg transition-colors">
              <Layers size={14} />Ingestion Workflow
            </Link>
            <Link to="/benchmarks/metrics" className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors">
              <BarChart2 size={14} />View Metrics
            </Link>
          </div>
        }
      />

      {stats.needsReview > 0 && (
        <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 rounded-xl">
          <AlertTriangle size={16} className="text-orange-600 shrink-0 mt-0.5" />
          <div className="text-xs text-orange-800">
            <span className="font-semibold">{stats.needsReview} record{stats.needsReview !== 1 ? 's' : ''} need attention — </span>
            required fields are missing or headers were unclear during extraction. Open the Promote drawer to fill in missing values.
          </div>
        </div>
      )}

      <TabNav
        tabs={[
          { key: 'queue',    label: 'Review Queue', count: stats.inQueue },
          { key: 'promoted', label: 'Promoted',     count: stats.promoted },
          { key: 'archived', label: 'Archived',     count: stats.rejected + stats.sentBack },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="mt-6">
        {tab === 'queue'    && <ReviewQueueTab />}
        {tab === 'promoted' && <PromotedTab />}
        {tab === 'archived' && <ArchivedTab />}
      </div>
    </PageWrapper>
  );
}
