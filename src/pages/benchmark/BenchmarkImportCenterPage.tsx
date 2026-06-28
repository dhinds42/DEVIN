import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Cpu, FileUp, Inbox, CheckCircle2, ShieldCheck,
  BarChart2, FileText, Clock, Upload, RefreshCw, AlertTriangle,
  CheckCircle, XCircle, Activity, Database, ArrowRight, ExternalLink,
  TrendingUp, Filter, ChevronRight,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAPIIntegrations } from '../../hooks/useAPIIntegrations';
import { useApprovalQueue, usePipelineRunLog } from '../../hooks/useBenchmarkImportPipeline';
import { PageWrapper, StatCard } from '../../components/benchmark/BenchmarkShared';
import PermissionGate from '../../components/auth/PermissionGate';

// ── Types ─────────────────────────────────────────────────────────────────────

type TabId =
  | 'dashboard'
  | 'api-sources'
  | 'file-sources'
  | 'import-queue'
  | 'approval-queue'
  | 'source-audit'
  | 'data-quality'
  | 'extraction-logs'
  | 'benchmark-history';

interface UploadRow {
  id: string;
  file_name: string;
  file_type: string | null;
  status: string;
  record_count: number | null;
  extraction_status: string | null;
  created_at: string;
  source_name: string | null;
}

interface BenchmarkMetricRow {
  id: string;
  metric_name: string;
  benchmark_value: number | null;
  unit: string | null;
  transportation_mode: string | null;
  status: string;
  reporting_year: number | null;
  confidence_score: number | null;
  created_at: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string | null) {
  if (!iso) return '—';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: 'bg-success-100 text-success-700',
    success: 'bg-success-100 text-success-700',
    completed: 'bg-success-100 text-success-700',
    imported: 'bg-success-100 text-success-700',
    pending: 'bg-warning-100 text-warning-700',
    processing: 'bg-primary-100 text-primary-700',
    running: 'bg-primary-100 text-primary-700',
    failed: 'bg-error-100 text-error-700',
    error: 'bg-error-100 text-error-700',
    rejected: 'bg-error-100 text-error-700',
    inactive: 'bg-navy-100 text-navy-500',
    draft: 'bg-navy-100 text-navy-500',
    approved: 'bg-success-100 text-success-700',
    sent_back: 'bg-orange-100 text-orange-700',
    skipped: 'bg-navy-100 text-navy-500',
  };
  const cls = map[status] ?? 'bg-navy-100 text-navy-500';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

// ── Tab definition ────────────────────────────────────────────────────────────

const TABS: { id: TabId; label: string; icon: React.ElementType; description: string }[] = [
  { id: 'dashboard',        label: 'Import Dashboard',   icon: LayoutDashboard, description: 'Overview of all import activity' },
  { id: 'api-sources',      label: 'API Sources',        icon: Cpu,             description: 'Connected API integrations' },
  { id: 'file-sources',     label: 'File Sources',       icon: FileUp,          description: 'Uploaded research files' },
  { id: 'import-queue',     label: 'Import Queue',       icon: Inbox,           description: 'Staging records awaiting review' },
  { id: 'approval-queue',   label: 'Approval Queue',     icon: CheckCircle2,    description: 'Records ready for promotion' },
  { id: 'source-audit',     label: 'Source Audit',       icon: ShieldCheck,     description: 'Source reliability tracking' },
  { id: 'data-quality',     label: 'Data Quality',       icon: BarChart2,       description: 'Quality scores and issues' },
  { id: 'extraction-logs',  label: 'Extraction Logs',    icon: FileText,        description: 'Pipeline run history' },
  { id: 'benchmark-history',label: 'Benchmark History',  icon: Clock,           description: 'Approved benchmark records' },
];

// ── Dashboard Tab ─────────────────────────────────────────────────────────────

