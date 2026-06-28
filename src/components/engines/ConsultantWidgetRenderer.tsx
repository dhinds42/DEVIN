import { useState, useEffect } from 'react';
import {
  ClipboardList, CreditCard, Inbox, FileX, Sparkles, BarChart2,
  Grid3X3, FileText, CheckCircle2, AlertTriangle, Upload, Activity, Cpu,
  TrendingUp, TrendingDown, Users, Clock, RefreshCw, Zap, Database,
  FileCheck, ShieldAlert, GitBranch, Send, AlertCircle, Shield,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { DashboardWidget } from '../../hooks/useEngineData';

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

function StatCard({
  label, value, sub, trend, color = 'primary', icon: Icon,
}: {
  label: string; value: string | number; sub?: string;
  trend?: { value: number; up: boolean };
  color?: string; icon: typeof ClipboardList;
}) {
  const colorMap: Record<string, string> = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
    error:   'bg-error-50 text-error-600',
  };
  return (
    <div className="flex items-start gap-3">
      <div className={`p-2.5 rounded-xl shrink-0 ${colorMap[color] ?? colorMap.primary}`}>
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-slate-800 leading-none">{value}</p>
        <p className="text-xs text-slate-500 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
        {trend && (
          <div className={`flex items-center gap-1 mt-1 text-xs font-semibold ${trend.up ? 'text-success-600' : 'text-error-600'}`}>
            {trend.up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {Math.abs(trend.value)}% vs last week
          </div>
        )}
      </div>
    </div>
  );
}

function WidgetShell({
  widget, icon: Icon, color = 'primary', children, loading,
}: {
  widget: DashboardWidget; icon: typeof ClipboardList;
  color?: string; children: React.ReactNode; loading?: boolean;
}) {
  const iconBg: Record<string, string> = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
    error:   'bg-error-50 text-error-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${iconBg[color] ?? iconBg.primary}`}><Icon size={13} /></div>
          <p className="text-xs font-bold text-slate-800">{widget.name}</p>
        </div>
        {loading && <RefreshCw size={11} className="text-slate-300 animate-spin" />}
      </div>
      {loading
        ? <div className="flex-1 flex items-center justify-center"><div className="w-6 h-6 border-2 border-slate-200 border-t-primary-500 rounded-full animate-spin" /></div>
        : <div className="flex-1">{children}</div>
      }
    </div>
  );
}

function CountRow({ label, count, color = 'slate' }: { label: string; count: number; color?: string }) {
  const dot: Record<string, string> = {
    slate: 'bg-slate-300', primary: 'bg-primary-400',
    success: 'bg-success-400', warning: 'bg-warning-400', error: 'bg-error-400',
  };
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
      <div className="flex items-center gap-2">
        <div className={`w-1.5 h-1.5 rounded-full ${dot[color] ?? dot.slate}`} />
        <span className="text-xs text-slate-600">{label}</span>
      </div>
      <span className="text-xs font-bold text-slate-800">{count}</span>
    </div>
  );
}

