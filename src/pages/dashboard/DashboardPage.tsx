import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck, AlertTriangle, FileText, CheckCircle2, Clock,
  Brain, FolderOpen, RefreshCw, ChevronRight, Loader2,
  Activity, ArrowRight, Zap, FilePlus, BadgeCheck,
  Eye, TrendingUp, Users, BarChart3, Target, Sparkles, AlertOctagon,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useConsultantDashboard } from '../../hooks/useConsultantDashboard';
import { useAnomalyLogs } from '../../hooks/useAlertEngine';
import type {
  IntakeRow, AssessmentRow, FindingRow, ReportRow, MissingDocOrg,
} from '../../hooks/useConsultantDashboard';
import {
  TRANSPORTATION_MODE_LABELS, ASSESSMENT_CATEGORY_LABELS,
  scoreToColor, scoreToGrade, scoreToLabel, type TransportationMode, type AssessmentCategory,
} from '../../types';

// ── Tab definitions ────────────────────────────────────────────────────────────
type Tab = 'overview' | 'intakes' | 'pending' | 'missing' | 'findings' | 'reports' | 'completed';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'overview',   label: 'Overview',         icon: BarChart3 },
  { id: 'intakes',    label: 'New Intakes',       icon: ClipboardCheck },
  { id: 'pending',    label: 'Pending Review',    icon: Clock },
  { id: 'missing',    label: 'Missing Documents', icon: FolderOpen },
  { id: 'findings',   label: 'AI Findings',       icon: Brain },
  { id: 'reports',    label: 'Reports Ready',     icon: FileText },
  { id: 'completed',  label: 'Completed',         icon: CheckCircle2 },
];

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-error-100 text-error-700 border-error-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-warning-100 text-warning-700 border-warning-200',
  low: 'bg-navy-100 text-navy-600 border-navy-200',
};

const MODE_LABEL = (m: string) =>
  TRANSPORTATION_MODE_LABELS[m as TransportationMode] ?? m.replace(/_/g, ' ');

const CAT_LABEL = (c: string) =>
  ASSESSMENT_CATEGORY_LABELS[c as AssessmentCategory] ?? c.replace(/_/g, ' ');

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ActionBtn({ onClick, loading: busy, icon: Icon, label, variant = 'ghost' }: {
  onClick: () => void; loading?: boolean; icon: React.ElementType;
  label: string; variant?: 'primary' | 'secondary' | 'ghost';
}) {
  const cls =
    variant === 'primary'
      ? 'btn-primary py-1.5 px-3 text-xs gap-1.5'
      : variant === 'secondary'
      ? 'btn-secondary py-1.5 px-3 text-xs gap-1.5'
      : 'btn-ghost py-1.5 px-3 text-xs gap-1.5';
  return (
    <button onClick={onClick} disabled={busy} className={`${cls} flex items-center`}>
      {busy ? <Loader2 size={12} className="animate-spin" /> : <Icon size={12} />}
      {label}
    </button>
  );
}

