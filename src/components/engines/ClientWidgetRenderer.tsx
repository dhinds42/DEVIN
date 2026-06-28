import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, Clock, AlertTriangle, ArrowRight, Video, Calendar,
  FileText, TrendingUp, TrendingDown, Minus, CreditCard, FolderOpen,
  Target, Activity, BarChart2, Lightbulb, ClipboardList,
} from 'lucide-react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, ResponsiveContainer,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useClientMeetings } from '../../hooks/useClientMeetings';
import { useDocumentRequirements } from '../../hooks/useEngineData';
import type { DashboardWidget } from '../../hooks/useEngineData';
import { scoreToColor, scoreToGrade, scoreToLabel, ASSESSMENT_CATEGORY_LABELS, type AssessmentCategory } from '../../types';

// ─── ScoreRing ────────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const r = size * 0.39;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  const cx = size / 2, cy = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={size * 0.09} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={size * 0.09}
        strokeDasharray={`${fill} ${circ - fill}`} strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`} style={{ transition: 'stroke-dasharray 0.6s ease' }} />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize={size * 0.19} fontWeight="900" fill="#0f172a">{score}</text>
      <text x={cx} y={cy + size * 0.12} textAnchor="middle" fontSize={size * 0.08} fill="#94a3b8">{scoreToGrade(score)}</text>
    </svg>
  );
}

// ─── Widget shell ─────────────────────────────────────────────────────────────
function WidgetCard({ title, icon: Icon, children, action, className = '' }: {
  title: string; icon: React.ElementType; children: React.ReactNode;
  action?: { label: string; href: string }; className?: string;
}) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col ${className}`}>
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-slate-50 rounded-lg"><Icon size={14} className="text-slate-500" /></div>
          <p className="text-sm font-bold text-slate-800">{title}</p>
        </div>
        {action && (
          <Link to={action.href} className="text-xs text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
            {action.label} <ArrowRight size={11} />
          </Link>
        )}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}

function Skeleton({ className = 'h-24' }: { className?: string }) {
  return <div className={`bg-slate-100 rounded-xl animate-pulse ${className}`} />;
}

// ─── TBHIScore widget ─────────────────────────────────────────────────────────
function TBHIScoreWidget() {
  const { profile } = useAuth();
  const [score, setScore] = useState<{ score: number } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('tbhi_scores').select('score').eq('organization_id', profile.organization_id)
      .eq('is_overall', true).eq('status', 'active').order('created_at', { ascending: false }).limit(1)
      .maybeSingle().then(({ data }) => { setScore(data); setLoading(false); });
  }, [profile?.organization_id]);

  return (
    <WidgetCard title="TBHI Overall Score" icon={Target} action={{ label: 'View report', href: '/portal/reports' }}>
      {loading ? <Skeleton className="h-36" /> : score ? (
        <div className="flex flex-col items-center gap-2">
          <ScoreRing score={score.score} />
          <span className={`text-sm font-bold ${scoreToColor(score.score)}`}>{scoreToLabel(score.score)}</span>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-32 text-slate-400 text-xs gap-2">
          <Activity size={28} />
          <p>No score yet</p>
          <Link to="/portal/intake" className="text-primary-600 font-medium">Start Health Check</Link>
        </div>
      )}
    </WidgetCard>
  );
}

