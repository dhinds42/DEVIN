import { useState } from 'react';
import {
  Shield, AlertTriangle, CheckCircle2, XCircle, RefreshCw,
  ChevronDown, ChevronUp, Target, TrendingUp, FileText,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useDataQuality } from '../../hooks/useDataQuality';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer } from 'recharts';

const BAR_COLORS = (score: number) =>
  score >= 80 ? '#059669' : score >= 60 ? '#0284c7' : score >= 40 ? '#d97706' : '#dc2626';

const SEV_CLS = {
  critical: 'text-red-700 bg-red-50 border-red-200',
  warning:  'text-amber-700 bg-amber-50 border-amber-200',
  info:     'text-blue-700 bg-blue-50 border-blue-200',
} as const;

export default function DataQualityEnginePage() {
  const { profile } = useAuth();
  const { assessments, selectedId, result, loading, computing, setSelectedId, computeQuality } = useDataQuality(profile?.organization_id ?? null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const toggleSection = (key: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const chartData = result?.sections.map(s => ({
    name: s.title.split(' ')[0],
    score: s.quality_score,
    full: s.title,
  })) ?? [];

  const getScoreColor = (score: number) =>
    score >= 80 ? 'text-emerald-700' : score >= 60 ? 'text-blue-700' : score >= 40 ? 'text-amber-700' : 'text-red-700';

  const getScoreBg = (score: number) =>
    score >= 80 ? 'bg-emerald-50 border-emerald-200' : score >= 60 ? 'bg-blue-50 border-blue-200' : score >= 40 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200';

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Data Quality Engine</h1>
          <p className="text-navy-500 text-sm mt-1">Validate and score intake data completeness to maximise TBHI accuracy.</p>
        </div>
        {selectedId && (
          <button onClick={() => computeQuality(selectedId)} disabled={computing}
            className="btn-secondary gap-2 text-sm self-start sm:self-auto">
            <RefreshCw size={14} className={computing ? 'animate-spin' : ''} />
            Recompute
          </button>
        )}
      </div>

      {/* Assessment selector */}
      <div>
        <label className="block text-xs font-semibold text-navy-600 mb-1.5">Assessment</label>
        <select value={selectedId ?? ''} onChange={e => setSelectedId(e.target.value)} className="input max-w-sm">
          <option value="">Select assessment…</option>
          {assessments.map(a => (
            <option key={a.id} value={a.id}>
              {(a.organizations as Record<string, unknown> | undefined)?.name as string ?? 'Assessment'} — {new Date(a.created_at).toLocaleDateString()}
            </option>
          ))}
        </select>
      </div>

      {(loading || computing) && (
        <div className="h-40 flex items-center justify-center gap-3">
          <RefreshCw size={20} className="animate-spin text-primary-500" />
          <span className="text-navy-500 text-sm">{computing ? 'Computing quality scores…' : 'Loading…'}</span>
        </div>
      )}

      {!loading && !computing && result && (
        <>
          {/* Score cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Quality Score', value: `${result.overall_score}%`, icon: Shield, colorClass: getScoreColor(result.overall_score) },
              { label: 'Completeness', value: `${result.completeness_pct}%`, icon: CheckCircle2, colorClass: getScoreColor(result.completeness_pct) },
              { label: 'Issues Found', value: result.issues.length, icon: AlertTriangle, colorClass: result.issues.length > 0 ? 'text-amber-600' : 'text-emerald-600' },
              { label: 'Sections Scored', value: result.sections.length, icon: FileText, colorClass: 'text-navy-600' },
            ].map(s => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="card p-4 flex items-center gap-3">
                  <Icon size={22} className={s.colorClass} />
                  <div>
                    <p className={`text-xl font-black ${s.colorClass}`}>{s.value}</p>
                    <p className="text-xs text-navy-400">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart */}
          <div className="card p-5">
            <h3 className="font-semibold text-navy-900 mb-4">Quality Score by Section</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  formatter={(value: number, _, props) => [`${value}%`, props.payload.full]}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={BAR_COLORS(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Section breakdown */}
          <div className="space-y-2">
            <h3 className="font-semibold text-navy-900">Section Breakdown</h3>
            {result.sections.map(sec => {
              const expanded = expandedSections.has(sec.key);
              return (
                <div key={sec.key} className="card overflow-hidden">
                  <button onClick={() => toggleSection(sec.key)}
                    className="w-full flex items-center gap-4 px-5 py-4 hover:bg-navy-50/50 transition-colors text-left">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-navy-900 text-sm">{sec.title}</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${getScoreBg(sec.quality_score)} ${getScoreColor(sec.quality_score)}`}>
                            {sec.quality_score}%
                          </span>
                          <span className="text-xs text-navy-400">{sec.answered}/{sec.total}</span>
                          {expanded ? <ChevronUp size={14} className="text-navy-400" /> : <ChevronDown size={14} className="text-navy-400" />}
                        </div>
                      </div>
                      <div className="w-full bg-navy-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full transition-all"
                          style={{ width: `${sec.completeness_pct}%`, backgroundColor: BAR_COLORS(sec.quality_score) }} />
                      </div>
                    </div>
                  </button>
                  {expanded && (
                    <div className="border-t border-navy-100 px-5 pb-4 pt-3 space-y-2">
                      <div className="grid grid-cols-3 gap-4 text-center mb-3">
                        <div><p className="text-lg font-black text-navy-800">{sec.completeness_pct}%</p><p className="text-xs text-navy-400">Completeness</p></div>
                        <div><p className="text-lg font-black text-navy-800">{sec.required_answered}/{sec.required_total}</p><p className="text-xs text-navy-400">Required</p></div>
                        <div><p className="text-lg font-black text-navy-800">{sec.issues.length}</p><p className="text-xs text-navy-400">Issues</p></div>
                      </div>
                      {sec.issues.length > 0 && (
                        <ul className="space-y-1.5">
                          {sec.issues.map((issue, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs">
                              <XCircle size={12} className="text-amber-500 flex-shrink-0 mt-0.5" />
                              <span className="text-navy-600">{issue}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {sec.issues.length === 0 && (
                        <div className="flex items-center gap-2 text-xs text-emerald-600">
                          <CheckCircle2 size={12} />All required fields complete
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Recommendations */}
          {result.recommendations.length > 0 && (
            <div className="card p-5 space-y-3">
              <h3 className="font-semibold text-navy-900 flex items-center gap-2">
                <Target size={16} className="text-primary-600" />Recommendations
              </h3>
              <ul className="space-y-2">
                {result.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-navy-700">
                    <TrendingUp size={13} className="text-primary-500 flex-shrink-0 mt-0.5" />{rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-navy-400 text-center">Computed {new Date(result.calculated_at).toLocaleString()}</p>
        </>
      )}

      {!loading && !computing && !result && selectedId && (
        <div className="card p-10 text-center space-y-3">
          <Shield size={36} className="mx-auto text-navy-300" />
          <p className="font-bold text-navy-700">No quality data yet</p>
          <button onClick={() => computeQuality(selectedId)} className="btn-primary text-sm gap-2 mx-auto">
            <RefreshCw size={14} />Compute Now
          </button>
        </div>
      )}
    </div>
  );
}
