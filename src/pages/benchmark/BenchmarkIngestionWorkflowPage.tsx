import { useState, useMemo } from 'react';
import {
  GitBranch, CheckCircle, XCircle, Clock, AlertTriangle,
  RefreshCw, Play, Eye, ChevronDown, ChevronRight,
  ArrowRight, BarChart2, Shield, Database, FileText,
  ThumbsUp, ThumbsDown, Zap, Upload, Archive,
  TrendingUp, Plus, X, Activity, List, ChevronUp,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, EmptyState, TabNav,
} from '../../components/benchmark/BenchmarkShared';
import {
  useIngestionWorkflows, useWorkflowSteps, useWorkflowEvents,
  useWorkflowStats, useWorkflowDetail,
  WORKFLOW_STEPS, WORKFLOW_STATUS_META,
  type IngestionWorkflow,
} from '../../hooks/useIngestionWorkflow';
import {
  useStagingRecords, useRejectedImports,
  type StagingRecord,
} from '../../hooks/useBenchmarkImportPipeline';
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

function StatusBadge({ status }: { status: string }) {
  const meta = WORKFLOW_STATUS_META[status] ?? { label: status, color: 'text-navy-600', bg: 'bg-navy-100' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${meta.bg} ${meta.color}`}>
      {meta.label}
    </span>
  );
}

function StepIcon({ status }: { status: string }) {
  if (status === 'completed') return <CheckCircle size={16} className="text-success-600" />;
  if (status === 'running')   return <RefreshCw   size={16} className="text-blue-600 animate-spin" />;
  if (status === 'failed')    return <XCircle     size={16} className="text-error-600" />;
  if (status === 'skipped')   return <ArrowRight  size={16} className="text-navy-400" />;
  return <Clock size={16} className="text-navy-300" />;
}

function ProgressBar({ pct }: { pct: number }) {
  const color = pct === 100 ? 'bg-success-500' : pct > 50 ? 'bg-primary-500' : pct > 0 ? 'bg-amber-400' : 'bg-navy-200';
  return (
    <div className="h-1.5 bg-navy-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Create Workflow Modal ─────────────────────────────────────────────────────

function CreateWorkflowModal({ onClose, onCreate }: {
  onClose: () => void;
  onCreate: (payload: { workflow_name: string; source_type: string; transportation_mode: string; report_year: number | undefined; source_description: string }) => Promise<void>;
}) {
  const [form, setForm] = useState({
    workflow_name: '',
    source_type: 'manual',
    transportation_mode: '',
    report_year: new Date().getFullYear(),
    source_description: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!form.workflow_name.trim()) return;
    setSaving(true);
    await onCreate({
      ...form,
      transportation_mode: form.transportation_mode || '',
      report_year: form.report_year || undefined,
    });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-navy-900 text-lg">New Ingestion Workflow</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="input-label">Workflow Name *</label>
            <input
              className="input-field"
              placeholder="e.g. NTD FY2024 Bus Safety Report"
              value={form.workflow_name}
              onChange={e => setForm(f => ({ ...f, workflow_name: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Source Type</label>
              <select className="input-field" value={form.source_type} onChange={e => setForm(f => ({ ...f, source_type: e.target.value }))}>
                <option value="manual">Manual Entry</option>
                <option value="file_upload">File Upload</option>
                <option value="api_feed">API Feed</option>
                <option value="csv_import">CSV Import</option>
                <option value="pdf_extraction">PDF Extraction</option>
              </select>
            </div>
            <div>
              <label className="input-label">Report Year</label>
              <input
                type="number"
                className="input-field"
                value={form.report_year}
                onChange={e => setForm(f => ({ ...f, report_year: parseInt(e.target.value) }))}
              />
            </div>
          </div>
          <div>
            <label className="input-label">Transportation Mode</label>
            <select className="input-field" value={form.transportation_mode} onChange={e => setForm(f => ({ ...f, transportation_mode: e.target.value }))}>
              <option value="">All Modes</option>
              <option value="bus">Bus</option>
              <option value="rail">Rail</option>
              <option value="ferry">Ferry</option>
              <option value="demand_response">Demand Response</option>
              <option value="light_rail">Light Rail</option>
              <option value="commuter_rail">Commuter Rail</option>
              <option value="subway">Subway / Heavy Rail</option>
            </select>
          </div>
          <div>
            <label className="input-label">Description</label>
            <textarea
              className="input-field min-h-[72px] resize-none"
              placeholder="Brief description of the data source…"
              value={form.source_description}
              onChange={e => setForm(f => ({ ...f, source_description: e.target.value }))}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={saving || !form.workflow_name.trim()}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <RefreshCw size={13} className="animate-spin" /> : <Plus size={13} />}
            Create Workflow
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Reject Workflow Modal ─────────────────────────────────────────────────────

function RejectWorkflowModal({ workflow, onConfirm, onClose }: {
  workflow: IngestionWorkflow;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 className="font-bold text-navy-900 mb-1">Reject Workflow</h3>
        <p className="text-sm text-navy-500 mb-4">{workflow.workflow_name}</p>
        <label className="input-label">Rejection Reason *</label>
        <textarea
          className="input-field min-h-[80px] resize-none"
          placeholder="Explain why this workflow is being rejected…"
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={() => reason.trim() && onConfirm(reason.trim())}
            disabled={!reason.trim()}
            className="btn-primary bg-error-600 hover:bg-error-700 disabled:opacity-50"
          >
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Workflow Row with expandable steps ────────────────────────────────────────

function WorkflowRow({ workflow, onAdvance, onStart, onApprove, onReject }: {
  workflow: IngestionWorkflow;
  onAdvance: (id: string, step: number) => void;
  onFail: (id: string, step: number, errorMessage: string) => void;
  onStart: (id: string, step: number) => void;
  onApprove: (id: string) => void;
  onReject: (w: IngestionWorkflow) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { steps, loading: stepsLoading } = useWorkflowSteps(expanded ? workflow.workflow_id : null);

  const pct = Math.round(((workflow.current_step - 1) / workflow.total_steps) * 100);
  const currentStepDef = WORKFLOW_STEPS.find(s => s.number === workflow.current_step);
  const canAdvance = workflow.status !== 'rejected' && workflow.status !== 'archived';

  return (
    <>
      <tr className="hover:bg-navy-50/40 transition-colors border-b border-navy-50">
        <td className="px-4 py-3">
          <div>
            <p className="font-semibold text-navy-900 text-sm leading-tight">{workflow.workflow_name}</p>
            <p className="text-xs text-navy-400 mt-0.5">
              {workflow.source_type} {workflow.report_year ? `· ${workflow.report_year}` : ''} {workflow.transportation_mode ? `· ${workflow.transportation_mode}` : ''}
            </p>
          </div>
        </td>
        <td className="px-4 py-3">
          <StatusBadge status={workflow.status} />
        </td>
        <td className="px-4 py-3">
          <div className="space-y-1 min-w-[120px]">
            <div className="flex justify-between text-xs text-navy-500">
              <span>Step {workflow.current_step}/{workflow.total_steps}</span>
              <span>{pct}%</span>
            </div>
            <ProgressBar pct={pct} />
            {currentStepDef && (
              <p className="text-[11px] text-navy-400">{currentStepDef.label}</p>
            )}
          </div>
        </td>
        <td className="px-4 py-3 text-xs text-navy-500">{timeAgo(workflow.created_at)}</td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1">
            {canAdvance && workflow.current_step <= 10 && (
              <button
                onClick={() => onStart(workflow.workflow_id, workflow.current_step)}
                title="Start current step"
                className="p-1.5 rounded hover:bg-blue-100 text-blue-600"
              >
                <Play size={12} />
              </button>
            )}
            {canAdvance && workflow.current_step <= 10 && (
              <button
                onClick={() => onAdvance(workflow.workflow_id, workflow.current_step)}
                title="Mark step complete and advance"
                className="p-1.5 rounded hover:bg-success-100 text-success-600"
              >
                <CheckCircle size={12} />
              </button>
            )}
            {workflow.status === 'reviewing' && (
              <>
                <button onClick={() => onApprove(workflow.workflow_id)} title="Approve" className="p-1.5 rounded hover:bg-success-100 text-success-600">
                  <ThumbsUp size={12} />
                </button>
                <button onClick={() => onReject(workflow)} title="Reject" className="p-1.5 rounded hover:bg-error-100 text-error-600">
                  <ThumbsDown size={12} />
                </button>
              </>
            )}
            <button
              onClick={() => setExpanded(e => !e)}
              className="p-1.5 rounded hover:bg-navy-100 text-navy-400"
            >
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-navy-50/60 border-b border-navy-100">
          <td colSpan={5} className="px-6 py-4">
            {stepsLoading ? (
              <p className="text-xs text-navy-400 py-2">Loading steps…</p>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {WORKFLOW_STEPS.map(def => {
                  const step = steps.find(s => s.step_number === def.number);
                  const status = step?.status ?? 'pending';
                  const isCurrent = def.number === workflow.current_step;
                  return (
                    <div
                      key={def.number}
                      className={`rounded-lg p-3 border text-xs ${
                        status === 'completed' ? 'bg-success-50 border-success-200' :
                        status === 'running'   ? 'bg-blue-50 border-blue-200' :
                        status === 'failed'    ? 'bg-error-50 border-error-200' :
                        isCurrent             ? 'bg-amber-50 border-amber-200' :
                        'bg-white border-navy-100'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-navy-400">{def.number}</span>
                        <StepIcon status={status} />
                      </div>
                      <p className={`font-semibold leading-tight mb-0.5 ${
                        status === 'completed' ? 'text-success-800' :
                        status === 'failed'    ? 'text-error-800' :
                        isCurrent             ? 'text-amber-800' :
                        'text-navy-700'
                      }`}>{def.label}</p>
                      {step?.duration_ms != null && (
                        <p className="text-navy-400">{step.duration_ms}ms</p>
                      )}
                      {step?.records_out ? (
                        <p className="text-navy-400">{step.records_out} records</p>
                      ) : null}
                      {step?.error_message && (
                        <p className="text-error-600 mt-1 truncate" title={step.error_message}>{step.error_message}</p>
                      )}
                      {!step?.error_message && (
                        <p className="text-navy-400 mt-0.5 leading-tight">{def.description.split(' ').slice(0, 5).join(' ')}…</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// ── Tab 1: Engine Overview ────────────────────────────────────────────────────

function EngineOverviewTab() {
  const { stats, loading: statsLoading, refresh } = useWorkflowStats();
  const { detail } = useWorkflowDetail(5);

  if (statsLoading) {
    return <div className="p-12 text-center text-navy-400 text-sm">Loading engine stats…</div>;
  }

  const statCards = [
    { label: 'Total Workflows', value: stats?.total_workflows ?? 0, color: 'text-navy-900', bg: 'bg-navy-50' },
    { label: 'Uploaded',        value: stats?.uploaded ?? 0,        color: 'text-blue-700',    bg: 'bg-blue-50' },
    { label: 'Processing',      value: stats?.processing ?? 0,      color: 'text-amber-700',   bg: 'bg-amber-50' },
    { label: 'Reviewing',       value: stats?.reviewing ?? 0,       color: 'text-purple-700',  bg: 'bg-purple-50' },
    { label: 'Approved',        value: stats?.approved ?? 0,        color: 'text-success-700', bg: 'bg-success-50' },
    { label: 'Rejected',        value: stats?.rejected ?? 0,        color: 'text-error-700',   bg: 'bg-error-50' },
    { label: 'Archived',        value: stats?.archived ?? 0,        color: 'text-navy-600',    bg: 'bg-navy-50' },
    { label: 'Total Records',   value: (stats?.total_records ?? 0).toLocaleString(), color: 'text-primary-700', bg: 'bg-primary-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4">
        {statCards.map(s => (
          <div key={s.label} className={`card p-4 flex items-center gap-3 ${s.bg}`}>
            <div>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-navy-500 mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 10-step pipeline diagram */}
      <div className="bg-white rounded-xl border border-navy-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-navy-900">10-Step Ingestion Pipeline</h3>
          <button onClick={refresh} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-500">
            <RefreshCw size={13} />
          </button>
        </div>

        <div className="flex items-center gap-0 overflow-x-auto pb-2">
          {WORKFLOW_STEPS.map((step, idx) => {
            const icons = [Upload, Database, FileText, Zap, Shield, Eye, TrendingUp, Archive, BarChart2, CheckCircle];
            const Icon = icons[idx] ?? Activity;
            const isLast = idx === WORKFLOW_STEPS.length - 1;

            return (
              <div key={step.number} className="flex items-center shrink-0">
                <div className="flex flex-col items-center w-[88px] text-center">
                  <div className="w-10 h-10 rounded-full bg-primary-50 border-2 border-primary-200 flex items-center justify-center mb-2">
                    <Icon size={16} className="text-primary-600" />
                  </div>
                  <span className="text-[10px] font-bold text-navy-400 mb-0.5">Step {step.number}</span>
                  <span className="text-[11px] font-semibold text-navy-700 leading-tight">{step.label}</span>
                </div>
                {!isLast && (
                  <div className="w-6 h-px bg-navy-200 shrink-0 mx-1" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent workflows */}
      {detail.length > 0 && (
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-navy-50">
            <h3 className="font-bold text-navy-900">Recent Workflows</h3>
          </div>
          <div className="divide-y divide-navy-50">
            {detail.map(w => (
              <div key={w.workflow_id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-navy-900 text-sm">{w.workflow_name}</p>
                  <p className="text-xs text-navy-400">{timeAgo(w.created_at)} · {w.transportation_mode ?? 'All modes'}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-24">
                    <ProgressBar pct={w.pct_complete ?? 0} />
                    <p className="text-[11px] text-navy-400 mt-0.5 text-right">{w.pct_complete ?? 0}%</p>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 2: Workflows Table ────────────────────────────────────────────────────

function WorkflowsTab() {
  const { workflows, loading, saving, create, setStatus, advanceStep, failStep, startStep, refresh } = useIngestionWorkflows();
  const [showCreate, setShowCreate] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<IngestionWorkflow | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return workflows.filter(w => {
      const matchQ = !q || w.workflow_name.toLowerCase().includes(q) || (w.transportation_mode ?? '').toLowerCase().includes(q);
      const matchS = filterStatus === 'all' || w.status === filterStatus;
      return matchQ && matchS;
    });
  }, [workflows, filterStatus, search]);

  const handleCreate = async (payload: Parameters<typeof create>[0]) => {
    await create(payload);
    refresh();
  };

  return (
    <div className="space-y-5">
      {showCreate && (
        <CreateWorkflowModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreate}
        />
      )}
      {rejectTarget && (
        <RejectWorkflowModal
          workflow={rejectTarget}
          onConfirm={async reason => { await setStatus(rejectTarget.workflow_id, 'rejected', reason); setRejectTarget(null); }}
          onClose={() => setRejectTarget(null)}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="input-field w-52 py-2 text-sm"
          placeholder="Search workflows…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="input-field py-2 text-xs w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          {Object.entries(WORKFLOW_STATUS_META).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button onClick={refresh} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500">
          <RefreshCw size={14} />
        </button>
        <button
          onClick={() => setShowCreate(true)}
          disabled={saving}
          className="ml-auto btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={13} />New Workflow
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-navy-400 text-sm">Loading workflows…</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title="No workflows found"
            description="Create a new ingestion workflow to begin the 10-step pipeline."
          />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Workflow</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Progress</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Created</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(w => (
                <WorkflowRow
                  key={w.workflow_id}
                  workflow={w}
                  onAdvance={advanceStep}
                  onFail={failStep}
                  onStart={startStep}
                  onApprove={id => setStatus(id, 'approved')}
                  onReject={setRejectTarget}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Tab 3: Event Log ──────────────────────────────────────────────────────────

function EventLogTab() {
  const { workflows } = useIngestionWorkflows({ limit: 20 });
  const [selectedId, setSelectedId] = useState<string>('');
  const { events, loading, refresh } = useWorkflowEvents(selectedId || null);

  const eventTypeColor: Record<string, string> = {
    created:        'bg-blue-100 text-blue-700',
    step_started:   'bg-amber-100 text-amber-700',
    step_completed: 'bg-success-100 text-success-700',
    step_failed:    'bg-error-100 text-error-700',
    status_changed: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <select
          className="input-field py-2 text-sm w-80"
          value={selectedId}
          onChange={e => setSelectedId(e.target.value)}
        >
          <option value="">— Select a workflow —</option>
          {workflows.map(w => (
            <option key={w.workflow_id} value={w.workflow_id}>{w.workflow_name}</option>
          ))}
        </select>
        {selectedId && (
          <button onClick={refresh} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500">
            <RefreshCw size={14} />
          </button>
        )}
      </div>

      {!selectedId ? (
        <EmptyState icon={List} title="Select a workflow" description="Choose a workflow above to view its event log." />
      ) : loading ? (
        <div className="p-12 text-center text-navy-400 text-sm">Loading events…</div>
      ) : events.length === 0 ? (
        <EmptyState icon={Activity} title="No events yet" description="Events will appear as the workflow progresses through the pipeline." />
      ) : (
        <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-navy-50">
            <h3 className="font-bold text-navy-900">Event Timeline</h3>
          </div>
          <div className="divide-y divide-navy-50">
            {events.map((ev, idx) => (
              <div key={ev.event_id} className="px-4 py-3 flex items-start gap-3">
                <div className="relative">
                  <div className="w-2 h-2 rounded-full bg-primary-400 mt-1.5" />
                  {idx < events.length - 1 && (
                    <div className="absolute left-[3px] top-4 w-px h-full bg-navy-100" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${eventTypeColor[ev.event_type] ?? 'bg-navy-100 text-navy-600'}`}>
                      {ev.event_type.replace(/_/g, ' ')}
                    </span>
                    {ev.step_number != null && (
                      <span className="text-xs text-navy-400">Step {ev.step_number}</span>
                    )}
                    <span className="text-xs text-navy-400 ml-auto">{timeAgo(ev.created_at)}</span>
                  </div>
                  <p className="text-sm text-navy-700 mt-1">{ev.event_message}</p>
                  <p className="text-xs text-navy-400">by {ev.actor}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 4: Staging Records (preserved) ───────────────────────────────────────

function QualityBar({ score }: { score: number | null }) {
  if (score === null) return <span className="text-navy-400 text-xs">—</span>;
  const pct = Math.round(score);
  const color = pct >= 70 ? 'bg-success-500' : pct >= 45 ? 'bg-warning-500' : 'bg-error-500';
  const text = pct >= 70 ? 'text-success-700' : pct >= 45 ? 'text-warning-700' : 'text-error-700';
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-xs font-semibold ${text}`}>{pct}</span>
    </div>
  );
}

function StagingStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending:      'bg-warning-100 text-warning-700',
    needs_review: 'bg-orange-100 text-orange-700',
    approved:     'bg-success-100 text-success-700',
    rejected:     'bg-error-100 text-error-700',
    imported:     'bg-blue-100 text-blue-700',
    skipped:      'bg-navy-100 text-navy-500',
  };
  const labels: Record<string, string> = { needs_review: 'Needs Review' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {labels[status] ?? status}
    </span>
  );
}

function RejectRecordModal({ record, onConfirm, onClose }: {
  record: StagingRecord;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h3 className="font-bold text-navy-900 mb-1">Reject Record</h3>
        <p className="text-sm text-navy-500 mb-4">{record.metric_name} — {record.source_name}</p>
        <label className="input-label">Rejection Reason *</label>
        <textarea
          className="input-field min-h-[80px] resize-none"
          placeholder="e.g. Value out of expected range…"
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={() => reason.trim() && onConfirm(reason.trim())}
            disabled={!reason.trim()}
            className="btn-primary bg-error-600 hover:bg-error-700 disabled:opacity-50"
          >
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>
  );
}

function StagingTab() {
  const { records, loading, saving, stats, approveRecord, rejectRecord, bulkApprove, reload } = useStagingRecords();
  const [filter, setFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<StagingRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r => {
      const matchQ = !q || r.metric_name.toLowerCase().includes(q) || r.source_name.toLowerCase().includes(q);
      const effectiveStatus = r.review_status === 'needs_review' ? 'needs_review' : r.staging_status;
      const matchS = filter === 'all' || effectiveStatus === filter;
      return matchQ && matchS;
    });
  }, [records, filter, search]);

  const toggleSelect = (id: string) => {
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };

  return (
    <div className="space-y-5">
      {rejectTarget && (
        <RejectRecordModal
          record={rejectTarget}
          onConfirm={async reason => { await rejectRecord(rejectTarget.id, reason); setRejectTarget(null); }}
          onClose={() => setRejectTarget(null)}
        />
      )}

      <div className="grid grid-cols-5 gap-4">
        {[
          { label: 'Pending Review', value: stats.pending,     cls: 'text-warning-600', bg: 'bg-warning-100' },
          { label: 'Needs Review',   value: stats.needsReview, cls: 'text-orange-600',  bg: 'bg-orange-100' },
          { label: 'Approved',       value: stats.approved,    cls: 'text-success-600', bg: 'bg-success-100' },
          { label: 'Rejected',       value: stats.rejected,    cls: 'text-error-600',   bg: 'bg-error-100' },
          { label: 'Avg Quality',    value: `${stats.avgQuality}%`, cls: 'text-blue-600', bg: 'bg-blue-100' },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <div className={`p-2 rounded-lg ${s.bg}`}>
              <BarChart2 size={18} className={s.cls} />
            </div>
            <div>
              <p className="text-xl font-bold text-navy-900">{s.value}</p>
              <p className="text-xs text-navy-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input className="input-field w-52 py-2 text-sm" placeholder="Search metric or source…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input-field py-2 text-xs w-auto" value={filter} onChange={e => { setFilter(e.target.value); setSelected(new Set()); }}>
          <option value="all">All Statuses</option>
          {['pending','needs_review','approved','rejected','imported','skipped'].map(s => (
            <option key={s} value={s}>{s === 'needs_review' ? 'Needs Review' : s}</option>
          ))}
        </select>
        <button onClick={reload} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500"><RefreshCw size={14} /></button>
        {selected.size > 0 && (
          <button onClick={async () => { await bulkApprove([...selected]); setSelected(new Set()); }} disabled={saving} className="ml-auto btn-primary flex items-center gap-2 text-sm">
            <ThumbsUp size={13} />Approve {selected.size} Selected
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-navy-400 text-sm">Loading staging records…</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Database} title="No staging records" description="Run the pipeline on an uploaded file to populate the staging queue." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="px-4 py-3">
                  <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={() => { if (selected.size === filtered.length) setSelected(new Set()); else setSelected(new Set(filtered.map(r => r.id))); }} className="rounded" />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Value</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Quality</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {filtered.map(r => (
                <>
                  <tr key={r.id} className={`hover:bg-navy-50/40 transition-colors ${selected.has(r.id) ? 'bg-primary-50/30' : ''}`}>
                    <td className="px-4 py-3">
                      <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleSelect(r.id)} className="rounded" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-navy-900 leading-tight">{r.metric_name}</div>
                      {r.metric_category && <div className="text-[11px] text-navy-400">{r.metric_category}</div>}
                    </td>
                    <td className="px-4 py-3 text-navy-600">{r.source_name}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm text-navy-900">
                        {r.extracted_value ?? (r.value_numeric !== null ? r.value_numeric?.toLocaleString() : r.value_raw) ?? <span className="text-navy-300 italic">—</span>}
                      </span>
                      {r.unit && <span className="text-xs text-navy-400 ml-1">{r.unit}</span>}
                    </td>
                    <td className="px-4 py-3"><QualityBar score={r.data_quality_score} /></td>
                    <td className="px-4 py-3"><StagingStatusBadge status={r.review_status === 'needs_review' ? 'needs_review' : r.staging_status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {r.staging_status === 'pending' && (
                          <>
                            <button onClick={() => approveRecord(r.id)} disabled={saving} className="p-1.5 rounded hover:bg-success-100 text-success-600"><ThumbsUp size={13} /></button>
                            <button onClick={() => setRejectTarget(r)} disabled={saving} className="p-1.5 rounded hover:bg-error-100 text-error-600"><ThumbsDown size={13} /></button>
                          </>
                        )}
                        <button onClick={() => setExpanded(expanded === r.id ? null : r.id)} className="p-1.5 rounded hover:bg-navy-100 text-navy-400">
                          {expanded === r.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expanded === r.id && (
                    <tr key={`${r.id}-exp`} className="bg-navy-50/50">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="grid grid-cols-3 gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-navy-600 mb-2">Record Details</p>
                            {[
                              ['Period', r.reporting_period ?? r.period_label],
                              ['Percentile', r.percentile_label],
                              ['Confidence', r.confidence_score != null ? `${Math.round(r.confidence_score * 100)}%` : null],
                              ['Report Year', r.report_year],
                              ['Transport Mode', r.transportation_mode],
                              ['Page #', r.page_number],
                            ].map(([label, val]) => val != null && (
                              <div key={String(label)} className="flex justify-between py-0.5 border-b border-navy-100">
                                <span className="text-navy-500">{String(label)}</span>
                                <span className="font-medium text-navy-800">{String(val)}</span>
                              </div>
                            ))}
                          </div>
                          <div>
                            <p className="font-semibold text-navy-600 mb-2">Quality Issues</p>
                            {(r.quality_issues ?? []).length === 0 ? (
                              <p className="text-success-600">No quality issues</p>
                            ) : (
                              r.quality_issues?.map(issue => (
                                <div key={issue} className="flex items-center gap-1.5 py-0.5 text-warning-700">
                                  <AlertTriangle size={11} />{issue.replace(/_/g, ' ')}
                                </div>
                              ))
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-navy-600 mb-2">Review Info</p>
                            {[
                              ['Status', r.review_status ?? r.staging_status],
                              ['Approved By', r.approved_by ?? r.reviewed_by],
                              ['Rejection Reason', r.rejection_reason],
                            ].map(([label, val]) => val != null && (
                              <div key={String(label)} className="flex justify-between py-0.5 border-b border-navy-100">
                                <span className="text-navy-500">{String(label)}</span>
                                <span className="font-medium text-navy-800 max-w-[160px] text-right">{String(val)}</span>
                              </div>
                            ))}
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

// ── Tab 5: Import Log ─────────────────────────────────────────────────────────

function ImportLogTab() {
  const { rejected, loading } = useRejectedImports();
  const { records } = useStagingRecords();
  const imported = records.filter(r => r.staging_status === 'imported');

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Promoted to History', value: imported.length },
          { label: 'Rejected Records',    value: rejected.length },
          { label: 'Audit Files Stored',  value: 'extracted-benchmark-data' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className="text-xl font-bold text-navy-900">{s.value}</p>
            <p className="text-xs text-navy-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-navy-50">
          <h3 className="font-bold text-navy-900">Rejected Imports Log</h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-navy-400 text-sm">Loading…</div>
        ) : rejected.length === 0 ? (
          <EmptyState icon={Archive} title="No rejected imports" description="Rejected records will appear here for audit purposes." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Raw Value</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Rejection Reason</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Rejected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {rejected.map(r => (
                <tr key={r.id} className="hover:bg-navy-50/40">
                  <td className="px-4 py-3 font-medium text-navy-800">{r.source_name}</td>
                  <td className="px-4 py-3 text-navy-600">{r.metric_name ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-navy-500">{r.value_raw ?? '—'}</td>
                  <td className="px-4 py-3 text-error-700 max-w-xs">{r.rejection_reason}</td>
                  <td className="px-4 py-3 text-xs text-navy-400">{timeAgo(r.created_at)}</td>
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

export default function BenchmarkIngestionWorkflowPage() {
  const [tab, setTab] = useState('overview');
  const { stats } = useWorkflowStats();
  const { stats: stagingStats } = useStagingRecords();

  return (
    <PageWrapper>
      <SectionHeader
        title="Ingestion Workflow Engine"
        description="10-step pipeline: Upload Source → Store File → Detect Type → Extract Data → Quality Review → Approval Queue → Normalize Data → Benchmark Database → Scoring Engine → Report Engine"
        action={
          <div className="flex items-center gap-2">
            <Link to="/benchmarks/file-ingestion" className="btn-ghost text-sm flex items-center gap-2">
              <Upload size={14} />Upload Files
            </Link>
            <Link to="/benchmarks/approval" className="btn-primary text-sm flex items-center gap-2">
              Final Approval <ArrowRight size={14} />
            </Link>
          </div>
        }
      />

      <div className="flex items-start gap-3 p-4 bg-primary-50 border border-primary-200 rounded-xl">
        <GitBranch size={15} className="text-primary-600 shrink-0 mt-0.5" />
        <div className="text-xs text-primary-800">
          <span className="font-semibold">MODULE 12 — Ingestion Workflow Engine: </span>
          Each workflow tracks a benchmark data source through all 10 pipeline steps. Steps are advanced manually or automatically. Workflows in Reviewing status require admin approval before data flows into the Benchmark Database and Scoring Engine.
        </div>
      </div>

      <TabNav
        tabs={[
          { key: 'overview',   label: 'Engine Overview' },
          { key: 'workflows',  label: 'Workflows', count: stats?.processing ?? 0 },
          { key: 'events',     label: 'Event Log' },
          { key: 'staging',    label: 'Staging Records', count: stagingStats.pending + stagingStats.needsReview },
          { key: 'log',        label: 'Import Log' },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="mt-6">
        {tab === 'overview'  && <EngineOverviewTab />}
        {tab === 'workflows' && <WorkflowsTab />}
        {tab === 'events'    && <EventLogTab />}
        {tab === 'staging'   && <StagingTab />}
        {tab === 'log'       && <ImportLogTab />}
      </div>
    </PageWrapper>
  );
}
