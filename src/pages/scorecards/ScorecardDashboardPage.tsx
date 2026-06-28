import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, RefreshCw, Send, ChevronDown, ClipboardCheck,
  BarChart3, FileText, Users, Calendar, BookOpen,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useTBHIScorecard } from '../../hooks/useTBHIScorecard';
import {
  OverallScoreWidget,
  CategoryScoreCards,
  PeerGroupComparison,
  TrendDirection,
  RiskFlagWidget,
  TopImprovingWidget,
  TopDecliningWidget,
  SourceConfidenceWidget,
} from '../../components/scorecards/ScorecardWidgets';

interface Assessment {
  id: string;
  organization_id: string;
  transportation_mode: string | null;
  status: string;
  created_at: string;
  organizations: { name: string } | null;
}

export default function ScorecardDashboardPage() {
  const { id: assessmentId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);

  const companyId = assessment?.organization_id ?? profile?.organization_id ?? null;

  const { scorecard, history, loading, building, publishing, error, build, publish } =
    useTBHIScorecard({
      assessmentId: assessmentId ?? null,
      companyId: !assessmentId ? companyId : null,
    });

  // Load assessment metadata
  useEffect(() => {
    if (!assessmentId) return;
    supabase
      .from('assessments')
      .select('id, organization_id, transportation_mode, status, created_at, organizations(name)')
      .eq('id', assessmentId)
      .single()
      .then(({ data }) => { if (data) setAssessment(data as unknown as Assessment); });
  }, [assessmentId]);

  // Load assessment list for picker
  useEffect(() => {
    supabase
      .from('assessments')
      .select('id, organization_id, transportation_mode, status, created_at, organizations(name)')
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => { if (data) setAssessments(data as unknown as Assessment[]); });
  }, []);

  const handleBuild = async () => {
    if (!assessmentId) return;
    setBuildError(null);
    try {
      await build({ assessmentId, companyId: companyId ?? undefined });
    } catch (e) {
      setBuildError(e instanceof Error ? e.message : String(e));
    }
  };

  const handlePublish = async () => {
    if (!scorecard) return;
    await publish(scorecard.scorecard_id);
  };

  const noScorecard = !loading && !scorecard;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-slate-900">TBHI Scorecard</h1>
              {assessment && (
                <p className="text-xs text-slate-500">
                  {(assessment.organizations as { name?: string } | null)?.name ?? '—'} &middot; {assessment.transportation_mode ?? 'trucking'} &middot; {new Date(assessment.created_at).toLocaleDateString()}
                </p>
              )}
            </div>

            {/* Assessment picker */}
            <div className="relative">
              <button
                onClick={() => setPickerOpen(o => !o)}
                className="flex items-center gap-2 text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <ClipboardCheck size={13} />
                {assessmentId ? 'Switch assessment' : 'Select assessment'}
                <ChevronDown size={12} />
              </button>
              {pickerOpen && (
                <div className="absolute right-0 top-full mt-1 w-80 bg-white rounded-xl border border-slate-200 shadow-lg z-20 max-h-72 overflow-y-auto">
                  {assessments.map(a => (
                    <button
                      key={a.id}
                      onClick={() => { navigate(`/scorecards/${a.id}`); setPickerOpen(false); }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0 ${a.id === assessmentId ? 'bg-blue-50' : ''}`}
                    >
                      <p className="text-xs font-semibold text-slate-700">
                        {(a.organizations as { name?: string } | null)?.name ?? 'Unknown Org'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {a.transportation_mode ?? '—'} &middot; {new Date(a.created_at).toLocaleDateString()} &middot; {a.status}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            {assessmentId && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBuild}
                  disabled={building}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  <RefreshCw size={13} className={building ? 'animate-spin' : ''} />
                  {building ? 'Building…' : scorecard ? 'Rebuild' : 'Build Scorecard'}
                </button>

                {scorecard && scorecard.status === 'draft' && (
                  <button
                    onClick={handlePublish}
                    disabled={publishing}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                  >
                    <Send size={13} />
                    {publishing ? 'Publishing…' : 'Publish'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* Error banners */}
        {(buildError || error) && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
            {buildError ?? error}
          </div>
        )}

        {/* Status badge */}
        {scorecard && (
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              scorecard.status === 'published'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : scorecard.status === 'draft'
                ? 'bg-amber-50 border-amber-200 text-amber-700'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}>
              <BookOpen size={11} />
              {scorecard.status.charAt(0).toUpperCase() + scorecard.status.slice(1)}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar size={11} />
              Period: {scorecard.period_end}
            </span>
            {scorecard.peer_group_id && (
              <span className="flex items-center gap-1.5 text-xs text-blue-600">
                <Users size={11} />
                Peer group assigned
              </span>
            )}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />
            ))}
          </div>
        )}

        {/* No scorecard state */}
        {noScorecard && !buildError && (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-16 text-center">
            <BarChart3 size={36} className="mx-auto text-slate-300 mb-4" />
            <h2 className="text-lg font-semibold text-slate-600 mb-2">No scorecard yet</h2>
            <p className="text-sm text-slate-400 max-w-sm mx-auto mb-6">
              Build a scorecard from this assessment's TBHI scores. Make sure you have run the scoring engine first.
            </p>
            {assessmentId ? (
              <button
                onClick={handleBuild}
                disabled={building}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                <RefreshCw size={15} className={building ? 'animate-spin' : ''} />
                {building ? 'Building…' : 'Build Scorecard'}
              </button>
            ) : (
              <button
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-slate-700 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 transition-colors"
              >
                <ClipboardCheck size={15} />
                Select an Assessment
              </button>
            )}
          </div>
        )}

        {/* Scorecard grid */}
        {scorecard && !loading && (
          <>
            {/* Row 1: Hero + Risk + Peer + Trend */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <OverallScoreWidget scorecard={scorecard} />
              <RiskFlagWidget scorecard={scorecard} />
              <PeerGroupComparison scorecard={scorecard} />
              <TrendDirection scorecard={scorecard} history={history} />
            </div>

            {/* Row 2: Category Score Cards */}
            <CategoryScoreCards scorecard={scorecard} />

            {/* Row 3: Movers + Confidence */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <TopImprovingWidget scorecard={scorecard} />
              <TopDecliningWidget scorecard={scorecard} />
              <SourceConfidenceWidget scorecard={scorecard} />
            </div>

            {/* Scorecard history */}
            {history.length > 1 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Scorecard History</p>
                  <span className="text-xs text-slate-400">{history.length} versions</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        {['Period', 'Score', 'Risk', 'Trend', 'Confidence', 'Status', 'Created'].map(h => (
                          <th key={h} className="pb-2 text-left text-xs font-semibold text-slate-400 pr-4">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {history.map(row => (
                        <tr key={row.scorecard_id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 pr-4 text-slate-700 font-medium">{row.period_end}</td>
                          <td className="py-2.5 pr-4 font-bold text-slate-900">{row.tbhi_score.toFixed(1)}</td>
                          <td className="py-2.5 pr-4">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              row.risk_flag === 'excellent' ? 'bg-emerald-50 text-emerald-700' :
                              row.risk_flag === 'healthy'   ? 'bg-green-50 text-green-700' :
                              row.risk_flag === 'stable'    ? 'bg-blue-50 text-blue-700' :
                              row.risk_flag === 'at_risk'   ? 'bg-amber-50 text-amber-700' :
                              row.risk_flag === 'high'      ? 'bg-orange-50 text-orange-700' :
                              'bg-red-50 text-red-700'
                            }`}>{row.risk_flag.replace('_', ' ')}</span>
                          </td>
                          <td className="py-2.5 pr-4">
                            {row.trend_score == null ? <span className="text-slate-300">—</span> : (
                              <span className={row.trend_score >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                                {row.trend_score >= 0 ? '+' : ''}{row.trend_score.toFixed(1)}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-600">{row.source_confidence != null ? `${row.source_confidence.toFixed(0)}%` : '—'}</td>
                          <td className="py-2.5 pr-4">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              row.status === 'published' ? 'bg-emerald-50 text-emerald-600' :
                              row.status === 'draft'     ? 'bg-amber-50 text-amber-600' :
                              'bg-slate-100 text-slate-500'
                            }`}>{row.status}</span>
                          </td>
                          <td className="py-2.5 text-slate-400 text-xs">{new Date(row.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Quick links */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {assessmentId && [
                { icon: BarChart3, label: 'TBHI Score', path: `/assessments/${assessmentId}/score` },
                { icon: Users,     label: 'Benchmark Comparison', path: `/assessments/${assessmentId}/benchmark-comparison` },
                { icon: FileText,  label: 'Health Report', path: `/assessments/${assessmentId}/report` },
              ].map(link => (
                <button
                  key={link.path}
                  onClick={() => navigate(link.path)}
                  className="flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-left group"
                >
                  <link.icon size={18} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                  <span className="text-sm font-medium text-slate-600 group-hover:text-blue-700">{link.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
