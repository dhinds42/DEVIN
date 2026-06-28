import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, RefreshCw, ChevronDown, ChevronUp,
  CheckCircle, XCircle, AlertTriangle, Info, BarChart3, FileText,
} from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from 'recharts';
import { useTBHIScore } from '../../hooks/useTBHIScore';
import { useAuth } from '../../contexts/AuthContext';
import { useIntakeForm } from '../../hooks/useIntakeForm';
import { ScoreRing, RiskBadge } from '../../components/scoring/ScoreComponents';
import { CATEGORY_LABELS, RISK_BANDS, getRiskBand } from '../../services/scoringEngine';

const RISK_BAR_COLOR: Record<string, string> = {
  excellent: '#059669', healthy: '#16a34a', stable: '#0284c7',
  at_risk: '#d97706', high_risk: '#ea580c', critical: '#dc2626',
};

export default function TBHIScorePage() {
  const { id: assessmentId } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [recomputing, setRecomputing] = useState(false);
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());

  const { result, loading, computeAndSave } = useTBHIScore({
    assessmentId: assessmentId ?? null,
    organizationId: profile?.organization_id ?? null,
  });

  const { formData } = useIntakeForm(assessmentId ?? null);

  const handleRecompute = async () => {
    if (!assessmentId || !formData) return;
    setRecomputing(true);
    await computeAndSave(formData);
    setRecomputing(false);
  };

  const toggleCat = (cat: string) => {
    setExpandedCats(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  };

  const radarData = result?.categories.map(c => ({
    subject: CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS]?.split(' ')[0] ?? c.category,
    score: Math.round(c.rawScore),
    fullMark: 100,
  })) ?? [];

  const barData = [...(result?.categories ?? [])]
    .sort((a, b) => b.rawScore - a.rawScore)
    .map(c => ({
      name: CATEGORY_LABELS[c.category as keyof typeof CATEGORY_LABELS]?.split(' ')[0] ?? c.category,
      score: Math.round(c.rawScore),
      level: c.riskLevel,
    }));

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/assessments')} className="p-2 hover:bg-navy-100 rounded-lg text-navy-500">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">TBHI Score</h1>
            <p className="text-navy-500 text-sm">Transportation Business Health Index assessment results</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            className="btn-secondary flex items-center gap-2 text-sm"
            onClick={handleRecompute}
            disabled={recomputing || !formData}
          >
            <RefreshCw className={`w-4 h-4 ${recomputing ? 'animate-spin' : ''}`} />
            Recompute
          </button>
          <button
            className="btn-secondary flex items-center gap-2 text-sm"
            onClick={() => navigate(`/assessments/${assessmentId}/benchmark-comparison`)}
          >
            <BarChart3 className="w-4 h-4" />
            Compare to Benchmarks
          </button>
          <button
            className="btn-primary flex items-center gap-2 text-sm"
            onClick={() => navigate(`/assessments/${assessmentId}/report`)}
          >
            <FileText className="w-4 h-4" />
            Generate Report
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center h-48 gap-3">
          <RefreshCw size={22} className="text-primary-500 animate-spin" />
          <span className="text-navy-500">Loading score…</span>
        </div>
      )}

      {/* No score yet */}
      {!loading && !result && (
        <div className="card p-12 text-center space-y-4">
          <Info size={40} className="mx-auto text-navy-300" />
          <div>
            <h2 className="text-xl font-semibold text-navy-900">No Score Available</h2>
            <p className="text-navy-500">Complete the intake assessment to generate a TBHI score.</p>
          </div>
          <button className="btn-primary" onClick={handleRecompute} disabled={recomputing || !formData}>
            {recomputing ? 'Computing…' : 'Compute Score Now'}
          </button>
        </div>
      )}

      {/* Score display */}
      {!loading && result && (
        <>
          {/* Hero score card */}
          <div className={`card p-6 sm:p-8 border-2 ${result.riskBand.border}`}>
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
              <div className="flex-shrink-0">
                <ScoreRing score={result.overallScore} size={160} strokeWidth={14} />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start mb-3">
                  <RiskBadge score={result.overallScore} size="lg" />
                  <span className="text-sm text-navy-400">{result.completionPct}% assessment complete</span>
                </div>
                <p className={`text-lg font-medium ${result.riskBand.color}`}>{result.riskBand.description}</p>
                <p className="text-xs text-navy-400 mt-2">
                  Calculated {result.calculatedAt ? new Date(result.calculatedAt).toLocaleString() : ''}
                </p>

                {/* Risk band legend */}
                <div className="flex flex-wrap gap-2 mt-4">
                  {RISK_BANDS.map(b => (
                    <span key={b.level} className={`text-xs px-2.5 py-1 rounded-full border font-medium ${result.riskBand.level === b.level ? `${b.bg} ${b.color} ${b.border}` : 'text-navy-400 bg-navy-50 border-navy-100'}`}>
                      {b.label} ({b.min}–{b.max})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card p-5">
              <h3 className="font-semibold text-navy-900 mb-4">Radar Overview</h3>
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} tickCount={4} />
                  <Radar name="Score" dataKey="score" stroke="#2563eb" fill="#2563eb" fillOpacity={0.3} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-5">
              <h3 className="font-semibold text-navy-900 mb-4">Category Scores</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="score" radius={[3, 3, 0, 0]}>
                    {barData.map((entry, i) => (
                      <Cell key={i} fill={RISK_BAR_COLOR[entry.level] ?? '#64748b'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category detail */}
          <div className="space-y-2">
            <h3 className="font-semibold text-navy-900">Category Breakdown</h3>
            {result.categories.map(cat => {
              const band = getRiskBand(cat.rawScore);
              const expanded = expandedCats.has(cat.category);
              return (
                <div key={cat.category} className="card overflow-hidden">
                  <button
                    onClick={() => toggleCat(cat.category)}
                    className="w-full flex items-center gap-4 px-5 py-4 hover:bg-navy-50/50 transition-colors text-left"
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-navy-900 text-sm">
                          {CATEGORY_LABELS[cat.category as keyof typeof CATEGORY_LABELS] ?? cat.category}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${band.bg} ${band.color} ${band.border}`}>{band.label}</span>
                          <span className="text-sm font-bold text-navy-700 w-7 text-right">{Math.round(cat.rawScore)}</span>
                          {expanded ? <ChevronUp size={14} className="text-navy-400" /> : <ChevronDown size={14} className="text-navy-400" />}
                        </div>
                      </div>
                      <div className="w-full bg-navy-100 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full transition-all"
                          style={{ width: `${cat.rawScore}%`, backgroundColor: RISK_BAR_COLOR[cat.riskLevel] ?? '#64748b' }}
                        />
                      </div>
                    </div>
                  </button>

                  {expanded && cat.details && cat.details.length > 0 && (
                    <div className="border-t border-navy-100 px-5 pb-4 pt-3">
                      <p className="text-xs font-semibold text-navy-400 uppercase tracking-wide mb-2">
                        Question Responses ({cat.questionsAnswered}/{cat.questionsTotal} answered)
                      </p>
                      <div className="space-y-1.5">
                        {(cat.details as unknown as { field: string; score: number; maxScore: number }[]).map((d, i) => {
                          const pct = d.maxScore > 0 ? (d.score / d.maxScore) * 100 : 0;
                          const icon = pct >= 70 ? <CheckCircle size={12} className="text-emerald-500" /> :
                                       pct >= 40 ? <AlertTriangle size={12} className="text-amber-500" /> :
                                                   <XCircle size={12} className="text-red-400" />;
                          return (
                            <div key={i} className="flex items-center gap-2 text-xs text-navy-600">
                              {icon}
                              <span className="flex-1 truncate">{d.field}</span>
                              <span className="font-semibold text-navy-700 flex-shrink-0">{d.score}/{d.maxScore}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
