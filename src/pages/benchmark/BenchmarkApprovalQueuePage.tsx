import { useState } from 'react';
import {
  CheckCircle, XCircle, RotateCcw, Edit3, ClipboardList,
  ArrowRight, RefreshCw, X, CheckSquare, Square,
  Database, Shield, BarChart2, AlertTriangle,
  Clock, ChevronDown, ChevronRight, Layers, Activity,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, DataTable, EmptyState,
  SearchInput, TabNav,
} from '../../components/benchmark/BenchmarkShared';
import {
  useBenchmarkApprovalQueue,
  type ApprovalRecord,
  type EditableFields,
} from '../../hooks/useBenchmarkApprovalQueue';
import PermissionGate from '../../components/auth/PermissionGate';

// ─── Tiny helpers ──────────────────────────────────────────────────────────────
function StagingBadge({ s }: { s: string }) {
  const map: Record<string, string> = {
    pending:   'bg-navy-100 text-navy-600',
    approved:  'bg-success-100 text-success-700',
    rejected:  'bg-error-100 text-error-700',
    imported:  'bg-primary-100 text-primary-700',
    sent_back: 'bg-warning-100 text-warning-700',
  };
  const label: Record<string, string> = {
    pending: 'Pending', approved: 'Approved', rejected: 'Rejected',
    imported: 'Promoted', sent_back: 'Sent Back',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${map[s] ?? 'bg-navy-100 text-navy-600'}`}>
      {label[s] ?? s}
    </span>
  );
}

function ReviewBadge({ s }: { s: string | null }) {
  if (!s) return <span className="text-xs text-navy-400">—</span>;
  const map: Record<string, string> = {
    needs_review: 'bg-warning-100 text-warning-700 border border-warning-200',
    approved:     'bg-success-100 text-success-700',
    rejected:     'bg-error-100 text-error-700',
    pending:      'bg-navy-100 text-navy-500',
  };
  const label: Record<string, string> = {
    needs_review: 'Needs Review', approved: 'Approved', rejected: 'Rejected', pending: 'Pending',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[s] ?? 'bg-navy-100 text-navy-500'}`}>
      {label[s] ?? s}
    </span>
  );
}

function ConfBadge({ v }: { v: number | null }) {
  if (v == null) return <span className="text-xs text-navy-400">—</span>;
  const pct = Math.round(v * 100);
  const cls = pct >= 80 ? 'text-success-700 bg-success-50' : pct >= 60 ? 'text-warning-700 bg-warning-50' : 'text-error-700 bg-error-50';
  return <span className={`text-xs font-bold px-2 py-0.5 rounded ${cls}`}>{pct}%</span>;
}

function CategoryDot({ color, name }: { color: string | null; name: string | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-navy-700">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color ?? '#94a3b8' }} />
      {name ?? '—'}
    </span>
  );
}

function PromotionFlow() {
  const steps = ['benchmark_metrics', 'benchmark_history', 'indicator_dictionary', 'normalized_indicator_values'];
  return (
    <div className="flex flex-wrap items-center gap-1 text-[10px]">
      {steps.map((s, i) => (
        <span key={s} className="flex items-center gap-1">
          <span className="bg-primary-50 border border-primary-200 text-primary-700 px-2 py-0.5 rounded font-medium">{s}</span>
          {i < steps.length - 1 && <ArrowRight size={9} className="text-navy-300" />}
        </span>
      ))}
    </div>
  );
}