function DashboardTab() {
  const navigate = useNavigate();
  const { records } = useApprovalQueue();
  const { integrations } = useAPIIntegrations();

  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [metrics, setMetrics] = useState<BenchmarkMetricRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [upRes, metRes] = await Promise.all([
        supabase.from('benchmark_uploads').select('id,file_name,file_type,status,record_count,extraction_status,created_at,source_name').order('created_at', { ascending: false }).limit(5),
        supabase.from('benchmark_metrics').select('id,metric_name,benchmark_value,unit,transportation_mode,status,reporting_year,confidence_score,created_at').order('created_at', { ascending: false }).limit(5),
      ]);
      setUploads((upRes.data ?? []) as UploadRow[]);
      setMetrics((metRes.data ?? []) as BenchmarkMetricRow[]);
      setLoading(false);
    }
    load();
  }, []);

  const pending = records.filter(r => r.staging_status === 'pending').length;
  const promoted = records.filter(r => r.staging_status === 'imported').length;
  const activeAPIs = integrations.filter(i => i.status === 'active').length;
  const totalUploads = uploads.length;

  const quickLinks = [
    { label: 'Upload a file', icon: Upload, path: '/benchmarks/file-ingestion', color: 'bg-primary-600' },
    { label: 'Run API sync', icon: Cpu, path: '/api-integrations', color: 'bg-accent-600' },
    { label: 'Review queue', icon: Inbox, path: '/benchmarks/import-approval', color: 'bg-warning-600' },
    { label: 'Approve records', icon: CheckCircle2, path: '/benchmarks/approval', color: 'bg-success-600' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Pending Review" value={pending} icon={Inbox} iconColor="text-warning-600" iconBg="bg-warning-100" subtitle="staging records" />
        <StatCard title="Promoted" value={promoted} icon={CheckCircle2} iconColor="text-success-600" iconBg="bg-success-100" subtitle="benchmark metrics" />
        <StatCard title="Active API Sources" value={activeAPIs} icon={Cpu} iconColor="text-primary-600" iconBg="bg-primary-100" subtitle="connected integrations" />
        <StatCard title="Recent Uploads" value={totalUploads} icon={FileUp} iconColor="text-accent-600" iconBg="bg-accent-100" subtitle="last 5 files" />
      </div>

      {/* Quick actions */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-navy-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map(link => {
            const Icon = link.icon;
            return (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className="flex items-center gap-3 p-3 rounded-xl border border-navy-200 hover:border-primary-300 hover:bg-primary-50 transition-all group"
              >
                <div className={`w-8 h-8 rounded-lg ${link.color} flex items-center justify-center flex-shrink-0`}>
                  <Icon size={15} className="text-white" />
                </div>
                <span className="text-sm font-medium text-navy-700 group-hover:text-primary-700">{link.label}</span>
                <ChevronRight size={13} className="ml-auto text-navy-300 group-hover:text-primary-500" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent uploads */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-navy-900">Recent File Uploads</h3>
            <Link to="/benchmarks/file-ingestion" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
              View all <ExternalLink size={11} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-10 bg-navy-100 animate-pulse rounded-lg" />)}</div>
          ) : uploads.length === 0 ? (
            <p className="text-sm text-navy-400 py-4 text-center">No uploads yet</p>
          ) : (
            <div className="space-y-2">
              {uploads.map(u => (
                <div key={u.id} className="flex items-center justify-between p-2.5 rounded-lg bg-navy-50 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-navy-800 truncate">{u.file_name}</p>
                    <p className="text-xs text-navy-400">{timeAgo(u.created_at)} · {u.record_count ?? 0} records</p>
                  </div>
                  <StatusPill status={u.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent metrics */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-navy-900">Recently Promoted Metrics</h3>
            <Link to="/benchmarks/metrics" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
              View all <ExternalLink size={11} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-10 bg-navy-100 animate-pulse rounded-lg" />)}</div>
          ) : metrics.length === 0 ? (
            <p className="text-sm text-navy-400 py-4 text-center">No metrics yet</p>
          ) : (
            <div className="space-y-2">
              {metrics.map(m => (
                <div key={m.id} className="flex items-center justify-between p-2.5 rounded-lg bg-navy-50 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-navy-800 truncate">{m.metric_name}</p>
                    <p className="text-xs text-navy-400">
                      {m.benchmark_value != null ? `${m.benchmark_value} ${m.unit ?? ''}` : '—'} · {m.reporting_year ?? '—'}
                    </p>
                  </div>
                  <StatusPill status={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── API Sources Tab ───────────────────────────────────────────────────────────

function APISourcesTab() {
  const { integrations, loading, callProxy } = useAPIIntegrations();
  const [syncing, setSyncing] = useState<string | null>(null);

  const handleSync = async (integrationId: string) => {
    setSyncing(integrationId);
    try { await callProxy(integrationId, 'sync'); } finally { setSyncing(null); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-navy-500">{integrations.length} connected API sources</p>
        <Link to="/api-integrations" className="btn-secondary text-xs gap-1.5">
          <ExternalLink size={13} /> Manage in API Gateway
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-navy-100 animate-pulse rounded-xl" />)}</div>
      ) : integrations.length === 0 ? (
        <div className="card p-10 text-center">
          <Cpu size={32} className="mx-auto text-navy-300 mb-3" />
          <p className="text-sm text-navy-500">No API integrations configured.</p>
          <Link to="/api-integrations" className="btn-primary mt-4 inline-flex">Configure APIs</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map(api => (
            <div key={api.id} className="card p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${api.status === 'active' ? 'bg-success-100' : api.status === 'error' ? 'bg-error-100' : 'bg-navy-100'}`}>
                <Cpu size={18} className={api.status === 'active' ? 'text-success-600' : api.status === 'error' ? 'text-error-600' : 'text-navy-400'} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold text-navy-900">{api.display_name}</p>
                  <StatusPill status={api.status} />
                </div>
                <p className="text-xs text-navy-400 truncate">
                  {api.total_records_synced.toLocaleString()} records · Last sync {timeAgo(api.last_synced_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {api.last_test_status === 'success' && <CheckCircle size={15} className="text-success-500" />}
                {api.last_test_status === 'failed' && <XCircle size={15} className="text-error-500" />}
                <PermissionGate permission="benchmark:create">
                  <button
                    onClick={() => handleSync(api.id)}
                    disabled={syncing === api.id}
                    className="btn-secondary text-xs gap-1.5 py-1.5"
                  >
                    <RefreshCw size={12} className={syncing === api.id ? 'animate-spin' : ''} />
                    {syncing === api.id ? 'Syncing…' : 'Sync'}
                  </button>
                </PermissionGate>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── File Sources Tab ──────────────────────────────────────────────────────────

function FileSourcesTab() {
  const [uploads, setUploads] = useState<UploadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('benchmark_uploads')
      .select('id,file_name,file_type,status,record_count,extraction_status,created_at,source_name')
      .order('created_at', { ascending: false })
      .limit(100);
    setUploads((data ?? []) as UploadRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-navy-500">{uploads.length} uploaded files</p>
        <PermissionGate permission="benchmark:create">
          <button onClick={() => navigate('/benchmarks/file-ingestion')} className="btn-primary text-xs gap-1.5">
            <Upload size={13} /> Upload New File
          </button>
        </PermissionGate>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-navy-100 animate-pulse rounded-xl" />)}</div>
      ) : uploads.length === 0 ? (
        <div className="card p-10 text-center">
          <FileUp size={32} className="mx-auto text-navy-300 mb-3" />
          <p className="text-sm text-navy-500">No files uploaded yet.</p>
          <PermissionGate permission="benchmark:create">
            <button onClick={() => navigate('/benchmarks/file-ingestion')} className="btn-primary mt-4">Upload File</button>
          </PermissionGate>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-200">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">File</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Records</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {uploads.map(u => (
                <tr key={u.id} className="hover:bg-navy-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileText size={14} className="text-navy-400 flex-shrink-0" />
                      <span className="font-medium text-navy-800 truncate max-w-[200px]">{u.file_name}</span>
                      {u.file_type && <span className="text-xs text-navy-400 uppercase">{u.file_type}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-navy-500">{u.source_name ?? '—'}</td>
                  <td className="px-4 py-3 text-navy-700 font-medium">{u.record_count ?? '—'}</td>
                  <td className="px-4 py-3"><StatusPill status={u.status} /></td>
                  <td className="px-4 py-3 text-navy-400 text-xs">{timeAgo(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Import Queue Tab ──────────────────────────────────────────────────────────

function ImportQueueTab() {
  const { records, loading } = useApprovalQueue();
  const navigate = useNavigate();

  const pending = records.filter(r => r.staging_status === 'pending');
  const needsReview = records.filter(r => r.review_status === 'needs_review');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm text-navy-500">{pending.length} pending</span>
          {needsReview.length > 0 && (
            <span className="flex items-center gap-1 text-xs text-warning-700 bg-warning-50 px-2 py-0.5 rounded-full">
              <AlertTriangle size={11} /> {needsReview.length} need review
            </span>
          )}
        </div>
        <button onClick={() => navigate('/benchmarks/import-approval')} className="btn-primary text-xs gap-1.5">
          <ArrowRight size={13} /> Full Approval Queue
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-navy-100 animate-pulse rounded-xl" />)}</div>
      ) : pending.length === 0 ? (
        <div className="card p-10 text-center">
          <Inbox size={32} className="mx-auto text-navy-300 mb-3" />
          <p className="text-sm text-navy-500">No records pending review.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {pending.slice(0, 20).map(r => (
            <div key={r.id} className="card p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold text-navy-900 truncate">{r.metric_name}</p>
                  {r.review_status === 'needs_review' && (
                    <span className="inline-flex items-center gap-1 text-xs text-warning-700 bg-warning-100 px-2 py-0.5 rounded-full">
                      <AlertTriangle size={9} /> Review
                    </span>
                  )}
                </div>
                <p className="text-xs text-navy-400">
                  {r.source_name} · {r.report_name} · {r.extracted_value ?? r.value_raw ?? '—'} {r.unit ?? ''}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                {r.confidence_score != null && (
                  <div className="text-right">
                    <p className="text-xs text-navy-400">Confidence</p>
                    <p className={`text-sm font-bold ${r.confidence_score >= 0.7 ? 'text-success-600' : r.confidence_score >= 0.45 ? 'text-warning-600' : 'text-error-600'}`}>
                      {Math.round(r.confidence_score * 100)}%
                    </p>
                  </div>
                )}
                <StatusPill status={r.staging_status} />
              </div>
            </div>
          ))}
          {pending.length > 20 && (
            <button onClick={() => navigate('/benchmarks/import-approval')} className="w-full text-center text-sm text-primary-600 hover:underline py-2">
              View {pending.length - 20} more records →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Approval Queue Tab ────────────────────────────────────────────────────────

function ApprovalQueueTab() {
  const { records, loading } = useApprovalQueue();
  const navigate = useNavigate();

  const readyToPromote = records.filter(r => r.staging_status === 'pending' && (r.confidence_score ?? 0) >= 0.7);
  const promoted = records.filter(r => r.staging_status === 'imported');
  const rejected = records.filter(r => r.staging_status === 'rejected');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-warning-600">{readyToPromote.length}</p>
          <p className="text-xs text-navy-500 mt-1">Ready to Promote</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-success-600">{promoted.length}</p>
          <p className="text-xs text-navy-500 mt-1">Promoted</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-error-600">{rejected.length}</p>
          <p className="text-xs text-navy-500 mt-1">Rejected</p>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-navy-900">High-Confidence Records Ready for Promotion</h3>
          <button onClick={() => navigate('/benchmarks/import-approval')} className="btn-primary text-xs gap-1.5">
            <CheckCircle2 size={13} /> Open Approval Queue
          </button>
        </div>

        {loading ? (
          <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-navy-100 animate-pulse rounded-lg" />)}</div>
        ) : readyToPromote.length === 0 ? (
          <p className="text-sm text-navy-400 py-4 text-center">No high-confidence records ready.</p>
        ) : (
          <div className="space-y-2">
            {readyToPromote.slice(0, 10).map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-success-50 border border-success-100">
                <div>
                  <p className="text-sm font-medium text-navy-900">{r.metric_name}</p>
                  <p className="text-xs text-navy-500">{r.source_name} · {r.extracted_value ?? r.value_raw ?? '—'} {r.unit ?? ''}</p>
                </div>
                <span className="text-sm font-bold text-success-700">
                  {Math.round((r.confidence_score ?? 0) * 100)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Source Audit Tab ──────────────────────────────────────────────────────────

function SourceAuditTab() {
  const { integrations, loading } = useAPIIntegrations();
  const [uploads, setUploads] = useState<UploadRow[]>([]);

  useEffect(() => {
    supabase.from('benchmark_uploads')
      .select('id,file_name,file_type,status,record_count,extraction_status,created_at,source_name')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => setUploads((data ?? []) as UploadRow[]));
  }, []);

  const errorAPIs = integrations.filter(i => i.status === 'error');
  const failedUploads = uploads.filter(u => u.status === 'failed');

  return (
    <div className="space-y-6">
      {/* Health summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-success-600">{integrations.filter(i => i.status === 'active').length}</p>
          <p className="text-xs text-navy-500 mt-1">Active APIs</p>
        </div>
        <div className="card p-4 text-center">
          <p className={`text-2xl font-bold ${errorAPIs.length > 0 ? 'text-error-600' : 'text-success-600'}`}>{errorAPIs.length}</p>
          <p className="text-xs text-navy-500 mt-1">API Errors</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-primary-600">{uploads.filter(u => u.status === 'completed').length}</p>
          <p className="text-xs text-navy-500 mt-1">Successful Uploads</p>
        </div>
        <div className="card p-4 text-center">
          <p className={`text-2xl font-bold ${failedUploads.length > 0 ? 'text-error-600' : 'text-success-600'}`}>{failedUploads.length}</p>
          <p className="text-xs text-navy-500 mt-1">Failed Uploads</p>
        </div>
      </div>

      {errorAPIs.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-error-700 mb-3 flex items-center gap-2">
            <AlertTriangle size={15} /> API Sources Requiring Attention
          </h3>
          <div className="space-y-2">
            {errorAPIs.map(api => (
              <div key={api.id} className="flex items-center justify-between p-3 bg-error-50 rounded-lg border border-error-100">
                <div>
                  <p className="text-sm font-medium text-navy-900">{api.display_name}</p>
                  <p className="text-xs text-error-600">{api.error_message ?? 'Unknown error'}</p>
                </div>
                <Link to="/api-integrations" className="text-xs text-primary-600 hover:underline">Fix →</Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-navy-900">Source Reliability Summary</h3>
          <Link to="/benchmarks/source-audit" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
            Full Audit <ExternalLink size={11} />
          </Link>
        </div>
        {loading ? (
          <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-navy-100 animate-pulse rounded-lg" />)}</div>
        ) : (
          <div className="space-y-2">
            {integrations.slice(0, 8).map(api => {
              const successRate = api.consecutive_failures === 0 ? 100 : Math.max(0, 100 - api.consecutive_failures * 10);
              return (
                <div key={api.id} className="flex items-center gap-4 p-2.5 rounded-lg bg-navy-50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-800">{api.display_name}</p>
                    <p className="text-xs text-navy-400">{api.total_records_synced.toLocaleString()} total records</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-24 bg-navy-200 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${successRate >= 80 ? 'bg-success-500' : successRate >= 50 ? 'bg-warning-500' : 'bg-error-500'}`} style={{ width: `${successRate}%` }} />
                    </div>
                    <span className="text-xs font-semibold text-navy-700 w-10 text-right">{successRate}%</span>
                  </div>
                  <StatusPill status={api.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Data Quality Tab ──────────────────────────────────────────────────────────

function DataQualityTab() {
  const { records, loading } = useApprovalQueue();

  const scored = records.filter(r => r.confidence_score !== null);
  const avgQuality = scored.length > 0
    ? Math.round(scored.reduce((sum, r) => sum + (r.confidence_score ?? 0), 0) / scored.length * 100)
    : 0;
  const highQuality = scored.filter(r => (r.confidence_score ?? 0) >= 0.7).length;
  const lowQuality = scored.filter(r => (r.confidence_score ?? 0) < 0.45).length;
  const withIssues = records.filter(r => r.quality_issues && r.quality_issues.length > 0);

  const issueCounts: Record<string, number> = {};
  records.forEach(r => {
    (r.quality_issues ?? []).forEach(issue => {
      issueCounts[issue] = (issueCounts[issue] ?? 0) + 1;
    });
  });
  const topIssues = Object.entries(issueCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <p className={`text-2xl font-bold ${avgQuality >= 70 ? 'text-success-600' : avgQuality >= 45 ? 'text-warning-600' : 'text-error-600'}`}>{avgQuality}%</p>
          <p className="text-xs text-navy-500 mt-1">Avg Confidence</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-success-600">{highQuality}</p>
          <p className="text-xs text-navy-500 mt-1">High Quality (&ge;70%)</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-error-600">{lowQuality}</p>
          <p className="text-xs text-navy-500 mt-1">Low Quality (&lt;45%)</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-warning-600">{withIssues.length}</p>
          <p className="text-xs text-navy-500 mt-1">Records with Issues</p>
        </div>
      </div>

      {topIssues.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-navy-900 mb-4">Top Quality Issues</h3>
          <div className="space-y-2">
            {topIssues.map(([issue, count]) => (
              <div key={issue} className="flex items-center gap-3 p-2.5 rounded-lg bg-navy-50">
                <AlertTriangle size={14} className="text-warning-500 flex-shrink-0" />
                <span className="flex-1 text-sm text-navy-700 capitalize">{issue.replace(/_/g, ' ')}</span>
                <span className="text-xs font-semibold text-navy-500 bg-navy-200 px-2 py-0.5 rounded-full">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-navy-900">Quality Distribution</h3>
          <Link to="/benchmarks/data-quality" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
            Full Review <ExternalLink size={11} />
          </Link>
        </div>
        {loading ? (
          <div className="h-24 bg-navy-100 animate-pulse rounded-lg" />
        ) : (
          <div className="space-y-3">
            {[
              { label: 'High (≥70%)', count: highQuality, total: scored.length, color: 'bg-success-500' },
              { label: 'Medium (45–69%)', count: scored.filter(r => (r.confidence_score ?? 0) >= 0.45 && (r.confidence_score ?? 0) < 0.7).length, total: scored.length, color: 'bg-warning-500' },
              { label: 'Low (<45%)', count: lowQuality, total: scored.length, color: 'bg-error-500' },
            ].map(row => (
              <div key={row.label} className="flex items-center gap-3">
                <span className="text-xs text-navy-500 w-32 flex-shrink-0">{row.label}</span>
                <div className="flex-1 bg-navy-100 rounded-full h-2">
                  <div className={`${row.color} h-2 rounded-full transition-all`} style={{ width: row.total > 0 ? `${(row.count / row.total) * 100}%` : '0%' }} />
                </div>
                <span className="text-xs font-semibold text-navy-700 w-8 text-right">{row.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Extraction Logs Tab ───────────────────────────────────────────────────────

function ExtractionLogsTab() {
  const { steps, loading, reload } = usePipelineRunLog();

  const running = steps.filter(s => s.step_status === 'running').length;
  const failed = steps.filter(s => s.step_status === 'failed').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {running > 0 && (
            <span className="flex items-center gap-1 text-xs text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full animate-pulse">
              <Activity size={11} /> {running} running
            </span>
          )}
          {failed > 0 && (
            <span className="flex items-center gap-1 text-xs text-error-700 bg-error-50 px-2 py-0.5 rounded-full">
              <AlertTriangle size={11} /> {failed} failed
            </span>
          )}
          <span className="text-sm text-navy-500">{steps.length} total steps logged</span>
        </div>
        <button onClick={reload} className="btn-secondary text-xs gap-1.5">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="h-12 bg-navy-100 animate-pulse rounded-lg" />)}</div>
      ) : steps.length === 0 ? (
        <div className="card p-10 text-center">
          <FileText size={32} className="mx-auto text-navy-300 mb-3" />
          <p className="text-sm text-navy-500">No pipeline logs yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-200">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Step</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Records In/Out</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Duration</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {steps.map(step => (
                <tr key={step.id} className="hover:bg-navy-50 transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-navy-800">{step.step_name}</p>
                      {step.error_message && <p className="text-xs text-error-600 mt-0.5 truncate max-w-[200px]">{step.error_message}</p>}
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusPill status={step.step_status} /></td>
                  <td className="px-4 py-3 text-navy-500 text-xs">
                    {step.records_in ?? '—'} → {step.records_out ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-navy-500 text-xs">
                    {step.duration_ms != null ? `${(step.duration_ms / 1000).toFixed(1)}s` : '—'}
                  </td>
                  <td className="px-4 py-3 text-navy-400 text-xs">{timeAgo(step.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Benchmark History Tab ─────────────────────────────────────────────────────

function BenchmarkHistoryTab() {
  const [rows, setRows] = useState<BenchmarkMetricRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('benchmark_metrics')
        .select('id,metric_name,benchmark_value,unit,transportation_mode,status,reporting_year,confidence_score,created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      setRows((data ?? []) as BenchmarkMetricRow[]);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = filter
    ? rows.filter(r => r.metric_name.toLowerCase().includes(filter.toLowerCase()) || (r.transportation_mode ?? '').toLowerCase().includes(filter.toLowerCase()))
    : rows;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input
            type="text"
            className="input-field pl-8 py-2 text-sm"
            placeholder="Filter metrics…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </div>
        <span className="text-sm text-navy-500">{filtered.length} metrics</span>
        <Link to="/benchmarks/history" className="btn-secondary text-xs gap-1.5 ml-auto">
          <ExternalLink size={13} /> Full History
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="h-12 bg-navy-100 animate-pulse rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <TrendingUp size={32} className="mx-auto text-navy-300 mb-3" />
          <p className="text-sm text-navy-500">No benchmark metrics found.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-200">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Metric</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Value</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Mode</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Year</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Confidence</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {filtered.slice(0, 100).map(m => (
                <tr key={m.id} className="hover:bg-navy-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-800 truncate max-w-[200px]">{m.metric_name}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-navy-700">
                    {m.benchmark_value != null ? `${m.benchmark_value}${m.unit ? ` ${m.unit}` : ''}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-navy-500 capitalize text-xs">{m.transportation_mode ?? '—'}</td>
                  <td className="px-4 py-3 text-navy-500">{m.reporting_year ?? '—'}</td>
                  <td className="px-4 py-3">
                    {m.confidence_score != null ? (
                      <span className={`text-xs font-semibold ${m.confidence_score >= 70 ? 'text-success-600' : m.confidence_score >= 45 ? 'text-warning-600' : 'text-error-600'}`}>
                        {Math.round(m.confidence_score)}%
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3"><StatusPill status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function BenchmarkImportCenterPage() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const active = TABS.find(t => t.id === activeTab)!;

  return (
    <PageWrapper>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Benchmark Import Center</h1>
          <p className="text-sm text-navy-500 mt-1">
            Centralized hub for uploading, processing, reviewing, and approving benchmark data from all sources.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/benchmarks/file-ingestion" className="btn-secondary text-xs gap-1.5">
            <Upload size={13} /> Upload File
          </Link>
          <Link to="/benchmarks/import-approval" className="btn-primary text-xs gap-1.5">
            <CheckCircle2 size={13} /> Approval Queue
          </Link>
        </div>
      </div>

      {/* Tab nav */}
      <div className="border-b border-navy-200">
        <div className="flex items-center gap-0.5 overflow-x-auto pb-0 -mb-px">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  isActive
                    ? 'border-primary-600 text-primary-700 bg-primary-50/50'
                    : 'border-transparent text-navy-500 hover:text-navy-800 hover:bg-navy-50'
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'dashboard'         && <DashboardTab />}
        {activeTab === 'api-sources'       && <APISourcesTab />}
        {activeTab === 'file-sources'      && <FileSourcesTab />}
        {activeTab === 'import-queue'      && <ImportQueueTab />}
        {activeTab === 'approval-queue'    && <ApprovalQueueTab />}
        {activeTab === 'source-audit'      && <SourceAuditTab />}
        {activeTab === 'data-quality'      && <DataQualityTab />}
        {activeTab === 'extraction-logs'   && <ExtractionLogsTab />}
        {activeTab === 'benchmark-history' && <BenchmarkHistoryTab />}
      </div>
    </PageWrapper>
  );
}
