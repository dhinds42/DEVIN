import { useState } from 'react';
import {
  ClipboardList, CheckCircle2, Clock, Edit3, AlertCircle,
  ChevronDown, ChevronUp, ArrowRight,
} from 'lucide-react';
import { useClientPortalData } from '../../hooks/useClientPortal';
import {
  scoreToColor, scoreToLabel, ASSESSMENT_CATEGORY_LABELS,
  type Assessment, type AssessmentCategory,
} from '../../types';

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; bg: string; text: string }> = {
  completed:   { label: 'Completed',   icon: CheckCircle2, bg: 'bg-success-100', text: 'text-success-700' },
  in_progress: { label: 'In Progress', icon: Clock,        bg: 'bg-primary-100', text: 'text-primary-700' },
  draft:       { label: 'Draft',       icon: Edit3,        bg: 'bg-slate-100',   text: 'text-slate-600'   },
  reviewed:    { label: 'Reviewed',    icon: CheckCircle2, bg: 'bg-navy-100',    text: 'text-navy-700'    },
};

function AssessmentCard({ assessment }: { assessment: Assessment }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = STATUS_CONFIG[assessment.status] ?? STATUS_CONFIG.draft;
  const Icon = cfg.icon;
  const catEntries = Object.entries(assessment.category_scores ?? {}).filter(([, v]) => v != null) as [AssessmentCategory, number][];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className={`p-2.5 rounded-xl shrink-0 ${cfg.bg}`}>
              <Icon size={18} className={cfg.text} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 capitalize">
                {assessment.transportation_mode.replace(/_/g, ' ')}
              </h3>
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.text}`}>
                  {cfg.label}
                </span>
                <span className="text-xs text-slate-400">
                  {new Date(assessment.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            {assessment.overall_score != null ? (
              <>
                <p className={`text-2xl font-black ${scoreToColor(assessment.overall_score)}`}>
                  {assessment.overall_score}
                </p>
                <p className="text-xs text-slate-400">{scoreToLabel(assessment.overall_score)}</p>
              </>
            ) : (
              <p className="text-sm text-slate-400">—</p>
            )}
          </div>
        </div>

        {catEntries.length > 0 && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {expanded ? 'Hide' : 'Show'} category scores
          </button>
        )}

        {expanded && catEntries.length > 0 && (
          <div className="mt-3 space-y-2">
            {catEntries
              .sort(([, a], [, b]) => a - b)
              .map(([cat, score]) => (
                <div key={cat} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-36 truncate shrink-0">
                    {ASSESSMENT_CATEGORY_LABELS[cat] ?? cat}
                  </span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${score >= 80 ? 'bg-success-500' : score >= 60 ? 'bg-warning-500' : 'bg-error-500'}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <span className={`text-xs font-bold w-7 text-right ${scoreToColor(score)}`}>{score}</span>
                </div>
              ))}
          </div>
        )}
      </div>

      {assessment.status === 'in_progress' && (
        <div className="px-5 pb-4">
          <button className="btn-primary w-full text-sm py-2.5 gap-2">
            Continue Assessment <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

type FilterTab = 'all' | 'completed' | 'in_progress';

export default function ClientAssessmentsPage() {
  const { assessments, loading } = useClientPortalData();
  const [tab, setTab] = useState<FilterTab>('all');

  const filtered = tab === 'all' ? assessments :
    assessments.filter(a => a.status === tab);

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all',         label: 'All',         count: assessments.length },
    { key: 'in_progress', label: 'In Progress',  count: assessments.filter(a => a.status === 'in_progress').length },
    { key: 'completed',   label: 'Completed',    count: assessments.filter(a => a.status === 'completed').length },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Assessments</h1>
        <p className="text-slate-500 mt-1 text-sm">Your assessment history and status</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 w-fit">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              tab === t.key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                tab === t.key ? 'bg-primary-100 text-primary-700' : 'bg-slate-200 text-slate-500'
              }`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Assessments list */}
      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ClipboardList size={36} className="mx-auto text-slate-300 mb-3" />
          <p className="text-base font-semibold text-slate-700">No assessments found</p>
          <p className="text-sm text-slate-400 mt-1">
            {tab === 'all'
              ? 'Your assessments will appear here once initiated by your consultant.'
              : `No ${tab.replace('_', ' ')} assessments.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(a => <AssessmentCard key={a.id} assessment={a} />)}
        </div>
      )}

      {/* Info note */}
      <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle size={16} className="text-primary-600 shrink-0 mt-0.5" />
        <p className="text-xs text-primary-700">
          Assessments are initiated by your TBHI consultant. Contact your account manager to schedule a new assessment.
        </p>
      </div>
    </div>
  );
}