// ─── Record Drawer ─────────────────────────────────────────────────────────────
function RecordDrawer({
  record, onClose, onApprove, onReject, onSendBack, onEdit,
  saving, categories, indicators, peerGroups,
}: {
  record: ApprovalRecord;
  onClose: () => void;
  onApprove: (overrides?: { categoryId?: string; indicatorId?: string; peerGroupId?: string }) => void;
  onReject: (reason: string) => void;
  onSendBack: (reason: string) => void;
  onEdit: (fields: EditableFields) => void;
  saving: boolean;
  categories: ReturnType<typeof useBenchmarkApprovalQueue>['categories'];
  indicators: ReturnType<typeof useBenchmarkApprovalQueue>['indicators'];
  peerGroups: ReturnType<typeof useBenchmarkApprovalQueue>['peerGroups'];
}) {
  const [tab, setTab]           = useState<'review' | 'edit' | 'assign'>('review');
  const [rejectReason, setRej]  = useState('');
  const [sendReason, setSend]   = useState('');
  const [showReject, setRejShow] = useState(false);
  const [showSend, setSendShow]  = useState(false);
  const [editForm, setEditForm]  = useState<EditableFields>({
    metric_name:          record.metric_name,
    definition_edited:    record.definition_edited ?? record.metric_definition ?? '',
    value_edited:         record.value_edited ?? record.benchmark_value ?? '',
    value_numeric_edited: record.value_numeric_edited ?? record.value_numeric ?? null,
    unit:                 record.unit ?? '',
    mode_assigned:        record.mode_assigned ?? record.transportation_mode ?? '',
    notes:                record.notes ?? '',
  });
  const [assignForm, setAssign] = useState({
    category_id:   record.category_id  ?? '',
    indicator_id:  record.indicator_id ?? '',
    peer_group_id: record.peer_group_id ?? '',
  });

  const isPromoted = record.staging_status === 'imported';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
        <div className="flex items-start justify-between p-5 border-b border-navy-100">
          <div className="flex-1 min-w-0 pr-4">
            <p className="font-bold text-navy-900 text-sm leading-snug">{record.metric_name}</p>
            <p className="text-xs text-navy-500 mt-0.5">{record.source_name} · {record.report_year ?? '—'}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400 shrink-0"><X size={16} /></button>
        </div>

        <div className="flex items-center gap-2 px-5 py-3 border-b border-navy-100 flex-wrap">
          <StagingBadge s={record.staging_status} />
          <ReviewBadge s={record.review_status} />
          <ConfBadge v={record.confidence_score} />
          {record.category_name && <CategoryDot color={record.category_color} name={record.category_name} />}
        </div>

        <div className="flex border-b border-navy-100">
          {(['review', 'edit', 'assign'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-3 text-xs font-semibold capitalize transition-colors border-b-2 ${
                tab === t ? 'border-primary-600 text-primary-700' : 'border-transparent text-navy-500 hover:text-navy-700'
              }`}
            >
              {t === 'review' ? 'Review' : t === 'edit' ? 'Edit Values' : 'Assign'}
            </button>
          ))}
        </div>

        <div className="flex-1 p-5 space-y-4 overflow-y-auto">
          {tab === 'review' && (
            <>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div><p className="text-navy-500 font-medium mb-1">Metric</p><p className="text-navy-800 font-semibold">{record.metric_name}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Source</p><p className="text-navy-700">{record.source_name}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Value</p><p className="text-navy-800 font-bold">{record.benchmark_value ?? record.value_numeric ?? '—'} <span className="font-normal text-navy-500">{record.unit}</span></p></div>
                <div><p className="text-navy-500 font-medium mb-1">Year</p><p className="text-navy-700">{record.report_year ?? '—'}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Transport Mode</p><p className="text-navy-700">{record.transportation_mode ?? '—'}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Industry</p><p className="text-navy-700">{record.industry_segment ?? '—'}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Geography</p><p className="text-navy-700">{record.geography ?? '—'}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Reporting Period</p><p className="text-navy-700">{record.reporting_period ?? '—'}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Extraction</p><p className="text-navy-700">{record.extraction_method ?? '—'}</p></div>
                <div><p className="text-navy-500 font-medium mb-1">Page / Table</p><p className="text-navy-700">p.{record.page_number ?? '—'} / {record.table_reference ?? '—'}</p></div>
              </div>
              {record.metric_definition && (
                <div>
                  <p className="text-navy-500 font-medium text-xs mb-1">Definition</p>
                  <p className="text-xs text-navy-700 bg-navy-50 rounded-lg p-3">{record.metric_definition}</p>
                </div>
              )}
              {record.quality_issues && record.quality_issues.length > 0 && (
                <div>
                  <p className="text-navy-500 font-medium text-xs mb-1">Quality Issues</p>
                  <ul className="space-y-1">
                    {record.quality_issues.map((qi, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-warning-700"><AlertTriangle size={11} className="mt-0.5 shrink-0" />{qi}</li>
                    ))}
                  </ul>
                </div>
              )}
              {isPromoted && (
                <div className="bg-success-50 border border-success-100 rounded-lg p-3 text-xs space-y-2">
                  <p className="font-semibold text-success-800 flex items-center gap-1"><CheckCircle size={12} />Promoted to:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {record.promoted_metric_id    && <div><p className="text-success-600">Metric ID</p><code className="text-[10px] break-all">{record.promoted_metric_id}</code></div>}
                    {record.promoted_history_id   && <div><p className="text-success-600">History ID</p><code className="text-[10px] break-all">{record.promoted_history_id}</code></div>}
                    {record.promoted_indicator_id && <div><p className="text-success-600">Indicator ID</p><code className="text-[10px] break-all">{record.promoted_indicator_id}</code></div>}
                    {record.promoted_norm_value_id && <div><p className="text-success-600">Norm. Value ID</p><code className="text-[10px] break-all">{record.promoted_norm_value_id}</code></div>}
                  </div>
                </div>
              )}
              {record.rejection_reason && (
                <div className="bg-error-50 border border-error-100 rounded-lg p-3 text-xs">
                  <p className="font-semibold text-error-700 mb-1">Rejection Reason</p>
                  <p className="text-error-600">{record.rejection_reason}</p>
                </div>
              )}
              {record.send_back_reason && (
                <div className="bg-warning-50 border border-warning-100 rounded-lg p-3 text-xs">
                  <p className="font-semibold text-warning-700 mb-1">Sent Back Reason</p>
                  <p className="text-warning-600">{record.send_back_reason}</p>
                </div>
              )}
            </>
          )}

          {tab === 'edit' && (
            <>
              <div>
                <label className="input-label">Metric Name</label>
                <input className="input-field" value={editForm.metric_name ?? ''} onChange={e => setEditForm(p => ({ ...p, metric_name: e.target.value }))} />
              </div>
              <div>
                <label className="input-label">Definition / Description</label>
                <textarea className="input-field" rows={3} value={editForm.definition_edited ?? ''} onChange={e => setEditForm(p => ({ ...p, definition_edited: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Benchmark Value (text)</label>
                  <input className="input-field" value={editForm.value_edited ?? ''} onChange={e => setEditForm(p => ({ ...p, value_edited: e.target.value }))} />
                </div>
                <div>
                  <label className="input-label">Numeric Value</label>
                  <input className="input-field" type="number" step="any"
                    value={editForm.value_numeric_edited ?? ''}
                    onChange={e => setEditForm(p => ({ ...p, value_numeric_edited: e.target.value ? parseFloat(e.target.value) : null }))} />
                </div>
                <div>
                  <label className="input-label">Unit</label>
                  <input className="input-field" value={editForm.unit ?? ''} onChange={e => setEditForm(p => ({ ...p, unit: e.target.value }))} />
                </div>
                <div>
                  <label className="input-label">Transportation Mode</label>
                  <select className="input-field" value={editForm.mode_assigned ?? ''} onChange={e => setEditForm(p => ({ ...p, mode_assigned: e.target.value }))}>
                    <option value="">— select —</option>
                    {['TL','LTL','Rail','Air','Ocean','Intermodal','Last Mile','All Modes'].map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="input-label">Admin Notes</label>
                <textarea className="input-field" rows={2} value={editForm.notes ?? ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
              <button onClick={() => onEdit(editForm)} disabled={saving} className="w-full btn-primary text-sm py-2.5">
                {saving ? 'Saving…' : 'Save Edits'}
              </button>
            </>
          )}

          {tab === 'assign' && (
            <>
              <div>
                <label className="input-label">Category</label>
                <select className="input-field" value={assignForm.category_id} onChange={e => setAssign(p => ({ ...p, category_id: e.target.value }))}>
                  <option value="">— unassigned —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.category_name ?? c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Indicator (indicator_dictionary)</label>
                <select className="input-field" value={assignForm.indicator_id} onChange={e => setAssign(p => ({ ...p, indicator_id: e.target.value }))}>
                  <option value="">— create new on approve —</option>
                  {indicators.map(i => <option key={i.id} value={i.id}>{i.indicator_name} ({i.indicator_code})</option>)}
                </select>
                <p className="text-xs text-navy-400 mt-1">Leave blank to auto-create a new indicator entry on approval.</p>
              </div>
              <div>
                <label className="input-label">Peer Group</label>
                <select className="input-field" value={assignForm.peer_group_id} onChange={e => setAssign(p => ({ ...p, peer_group_id: e.target.value }))}>
                  <option value="">— unassigned —</option>
                  {peerGroups.map(pg => <option key={pg.peer_group_id} value={pg.peer_group_id}>{pg.peer_group_name} ({pg.transportation_mode})</option>)}
                </select>
              </div>
              <button
                onClick={() => onEdit({
                  category_id:   assignForm.category_id  || null,
                  indicator_id:  assignForm.indicator_id || null,
                  peer_group_id: assignForm.peer_group_id || null,
                } as EditableFields)}
                disabled={saving}
                className="w-full btn-secondary text-sm py-2.5"
              >
                {saving ? 'Saving…' : 'Save Assignments'}
              </button>
            </>
          )}
        </div>

        {!isPromoted && (
          <div className="border-t border-navy-100 p-5 space-y-3">
            {!showReject && !showSend && (
              <PermissionGate permission="benchmark:approve" showLocked>
                <div className="flex gap-2">
                  <button
                    onClick={() => onApprove({
                      categoryId:  assignForm.category_id  || undefined,
                      indicatorId: assignForm.indicator_id || undefined,
                      peerGroupId: assignForm.peer_group_id || undefined,
                    })}
                    disabled={saving}
                    className="flex-1 btn-primary text-sm py-2.5 flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={14} />{saving ? 'Promoting…' : 'Approve & Promote'}
                  </button>
                  <button onClick={() => setSendShow(true)} title="Send Back" className="px-3 py-2 border border-warning-300 text-warning-700 hover:bg-warning-50 rounded-lg transition-colors"><RotateCcw size={14} /></button>
                  <button onClick={() => setRejShow(true)} title="Reject" className="px-3 py-2 border border-error-300 text-error-700 hover:bg-error-50 rounded-lg transition-colors"><XCircle size={14} /></button>
                </div>
              </PermissionGate>
            )}
            {showReject && (
              <div className="space-y-2">
                <textarea className="input-field" rows={2} placeholder="Rejection reason…" value={rejectReason} onChange={e => setRej(e.target.value)} />
                <div className="flex gap-2">
                  <button onClick={() => setRejShow(false)} className="flex-1 btn-ghost text-sm py-2">Cancel</button>
                  <button onClick={() => { onReject(rejectReason); setRejShow(false); }} disabled={saving || !rejectReason.trim()} className="flex-1 bg-error-600 text-white rounded-lg text-sm py-2 font-medium hover:bg-error-700 disabled:opacity-50 transition-colors">Reject</button>
                </div>
              </div>
            )}
            {showSend && (
              <div className="space-y-2">
                <textarea className="input-field" rows={2} placeholder="Reason for sending back…" value={sendReason} onChange={e => setSend(e.target.value)} />
                <div className="flex gap-2">
                  <button onClick={() => setSendShow(false)} className="flex-1 btn-ghost text-sm py-2">Cancel</button>
                  <button onClick={() => { onSendBack(sendReason); setSendShow(false); }} disabled={saving} className="flex-1 bg-warning-500 text-white rounded-lg text-sm py-2 font-medium hover:bg-warning-600 disabled:opacity-50 transition-colors">Send Back</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Queue Tab ─────────────────────────────────────────────────────────────────
function QueueTab({
  records, saving, categories, indicators, peerGroups,
  onApprove, onReject, onSendBack, onEdit, onBatchApprove, onBatchReject,
}: {
  records: ApprovalRecord[];
  saving: boolean;
  categories: ReturnType<typeof useBenchmarkApprovalQueue>['categories'];
  indicators: ReturnType<typeof useBenchmarkApprovalQueue>['indicators'];
  peerGroups: ReturnType<typeof useBenchmarkApprovalQueue>['peerGroups'];
  onApprove: (id: string, overrides?: Record<string, string>) => void;
  onReject: (id: string, reason: string) => void;
  onSendBack: (id: string, reason: string) => void;
  onEdit: (id: string, fields: EditableFields) => void;
  onBatchApprove: (ids: string[]) => void;
  onBatchReject: (ids: string[]) => void;
}) {
  const [search, setSearch]   = useState('');
  const [modeF, setModeF]     = useState('');
  const [statusF, setStatusF] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drawer, setDrawer]   = useState<ApprovalRecord | null>(null);

  const filtered = records.filter(r =>
    (!search || r.metric_name.toLowerCase().includes(search.toLowerCase()) || r.source_name.toLowerCase().includes(search.toLowerCase())) &&
    (!modeF   || r.transportation_mode === modeF) &&
    (!statusF || r.review_status === statusF || r.staging_status === statusF)
  );

  const allSelected = filtered.length > 0 && filtered.every(r => selected.has(r.staging_id));
  const toggleAll   = () => setSelected(allSelected ? new Set() : new Set(filtered.map(r => r.staging_id)));
  const toggle      = (id: string) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search metric or source…" />
        <select className="input-field max-w-xs py-2 text-sm" value={modeF} onChange={e => setModeF(e.target.value)}>
          <option value="">All modes</option>
          {['TL','LTL','Rail','Air','Ocean','Intermodal','Last Mile','All Modes'].map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="input-field max-w-xs py-2 text-sm" value={statusF} onChange={e => setStatusF(e.target.value)}>
          <option value="">All statuses</option>
          <option value="needs_review">Needs Review</option>
          <option value="pending">Pending</option>
          <option value="sent_back">Sent Back</option>
        </select>
        {selected.size > 0 && (
          <div className="ml-auto flex gap-2 items-center">
            <span className="text-xs text-navy-500">{selected.size} selected</span>
            <PermissionGate permission="benchmark:approve">
              <button onClick={() => onBatchApprove([...selected])} disabled={saving} className="btn-primary text-xs py-2 px-3 flex items-center gap-1.5"><CheckCircle size={12} />Approve All</button>
              <button onClick={() => onBatchReject([...selected])} disabled={saving} className="text-xs px-3 py-2 border border-error-300 text-error-700 hover:bg-error-50 rounded-lg transition-colors flex items-center gap-1.5"><XCircle size={12} />Reject All</button>
            </PermissionGate>
          </div>
        )}
      </div>

      <DataTable
        headers={['', 'Metric', 'Source', 'Year', 'Value', 'Mode', 'Category', 'Review', 'Conf.', 'Actions']}
        loading={false}
        rows={6}
      >
        {filtered.length === 0 ? (
          <tr><td colSpan={10}><EmptyState icon={ClipboardList} title="Queue is empty" description="No records awaiting review." /></td></tr>
        ) : filtered.map(r => (
          <tr key={r.staging_id} className={`hover:bg-navy-50/50 transition-colors ${r.review_status === 'needs_review' ? 'bg-warning-50/20' : ''}`}>
            <td className="px-4 py-3 w-10">
              <button onClick={() => toggle(r.staging_id)} className="text-navy-400 hover:text-primary-600 transition-colors">
                {selected.has(r.staging_id) ? <CheckSquare size={15} className="text-primary-600" /> : <Square size={15} />}
              </button>
            </td>
            <td className="px-6 py-3 text-xs font-medium text-navy-900 max-w-xs">
              <button onClick={() => setDrawer(r)} className="text-left hover:text-primary-700 transition-colors truncate block w-full">{r.metric_name}</button>
            </td>
            <td className="px-6 py-3 text-xs text-navy-600 max-w-[120px]"><span className="truncate block">{r.source_name}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.report_year ?? '—'}</td>
            <td className="px-6 py-3 text-xs font-semibold text-navy-800 whitespace-nowrap">{r.benchmark_value ?? r.value_numeric ?? '—'} <span className="font-normal text-navy-400 text-[10px]">{r.unit}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.transportation_mode ?? '—'}</td>
            <td className="px-6 py-3">{r.category_name ? <CategoryDot color={r.category_color} name={r.category_name} /> : <span className="text-xs text-navy-400">—</span>}</td>
            <td className="px-6 py-3"><ReviewBadge s={r.review_status} /></td>
            <td className="px-6 py-3"><ConfBadge v={r.confidence_score} /></td>
            <td className="px-6 py-3">
              <div className="flex items-center gap-1">
                <button onClick={() => setDrawer(r)} className="p-1.5 text-navy-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors" title="Review"><Edit3 size={13} /></button>
                <PermissionGate permission="benchmark:approve">
                  <button onClick={() => onApprove(r.staging_id)} disabled={saving} className="p-1.5 text-navy-400 hover:text-success-700 hover:bg-success-50 rounded transition-colors" title="Approve"><CheckCircle size={13} /></button>
                  <button onClick={() => onReject(r.staging_id, 'Rejected by admin')} disabled={saving} className="p-1.5 text-navy-400 hover:text-error-700 hover:bg-error-50 rounded transition-colors" title="Reject"><XCircle size={13} /></button>
                  <button onClick={() => onSendBack(r.staging_id, 'Sent back for review')} disabled={saving} className="p-1.5 text-navy-400 hover:text-warning-700 hover:bg-warning-50 rounded transition-colors" title="Send Back"><RotateCcw size={13} /></button>
                </PermissionGate>
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      {drawer && (
        <RecordDrawer
          record={drawer}
          onClose={() => setDrawer(null)}
          onApprove={(overrides) => { onApprove(drawer.staging_id, overrides); setDrawer(null); }}
          onReject={(reason) => { onReject(drawer.staging_id, reason); setDrawer(null); }}
          onSendBack={(reason) => { onSendBack(drawer.staging_id, reason); setDrawer(null); }}
          onEdit={(fields) => onEdit(drawer.staging_id, fields)}
          saving={saving}
          categories={categories}
          indicators={indicators}
          peerGroups={peerGroups}
        />
      )}
    </div>
  );
}

// ─── Promoted Tab ──────────────────────────────────────────────────────────────
function PromotedTab({ records }: { records: ApprovalRecord[] }) {
  const [search, setSearch] = useState('');
  const filtered = records.filter(r =>
    !search || r.metric_name.toLowerCase().includes(search.toLowerCase()) || r.source_name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="space-y-4">
      <SearchInput value={search} onChange={setSearch} placeholder="Search promoted records…" />
      <DataTable headers={['Metric', 'Source', 'Year', 'Value', 'Mode', 'Category', 'Indicator', 'Promoted At', 'Destinations']} loading={false} rows={6}>
        {filtered.length === 0 ? (
          <tr><td colSpan={9}><EmptyState icon={Database} title="No promoted records" description="Approved records appear here after promotion." /></td></tr>
        ) : filtered.map(r => (
          <tr key={r.staging_id} className="hover:bg-navy-50/50 transition-colors">
            <td className="px-6 py-3 text-xs font-medium text-navy-900 max-w-xs"><span className="truncate block">{r.metric_name}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.source_name}</td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.report_year ?? '—'}</td>
            <td className="px-6 py-3 text-xs font-semibold text-navy-800">{r.benchmark_value ?? r.value_numeric ?? '—'} <span className="font-normal text-navy-400">{r.unit}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.transportation_mode ?? '—'}</td>
            <td className="px-6 py-3"><CategoryDot color={r.category_color} name={r.category_name} /></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.indicator_name ?? <span className="text-navy-400">—</span>}</td>
            <td className="px-6 py-3 text-xs text-navy-500">{r.promoted_at ? new Date(r.promoted_at).toLocaleDateString() : '—'}</td>
            <td className="px-6 py-3">
              <div className="flex gap-1 flex-wrap">
                {r.promoted_metric_id    && <span className="text-[10px] bg-primary-50 text-primary-600 px-1.5 py-0.5 rounded border border-primary-100">metrics</span>}
                {r.promoted_history_id   && <span className="text-[10px] bg-success-50 text-success-600 px-1.5 py-0.5 rounded border border-success-100">history</span>}
                {r.promoted_indicator_id && <span className="text-[10px] bg-secondary-50 text-secondary-600 px-1.5 py-0.5 rounded border border-secondary-100">indicator</span>}
                {r.promoted_norm_value_id && <span className="text-[10px] bg-warning-50 text-warning-600 px-1.5 py-0.5 rounded border border-warning-100">normalized</span>}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

// ─── Rejected Tab ──────────────────────────────────────────────────────────────
function RejectedTab({ records }: { records: ApprovalRecord[] }) {
  const [search, setSearch] = useState('');
  const filtered = records.filter(r =>
    !search || r.metric_name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="space-y-4">
      <SearchInput value={search} onChange={setSearch} placeholder="Search rejected records…" />
      <DataTable headers={['Metric', 'Source', 'Year', 'Value', 'Status', 'Reason', 'Reviewed By', 'Date']} loading={false} rows={6}>
        {filtered.length === 0 ? (
          <tr><td colSpan={8}><EmptyState icon={XCircle} title="No rejected records" description="Rejected records appear here." /></td></tr>
        ) : filtered.map(r => (
          <tr key={r.staging_id} className="hover:bg-navy-50/50 transition-colors">
            <td className="px-6 py-3 text-xs font-medium text-navy-900 max-w-xs"><span className="truncate block">{r.metric_name}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.source_name}</td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.report_year ?? '—'}</td>
            <td className="px-6 py-3 text-xs font-semibold text-navy-800">{r.benchmark_value ?? '—'}</td>
            <td className="px-6 py-3"><StagingBadge s={r.staging_status} /></td>
            <td className="px-6 py-3 text-xs text-navy-600 max-w-xs"><span className="truncate block" title={r.rejection_reason ?? r.send_back_reason ?? ''}>{r.rejection_reason ?? r.send_back_reason ?? '—'}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{r.reviewed_by ?? '—'}</td>
            <td className="px-6 py-3 text-xs text-navy-500">{r.reviewed_at ? new Date(r.reviewed_at).toLocaleDateString() : '—'}</td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

// ─── Audit Log Tab ─────────────────────────────────────────────────────────────
function AuditTab({ log }: { log: ReturnType<typeof useBenchmarkApprovalQueue>['auditLog'] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const iconMap: Record<string, React.ReactNode> = {
    approved:  <CheckCircle size={13} className="text-success-600" />,
    rejected:  <XCircle size={13} className="text-error-600" />,
    sent_back: <RotateCcw size={13} className="text-warning-600" />,
    edited:    <Edit3 size={13} className="text-primary-600" />,
    assigned:  <Layers size={13} className="text-secondary-600" />,
  };
  if (log.length === 0) return <EmptyState icon={Activity} title="No audit entries" description="All admin actions are recorded here." />;
  return (
    <div className="space-y-2">
      {log.map(e => (
        <div key={e.id} className="border border-navy-200 rounded-xl overflow-hidden">
          <button
            className="w-full flex items-center gap-3 px-5 py-3 hover:bg-navy-50/60 transition-colors text-left"
            onClick={() => setExpanded(prev => prev === e.id ? null : e.id)}
          >
            {iconMap[e.action] ?? <Activity size={13} />}
            <span className={`text-xs font-semibold capitalize px-2 py-0.5 rounded-full ${
              e.action === 'approved'  ? 'bg-success-100 text-success-700' :
              e.action === 'rejected'  ? 'bg-error-100 text-error-700' :
              e.action === 'sent_back' ? 'bg-warning-100 text-warning-700' :
              'bg-navy-100 text-navy-600'
            }`}>{e.action}</span>
            <span className="text-xs text-navy-500 flex-1">by <strong>{e.performed_by}</strong></span>
            <span className="text-xs text-navy-400 shrink-0">{new Date(e.performed_at).toLocaleString()}</span>
            {expanded === e.id ? <ChevronDown size={14} className="text-navy-400" /> : <ChevronRight size={14} className="text-navy-400" />}
          </button>
          {expanded === e.id && (
            <div className="px-5 pb-4 bg-navy-50/30 border-t border-navy-100 space-y-2 text-xs">
              {e.reason && <p className="text-navy-600"><strong>Reason:</strong> {e.reason}</p>}
              {e.previous_status && <p className="text-navy-500">{e.previous_status} → {e.new_status}</p>}
              {e.promoted_to && (
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {Object.entries(e.promoted_to).map(([k, v]) => v && (
                    <div key={k}><p className="text-navy-400">{k}</p><code className="text-[10px] break-all text-primary-700">{String(v)}</code></div>
                  ))}
                </div>
              )}
              {e.changed_fields && <pre className="text-[10px] bg-navy-100 rounded p-2 overflow-x-auto">{JSON.stringify(e.changed_fields, null, 2)}</pre>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
const TABS = [
  { key: 'queue',    label: 'Review Queue', icon: ClipboardList },
  { key: 'promoted', label: 'Promoted',     icon: Database },
  { key: 'rejected', label: 'Rejected',     icon: XCircle },
  { key: 'audit',    label: 'Audit Log',    icon: Shield },
];

export default function BenchmarkApprovalQueuePage() {
  const {
    queue, promoted, rejected, auditLog,
    stats, categories, indicators, peerGroups,
    loading, saving,
    editRecord, approveRecord, rejectRecord, sendBack,
    batchApprove, batchReject, refresh,
  } = useBenchmarkApprovalQueue();

  const [tab, setTab]         = useState('queue');
  const [batchResult, setBatch] = useState<{ promoted: number; failed: number } | null>(null);

  const handleApprove = async (id: string, overrides?: Record<string, string>) => {
    try {
      await approveRecord(id, overrides ? {
        categoryId:  overrides.categoryId,
        indicatorId: overrides.indicatorId,
        peerGroupId: overrides.peerGroupId,
      } : undefined);
    } catch (e) { console.error(e); }
  };

  const handleBatchApprove = async (ids: string[]) => {
    const result = await batchApprove(ids);
    setBatch(result);
    setTimeout(() => setBatch(null), 4000);
  };

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Approval Queue"
        description="Review extracted benchmark records, edit values and definitions, assign categories, peer groups, and transportation modes — then promote to benchmark_metrics, benchmark_history, indicator_dictionary, and normalized_indicator_values."
        action={
          <button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <StatCard title="Total"        value={stats?.total ?? 0}        icon={BarChart2} />
        <StatCard title="Pending"      value={stats?.pending ?? 0}      icon={Clock}         iconBg="bg-navy-100"    iconColor="text-navy-600" />
        <StatCard title="Needs Review" value={stats?.needs_review ?? 0} icon={AlertTriangle}  iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Approved"     value={stats?.approved ?? 0}     icon={CheckCircle}    iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Promoted"     value={stats?.imported ?? 0}     icon={Database}       iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="Rejected"     value={stats?.rejected ?? 0}     icon={XCircle}        iconBg="bg-error-100"   iconColor="text-error-600" />
        <StatCard title="Sent Back"    value={stats?.sent_back ?? 0}    icon={RotateCcw}      iconBg="bg-warning-100" iconColor="text-warning-500" />
        <StatCard title="Avg Conf."    value={stats?.avg_confidence != null ? `${stats.avg_confidence}%` : '—'} icon={BarChart2} iconBg="bg-secondary-100" iconColor="text-secondary-600" />
      </div>

      <div className="bg-white border border-navy-200 rounded-xl p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold text-navy-700 shrink-0">Approved records flow to:</span>
          <PromotionFlow />
        </div>
      </div>

      {batchResult && (
        <div className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium ${batchResult.failed === 0 ? 'bg-success-50 text-success-700 border border-success-200' : 'bg-warning-50 text-warning-700 border border-warning-200'}`}>
          <CheckCircle size={15} />
          Batch complete: {batchResult.promoted} promoted{batchResult.failed > 0 ? `, ${batchResult.failed} failed` : ''}.
        </div>
      )}

      <TabNav tabs={TABS} active={tab} onChange={setTab} />

      {tab === 'queue' && (
        <QueueTab
          records={queue}
          saving={saving}
          categories={categories}
          indicators={indicators}
          peerGroups={peerGroups}
          onApprove={handleApprove}
          onReject={rejectRecord}
          onSendBack={sendBack}
          onEdit={editRecord}
          onBatchApprove={handleBatchApprove}
          onBatchReject={batchReject}
        />
      )}
      {tab === 'promoted' && <PromotedTab records={promoted} />}
      {tab === 'rejected' && <RejectedTab records={rejected} />}
      {tab === 'audit'    && <AuditTab log={auditLog} />}
    </PageWrapper>
  );
}