function EmptyTab({ icon: Icon, title, body }: { icon: React.ElementType; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 bg-navy-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Icon size={28} className="text-navy-300" />
      </div>
      <p className="font-bold text-navy-700">{title}</p>
      <p className="text-sm text-navy-400 mt-1">{body}</p>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const {
    stats, recentIntakes, pendingReviews, inProgressAssessments,
    aiFindings, reportsReady, completedAssessments, missingDocOrgs,
    loading, refetch, triggerAIAnalysis, generateReport, approveReport, markReviewed,
  } = useConsultantDashboard();

  const { openCritical, dashboardFlags, logs: anomalyLogs } = useAnomalyLogs();

  const act = async (key: string, fn: () => Promise<void>) => {
    setLoadingAction(key);
    try { await fn(); } finally { setLoadingAction(null); }
  };

  // Badge counts per tab
  const counts: Record<Tab, number> = {
    overview: 0,
    intakes: recentIntakes.length,
    pending: pendingReviews.length,
    missing: missingDocOrgs.length,
    findings: aiFindings.length,
    reports: reportsReady.length,
    completed: completedAssessments.filter(a => a.status === 'reviewed').length,
  };

  return (
    <div className="flex flex-col min-h-screen bg-navy-50">

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-navy-100 px-6 md:px-8 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Consultant Dashboard</h1>
            <p className="text-navy-500 text-sm mt-0.5">
              Welcome back, {profile?.first_name ?? 'Consultant'} — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => act('refresh', async () => refetch())} disabled={loading}
              className="btn-ghost gap-2 text-sm py-2">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <Link to="/assessments/new" className="btn-primary gap-2 text-sm py-2.5">
              <ClipboardCheck size={15} /> New Assessment
            </Link>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-navy-100 px-6 md:px-8 py-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          <KpiCard icon={Activity}    label="Active"           value={stats.activeAssessments}  color="text-primary-600"  bg="bg-primary-50" />
          <KpiCard icon={Clock}       label="Pending Review"   value={stats.pendingReviews}     color="text-warning-600"  bg="bg-warning-50"  alert={stats.pendingReviews > 0} />
          <KpiCard icon={Sparkles}    label="New Intakes"      value={stats.newIntakes}         color="text-emerald-600"  bg="bg-emerald-50"  alert={stats.newIntakes > 0} />
          <KpiCard icon={Brain}       label="AI Findings"      value={stats.criticalFindings}   color="text-error-600"    bg="bg-error-50"    alert={stats.criticalFindings > 0} />
          <KpiCard icon={FileText}    label="Reports Ready"    value={stats.reportsReady}       color="text-cyan-600"     bg="bg-cyan-50"     alert={stats.reportsReady > 0} />
          <KpiCard icon={FolderOpen}  label="Missing Docs"     value={stats.missingDocOrgs}     color="text-orange-600"   bg="bg-orange-50"   alert={stats.missingDocOrgs > 0} />
          <KpiCard
            icon={TrendingUp}
            label="Avg Score"
            value={stats.avgScore !== null ? stats.avgScore : '—'}
            color={stats.avgScore !== null ? scoreToColor(stats.avgScore) : 'text-navy-400'}
            bg="bg-navy-50"
          />
        </div>
      </div>

      {/* ── Alert / Anomaly Banner ─────────────────────────────────────────── */}
      {(openCritical > 0 || dashboardFlags > 0) && (
        <div className="bg-red-50 border-b border-red-200 px-6 md:px-8 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <AlertOctagon size={16} className="text-red-600 flex-shrink-0 animate-pulse" />
              <div>
                <p className="text-sm font-semibold text-red-800">
                  {openCritical} critical anomal{openCritical === 1 ? 'y' : 'ies'} detected
                  {dashboardFlags > openCritical ? ` · ${dashboardFlags} total flagged for dashboard` : ''}
                </p>
                <p className="text-xs text-red-600">
                  {anomalyLogs.filter(l => l.severity === 'critical' && l.review_status === 'open').slice(0, 3).map(l => l.field_name).join(', ')}
                  {openCritical > 3 ? ` +${openCritical - 3} more` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/engines/alerts')}
              className="flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap"
            >
              <AlertTriangle size={12} />Review Anomalies
            </button>
          </div>
        </div>
      )}

      {/* ── Tab bar ──────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-navy-100 px-6 md:px-8">
        <div className="max-w-7xl mx-auto flex gap-1 overflow-x-auto">
          {TABS.map(t => {
            const Icon = t.icon;
            const cnt = counts[t.id];
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 whitespace-nowrap transition-all ${
                  activeTab === t.id
                    ? 'border-primary-500 text-primary-700'
                    : 'border-transparent text-navy-500 hover:text-navy-800 hover:border-navy-200'
                }`}
              >
                <Icon size={15} />
                {t.label}
                {cnt > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === t.id ? 'bg-primary-100 text-primary-700' : 'bg-navy-100 text-navy-600'
                  }`}>
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Tab content ──────────────────────────────────────────────────── */}
      <div className="flex-1 px-6 md:px-8 py-6 max-w-7xl mx-auto w-full">
        {loading ? (
          <div className="flex items-center justify-center py-24 gap-3">
            <Loader2 size={28} className="text-primary-500 animate-spin" />
            <span className="text-navy-500 font-medium">Loading dashboard…</span>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewTab
                stats={stats}
                intakes={recentIntakes.slice(0, 5)}
                pending={pendingReviews.slice(0, 5)}
                findings={aiFindings.slice(0, 5)}
                missing={missingDocOrgs.slice(0, 5)}
                onTabChange={setActiveTab}
              />
            )}
            {activeTab === 'intakes' && (
              <IntakesTab rows={recentIntakes} />
            )}
            {activeTab === 'pending' && (
              <PendingTab
                rows={pendingReviews}
                loadingAction={loadingAction}
                onMarkReviewed={id => act(`reviewed-${id}`, () => markReviewed(id))}
                onRunAI={(id, orgId) => act(`ai-${id}`, () => triggerAIAnalysis(id, orgId))}
                onGenerateReport={(id, orgId) => act(`rpt-${id}`, () => generateReport(id, orgId))}
              />
            )}
            {activeTab === 'missing' && (
              <MissingDocsTab rows={missingDocOrgs} />
            )}
            {activeTab === 'findings' && (
              <FindingsTab rows={aiFindings} />
            )}
            {activeTab === 'reports' && (
              <ReportsTab
                rows={reportsReady}
                loadingAction={loadingAction}
                onApprove={id => act(`approve-${id}`, () => approveReport(id))}
              />
            )}
            {activeTab === 'completed' && (
              <CompletedTab rows={completedAssessments} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, color, bg, alert }: {
  icon: React.ElementType; label: string; value: number | string;
  color: string; bg: string; alert?: boolean;
}) {
  return (
    <div className={`${bg} rounded-xl p-3 flex items-center gap-3 relative overflow-hidden`}>
      {alert && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-error-500 animate-pulse" />}
      <div className={`p-2 rounded-lg bg-white/60`}>
        <Icon size={16} className={color} />
      </div>
      <div className="min-w-0">
        <p className={`text-xl font-bold ${color} leading-none`}>{value}</p>
        <p className="text-xs text-navy-500 mt-0.5 leading-tight">{label}</p>
      </div>
    </div>
  );
}

// ── Table shell ───────────────────────────────────────────────────────────────
function TableShell({ cols, children }: { cols: string[]; children: React.ReactNode }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-navy-100 bg-navy-50">
              {cols.map(c => (
                <th key={c} className="text-left px-5 py-3 text-xs font-semibold text-navy-500 uppercase tracking-wider whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-50">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-5 py-3.5 ${className}`}>{children}</td>;
}

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab({ stats, intakes, pending, findings, missing, onTabChange }: {
  stats: ReturnType<typeof useConsultantDashboard>['stats'];
  intakes: IntakeRow[];
  pending: AssessmentRow[];
  findings: FindingRow[];
  missing: MissingDocOrg[];
  onTabChange: (t: Tab) => void;
}) {
  // Priority actions = union of most urgent items across views
  const priorityItems: { type: string; label: string; detail: string; severity: 'high' | 'medium' | 'low'; tab: Tab }[] = [
    ...findings.slice(0, 2).map(f => ({
      type: 'AI Finding', label: f.org_name, detail: f.title, severity: 'high' as const, tab: 'findings' as Tab,
    })),
    ...pending.slice(0, 2).map(a => ({
      type: 'Pending Review', label: a.org_name, detail: `${MODE_LABEL(a.transportation_mode)} — awaiting review`, severity: 'medium' as const, tab: 'pending' as Tab,
    })),
    ...missing.slice(0, 2).map(m => ({
      type: 'Missing Docs', label: m.org_name, detail: `${m.missing_types.length} required document${m.missing_types.length > 1 ? 's' : ''} missing`, severity: 'medium' as const, tab: 'missing' as Tab,
    })),
    ...intakes.slice(0, 2).map(i => ({
      type: 'New Intake', label: i.org_name, detail: `${MODE_LABEL(i.transportation_mode)} intake ready for review`, severity: 'low' as const, tab: 'intakes' as Tab,
    })),
  ].slice(0, 8);

  // Status chart data
  const chartData = [
    { label: 'In Progress', value: stats.activeAssessments, color: '#1b6df5' },
    { label: 'Pending Review', value: stats.pendingReviews, color: '#e09c40' },
    { label: 'New Intakes', value: stats.newIntakes, color: '#10b981' },
    { label: 'Missing Docs', value: stats.missingDocOrgs, color: '#f97316' },
    { label: 'Reports Ready', value: stats.reportsReady, color: '#06b6d4' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Priority Actions */}
        <div className="lg:col-span-2 card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-navy-100">
            <h3 className="font-bold text-navy-900 flex items-center gap-2">
              <Target size={16} className="text-error-500" /> Priority Actions
            </h3>
            <span className="text-xs text-navy-400">{priorityItems.length} items</span>
          </div>
          {priorityItems.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 size={28} className="mx-auto text-success-400 mb-2" />
              <p className="text-sm font-semibold text-navy-700">All caught up!</p>
              <p className="text-xs text-navy-400 mt-1">No priority items require attention.</p>
            </div>
          ) : (
            <div className="divide-y divide-navy-50">
              {priorityItems.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5 hover:bg-navy-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                      item.severity === 'high' ? 'bg-error-500' :
                      item.severity === 'medium' ? 'bg-warning-500' : 'bg-navy-300'
                    }`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-navy-400 uppercase tracking-wider">{item.type}</span>
                        <span className="text-sm font-semibold text-navy-900 truncate">{item.label}</span>
                      </div>
                      <p className="text-xs text-navy-500 truncate">{item.detail}</p>
                    </div>
                  </div>
                  <button onClick={() => onTabChange(item.tab)}
                    className="flex items-center gap-1 text-xs text-primary-600 font-semibold hover:text-primary-800 transition-colors flex-shrink-0 ml-4">
                    View <ChevronRight size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity Distribution Chart */}
        <div className="card p-5">
          <h3 className="font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Activity size={15} className="text-primary-500" /> Portfolio Status
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                cursor={{ fill: 'rgba(0,0,0,0.04)' }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {chartData.map(d => (
              <div key={d.label} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: d.color }} />
                <span className="text-xs text-navy-500 truncate">{d.label}</span>
                <span className="text-xs font-bold text-navy-800 ml-auto">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick-view row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <QuickPanel
          title="Recent Intakes" icon={Sparkles} count={intakes.length}
          onSeeAll={() => onTabChange('intakes')} color="emerald"
        >
          {intakes.slice(0, 4).map(i => (
            <QuickRow key={i.id} primary={i.org_name} secondary={MODE_LABEL(i.transportation_mode)}
              right={`${i.section_count}/12`} rightLabel="sections" />
          ))}
        </QuickPanel>

        <QuickPanel
          title="Pending Review" icon={Clock} count={pending.length}
          onSeeAll={() => onTabChange('pending')} color="warning"
        >
          {pending.slice(0, 4).map(a => (
            <QuickRow key={a.id} primary={a.org_name} secondary={MODE_LABEL(a.transportation_mode)}
              right={a.overall_score ? String(a.overall_score) : '—'}
              rightLabel={a.overall_score ? scoreToGrade(a.overall_score) : 'score'} />
          ))}
        </QuickPanel>

        <QuickPanel
          title="AI Findings" icon={Brain} count={aiFindings.length}
          onSeeAll={() => onTabChange('findings')} color="error"
        >
          {aiFindings.slice(0, 4).map(f => (
            <QuickRow key={f.id} primary={f.org_name} secondary={CAT_LABEL(f.category)}
              right={f.severity} rightLabel="severity"
              rightClass={f.severity === 'critical' ? 'text-error-600' : 'text-orange-600'} />
          ))}
        </QuickPanel>
      </div>
    </div>
  );
}

function QuickPanel({ title, icon: Icon, count, onSeeAll, color, children }: {
  title: string; icon: React.ElementType; count: number; onSeeAll: () => void;
  color: string; children: React.ReactNode;
}) {
  const iconColor = {
    emerald: 'text-emerald-600', warning: 'text-warning-600', error: 'text-error-600',
    primary: 'text-primary-600',
  }[color] ?? 'text-navy-500';
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-navy-100">
        <h4 className="font-bold text-navy-900 text-sm flex items-center gap-2">
          <Icon size={14} className={iconColor} /> {title}
          {count > 0 && <span className="bg-navy-100 text-navy-600 text-xs font-bold px-1.5 py-0.5 rounded-full">{count}</span>}
        </h4>
        <button onClick={onSeeAll} className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-0.5">
          See all <ArrowRight size={11} />
        </button>
      </div>
      <div className="divide-y divide-navy-50">
        {count === 0
          ? <div className="px-4 py-4 text-xs text-navy-400 text-center">No items</div>
          : children}
      </div>
    </div>
  );
}

function QuickRow({ primary, secondary, right, rightLabel, rightClass = 'text-navy-700' }: {
  primary: string; secondary: string; right: string; rightLabel: string; rightClass?: string;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 hover:bg-navy-50 transition-colors">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy-800 truncate">{primary}</p>
        <p className="text-xs text-navy-400 truncate capitalize">{secondary}</p>
      </div>
      <div className="text-right ml-3 flex-shrink-0">
        <p className={`text-sm font-bold capitalize ${rightClass}`}>{right}</p>
        <p className="text-xs text-navy-400">{rightLabel}</p>
      </div>
    </div>
  );
}

// ── New Intakes Tab ───────────────────────────────────────────────────────────
function IntakesTab({ rows }: { rows: IntakeRow[] }) {
  if (rows.length === 0) return <EmptyTab icon={ClipboardCheck} title="No new intakes" body="Submitted intake forms will appear here." />;
  return (
    <TableShell cols={['Organization', 'Mode', 'Sections', 'Submitted', 'Actions']}>
      {rows.map(r => (
        <tr key={r.id} className="hover:bg-navy-50/50 transition-colors">
          <Td><span className="font-semibold text-navy-900">{r.org_name}</span></Td>
          <Td><span className="capitalize text-navy-600 text-xs">{MODE_LABEL(r.transportation_mode)}</span></Td>
          <Td>
            <div className="flex items-center gap-2">
              <div className="w-20 h-1.5 bg-navy-100 rounded-full overflow-hidden">
                <div className="h-full bg-primary-500 rounded-full" style={{ width: `${(r.section_count / 12) * 100}%` }} />
              </div>
              <span className="text-xs text-navy-500">{r.section_count}/12</span>
            </div>
          </Td>
          <Td><span className="text-xs text-navy-500">{fmtDate(r.submitted_at)}</span></Td>
          <Td>
            <div className="flex items-center gap-2">
              <Link to="/assessments" className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-800 transition-colors">
                <Eye size={12} /> Review Client
              </Link>
              <Link to="/documents" className="flex items-center gap-1 text-xs font-semibold text-navy-500 hover:text-navy-800 transition-colors">
                <FolderOpen size={12} /> Documents
              </Link>
            </div>
          </Td>
        </tr>
      ))}
    </TableShell>
  );
}

// ── Pending Review Tab ────────────────────────────────────────────────────────
function PendingTab({ rows, loadingAction, onMarkReviewed, onRunAI, onGenerateReport }: {
  rows: AssessmentRow[];
  loadingAction: string | null;
  onMarkReviewed: (id: string) => void;
  onRunAI: (id: string, orgId: string) => void;
  onGenerateReport: (id: string, orgId: string) => void;
}) {
  if (rows.length === 0) return <EmptyTab icon={Clock} title="No pending reviews" body="Completed assessments awaiting review will appear here." />;
  return (
    <TableShell cols={['Organization', 'Mode', 'Score', 'Completed', 'Actions']}>
      {rows.map(r => (
        <tr key={r.id} className="hover:bg-navy-50/50 transition-colors">
          <Td><span className="font-semibold text-navy-900">{r.org_name}</span></Td>
          <Td><span className="text-xs text-navy-600 capitalize">{MODE_LABEL(r.transportation_mode)}</span></Td>
          <Td>
            {r.overall_score !== null ? (
              <div className="flex items-center gap-2">
                <span className={`text-base font-bold ${scoreToColor(r.overall_score)}`}>{r.overall_score}</span>
                <span className="text-xs text-navy-400">{scoreToGrade(r.overall_score)} · {scoreToLabel(r.overall_score)}</span>
              </div>
            ) : <span className="text-xs text-navy-400">—</span>}
          </Td>
          <Td><span className="text-xs text-navy-500">{r.completed_at ? fmtDate(r.completed_at) : '—'}</span></Td>
          <Td>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link to={`/assessments/${r.id}`}>
                <ActionBtn onClick={() => {}} icon={Eye} label="Review" variant="primary" />
              </Link>
              <ActionBtn onClick={() => onRunAI(r.id, r.organization_id)}
                loading={loadingAction === `ai-${r.id}`} icon={Brain} label="Run AI" />
              <ActionBtn onClick={() => onGenerateReport(r.id, r.organization_id)}
                loading={loadingAction === `rpt-${r.id}`} icon={FilePlus} label="Report" />
              <ActionBtn onClick={() => onMarkReviewed(r.id)}
                loading={loadingAction === `reviewed-${r.id}`} icon={BadgeCheck} label="Mark Reviewed" />
            </div>
          </Td>
        </tr>
      ))}
    </TableShell>
  );
}

// ── Missing Documents Tab ─────────────────────────────────────────────────────
function MissingDocsTab({ rows }: { rows: MissingDocOrg[] }) {
  if (rows.length === 0) return <EmptyTab icon={FolderOpen} title="No missing documents" body="All active clients have submitted required documents." />;
  return (
    <TableShell cols={['Organization', 'Mode', 'Missing Documents', 'Uploaded', 'Actions']}>
      {rows.map(r => (
        <tr key={r.organization_id} className="hover:bg-navy-50/50 transition-colors">
          <Td><span className="font-semibold text-navy-900">{r.org_name}</span></Td>
          <Td><span className="text-xs text-navy-600 capitalize">{MODE_LABEL(r.transportation_mode)}</span></Td>
          <Td>
            <div className="flex flex-wrap gap-1">
              {r.missing_types.map(t => (
                <span key={t} className="text-xs bg-error-50 text-error-700 border border-error-200 px-2 py-0.5 rounded-full capitalize">
                  {t.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </Td>
          <Td>
            <span className="text-sm font-semibold text-navy-700">{r.uploaded_count}</span>
            <span className="text-xs text-navy-400 ml-1">uploaded</span>
          </Td>
          <Td>
            <Link to="/documents">
              <ActionBtn onClick={() => {}} icon={FolderOpen} label="Review Documents" variant="secondary" />
            </Link>
          </Td>
        </tr>
      ))}
    </TableShell>
  );
}

// ── AI Findings Tab ───────────────────────────────────────────────────────────
function FindingsTab({ rows }: { rows: FindingRow[] }) {
  if (rows.length === 0) return <EmptyTab icon={Brain} title="No AI findings" body="AI-generated critical findings will appear here." />;
  return (
    <TableShell cols={['Organization', 'Category', 'Severity', 'Finding', 'Date', 'Actions']}>
      {rows.map(r => (
        <tr key={r.id} className="hover:bg-navy-50/50 transition-colors">
          <Td><span className="font-semibold text-navy-900 whitespace-nowrap">{r.org_name}</span></Td>
          <Td><span className="text-xs text-navy-600 capitalize whitespace-nowrap">{CAT_LABEL(r.category)}</span></Td>
          <Td>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border capitalize ${SEVERITY_STYLES[r.severity] ?? ''}`}>
              {r.severity}
            </span>
          </Td>
          <Td className="max-w-xs">
            <p className="text-sm text-navy-800 font-medium truncate">{r.title}</p>
            <p className="text-xs text-navy-400 truncate mt-0.5">{r.description}</p>
          </Td>
          <Td><span className="text-xs text-navy-500 whitespace-nowrap">{fmtDate(r.created_at)}</span></Td>
          <Td>
            <Link to={`/assessments/${r.assessment_id}`}>
              <ActionBtn onClick={() => {}} icon={Eye} label="Review Client" variant="primary" />
            </Link>
          </Td>
        </tr>
      ))}
    </TableShell>
  );
}

// ── Reports Ready Tab ─────────────────────────────────────────────────────────
function ReportsTab({ rows, loadingAction, onApprove }: {
  rows: ReportRow[];
  loadingAction: string | null;
  onApprove: (id: string) => void;
}) {
  if (rows.length === 0) return <EmptyTab icon={FileText} title="No reports ready" body="Generated reports ready for review will appear here." />;
  return (
    <TableShell cols={['Organization', 'Mode', 'Type', 'Generated', 'Approved', 'Actions']}>
      {rows.map(r => (
        <tr key={r.id} className="hover:bg-navy-50/50 transition-colors">
          <Td><span className="font-semibold text-navy-900">{r.org_name}</span></Td>
          <Td><span className="text-xs text-navy-600 capitalize">{MODE_LABEL(r.transportation_mode)}</span></Td>
          <Td>
            <span className="text-xs bg-navy-100 text-navy-600 px-2 py-0.5 rounded-full capitalize">
              {r.report_type.replace(/_/g, ' ')}
            </span>
          </Td>
          <Td><span className="text-xs text-navy-500">{fmtDate(r.created_at)}</span></Td>
          <Td>
            {r.approved_at
              ? <span className="text-xs font-semibold text-success-600 flex items-center gap-1"><CheckCircle2 size={11} /> {fmtDate(r.approved_at)}</span>
              : <span className="text-xs text-navy-400">Pending</span>}
          </Td>
          <Td>
            <div className="flex items-center gap-1.5">
              {!r.approved_at && (
                <ActionBtn onClick={() => onApprove(r.id)}
                  loading={loadingAction === `approve-${r.id}`}
                  icon={BadgeCheck} label="Approve Report" variant="primary" />
              )}
              <Link to="/reports">
                <ActionBtn onClick={() => {}} icon={Eye} label="View" />
              </Link>
            </div>
          </Td>
        </tr>
      ))}
    </TableShell>
  );
}

// ── Completed Assessments Tab ─────────────────────────────────────────────────
function CompletedTab({ rows }: { rows: AssessmentRow[] }) {
  if (rows.length === 0) return <EmptyTab icon={CheckCircle2} title="No completed assessments" body="Reviewed and completed assessments will appear here." />;
  return (
    <TableShell cols={['Organization', 'Mode', 'Score', 'Grade', 'Status', 'Completed', 'Actions']}>
      {rows.map(r => (
        <tr key={r.id} className="hover:bg-navy-50/50 transition-colors">
          <Td><span className="font-semibold text-navy-900">{r.org_name}</span></Td>
          <Td><span className="text-xs text-navy-600 capitalize">{MODE_LABEL(r.transportation_mode)}</span></Td>
          <Td>
            {r.overall_score !== null
              ? <span className={`text-base font-bold ${scoreToColor(r.overall_score)}`}>{r.overall_score}</span>
              : <span className="text-navy-400">—</span>}
          </Td>
          <Td>
            {r.overall_score !== null
              ? <span className={`text-sm font-bold ${scoreToColor(r.overall_score)}`}>{scoreToGrade(r.overall_score)}</span>
              : <span className="text-navy-400">—</span>}
          </Td>
          <Td>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              r.status === 'reviewed' ? 'bg-primary-100 text-primary-700' : 'bg-success-100 text-success-700'
            }`}>
              {r.status === 'reviewed' ? 'Reviewed' : 'Completed'}
            </span>
          </Td>
          <Td><span className="text-xs text-navy-500">{r.completed_at ? fmtDate(r.completed_at) : fmtDate(r.created_at)}</span></Td>
          <Td>
            <div className="flex items-center gap-1.5">
              <Link to={`/assessments/${r.id}`}>
                <ActionBtn onClick={() => {}} icon={Eye} label="View" variant="primary" />
              </Link>
              <Link to="/reports">
                <ActionBtn onClick={() => {}} icon={FileText} label="Report" />
              </Link>
            </div>
          </Td>
        </tr>
      ))}
    </TableShell>
  );
}
