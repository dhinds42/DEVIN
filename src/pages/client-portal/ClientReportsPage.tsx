import {
  BarChart3, TrendingUp, AlertTriangle, CheckCircle2,
  Download, FileText, Activity, Target, ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar, Legend,
} from 'recharts';
import { useClientPortalData } from '../../hooks/useClientPortal';
import {
  scoreToColor, scoreToLabel, ASSESSMENT_CATEGORY_LABELS,
  type AssessmentCategory,
} from '../../types';

const SEVERITY_CONFIG = {
  critical: { label: 'Critical', color: 'bg-error-100 text-error-700 border-l-error-600' },
  high:     { label: 'High',     color: 'bg-error-50  text-error-600 border-l-error-400' },
  medium:   { label: 'Medium',   color: 'bg-warning-50 text-warning-700 border-l-warning-500' },
  low:      { label: 'Low',      color: 'bg-success-50 text-success-700 border-l-success-400' },
};

export default function ClientReportsPage() {
  const { assessments, overallScore, categoryScores, findings, loading } = useClientPortalData();

  const completed = assessments.filter(a => a.status === 'completed');

  const scoreHistory = completed.slice(-6).map(a => ({
    date: new Date(a.created_at).toLocaleDateString('en', { month: 'short', year: '2-digit' }),
    score: a.overall_score ?? 0,
  }));

  const radarData = categoryScores.map(cs => ({
    category: (ASSESSMENT_CATEGORY_LABELS[cs.category as AssessmentCategory] ?? cs.category).split(' ')[0],
    score: cs.score,
    benchmark: cs.benchmark_p50 ?? 70,
    fullMark: 100,
  }));

  const findingsBySeverity = ['critical', 'high', 'medium', 'low'].map(sev => ({
    severity: sev,
    count: findings.filter(f => f.severity === sev).length,
  })).filter(s => s.count > 0);

  const groupedFindings = findings.reduce<Record<string, typeof findings>>((acc, f) => {
    acc[f.severity] = [...(acc[f.severity] ?? []), f];
    return acc;
  }, {});

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-slate-500 mt-1 text-sm">Your assessment results, findings, and performance trends</p>
        </div>
        <button className="btn-secondary gap-2 text-sm py-2.5 px-4 self-start sm:self-auto opacity-50 cursor-not-allowed" disabled>
          <Download size={16} /> Download PDF Report
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Overall Score', icon: Activity,
            value: overallScore?.score ?? '—',
            sub: overallScore ? scoreToLabel(overallScore.score) : 'No completed assessment',
            color: overallScore ? scoreToColor(overallScore.score) : 'text-slate-400',
            iconBg: 'bg-primary-100', iconC: 'text-primary-600',
          },
          {
            label: 'Assessments', icon: BarChart3,
            value: completed.length,
            sub: 'Completed', color: 'text-slate-900',
            iconBg: 'bg-success-100', iconC: 'text-success-600',
          },
          {
            label: 'Total Findings', icon: AlertTriangle,
            value: findings.length,
            sub: `${findings.filter(f => f.severity === 'critical' || f.severity === 'high').length} high priority`,
            color: findings.filter(f => f.severity === 'critical').length > 0 ? 'text-error-600' : 'text-slate-900',
            iconBg: 'bg-warning-100', iconC: 'text-warning-600',
          },
          {
            label: 'Grade', icon: Target,
            value: overallScore?.grade ?? '—',
            sub: 'Current assessment grade', color: 'text-slate-900',
            iconBg: 'bg-navy-100', iconC: 'text-navy-600',
          },
        ].map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <div className={`inline-flex p-2 rounded-xl ${card.iconBg} mb-3`}>
                <Icon size={16} className={card.iconC} />
              </div>
              <p className={`text-2xl font-black ${card.color}`}>{loading ? '—' : card.value}</p>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">{card.label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-800">Score History</h3>
            <TrendingUp size={16} className="text-slate-400" />
          </div>
          {loading ? (
            <div className="h-52 bg-slate-100 rounded-xl animate-pulse" />
          ) : scoreHistory.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <BarChart3 size={28} />
              <p>No completed assessments yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={scoreHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="score" fill="#1b6df5" radius={[6, 6, 0, 0]} name="Score" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-800">vs. Industry Benchmark</h3>
            <Target size={16} className="text-slate-400" />
          </div>
          {loading ? (
            <div className="h-52 bg-slate-100 rounded-xl animate-pulse" />
          ) : radarData.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <Activity size={28} />
              <p>Complete an assessment to compare</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 9, fill: '#64748b' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Your Score" dataKey="score" stroke="#1b6df5" fill="#1b6df5" fillOpacity={0.15} strokeWidth={2} />
                <Radar name="Benchmark" dataKey="benchmark" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.05} strokeWidth={1} strokeDasharray="4 2" />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Category Scores */}
      {categoryScores.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Category Performance</h3>
          <div className="space-y-3">
            {categoryScores
              .sort((a, b) => a.score - b.score)
              .map(cs => (
                <div key={cs.id} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 w-40 truncate shrink-0">
                    {ASSESSMENT_CATEGORY_LABELS[cs.category as AssessmentCategory] ?? cs.category}
                  </span>
                  <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        cs.score >= 80 ? 'bg-success-500' :
                        cs.score >= 60 ? 'bg-warning-500' : 'bg-error-500'
                      }`}
                      style={{ width: `${cs.score}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-sm font-bold w-8 text-right ${scoreToColor(cs.score)}`}>{cs.score}</span>
                    {cs.benchmark_p50 && (
                      <span className="text-xs text-slate-400 w-14 text-right">bench {cs.benchmark_p50}</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Findings */}
      {findings.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-slate-800">Findings Summary</h3>
            <div className="flex gap-2">
              {findingsBySeverity.map(sev => (
                <span key={sev.severity} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${SEVERITY_CONFIG[sev.severity as keyof typeof SEVERITY_CONFIG]?.color ?? ''}`}>
                  {sev.count} {sev.severity}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            {['critical', 'high', 'medium', 'low'].map(sev => {
              const items = groupedFindings[sev] ?? [];
              if (items.length === 0) return null;
              const cfg = SEVERITY_CONFIG[sev as keyof typeof SEVERITY_CONFIG];
              return items.slice(0, 3).map(f => (
                <div key={f.id} className={`p-4 rounded-xl border-l-4 ${cfg.color}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wide">{f.category}</span>
                        {f.finding_type && (
                          <span className="text-xs bg-white/60 px-1.5 py-0.5 rounded capitalize">{f.finding_type}</span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-800">{f.title}</p>
                      {f.description && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">{f.description}</p>
                      )}
                    </div>
                    <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${cfg.color}`}>
                      {sev}
                    </span>
                  </div>
                </div>
              ));
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && completed.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BarChart3 size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-base font-semibold text-slate-700">No reports yet</p>
          <p className="text-sm text-slate-400 mt-1 mb-6">Reports are generated once your assessment is complete.</p>
          <Link to="/portal/assessments" className="btn-primary gap-2 text-sm">
            <CheckCircle2 size={15} /> View Assessments
          </Link>
        </div>
      )}
    </div>
  );
}
