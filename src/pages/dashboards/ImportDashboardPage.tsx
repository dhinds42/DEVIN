import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload, CheckCircle, XCircle, Clock, AlertTriangle,
  ArrowRight, FileText, TrendingUp, RefreshCw,
  BarChart2, GitBranch, Inbox, ShieldAlert,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { PageWrapper, SectionHeader } from '../../components/benchmark/BenchmarkShared';
import { useBenchmarkFileUploads } from '../../hooks/useBenchmarkFileUploads';
import { useStagingRecords } from '../../hooks/useBenchmarkImportPipeline';
import { useIngestionWorkflows, useWorkflowStats } from '../../hooks/useIngestionWorkflow';

const COLORS = ['#1b6df5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

function timeAgo(iso: string | null) {
  if (!iso) return '—';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function StatCard({ icon: Icon, label, value, sub, color, bg, to }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  bg: string;
  to?: string;
}) {
  const inner = (
    <div className={`card p-5 flex items-center gap-4 transition-shadow hover:shadow-md ${to ? 'cursor-pointer' : ''}`}>
      <div className={`p-3 rounded-xl ${bg} shrink-0`}>
        <Icon size={22} className={color} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-navy-900 leading-tight">{value}</p>
        <p className="text-sm text-navy-600 font-medium">{label}</p>
        {sub && <p className="text-xs text-navy-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : <div>{inner}</div>;
}

function StatusDot({ status }: { status: string }) {
  const color = status === 'uploaded' || status === 'extracted' ? 'bg-success-500' :
    status === 'processing' ? 'bg-amber-400 animate-pulse' :
    status === 'failed' ? 'bg-error-500' : 'bg-navy-300';
  return <span className={`inline-block w-2 h-2 rounded-full ${color}`} />;
}

export default function ImportDashboardPage() {
  const { uploads, loading: uploadsLoading } = useBenchmarkFileUploads();
  const { records, loading: stagingLoading, stats: stagingStats } = useStagingRecords();
  const { workflows, loading: workflowsLoading } = useIngestionWorkflows();
  const { stats: wfStats } = useWorkflowStats();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const importsToday = uploads.filter(u => new Date(u.created_at) >= today).length;
  const importsThisMonth = uploads.filter(u => new Date(u.created_at) >= monthStart).length;
  const failedImports = uploads.filter(u => u.upload_status === 'failed' || u.extraction_status === 'failed').length;
  const pendingApprovals = stagingStats.pending + stagingStats.needsReview;

  // File type breakdown for pie chart
  const byFileType = useMemo(() => {
    const counts: Record<string, number> = {};
    uploads.forEach(u => { counts[u.file_type] = (counts[u.file_type] ?? 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name: name.toUpperCase(), value }));
  }, [uploads]);

  // Daily imports last 7 days for bar chart
  const dailyImports = useMemo(() => {
    const days: { day: string; count: number; failed: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
      const next = new Date(d); next.setDate(d.getDate() + 1);
      days.push({
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        count: uploads.filter(u => { const t = new Date(u.created_at); return t >= d && t < next; }).length,
        failed: uploads.filter(u => { const t = new Date(u.created_at); return t >= d && t < next && (u.upload_status === 'failed' || u.extraction_status === 'failed'); }).length,
      });
    }
    return days;
  }, [uploads]);

  // Extraction status breakdown
  const extractionStats = useMemo(() => ({
    extracted: uploads.filter(u => u.extraction_status === 'extracted').length,
    processing: uploads.filter(u => u.extraction_status === 'processing').length,
    failed: uploads.filter(u => u.extraction_status === 'failed').length,
    pending: uploads.filter(u => u.extraction_status === 'pending').length,
    skipped: uploads.filter(u => u.extraction_status === 'skipped').length,
  }), [uploads]);

  // Recent failed imports
  const recentFailed = uploads
    .filter(u => u.upload_status === 'failed' || u.extraction_status === 'failed')
    .slice(0, 5);

  const loading = uploadsLoading || stagingLoading || workflowsLoading;

  return (
    <PageWrapper>
      <SectionHeader
        title="Import Dashboard"
        description="Monitor file imports, ingestion workflows, and staging pipeline health in real time."
        action={
          <div className="flex items-center gap-2">
            <Link to="/benchmarks/file-ingestion" className="btn-ghost text-sm flex items-center gap-2">
              <Upload size={14} />Upload Files
            </Link>
            <Link to="/benchmarks/ingestion-workflow" className="btn-primary text-sm flex items-center gap-2">
              Workflow Engine <ArrowRight size={14} />
            </Link>
          </div>
        }
      />

      {/* Primary KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Upload}        label="Imports Today"       value={importsToday}     sub={`${importsThisMonth} this month`} color="text-primary-600" bg="bg-primary-100" to="/benchmarks/file-ingestion" />
        <StatCard icon={TrendingUp}    label="Imports This Month"  value={importsThisMonth} sub={`${uploads.length} all-time`}     color="text-success-600" bg="bg-success-100" />
        <StatCard icon={XCircle}       label="Failed Imports"      value={failedImports}    sub="Upload or extraction failures"    color="text-error-600"   bg="bg-error-100" to="/benchmarks/file-ingestion" />
        <StatCard icon={Clock}         label="Pending Approvals"   value={pendingApprovals} sub={`${stagingStats.approved} approved`} color="text-amber-600" bg="bg-amber-100" to="/benchmarks/import-approval" />
      </div>

      {/* Secondary KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={GitBranch}    label="Active Workflows"  value={wfStats?.processing ?? 0}  sub="In processing state"           color="text-blue-600"   bg="bg-blue-100"   to="/benchmarks/ingestion-workflow" />
        <StatCard icon={CheckCircle}  label="Workflows Approved" value={wfStats?.approved ?? 0}   sub="Fully approved"                color="text-success-600" bg="bg-success-100" />
        <StatCard icon={Inbox}        label="Staging Records"   value={records.length}           sub={`${stagingStats.pending} pending`} color="text-purple-600" bg="bg-purple-100" to="/benchmarks/import-staging" />
        <StatCard icon={ShieldAlert}  label="Quality Issues"    value={records.filter(r => (r.quality_issues?.length ?? 0) > 0).length} sub="Records with flags" color="text-orange-600" bg="bg-orange-100" to="/benchmarks/quality-engine" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-5">
        {/* Daily imports bar chart */}
        <div className="col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900">Imports Last 7 Days</h3>
            <span className="text-xs text-navy-400">Total vs. Failed</span>
          </div>
          {loading ? (
            <div className="h-48 flex items-center justify-center text-navy-400 text-sm">Loading…</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={dailyImports} barSize={22} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                <Bar dataKey="count"  name="Uploaded" fill="#1b6df5" radius={[4,4,0,0]} />
                <Bar dataKey="failed" name="Failed"   fill="#ef4444" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* File type pie */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4">By File Type</h3>
          {byFileType.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-navy-400 text-sm">No uploads yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byFileType} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {byFileType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Extraction status + recent failed */}
      <div className="grid grid-cols-2 gap-5">
        {/* Extraction pipeline status */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4 flex items-center gap-2">
            <BarChart2 size={15} className="text-primary-600" />Extraction Pipeline Status
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Extracted',  count: extractionStats.extracted,  color: 'bg-success-500' },
              { label: 'Processing', count: extractionStats.processing, color: 'bg-blue-500' },
              { label: 'Pending',    count: extractionStats.pending,    color: 'bg-amber-400' },
              { label: 'Failed',     count: extractionStats.failed,     color: 'bg-error-500' },
              { label: 'Skipped',    count: extractionStats.skipped,    color: 'bg-navy-300' },
            ].map(s => {
              const total = uploads.length || 1;
              const pct = Math.round((s.count / total) * 100);
              return (
                <div key={s.label} className="space-y-1">
                  <div className="flex justify-between text-xs text-navy-600">
                    <span>{s.label}</span>
                    <span className="font-semibold">{s.count} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-navy-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${s.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent failed imports */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900 flex items-center gap-2">
              <AlertTriangle size={15} className="text-error-600" />Recent Failures
            </h3>
            <Link to="/benchmarks/file-ingestion" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {recentFailed.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle size={28} className="text-success-400 mb-2" />
              <p className="text-sm font-semibold text-navy-700">No failures</p>
              <p className="text-xs text-navy-400">All recent imports processed successfully</p>
            </div>
          ) : (
            <div className="divide-y divide-navy-50">
              {recentFailed.map(u => (
                <div key={u.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy-800 truncate">{u.report_name}</p>
                    <p className="text-xs text-navy-400">{u.source_name} · {u.file_type.toUpperCase()}</p>
                    {u.extraction_error && (
                      <p className="text-xs text-error-600 mt-0.5 truncate">{u.extraction_error}</p>
                    )}
                  </div>
                  <span className="text-xs text-navy-400 shrink-0">{timeAgo(u.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Workflow status grid */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-navy-900">Ingestion Workflow Status</h3>
          <Link to="/benchmarks/ingestion-workflow" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
            Manage workflows <ArrowRight size={11} />
          </Link>
        </div>
        <div className="grid grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: 'Uploaded',   count: wfStats?.uploaded   ?? 0, color: 'text-blue-700',    bg: 'bg-blue-50',    border: 'border-blue-200' },
            { label: 'Processing', count: wfStats?.processing ?? 0, color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200' },
            { label: 'Extracted',  count: wfStats?.extracted  ?? 0, color: 'text-cyan-700',    bg: 'bg-cyan-50',    border: 'border-cyan-200' },
            { label: 'Reviewing',  count: wfStats?.reviewing  ?? 0, color: 'text-purple-700',  bg: 'bg-purple-50',  border: 'border-purple-200' },
            { label: 'Approved',   count: wfStats?.approved   ?? 0, color: 'text-success-700', bg: 'bg-success-50', border: 'border-success-200' },
            { label: 'Rejected',   count: wfStats?.rejected   ?? 0, color: 'text-error-700',   bg: 'bg-error-50',   border: 'border-error-200' },
            { label: 'Archived',   count: wfStats?.archived   ?? 0, color: 'text-navy-600',    bg: 'bg-navy-50',    border: 'border-navy-200' },
          ].map(s => (
            <div key={s.label} className={`rounded-xl p-3 text-center border ${s.bg} ${s.border}`}>
              <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-xs text-navy-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent uploads table */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-navy-50 flex items-center justify-between">
          <h3 className="font-bold text-navy-900">Recent Uploads</h3>
          <Link to="/benchmarks/file-ingestion" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
            View all <ArrowRight size={11} />
          </Link>
        </div>
        {loading ? (
          <div className="p-10 text-center text-navy-400 text-sm">Loading uploads…</div>
        ) : uploads.length === 0 ? (
          <div className="p-10 text-center">
            <Upload size={28} className="text-navy-300 mx-auto mb-2" />
            <p className="text-sm text-navy-500">No uploads yet</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Report</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Source</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Upload</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Extraction</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Records</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {uploads.slice(0, 10).map(u => (
                <tr key={u.id} className="hover:bg-navy-50/40 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-navy-900 leading-tight">{u.report_name}</p>
                    {u.report_year && <p className="text-xs text-navy-400">{u.report_year}</p>}
                  </td>
                  <td className="px-4 py-3 text-navy-600">{u.source_name}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono bg-navy-100 px-1.5 py-0.5 rounded text-navy-600">{u.file_type.toUpperCase()}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <StatusDot status={u.upload_status} />
                      <span className="text-xs text-navy-600 capitalize">{u.upload_status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <StatusDot status={u.extraction_status} />
                      <span className="text-xs text-navy-600 capitalize">{u.extraction_status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-600 font-mono">{u.extracted_records ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-navy-400">{timeAgo(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { to: '/benchmarks/file-ingestion',   icon: Upload,     label: 'File Ingestion',     desc: 'Upload & manage source files' },
          { to: '/benchmarks/ingestion-workflow', icon: GitBranch, label: 'Workflow Engine',   desc: '10-step pipeline management' },
          { to: '/benchmarks/import-staging',    icon: Inbox,      label: 'Import Staging',    desc: 'Review staged records' },
          { to: '/benchmarks/quality-engine',    icon: ShieldAlert,label: 'Quality Engine',    desc: 'Data quality checks' },
        ].map(l => {
          const Icon = l.icon;
          return (
            <Link key={l.to} to={l.to} className="card p-4 flex items-center gap-3 hover:shadow-md transition-shadow group">
              <div className="p-2.5 rounded-xl bg-navy-100 group-hover:bg-primary-100 transition-colors">
                <Icon size={18} className="text-navy-500 group-hover:text-primary-600 transition-colors" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-navy-900 text-sm">{l.label}</p>
                <p className="text-xs text-navy-400 leading-tight">{l.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </PageWrapper>
  );
}