// ─── AssessmentStatus widget ──────────────────────────────────────────────────
function AssessmentStatusWidget() {
  const { profile } = useAuth();
  const [assessments, setAssessments] = useState<{ id: string; transportation_mode: string; status: string; overall_score: number | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('assessments').select('id,transportation_mode,status,overall_score')
      .eq('organization_id', profile.organization_id).order('created_at', { ascending: false }).limit(5)
      .then(({ data }) => { setAssessments((data ?? []) as typeof assessments); setLoading(false); });
  }, [profile?.organization_id]);

  const completed = assessments.filter(a => a.status === 'completed').length;
  const inProgress = assessments.filter(a => a.status === 'in_progress').length;

  return (
    <WidgetCard title="Assessment Status" icon={ClipboardList} action={{ label: 'View all', href: '/portal/assessments' }}>
      {loading ? <Skeleton /> : assessments.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-20 text-slate-400 text-xs gap-2">
          <ClipboardList size={20} /><p>No assessments yet</p>
          <Link to="/portal/intake" className="text-primary-600 font-medium">Start one</Link>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex gap-3 mb-3">
            <div className="flex-1 bg-success-50 rounded-xl p-2 text-center">
              <p className="text-lg font-black text-success-700">{completed}</p>
              <p className="text-xs text-success-600">Completed</p>
            </div>
            <div className="flex-1 bg-primary-50 rounded-xl p-2 text-center">
              <p className="text-lg font-black text-primary-700">{inProgress}</p>
              <p className="text-xs text-primary-600">In Progress</p>
            </div>
          </div>
          {assessments.slice(0, 3).map(a => (
            <div key={a.id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 transition-colors">
              <div className={`p-1 rounded-lg shrink-0 ${a.status === 'completed' ? 'bg-success-100' : 'bg-primary-100'}`}>
                {a.status === 'completed'
                  ? <CheckCircle2 size={12} className="text-success-600" />
                  : <Clock size={12} className="text-primary-600" />}
              </div>
              <span className="text-xs text-slate-600 capitalize flex-1 truncate">{a.transportation_mode.replace(/_/g, ' ')}</span>
              {a.overall_score != null && <span className={`text-xs font-bold shrink-0 ${scoreToColor(a.overall_score)}`}>{a.overall_score}</span>}
            </div>
          ))}
          {inProgress > 0 && (
            <Link to="/portal/intake" className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 py-2 rounded-xl transition-colors">
              Continue Assessment <ArrowRight size={11} />
            </Link>
          )}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── CategoryScores widget ────────────────────────────────────────────────────
function CategoryScoresWidget() {
  const { profile } = useAuth();
  const [scores, setScores] = useState<{ category: string; score: number; benchmark_p50: number | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('tbhi_scores').select('category,score,benchmark_p50')
      .eq('organization_id', profile.organization_id).eq('is_overall', false)
      .eq('status', 'active').order('score', { ascending: false })
      .then(({ data }) => { setScores((data ?? []) as typeof scores); setLoading(false); });
  }, [profile?.organization_id]);

  const radarData = scores.slice(0, 8).map(s => ({
    category: (ASSESSMENT_CATEGORY_LABELS[s.category as AssessmentCategory] ?? s.category).split(' ')[0],
    score: s.score,
    benchmark: s.benchmark_p50 ?? 70,
    fullMark: 100,
  }));

  return (
    <WidgetCard title="Category Scores" icon={BarChart2}>
      {loading ? <Skeleton className="h-52" /> : scores.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-xs gap-2">
          <BarChart2 size={24} /><p>Complete an assessment to see scores</p>
        </div>
      ) : (
        <div className="space-y-4">
          {radarData.length >= 3 && (
            <ResponsiveContainer width="100%" height={180}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 9, fill: '#64748b' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Score" dataKey="score" stroke="#1b6df5" fill="#1b6df5" fillOpacity={0.15} strokeWidth={2} />
                <Radar name="Benchmark" dataKey="benchmark" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.05} strokeWidth={1} strokeDasharray="4 2" />
              </RadarChart>
            </ResponsiveContainer>
          )}
          <div className="space-y-2">
            {scores.slice(0, 6).map(s => (
              <div key={s.category} className="flex items-center gap-2">
                <span className="text-xs text-slate-500 w-28 truncate shrink-0 capitalize">
                  {(ASSESSMENT_CATEGORY_LABELS[s.category as AssessmentCategory] ?? s.category).split(' ')[0]}
                </span>
                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden relative">
                  <div className={`h-full rounded-full ${s.score >= 80 ? 'bg-success-500' : s.score >= 60 ? 'bg-warning-500' : 'bg-error-500'}`}
                    style={{ width: `${s.score}%` }} />
                  {s.benchmark_p50 && (
                    <div className="absolute top-0 bottom-0 w-px bg-slate-400" style={{ left: `${s.benchmark_p50}%` }} />
                  )}
                </div>
                <span className="text-xs font-bold text-slate-700 w-7 text-right shrink-0">{s.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </WidgetCard>
  );
}

// ─── DocumentsRequired widget ─────────────────────────────────────────────────
function DocumentsRequiredWidget() {
  const { requirements, loading } = useDocumentRequirements();
  const required = requirements.filter(r => r.is_required);
  return (
    <WidgetCard title="Documents Required" icon={FolderOpen}>
      {loading ? <Skeleton className="h-16" /> : (
        <div className="flex flex-col items-center justify-center h-16 gap-1">
          <p className="text-3xl font-black text-slate-900">{required.length}</p>
          <p className="text-xs text-slate-500">{requirements.length} total requirements</p>
        </div>
      )}
    </WidgetCard>
  );
}

// ─── DocumentsSubmitted widget ────────────────────────────────────────────────
function DocumentsSubmittedWidget() {
  const { profile } = useAuth();
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('uploaded_documents').select('id', { count: 'exact', head: true })
      .eq('organization_id', profile.organization_id)
      .then(({ count: c }) => { setCount(c ?? 0); setLoading(false); });
  }, [profile?.organization_id]);
  return (
    <WidgetCard title="Documents Submitted" icon={CheckCircle2}>
      {loading ? <Skeleton className="h-16" /> : (
        <div className="flex flex-col items-center justify-center h-16 gap-1">
          <p className="text-3xl font-black text-success-600">{count}</p>
          <p className="text-xs text-slate-500">submitted documents</p>
        </div>
      )}
    </WidgetCard>
  );
}

// ─── MissingDocuments widget ──────────────────────────────────────────────────
function MissingDocumentsWidget() {
  const { profile } = useAuth();
  const { requirements, loading: reqLoading } = useDocumentRequirements();
  const [uploaded, setUploaded] = useState<{ requirement_id: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('uploaded_documents').select('requirement_id')
      .eq('organization_id', profile.organization_id)
      .then(({ data }) => { setUploaded(data ?? []); setLoading(false); });
  }, [profile?.organization_id]);

  const uploadedReqIds = new Set(uploaded.map(u => u.requirement_id).filter(Boolean));
  const missing = requirements.filter(r => r.is_required && !uploadedReqIds.has(r.id));

  return (
    <WidgetCard title="Missing Documents" icon={AlertTriangle} action={{ label: 'Upload', href: '/portal/documents' }}>
      {loading || reqLoading ? <Skeleton /> : missing.length === 0 ? (
        <div className="flex items-center gap-2 bg-success-50 rounded-xl p-3">
          <CheckCircle2 size={16} className="text-success-600 shrink-0" />
          <p className="text-sm font-semibold text-success-700">All required documents submitted</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <p className="text-xs text-error-600 font-semibold mb-2">{missing.length} required document{missing.length !== 1 ? 's' : ''} outstanding</p>
          {missing.slice(0, 4).map(r => (
            <div key={r.id} className="flex items-center gap-2 p-2 bg-error-50 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-error-400 shrink-0" />
              <span className="text-xs text-slate-700 truncate">{r.name}</span>
              <span className="text-[10px] bg-error-100 text-error-600 px-1.5 py-0.5 rounded ml-auto shrink-0">Required</span>
            </div>
          ))}
          {missing.length > 4 && (
            <p className="text-xs text-slate-400 text-center">+{missing.length - 4} more</p>
          )}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── PaymentStatus widget ─────────────────────────────────────────────────────
function PaymentStatusWidget() {
  const { profile } = useAuth();
  const [sub, setSub] = useState<{ status: string; plan_name: string; current_period_end: string } | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('subscriptions').select('status,plan_name,current_period_end')
      .eq('organization_id', profile.organization_id).in('status', ['active','trialing'])
      .maybeSingle().then(({ data }) => { setSub(data as typeof sub); setLoading(false); });
  }, [profile?.organization_id]);

  return (
    <WidgetCard title="Payment Status" icon={CreditCard} action={{ label: 'Billing', href: '/portal/billing' }}>
      {loading ? <Skeleton className="h-16" /> : sub ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${sub.status === 'active' ? 'bg-success-500' : 'bg-warning-500'}`} />
            <p className="text-sm font-bold text-slate-800 capitalize">{sub.plan_name ?? sub.status}</p>
          </div>
          {sub.current_period_end && (
            <p className="text-xs text-slate-400">Renews {new Date(sub.current_period_end).toLocaleDateString()}</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-14 gap-1 text-slate-400">
          <p className="text-xs">No active subscription</p>
          <Link to="/portal/billing" className="text-xs text-primary-600 font-medium">View plans</Link>
        </div>
      )}
    </WidgetCard>
  );
}

// ─── UpcomingCall widget ──────────────────────────────────────────────────────
function UpcomingCallWidget() {
  const { meetings, loading } = useClientMeetings();
  const next = meetings.filter(m => new Date(m.scheduled_at) >= new Date() && m.status !== 'cancelled')[0];
  return (
    <WidgetCard title="Upcoming Review Call" icon={Calendar} action={{ label: 'All meetings', href: '/portal/meetings' }}>
      {loading ? <Skeleton className="h-16" /> : next ? (
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary-100 flex flex-col items-center justify-center shrink-0">
            <p className="text-sm font-black text-primary-700 leading-none">{new Date(next.scheduled_at).getDate()}</p>
            <p className="text-xs text-primary-500">{new Date(next.scheduled_at).toLocaleDateString('en-US', { month: 'short' })}</p>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{next.title}</p>
            <p className="text-xs text-slate-500">
              {new Date(next.scheduled_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
          {next.meeting_url && (
            <a href={next.meeting_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 px-2 py-1.5 rounded-lg transition-colors shrink-0">
              <Video size={11} />Join
            </a>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-14 text-slate-400 text-xs gap-1">
          <Calendar size={18} /><p>No upcoming calls</p>
        </div>
      )}
    </WidgetCard>
  );
}

// ─── ReportStatus widget ──────────────────────────────────────────────────────
function ReportStatusWidget() {
  const { profile } = useAuth();
  const [reports, setReports] = useState<{ id: string; title: string | null; status: string; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('reports').select('id,title,status,created_at')
      .eq('organization_id', profile.organization_id).order('created_at', { ascending: false }).limit(3)
      .then(({ data }) => { setReports((data ?? []) as typeof reports); setLoading(false); });
  }, [profile?.organization_id]);

  const statusColor: Record<string, string> = {
    published: 'text-success-600 bg-success-50',
    draft: 'text-slate-500 bg-slate-100',
    in_review: 'text-warning-700 bg-warning-50',
  };

  return (
    <WidgetCard title="Report Status" icon={FileText} action={{ label: 'View reports', href: '/portal/reports' }}>
      {loading ? <Skeleton /> : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-16 text-slate-400 text-xs gap-1">
          <FileText size={18} /><p>No reports yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {reports.map(r => (
            <div key={r.id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 transition-colors">
              <FileText size={13} className="text-slate-400 shrink-0" />
              <span className="text-xs text-slate-700 flex-1 truncate">{r.title ?? 'Report'}</span>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize ${statusColor[r.status] ?? 'bg-slate-100 text-slate-500'}`}>
                {r.status.replace(/_/g, ' ')}
              </span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── TopRisks widget ──────────────────────────────────────────────────────────
function TopRisksWidget() {
  const { profile } = useAuth();
  const [risks, setRisks] = useState<{ id: string; title: string; body: string; severity: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('recommendation_library').select('id,title,body,severity')
      .eq('is_active', true).in('severity', ['critical','high']).limit(3)
      .then(({ data }) => { setRisks((data ?? []) as typeof risks); setLoading(false); });
  }, [profile?.organization_id]);

  const sevColor: Record<string, string> = {
    critical: 'border-l-error-500 bg-error-50',
    high:     'border-l-error-400 bg-error-50',
  };

  return (
    <WidgetCard title="Top Risks" icon={AlertTriangle} action={{ label: 'Action plan', href: '/portal/action-plan' }}>
      {loading ? <Skeleton /> : risks.length === 0 ? (
        <div className="flex items-center gap-2 bg-success-50 rounded-xl p-3">
          <CheckCircle2 size={14} className="text-success-600" />
          <p className="text-xs font-semibold text-success-700">No critical risks identified</p>
        </div>
      ) : (
        <div className="space-y-2">
          {risks.map(r => (
            <div key={r.id} className={`border-l-4 rounded-r-xl p-3 ${sevColor[r.severity] ?? 'border-l-slate-300 bg-slate-50'}`}>
              <p className="text-xs font-bold text-slate-800 line-clamp-1">{r.title}</p>
              <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{r.body}</p>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── TopOpportunities widget ──────────────────────────────────────────────────
function TopOpportunitiesWidget() {
  const { profile } = useAuth();
  const [opps, setOpps] = useState<{ id: string; title: string; estimated_impact: string | null; severity: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!profile?.organization_id) { setLoading(false); return; }
    supabase.from('recommendation_library').select('id,title,estimated_impact,severity')
      .eq('is_active', true).in('severity', ['low','medium']).limit(3)
      .then(({ data }) => { setOpps((data ?? []) as typeof opps); setLoading(false); });
  }, [profile?.organization_id]);

  return (
    <WidgetCard title="Top Opportunities" icon={Lightbulb} action={{ label: 'View all', href: '/portal/action-plan' }}>
      {loading ? <Skeleton /> : opps.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-16 text-slate-400 text-xs gap-1">
          <Lightbulb size={18} /><p>No opportunities configured yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {opps.map(o => (
            <div key={o.id} className="flex items-start gap-2 p-2.5 bg-success-50 rounded-xl border-l-4 border-l-success-400">
              <TrendingUp size={13} className="text-success-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 line-clamp-1">{o.title}</p>
                {o.estimated_impact && <p className="text-xs text-slate-500 mt-0.5">Impact: {o.estimated_impact}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── BenchmarkPosition widget ─────────────────────────────────────────────────
function BenchmarkPositionWidget() {
  const [metrics, setMetrics] = useState<{ id: string; name: string; percentile_50: number | null; percentile_75: number | null; value: number | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('benchmark_metrics').select('id,name,percentile_50,percentile_75').limit(5)
      .then(({ data }) => { setMetrics((data ?? []) as typeof metrics); setLoading(false); });
  }, []);

  const getVariance = (val: number | null, p50: number | null) => {
    if (!val || !p50 || p50 === 0) return null;
    return ((val - p50) / p50) * 100;
  };

  return (
    <WidgetCard title="Benchmark Position" icon={BarChart2} action={{ label: 'Full comparison', href: '/portal/benchmark' }}>
      {loading ? <Skeleton className="h-32" /> : metrics.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-20 text-slate-400 text-xs gap-1">
          <BarChart2 size={20} /><p>No benchmark data configured yet</p>
          <p className="text-[10px] text-slate-300">Add entries to benchmark_metrics</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {metrics.map(m => {
            const v = getVariance(m.value, m.percentile_50);
            return (
              <div key={m.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-600 truncate">{m.name}</span>
                  {v !== null && (
                    <div className="flex items-center gap-1 shrink-0">
                      {v >= 0 ? <TrendingUp size={10} className="text-success-500" /> : <TrendingDown size={10} className="text-error-500" />}
                      <span className={`text-xs font-bold ${v >= 0 ? 'text-success-600' : 'text-error-600'}`}>
                        {v >= 0 ? '+' : ''}{v.toFixed(0)}%
                      </span>
                    </div>
                  )}
                  {v === null && m.percentile_50 != null && (
                    <div className="flex items-center gap-1"><Minus size={10} className="text-slate-400" /><span className="text-xs text-slate-400">P50: {m.percentile_50}</span></div>
                  )}
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-200 rounded-full" style={{ width: m.percentile_75 ? '75%' : '50%' }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── Priorities widget ────────────────────────────────────────────────────────
function PrioritiesWidget() {
  const [items, setItems] = useState<{ id: string; title: string; severity: string; category: string | null; action_items: string[] | null }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('recommendation_library').select('id,title,severity,category,action_items')
      .eq('is_active', true).order('severity').limit(5)
      .then(({ data }) => { setItems((data ?? []) as typeof items); setLoading(false); });
  }, []);

  const sevBg: Record<string, string> = {
    critical: 'bg-error-50 border-error-200',
    high:     'bg-error-50 border-error-100',
    medium:   'bg-warning-50 border-warning-200',
    low:      'bg-success-50 border-success-200',
  };
  const sevText: Record<string, string> = {
    critical: 'text-error-700', high: 'text-error-600',
    medium: 'text-warning-700', low: 'text-success-700',
  };

  return (
    <WidgetCard title="30-Day Priorities" icon={Target} action={{ label: 'Full action plan', href: '/portal/action-plan' }}>
      {loading ? <Skeleton className="h-36" /> : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-20 text-slate-400 text-xs gap-1">
          <Target size={18} /><p>No priorities configured yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={item.id} className={`flex items-start gap-3 p-3 rounded-xl border ${sevBg[item.severity] ?? 'bg-slate-50 border-slate-200'}`}>
              <span className={`text-xs font-black w-5 text-center shrink-0 mt-0.5 ${sevText[item.severity] ?? 'text-slate-500'}`}>{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 line-clamp-1">{item.title}</p>
                {item.category && <p className="text-xs text-slate-500 capitalize mt-0.5">{item.category.replace(/_/g, ' ')}</p>}
                {item.action_items && item.action_items.length > 0 && (
                  <p className="text-xs text-slate-400 mt-0.5">{item.action_items[0]}</p>
                )}
              </div>
              <span className={`text-[10px] font-bold capitalize shrink-0 ${sevText[item.severity] ?? 'text-slate-500'}`}>{item.severity}</span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}

// ─── Main dispatcher ──────────────────────────────────────────────────────────
export function ClientWidgetRenderer({ widget }: { widget: DashboardWidget }) {
  switch (widget.widget_type) {
    case 'tbhi_score':          return <TBHIScoreWidget />;
    case 'assessment_status':   return <AssessmentStatusWidget />;
    case 'category_scores':     return <CategoryScoresWidget />;
    case 'documents_required':  return <DocumentsRequiredWidget />;
    case 'documents_submitted': return <DocumentsSubmittedWidget />;
    case 'missing_documents':   return <MissingDocumentsWidget />;
    case 'payment_status':      return <PaymentStatusWidget />;
    case 'upcoming_call':       return <UpcomingCallWidget />;
    case 'report_status':       return <ReportStatusWidget />;
    case 'top_risks':           return <TopRisksWidget />;
    case 'top_opportunities':   return <TopOpportunitiesWidget />;
    case 'benchmark_position':  return <BenchmarkPositionWidget />;
    case 'priorities':          return <PrioritiesWidget />;
    default:                    return null;
  }
}