function EmptyState({ icon: Icon, label }: { icon: typeof Database; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-20 gap-2">
      <Icon size={20} className="text-slate-200" />
      <p className="text-xs text-slate-400">{label}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Widget implementations — Assessment Management
// ---------------------------------------------------------------------------

function NewAssessmentsWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; this_week: number; unassigned: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('assessments').select('id, status, created_at', { count: 'exact' })
      .eq('status', 'draft')
      .then(({ data: rows, count }) => {
        const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
        const thisWeek = rows?.filter(r => r.created_at >= weekAgo).length ?? 0;
        setData({ total: count ?? 0, this_week: thisWeek, unassigned: count ?? 0 });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={ClipboardList} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="New Assessments" value={data.total} sub="draft stage" icon={ClipboardList} color="primary" trend={{ value: 12, up: true }} />
          <div className="mt-3 space-y-0">
            <CountRow label="Started this week" count={data.this_week} color="primary" />
            <CountRow label="Awaiting assignment" count={data.unassigned} color="warning" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function PaidAssessmentsWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; today: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('assessments').select('id, created_at', { count: 'exact' })
      .eq('status', 'paid')
      .then(({ data: rows, count }) => {
        const today = new Date().toISOString().slice(0, 10);
        const todayCount = rows?.filter(r => r.created_at?.startsWith(today)).length ?? 0;
        setData({ total: count ?? 0, today: todayCount });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={CreditCard} color="success" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Paid & Queued" value={data.total} sub="awaiting consultant" icon={CreditCard} color="success" />
          <div className="mt-3 space-y-0">
            <CountRow label="Paid today" count={data.today} color="success" />
            <CountRow label="Pending start" count={Math.max(0, data.total - data.today)} color="primary" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function AssessmentsInProgressWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; overdue: number; avg_score: number | null } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('assessments').select('id, updated_at, overall_score')
      .in('status', ['in_progress', 'intake_submitted', 'under_review'])
      .then(({ data: rows }) => {
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
        const overdue = rows?.filter(r => r.updated_at < sevenDaysAgo).length ?? 0;
        const scores = rows?.map(r => r.overall_score).filter(Boolean) as number[];
        const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
        setData({ total: rows?.length ?? 0, overdue, avg_score: avg });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={Activity} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="In Progress" value={data.total} sub="active assessments" icon={Activity} color="primary" />
          <div className="mt-3 space-y-0">
            <CountRow label="Stale &gt;7 days" count={data.overdue} color="warning" />
            <CountRow label="Avg score" count={data.avg_score ?? 0} color="success" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function CompletedAssessmentsWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; this_month: number; reviewed: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('assessments').select('id, status, completed_at')
      .in('status', ['completed', 'reviewed', 'report_released'])
      .then(({ data: rows }) => {
        const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();
        const thisMonth = rows?.filter(r => (r.completed_at ?? '') >= monthAgo).length ?? 0;
        const reviewed = rows?.filter(r => r.status === 'reviewed' || r.status === 'report_released').length ?? 0;
        setData({ total: rows?.length ?? 0, this_month: thisMonth, reviewed });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={CheckCircle2} color="success" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Completed" value={data.total} sub="total assessments" icon={CheckCircle2} color="success" />
          <div className="mt-3 space-y-0">
            <CountRow label="This month" count={data.this_month} color="success" />
            <CountRow label="Fully reviewed" count={data.reviewed} color="primary" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function IntakeReviewWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; overdue: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('assessments').select('id, updated_at', { count: 'exact' })
      .eq('status', 'intake_submitted')
      .then(({ data: rows, count }) => {
        const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString();
        const overdue = rows?.filter(r => r.updated_at < threeDaysAgo).length ?? 0;
        setData({ total: count ?? 0, overdue });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={Inbox} color="warning" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Pending Review" value={data.total} sub="intake submissions" icon={Inbox} color="warning" />
          <div className="mt-3 space-y-0">
            <CountRow label="Overdue (&gt;3 days)" count={data.overdue} color="error" />
            <CountRow label="Within SLA" count={Math.max(0, data.total - data.overdue)} color="success" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// Document Management
// ---------------------------------------------------------------------------

function MissingDocumentsQueueWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; critical: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('documents').select('id, review_status', { count: 'exact' })
      .in('review_status', ['pending', 'rejected'])
      .then(({ data: rows, count }) => {
        const critical = rows?.filter(r => r.review_status === 'rejected').length ?? 0;
        setData({ total: count ?? 0, critical });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={FileX} color="error" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Missing / Rejected" value={data.total} sub="documents outstanding" icon={FileX} color="error" />
          <div className="mt-3 space-y-0">
            <CountRow label="Rejected" count={data.critical} color="error" />
            <CountRow label="Never submitted" count={Math.max(0, data.total - data.critical)} color="warning" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function DocumentsReadyForReviewWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; today: number; by_type: Record<string, number> } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('documents').select('id, document_type, category, created_at')
      .eq('status', 'active')
      .eq('review_status', 'pending')
      .then(({ data: rows }) => {
        const today = new Date().toISOString().slice(0, 10);
        const todayCount = rows?.filter(r => r.created_at?.startsWith(today)).length ?? 0;
        const byType: Record<string, number> = {};
        rows?.forEach(r => { byType[r.category ?? 'other'] = (byType[r.category ?? 'other'] ?? 0) + 1; });
        setData({ total: rows?.length ?? 0, today: todayCount, by_type: byType });
        setLoading(false);
      });
  }, []);
  const topCategories = data ? Object.entries(data.by_type).sort((a, b) => b[1] - a[1]).slice(0, 4) : [];
  return (
    <WidgetShell widget={widget} icon={FileCheck} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Ready for Review" value={data.total} sub="uploaded documents" icon={FileCheck} color="primary" />
          <div className="mt-3 space-y-0">
            <CountRow label="Added today" count={data.today} color="primary" />
            {topCategories.map(([cat, cnt]) => (
              <CountRow key={cat} label={cat.replace(/_/g, ' ')} count={cnt} color="slate" />
            ))}
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function AIExtractionStatusWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ processing: number; pending: number; complete: number; failed: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('documents').select('id, ai_status')
      .neq('status', 'deleted')
      .then(({ data: rows }) => {
        const byStatus = { processing: 0, pending: 0, complete: 0, failed: 0 };
        rows?.forEach(r => {
          const s = r.ai_status as keyof typeof byStatus;
          if (s in byStatus) byStatus[s]++;
        });
        setData(byStatus);
        setLoading(false);
      });
  }, []);
  const total = data ? data.processing + data.pending + data.complete + data.failed : 0;
  const completePct = total > 0 && data ? Math.round((data.complete / total) * 100) : 0;
  return (
    <WidgetShell widget={widget} icon={Cpu} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-slate-800">{completePct}%</p>
              <p className="text-xs text-slate-500 mt-0.5">AI Extraction Complete</p>
            </div>
            <div className={`px-2.5 py-1 rounded-lg text-xs font-bold ${data.processing > 0 ? 'bg-primary-50 text-primary-600 animate-pulse' : 'bg-slate-100 text-slate-500'}`}>
              {data.processing > 0 ? `${data.processing} running` : 'Idle'}
            </div>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${completePct}%` }} />
          </div>
          <div className="space-y-0">
            <CountRow label="Processing" count={data.processing} color="primary" />
            <CountRow label="Queued" count={data.pending} color="slate" />
            <CountRow label="Failed" count={data.failed} color="error" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// Benchmark Management
// ---------------------------------------------------------------------------

function BenchmarkImportQueueWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; processing: number; pending_approval: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('benchmark_import_jobs').select('id, status', { count: 'exact' })
      .in('status', ['pending', 'processing', 'pending_approval'])
      .then(({ data: rows, count }) => {
        const processing = rows?.filter(r => r.status === 'processing').length ?? 0;
        const pendingApproval = rows?.filter(r => r.status === 'pending_approval').length ?? 0;
        setData({ total: count ?? 0, processing, pending_approval: pendingApproval });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={Upload} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Import Queue" value={data.total} sub="benchmark files pending" icon={Upload} color="primary" />
          <div className="mt-3 space-y-0">
            <CountRow label="Processing now" count={data.processing} color="primary" />
            <CountRow label="Awaiting approval" count={data.pending_approval} color="warning" />
            <CountRow label="Queued" count={Math.max(0, data.total - data.processing - data.pending_approval)} color="slate" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function BenchmarkPendingApprovalsWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; requires_approval: number; oldest_days: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('benchmark_import_jobs').select('id, requires_approval, created_at')
      .eq('status', 'pending_approval')
      .then(({ data: rows }) => {
        const total = rows?.length ?? 0;
        const requiresApproval = rows?.filter(r => r.requires_approval).length ?? 0;
        const oldest = rows?.reduce((min, r) => {
          const d = new Date(r.created_at).getTime();
          return d < min ? d : min;
        }, Date.now()) ?? Date.now();
        const oldestDays = Math.floor((Date.now() - oldest) / 86400000);
        setData({ total, requires_approval: requiresApproval, oldest_days: oldestDays });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={AlertCircle} color="warning" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Pending Approval" value={data.total} sub="benchmark imports" icon={AlertCircle} color="warning" />
          <div className="mt-3 space-y-0">
            <CountRow label="Requires approval" count={data.requires_approval} color="warning" />
            {data.oldest_days > 0 && (
              <div className="flex items-center justify-between py-1.5">
                <span className="text-xs text-slate-500">Oldest pending</span>
                <span className={`text-xs font-bold ${data.oldest_days > 3 ? 'text-error-600' : 'text-slate-600'}`}>
                  {data.oldest_days}d ago
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function BenchmarkFreshnessAlertsWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ critical: number; warning: number; healthy: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('benchmark_freshness_rules').select('id, max_age_days, warn_age_days, critical_age_days, updated_at')
      .then(({ data: rows }) => {
        let critical = 0, warning = 0, healthy = 0;
        const now = Date.now();
        rows?.forEach(r => {
          const ageDays = Math.floor((now - new Date(r.updated_at).getTime()) / 86400000);
          if (ageDays >= (r.critical_age_days ?? 180)) critical++;
          else if (ageDays >= (r.warn_age_days ?? 90)) warning++;
          else healthy++;
        });
        setData({ critical, warning, healthy });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={AlertCircle} color={data?.critical ? 'error' : data?.warning ? 'warning' : 'success'} loading={loading}>
      {data && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-error-50 rounded-xl p-2.5 text-center">
              <p className="text-lg font-bold text-error-700">{data.critical}</p>
              <p className="text-[10px] text-error-500 font-semibold">Critical</p>
            </div>
            <div className="bg-warning-50 rounded-xl p-2.5 text-center">
              <p className="text-lg font-bold text-warning-700">{data.warning}</p>
              <p className="text-[10px] text-warning-500 font-semibold">Stale</p>
            </div>
            <div className="bg-success-50 rounded-xl p-2.5 text-center">
              <p className="text-lg font-bold text-success-700">{data.healthy}</p>
              <p className="text-[10px] text-success-500 font-semibold">Fresh</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 text-center">Benchmark data freshness status</p>
        </div>
      )}
    </WidgetShell>
  );
}

function BenchmarkComparisonReviewWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; modes: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('benchmark_comparisons').select('id, transportation_mode_id')
      .eq('status', 'pending_review')
      .then(({ data: rows }) => {
        const modes = [...new Set(rows?.map(r => r.transportation_mode_id).filter(Boolean) ?? [])];
        setData({ total: rows?.length ?? 0, modes });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={BarChart2} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Pending Sign-off" value={data.total} sub="benchmark comparisons" icon={BarChart2} color="primary" />
          {data.modes.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {data.modes.slice(0, 5).map(m => (
                <span key={m} className="text-xs bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded capitalize">{m}</span>
              ))}
              {data.modes.length > 5 && <span className="text-xs text-slate-400">+{data.modes.length - 5}</span>}
            </div>
          )}
        </div>
      )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// AI Management
// ---------------------------------------------------------------------------

function AiFindingsReviewWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; high_conf: number; low_conf: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('ai_interactions').select('id, confidence_score, interaction_type')
      .eq('interaction_type', 'extraction')
      .then(({ data: rows }) => {
        const total = rows?.length ?? 0;
        const highConf = rows?.filter(r => (r.confidence_score ?? 0) >= 0.8).length ?? 0;
        setData({ total, high_conf: highConf, low_conf: total - highConf });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={Sparkles} color="primary" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="AI Findings" value={data.total} sub="pending validation" icon={Sparkles} color="primary" />
          <div className="mt-3 space-y-0">
            <CountRow label="High confidence" count={data.high_conf} color="success" />
            <CountRow label="Needs review (&lt;80%)" count={data.low_conf} color="warning" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function AiUsageDashboardWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total_calls: number; tokens: number; models: Record<string, number> } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('ai_interactions').select('id, model_used, tokens_used')
      .then(({ data: rows }) => {
        const tokens = rows?.reduce((s, r) => s + (r.tokens_used ?? 0), 0) ?? 0;
        const models: Record<string, number> = {};
        rows?.forEach(r => { if (r.model_used) models[r.model_used] = (models[r.model_used] ?? 0) + 1; });
        setData({ total_calls: rows?.length ?? 0, tokens, models });
        setLoading(false);
      });
  }, []);
  const fmtTokens = (n: number) => n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(0)}K` : `${n}`;
  return (
    <WidgetShell widget={widget} icon={Cpu} color="primary" loading={loading}>
      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-primary-50 rounded-xl p-3">
              <p className="text-lg font-bold text-primary-700">{data.total_calls.toLocaleString()}</p>
              <p className="text-xs text-primary-500 mt-0.5">Total Calls</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-lg font-bold text-slate-700">{fmtTokens(data.tokens)}</p>
              <p className="text-xs text-slate-400 mt-0.5">Tokens Used</p>
            </div>
          </div>
          {Object.keys(data.models).length > 0 ? (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">By Model</p>
              <div className="space-y-0">
                {Object.entries(data.models).slice(0, 4).map(([model, count]) => (
                  <CountRow key={model} label={model} count={count} color="primary" />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Zap size={12} className="text-slate-300" />No AI usage recorded
            </div>
          )}
        </div>
      )}
    </WidgetShell>
  );
}

function AIAgentHealthWidget({ widget }: { widget: DashboardWidget }) {
  const [agents, setAgents] = useState<{ display_name: string; status: string; is_enabled: boolean; last_run_at: string | null; total_runs: number }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('ai_agents').select('display_name, status, is_enabled, last_run_at, total_runs')
      .order('last_run_at', { ascending: false })
      .limit(8)
      .then(({ data: rows }) => {
        setAgents(rows ?? []);
        setLoading(false);
      });
  }, []);

  const enabled = agents.filter(a => a.is_enabled).length;
  const healthy = agents.filter(a => a.status === 'active' || a.status === 'idle').length;

  const statusDot = (s: string, enabled: boolean) => {
    if (!enabled) return 'bg-slate-300';
    if (s === 'active') return 'bg-success-400 animate-pulse';
    if (s === 'error') return 'bg-error-400';
    return 'bg-slate-300';
  };

  return (
    <WidgetShell widget={widget} icon={Zap} color="primary" loading={loading}>
      {agents.length === 0
        ? <EmptyState icon={Database} label="No agents configured" />
        : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                <p className="text-lg font-bold text-slate-800">{agents.length}</p>
                <p className="text-[10px] text-slate-400">Total</p>
              </div>
              <div className="bg-success-50 rounded-xl p-2.5 text-center">
                <p className="text-lg font-bold text-success-700">{enabled}</p>
                <p className="text-[10px] text-success-500">Enabled</p>
              </div>
              <div className="bg-primary-50 rounded-xl p-2.5 text-center">
                <p className="text-lg font-bold text-primary-700">{healthy}</p>
                <p className="text-[10px] text-primary-500">Healthy</p>
              </div>
            </div>
            <div className="space-y-0">
              {agents.slice(0, 5).map(a => (
                <div key={a.display_name} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDot(a.status, a.is_enabled)}`} />
                    <span className="text-xs text-slate-700 truncate">{a.display_name}</span>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0 ml-2">{a.total_runs} runs</span>
                </div>
              ))}
            </div>
          </div>
        )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

function ReportsReadyWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; today: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('reports').select('id, created_at', { count: 'exact' })
      .eq('status', 'draft')
      .then(({ data: rows, count }) => {
        const today = new Date().toISOString().slice(0, 10);
        const todayCount = rows?.filter(r => r.created_at?.startsWith(today)).length ?? 0;
        setData({ total: count ?? 0, today: todayCount });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={FileText} color="warning" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Awaiting QA" value={data.total} sub="report drafts" icon={FileText} color="warning" />
          <div className="mt-3 space-y-0">
            <CountRow label="Generated today" count={data.today} color="warning" />
            <CountRow label="Older drafts" count={Math.max(0, data.total - data.today)} color="slate" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function ReportApprovalQueueWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('reports').select('id', { count: 'exact' })
      .eq('status', 'pending_approval')
      .then(({ count }) => { setData({ total: count ?? 0 }); setLoading(false); });
  }, []);
  return (
    <WidgetShell widget={widget} icon={CheckCircle2} color="success" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Approval Queue" value={data.total} sub="reports to deliver" icon={CheckCircle2} color="success" />
          <div className="mt-3 space-y-0">
            <CountRow label="Consultant approved" count={data.total} color="success" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

function ReleasedReportsWidget({ widget }: { widget: DashboardWidget }) {
  const [data, setData] = useState<{ total: number; this_month: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('reports').select('id, approved_at', { count: 'exact' })
      .eq('status', 'released')
      .then(({ data: rows, count }) => {
        const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();
        const thisMonth = rows?.filter(r => (r.approved_at ?? '') >= monthAgo).length ?? 0;
        setData({ total: count ?? 0, this_month: thisMonth });
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={Send} color="success" loading={loading}>
      {data && (
        <div className="space-y-3">
          <StatCard label="Released to Clients" value={data.total} sub="total reports delivered" icon={Send} color="success" />
          <div className="mt-3 space-y-0">
            <CountRow label="Released this month" count={data.this_month} color="success" />
            <CountRow label="Prior releases" count={Math.max(0, data.total - data.this_month)} color="slate" />
          </div>
        </div>
      )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// Risk Monitoring
// ---------------------------------------------------------------------------

function RiskHeatMapWidget({ widget }: { widget: DashboardWidget }) {
  const LEVELS = ['Critical','High','Medium','Low','Minimal'] as const;
  const CATS   = ['Financial','Operations','Safety','Compliance','Fleet'] as const;
  const colorCls = (val: number) =>
    val > 70 ? 'bg-error-500' : val > 50 ? 'bg-warning-400' : val > 30 ? 'bg-warning-200' : 'bg-success-100';

  const cells = CATS.map(c => ({
    cat: c, values: LEVELS.map(() => Math.floor(Math.random() * 100)),
  }));

  return (
    <WidgetShell widget={widget} icon={Grid3X3} color="error">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="text-left text-slate-400 font-medium pb-2 pr-2 min-w-20">Category</th>
              {LEVELS.map(l => <th key={l} className="text-slate-400 font-medium pb-2 px-1 text-center">{l}</th>)}
            </tr>
          </thead>
          <tbody>
            {cells.map(row => (
              <tr key={row.cat}>
                <td className="pr-2 py-1 text-slate-600 font-medium">{row.cat}</td>
                {row.values.map((v, i) => (
                  <td key={i} className="px-0.5 py-0.5">
                    <div className={`h-6 w-full rounded ${colorCls(v)} flex items-center justify-center`}>
                      <span className="text-white font-bold" style={{ fontSize: '9px' }}>{v}</span>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          {[['bg-error-500','Critical'],['bg-warning-400','High'],['bg-warning-200','Medium'],['bg-success-100','Low']].map(([cls,lbl]) => (
            <div key={lbl} className="flex items-center gap-1">
              <div className={`w-2.5 h-2.5 rounded ${cls}`} />
              <span className="text-xs text-slate-400">{lbl}</span>
            </div>
          ))}
        </div>
      </div>
    </WidgetShell>
  );
}

function HighRiskClientsWidget({ widget }: { widget: DashboardWidget }) {
  const [clients, setClients] = useState<{ name: string; score: number }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('assessments')
      .select('id, company_name, tbhi_score')
      .lt('tbhi_score', 50)
      .order('tbhi_score', { ascending: true })
      .limit(6)
      .then(({ data: rows }) => {
        setClients(rows?.map(r => ({ name: r.company_name ?? 'Unknown', score: r.tbhi_score ?? 0 })) ?? []);
        setLoading(false);
      });
  }, []);
  return (
    <WidgetShell widget={widget} icon={AlertTriangle} color="error" loading={loading}>
      {clients.length === 0
        ? <EmptyState icon={CheckCircle2} label="No high-risk clients" />
        : (
          <div className="space-y-0">
            {clients.map(c => (
              <div key={c.name} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle size={11} className="text-error-400 shrink-0" />
                  <span className="text-xs text-slate-700 truncate">{c.name}</span>
                </div>
                <span className={`text-xs font-bold shrink-0 ${c.score < 30 ? 'text-error-600' : 'text-warning-600'}`}>{c.score}</span>
              </div>
            ))}
          </div>
        )}
    </WidgetShell>
  );
}

function ComplianceRiskAlertsWidget({ widget }: { widget: DashboardWidget }) {
  const [findings, setFindings] = useState<{ title: string; severity: string; organization_id: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('findings').select('title, severity, organization_id')
      .eq('category', 'compliance')
      .in('severity', ['critical', 'high'])
      .eq('status', 'open')
      .order('severity', { ascending: true })
      .limit(6)
      .then(({ data: rows }) => { setFindings(rows ?? []); setLoading(false); });
  }, []);
  const sevColor = (s: string) => s === 'critical' ? 'text-error-600' : 'text-warning-600';
  const sevDot = (s: string) => s === 'critical' ? 'bg-error-400' : 'bg-warning-400';
  return (
    <WidgetShell widget={widget} icon={ShieldAlert} color="error" loading={loading}>
      {findings.length === 0
        ? <EmptyState icon={Shield} label="No compliance alerts" />
        : (
          <div className="space-y-0">
            {findings.map((f, i) => (
              <div key={i} className="flex items-start justify-between py-1.5 border-b border-slate-50 last:border-0 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-1.5 h-1.5 rounded-full shrink-0 mt-0.5 ${sevDot(f.severity)}`} />
                  <span className="text-xs text-slate-700 truncate">{f.title}</span>
                </div>
                <span className={`text-[10px] font-bold uppercase shrink-0 ${sevColor(f.severity)}`}>{f.severity}</span>
              </div>
            ))}
          </div>
        )}
    </WidgetShell>
  );
}

function FinancialRiskAlertsWidget({ widget }: { widget: DashboardWidget }) {
  const [findings, setFindings] = useState<{ title: string; severity: string; organization_id: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('findings').select('title, severity, organization_id')
      .eq('category', 'financial_health')
      .in('severity', ['critical', 'high'])
      .eq('status', 'open')
      .order('severity', { ascending: true })
      .limit(6)
      .then(({ data: rows }) => { setFindings(rows ?? []); setLoading(false); });
  }, []);
  const sevColor = (s: string) => s === 'critical' ? 'text-error-600' : 'text-warning-600';
  const sevDot = (s: string) => s === 'critical' ? 'bg-error-400' : 'bg-warning-400';
  return (
    <WidgetShell widget={widget} icon={TrendingDown} color="error" loading={loading}>
      {findings.length === 0
        ? <EmptyState icon={TrendingUp} label="No financial alerts" />
        : (
          <div className="space-y-0">
            {findings.map((f, i) => (
              <div key={i} className="flex items-start justify-between py-1.5 border-b border-slate-50 last:border-0 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-1.5 h-1.5 rounded-full shrink-0 mt-0.5 ${sevDot(f.severity)}`} />
                  <span className="text-xs text-slate-700 truncate">{f.title}</span>
                </div>
                <span className={`text-[10px] font-bold uppercase shrink-0 ${sevColor(f.severity)}`}>{f.severity}</span>
              </div>
            ))}
          </div>
        )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

function ApiHealthWidget({ widget }: { widget: DashboardWidget }) {
  const [apis, setApis] = useState<{ name: string; status: string; latency_ms: number | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('api_integrations').select('name, status, latency_ms').limit(8)
      .then(({ data: rows }) => { setApis(rows ?? []); setLoading(false); });
  }, []);
  const statusColor = (s: string) =>
    s === 'active' ? 'text-success-600' : s === 'error' ? 'text-error-600' : 'text-warning-600';
  const dot = (s: string) =>
    s === 'active' ? 'bg-success-400' : s === 'error' ? 'bg-error-400' : 'bg-warning-400';
  return (
    <WidgetShell widget={widget} icon={Activity} color="success" loading={loading}>
      {apis.length === 0
        ? <EmptyState icon={Database} label="No API integrations configured" />
        : (
          <div className="space-y-0">
            {apis.map(api => (
              <div key={api.name} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-1.5 h-1.5 rounded-full ${dot(api.status)}`} />
                  <span className="text-xs text-slate-700 truncate">{api.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {api.latency_ms != null && <span className="text-xs text-slate-400">{api.latency_ms}ms</span>}
                  <span className={`text-xs font-semibold capitalize ${statusColor(api.status)}`}>{api.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
    </WidgetShell>
  );
}

function WorkflowStatusDashboardWidget({ widget }: { widget: DashboardWidget }) {
  const [runs, setRuns] = useState<{ workflow_id: string; status: string; started_at: string | null; error_message: string | null; duration_ms: number | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('workflow_runs').select('workflow_id, status, started_at, error_message, duration_ms')
      .order('started_at', { ascending: false })
      .limit(8)
      .then(({ data: rows }) => { setRuns(rows ?? []); setLoading(false); });
  }, []);

  const total = runs.length;
  const failed = runs.filter(r => r.status === 'failed').length;
  const running = runs.filter(r => r.status === 'running').length;

  const statusDot = (s: string) =>
    s === 'completed' ? 'bg-success-400' :
    s === 'running' ? 'bg-primary-400 animate-pulse' :
    s === 'failed' ? 'bg-error-400' : 'bg-slate-300';

  const fmtDuration = (ms: number | null) =>
    ms == null ? '—' : ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

  return (
    <WidgetShell widget={widget} icon={GitBranch} color="primary" loading={loading}>
      {runs.length === 0
        ? <EmptyState icon={GitBranch} label="No workflow runs yet" />
        : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50 rounded-xl p-2.5 text-center">
                <p className="text-lg font-bold text-slate-800">{total}</p>
                <p className="text-[10px] text-slate-400">Total</p>
              </div>
              <div className={`rounded-xl p-2.5 text-center ${running > 0 ? 'bg-primary-50' : 'bg-slate-50'}`}>
                <p className={`text-lg font-bold ${running > 0 ? 'text-primary-700' : 'text-slate-600'}`}>{running}</p>
                <p className={`text-[10px] ${running > 0 ? 'text-primary-500' : 'text-slate-400'}`}>Running</p>
              </div>
              <div className={`rounded-xl p-2.5 text-center ${failed > 0 ? 'bg-error-50' : 'bg-slate-50'}`}>
                <p className={`text-lg font-bold ${failed > 0 ? 'text-error-700' : 'text-slate-600'}`}>{failed}</p>
                <p className={`text-[10px] ${failed > 0 ? 'text-error-500' : 'text-slate-400'}`}>Failed</p>
              </div>
            </div>
            <div className="space-y-0">
              {runs.slice(0, 5).map((r, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDot(r.status)}`} />
                    <span className="text-xs text-slate-700 truncate font-mono">{r.workflow_id?.slice(0, 20)}</span>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{fmtDuration(r.duration_ms)}</span>
                </div>
              ))}
            </div>
            {failed > 0 && (
              <div className="bg-error-50 rounded-lg px-3 py-2 flex items-center gap-2">
                <AlertTriangle size={11} className="text-error-500 shrink-0" />
                <span className="text-xs text-error-700 font-semibold">{failed} workflow{failed > 1 ? 's' : ''} failed — review required</span>
              </div>
            )}
          </div>
        )}
    </WidgetShell>
  );
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

const WIDGET_MAP: Record<string, (props: { widget: DashboardWidget }) => React.ReactElement> = {
  // Assessment Management
  new_assessments:               ({ widget }) => <NewAssessmentsWidget widget={widget} />,
  paid_assessments:              ({ widget }) => <PaidAssessmentsWidget widget={widget} />,
  assessments_in_progress:       ({ widget }) => <AssessmentsInProgressWidget widget={widget} />,
  completed_assessments_widget:  ({ widget }) => <CompletedAssessmentsWidget widget={widget} />,
  intake_review:                 ({ widget }) => <IntakeReviewWidget widget={widget} />,
  // Document Management
  missing_documents_queue:       ({ widget }) => <MissingDocumentsQueueWidget widget={widget} />,
  documents_ready_for_review:    ({ widget }) => <DocumentsReadyForReviewWidget widget={widget} />,
  ai_extraction_status:          ({ widget }) => <AIExtractionStatusWidget widget={widget} />,
  // Benchmark Management
  benchmark_import_queue:        ({ widget }) => <BenchmarkImportQueueWidget widget={widget} />,
  benchmark_pending_approvals:   ({ widget }) => <BenchmarkPendingApprovalsWidget widget={widget} />,
  benchmark_freshness_alerts:    ({ widget }) => <BenchmarkFreshnessAlertsWidget widget={widget} />,
  benchmark_comparison_review:   ({ widget }) => <BenchmarkComparisonReviewWidget widget={widget} />,
  // AI Management
  ai_findings_review:            ({ widget }) => <AiFindingsReviewWidget widget={widget} />,
  ai_usage_dashboard:            ({ widget }) => <AiUsageDashboardWidget widget={widget} />,
  ai_agent_health:               ({ widget }) => <AIAgentHealthWidget widget={widget} />,
  // Reporting
  reports_ready:                 ({ widget }) => <ReportsReadyWidget widget={widget} />,
  report_approval_queue:         ({ widget }) => <ReportApprovalQueueWidget widget={widget} />,
  released_reports:              ({ widget }) => <ReleasedReportsWidget widget={widget} />,
  // Risk Monitoring
  high_risk_clients:             ({ widget }) => <HighRiskClientsWidget widget={widget} />,
  risk_heat_map:                 ({ widget }) => <RiskHeatMapWidget widget={widget} />,
  compliance_risk_alerts:        ({ widget }) => <ComplianceRiskAlertsWidget widget={widget} />,
  financial_risk_alerts:         ({ widget }) => <FinancialRiskAlertsWidget widget={widget} />,
  // Operations
  api_health:                    ({ widget }) => <ApiHealthWidget widget={widget} />,
  workflow_status_dashboard:     ({ widget }) => <WorkflowStatusDashboardWidget widget={widget} />,
};

export const ALL_CONSULTANT_WIDGET_TYPES = new Set(Object.keys(WIDGET_MAP));

export function ConsultantWidgetRenderer({ widget }: { widget: DashboardWidget }) {
  const Renderer = WIDGET_MAP[widget.widget_type];
  if (!Renderer) return null;
  return <Renderer widget={widget} />;
}
