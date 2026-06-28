import { useState } from 'react';
import {
  ShieldCheck, Play, RefreshCw, CheckCircle, AlertTriangle, XCircle,
  ChevronDown, ChevronRight, Activity, BarChart2, Layers, ArrowRight, X,
} from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, DataTable, EmptyState,
  SearchInput, TabNav,
} from '../../components/benchmark/BenchmarkShared';
import {
  useBenchmarkDataQualityEngine,
  CHECK_TYPE_META,
  type CheckType,
  type QualityIssue,
  type QualityScore,
} from '../../hooks/useBenchmarkDataQualityEngine';

// ─── Severity badge ───────────────────────────────────────────────────────────
function SeverityBadge({ s }: { s: string }) {
  const map: Record<string, string> = {
    critical: 'bg-error-100 text-error-700 border border-error-200',
    warning:  'bg-warning-100 text-warning-700 border border-warning-200',
    info:     'bg-primary-100 text-primary-700 border border-primary-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${map[s] ?? 'bg-navy-100 text-navy-700'}`}>
      {s}
    </span>
  );
}

// ─── Output decision badge ────────────────────────────────────────────────────
function DecisionBadge({ d }: { d: string }) {
  const map: Record<string, { cls: string; icon: React.ReactNode; label: string }> = {
    approved:     { cls: 'bg-success-100 text-success-700', icon: <CheckCircle size={10} />, label: 'Approved' },
    needs_review: { cls: 'bg-warning-100 text-warning-700', icon: <AlertTriangle size={10} />, label: 'Needs Review' },
    rejected:     { cls: 'bg-error-100 text-error-700',     icon: <XCircle size={10} />,    label: 'Rejected' },
  };
  const cfg = map[d] ?? map['needs_review'];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.cls}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

// ─── Score pill ───────────────────────────────────────────────────────────────
function ScorePill({ value, label }: { value: number | null; label: string }) {
  const v = value ?? 0;
  const color = v >= 80 ? 'text-success-700 bg-success-50' : v >= 50 ? 'text-warning-700 bg-warning-50' : 'text-error-700 bg-error-50';
  return (
    <div className={`flex flex-col items-center px-3 py-1.5 rounded-lg ${color}`}>
      <span className="text-lg font-bold">{v.toFixed(0)}</span>
      <span className="text-[10px] font-medium uppercase tracking-wide opacity-80">{label}</span>
    </div>
  );
}

// ─── Gauge bar ────────────────────────────────────────────────────────────────
function GaugeBar({ value, color = 'bg-primary-500' }: { value: number; color?: string }) {
  return (
    <div className="flex-1 bg-navy-100 rounded-full h-2 overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

// ─── Score bar row ────────────────────────────────────────────────────────────
function ScoreRow({ label, value, color }: { label: string; value: number | null; color: string }) {
  const v = value ?? 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-navy-600 w-28 shrink-0">{label}</span>
      <GaugeBar value={v} color={color} />
      <span className="text-xs font-semibold text-navy-700 w-10 text-right">{v.toFixed(1)}</span>
    </div>
  );
}

// ─── Issue detail drawer ──────────────────────────────────────────────────────
function IssueDrawer({ issue, onClose, onResolve, resolving }: {
  issue: QualityIssue; onClose: () => void;
  onResolve: (id: string) => void; resolving: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">Issue Detail</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4 flex-1">
          <div className="flex gap-2">
            <SeverityBadge s={issue.severity} />
            <DecisionBadge d={issue.output_decision} />
            {issue.auto_correctable && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-700">Auto-fixable</span>
            )}
          </div>
          <div>
            <p className="text-xs text-navy-500 uppercase tracking-wide font-medium mb-1">Check Type</p>
            <p className="text-sm font-semibold text-navy-800">{CHECK_TYPE_META[issue.check_type]?.label ?? issue.check_type}</p>
          </div>
          <div>
            <p className="text-xs text-navy-500 uppercase tracking-wide font-medium mb-1">Issue</p>
            <p className="text-sm text-navy-700">{issue.issue_description}</p>
          </div>
          {issue.field_name && (
            <div>
              <p className="text-xs text-navy-500 uppercase tracking-wide font-medium mb-1">Affected Field</p>
              <code className="text-xs bg-navy-50 px-2 py-1 rounded text-navy-700">{issue.field_name}</code>
            </div>
          )}
          {issue.suggested_action && (
            <div className="bg-primary-50 border border-primary-100 rounded-lg p-3">
              <p className="text-xs text-primary-700 font-semibold mb-1 flex items-center gap-1"><ArrowRight size={10} />Suggested Action</p>
              <p className="text-sm text-primary-800">{issue.suggested_action}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 text-xs">
            {issue.metric_name && (
              <div><p className="text-navy-500 font-medium mb-0.5">Metric</p><p className="text-navy-700">{issue.metric_name}</p></div>
            )}
            {issue.source_name && (
              <div><p className="text-navy-500 font-medium mb-0.5">Source</p><p className="text-navy-700">{issue.source_name}</p></div>
            )}
            {issue.report_year != null && (
              <div><p className="text-navy-500 font-medium mb-0.5">Year</p><p className="text-navy-700">{issue.report_year}</p></div>
            )}
            <div>
              <p className="text-navy-500 font-medium mb-0.5">Detected</p>
              <p className="text-navy-700">{new Date(issue.created_at).toLocaleDateString()}</p>
            </div>
          </div>
          {issue.resolved && (
            <div className="flex items-center gap-2 bg-success-50 border border-success-100 rounded-lg p-3 text-sm text-success-700">
              <CheckCircle size={14} />
              <span>Resolved by <strong>{issue.resolved_by}</strong> on {issue.resolved_at ? new Date(issue.resolved_at).toLocaleDateString() : '—'}</span>
            </div>
          )}
        </div>
        {!issue.resolved && (
          <div className="p-5 border-t border-navy-100">
            <button
              onClick={() => onResolve(issue.id)}
              disabled={resolving}
              className="w-full btn-primary text-sm py-2.5"
            >
              {resolving ? 'Resolving…' : 'Mark Resolved'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Score detail drawer ──────────────────────────────────────────────────────
function ScoreDrawer({ score, onClose }: { score: QualityScore; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">Record Scores</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-5">
          <div>
            <p className="text-xs text-navy-500 uppercase tracking-wide font-medium mb-1">Metric</p>
            <p className="text-sm font-semibold text-navy-800">{score.metric_name ?? '—'}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {score.source_name && <div><p className="text-navy-500 mb-0.5">Source</p><p className="text-navy-700">{score.source_name}</p></div>}
            {score.report_year != null && <div><p className="text-navy-500 mb-0.5">Year</p><p className="text-navy-700">{score.report_year}</p></div>}
            {score.unit && <div><p className="text-navy-500 mb-0.5">Unit</p><p className="text-navy-700">{score.unit}</p></div>}
            {score.transportation_mode && <div><p className="text-navy-500 mb-0.5">Mode</p><p className="text-navy-700">{score.transportation_mode}</p></div>}
          </div>
          <div className="flex gap-2 flex-wrap">
            <DecisionBadge d={score.output_decision} />
            {score.critical_count > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-error-100 text-error-700">
                {score.critical_count} critical issue{score.critical_count > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="space-y-3">
            <p className="text-xs text-navy-500 uppercase tracking-wide font-medium">Score Breakdown</p>
            <ScoreRow label="Confidence"   value={score.confidence_score}   color="bg-primary-500" />
            <ScoreRow label="Quality"      value={score.quality_score}      color="bg-secondary-500" />
            <ScoreRow label="Completeness" value={score.completeness_score} color="bg-success-500" />
            <ScoreRow label="Reliability"  value={score.reliability_score}  color="bg-warning-500" />
          </div>
          <div className="flex gap-3 justify-center pt-2">
            <ScorePill value={score.confidence_score}   label="Confidence" />
            <ScorePill value={score.quality_score}      label="Quality" />
            <ScorePill value={score.completeness_score} label="Complete" />
            <ScorePill value={score.reliability_score}  label="Reliable" />
          </div>
          <div className="bg-navy-50 rounded-lg p-3 text-xs text-navy-600 space-y-1">
            <p><strong className="text-navy-800">Confidence:</strong> Extracted from AI confidence during document parsing (0–100)</p>
            <p><strong className="text-navy-800">Quality:</strong> Starts at 100 — deducted per issue found (–20 critical, –10 warning, –3 info)</p>
            <p><strong className="text-navy-800">Completeness:</strong> Percentage of 8 key fields that are populated</p>
            <p><strong className="text-navy-800">Reliability:</strong> Composite of source linkage, confidence, and data recency</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Run History Tab ──────────────────────────────────────────────────────────
function RunHistoryTab({
  runs, selectedRunId, onSelect, onApply, running,
}: {
  runs: ReturnType<typeof useBenchmarkDataQualityEngine>['runs'];
  selectedRunId: string | null;
  onSelect: (id: string) => void;
  onApply: (id: string) => void;
  running: boolean;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      {runs.length === 0 ? (
        <EmptyState icon={Activity} title="No quality runs yet" description="Run the Data Quality Engine to analyse your benchmark staging records." />
      ) : runs.map(r => (
        <div
          key={r.run_id}
          className={`border rounded-xl overflow-hidden transition-all ${selectedRunId === r.run_id ? 'border-primary-300 shadow-sm' : 'border-navy-200'}`}
        >
          <button
            className="w-full flex items-center gap-4 px-5 py-4 hover:bg-navy-50/60 transition-colors text-left"
            onClick={() => { onSelect(r.run_id); setExpanded(prev => prev === r.run_id ? null : r.run_id); }}
          >
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${r.status === 'completed' ? 'bg-success-500' : r.status === 'running' ? 'bg-warning-500 animate-pulse' : 'bg-error-500'}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-navy-800 text-sm">
                  {r.scope === 'all' ? 'Full Engine Run' : `${r.scope === 'source' ? 'Source' : 'Upload'}: ${r.scope_value ?? '—'}`}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                  r.status === 'completed' ? 'bg-success-100 text-success-700' :
                  r.status === 'running'   ? 'bg-warning-100 text-warning-700 animate-pulse' :
                  'bg-error-100 text-error-700'
                }`}>{r.status}</span>
              </div>
              <p className="text-xs text-navy-500 mt-0.5">{new Date(r.started_at).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-6 text-xs text-navy-600 shrink-0">
              <div className="text-center"><span className="block font-bold text-navy-800">{r.records_checked}</span><span>Checked</span></div>
              <div className="text-center"><span className="block font-bold text-error-700">{r.issues_found}</span><span>Issues</span></div>
              <div className="text-center"><span className="block font-bold text-success-700">{r.approved_count}</span><span>Approved</span></div>
              {expanded === r.run_id ? <ChevronDown size={16} className="text-navy-400" /> : <ChevronRight size={16} className="text-navy-400" />}
            </div>
          </button>

          {expanded === r.run_id && r.status === 'completed' && (
            <div className="px-5 pb-4 bg-navy-50/40 border-t border-navy-100">
              <div className="grid grid-cols-4 gap-4 py-3">
                <ScoreRow label="Avg Confidence"   value={r.avg_confidence}   color="bg-primary-500" />
                <ScoreRow label="Avg Quality"      value={r.avg_quality}      color="bg-secondary-500" />
                <ScoreRow label="Avg Completeness" value={r.avg_completeness} color="bg-success-500" />
                <ScoreRow label="Avg Reliability"  value={r.avg_reliability}  color="bg-warning-500" />
              </div>
              <div className="flex items-center gap-4 pt-2">
                <div className="flex gap-3 text-xs">
                  <span className="flex items-center gap-1 text-success-700"><CheckCircle size={11} />{r.approved_count} approved</span>
                  <span className="flex items-center gap-1 text-warning-700"><AlertTriangle size={11} />{r.needs_review_count} needs review</span>
                  <span className="flex items-center gap-1 text-error-700"><XCircle size={11} />{r.rejected_count} rejected</span>
                </div>
                <button
                  onClick={() => onApply(r.run_id)}
                  disabled={running}
                  className="ml-auto text-xs px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium disabled:opacity-50"
                >
                  Apply Decisions to Staging
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Check Summary Tab ────────────────────────────────────────────────────────
function CheckSummaryTab({
  checkSummary, issues, onResolveAll, resolving, onIssueClick,
}: {
  checkSummary: ReturnType<typeof useBenchmarkDataQualityEngine>['checkSummary'];
  issues: QualityIssue[];
  onResolveAll: (ct: CheckType) => void;
  resolving: boolean;
  onIssueClick: (i: QualityIssue) => void;
}) {
  const [expanded, setExpanded] = useState<CheckType | null>(null);

  if (checkSummary.length === 0) {
    return <EmptyState icon={ShieldCheck} title="No check results" description="Select a run to view check summaries." />;
  }

  return (
    <div className="space-y-3">
      {checkSummary.map(c => {
        const meta = CHECK_TYPE_META[c.check_type as CheckType];
        const runIssues = issues.filter(i => i.check_type === c.check_type);
        const isExp = expanded === c.check_type;
        return (
          <div key={c.check_type} className="border border-navy-200 rounded-xl overflow-hidden">
            <button
              className="w-full flex items-center gap-4 px-5 py-4 hover:bg-navy-50/60 transition-colors text-left"
              onClick={() => setExpanded(isExp ? null : c.check_type as CheckType)}
            >
              <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                c.critical_count > 0 ? 'bg-error-500' :
                c.warning_count  > 0 ? 'bg-warning-500' :
                c.total_issues   > 0 ? 'bg-primary-400' : 'bg-success-400'
              }`} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-navy-800 text-sm">{meta?.label ?? c.check_type}</p>
                <p className="text-xs text-navy-500">{meta?.description}</p>
              </div>
              <div className="flex items-center gap-4 text-xs shrink-0">
                {c.critical_count > 0 && <span className="flex items-center gap-1 text-error-700 font-medium"><XCircle size={11} />{c.critical_count} critical</span>}
                {c.warning_count  > 0 && <span className="flex items-center gap-1 text-warning-700 font-medium"><AlertTriangle size={11} />{c.warning_count} warning</span>}
                {c.info_count     > 0 && <span className="text-primary-600">{c.info_count} info</span>}
                {c.total_issues === 0 && <span className="flex items-center gap-1 text-success-700 font-medium"><CheckCircle size={11} />Passed</span>}
                {isExp ? <ChevronDown size={16} className="text-navy-400" /> : <ChevronRight size={16} className="text-navy-400" />}
              </div>
            </button>

            {isExp && (
              <div className="border-t border-navy-100 bg-navy-50/30">
                {runIssues.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-navy-500">No issues found for this check.</p>
                ) : (
                  <>
                    <div className="flex items-center justify-between px-5 py-2.5 border-b border-navy-100">
                      <p className="text-xs text-navy-500">{runIssues.filter(i => !i.resolved).length} unresolved</p>
                      <button
                        onClick={() => onResolveAll(c.check_type as CheckType)}
                        disabled={resolving}
                        className="text-xs px-3 py-1 bg-success-50 text-success-700 hover:bg-success-100 rounded-lg font-medium transition-colors"
                      >
                        Resolve All
                      </button>
                    </div>
                    <div className="divide-y divide-navy-100 max-h-64 overflow-y-auto">
                      {runIssues.slice(0, 30).map(i => (
                        <button
                          key={i.id}
                          onClick={() => onIssueClick(i)}
                          className="w-full flex items-start gap-3 px-5 py-3 hover:bg-white transition-colors text-left"
                        >
                          <SeverityBadge s={i.severity} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-navy-700 truncate">{i.issue_description}</p>
                            {i.metric_name && <p className="text-xs text-navy-400 mt-0.5">{i.metric_name}</p>}
                          </div>
                          {i.resolved && <CheckCircle size={12} className="text-success-500 shrink-0 mt-0.5" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Scores Tab ───────────────────────────────────────────────────────────────
function ScoresTab({
  scores, onScoreClick,
}: {
  scores: QualityScore[];
  onScoreClick: (s: QualityScore) => void;
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');

  const filtered = scores.filter(s =>
    (!search || s.metric_name?.toLowerCase().includes(search.toLowerCase()) || s.source_name?.toLowerCase().includes(search.toLowerCase())) &&
    (!filter || s.output_decision === filter)
  );

  if (scores.length === 0) {
    return <EmptyState icon={BarChart2} title="No scores computed" description="Run the quality engine to generate per-record scores." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search metric or source…" />
        <select className="input-field max-w-xs py-2 text-sm" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All decisions</option>
          <option value="approved">Approved</option>
          <option value="needs_review">Needs Review</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      <DataTable
        headers={['Metric', 'Source', 'Year', 'Confidence', 'Quality', 'Completeness', 'Reliability', 'Issues', 'Decision']}
        loading={false}
        rows={6}
      >
        {filtered.length === 0 ? (
          <tr><td colSpan={9}><EmptyState icon={BarChart2} title="No records match" description="Adjust your filters to see scores." /></td></tr>
        ) : filtered.map(s => (
          <tr
            key={s.staging_id}
            className="hover:bg-navy-50/50 transition-colors cursor-pointer"
            onClick={() => onScoreClick(s)}
          >
            <td className="px-6 py-3 text-xs font-medium text-navy-900 max-w-xs">
              <span className="truncate block" title={s.metric_name}>{s.metric_name ?? '—'}</span>
            </td>
            <td className="px-6 py-3 text-xs text-navy-600">{s.source_name ?? '—'}</td>
            <td className="px-6 py-3 text-xs text-navy-600">{s.report_year ?? '—'}</td>
            <td className="px-6 py-3">
              <div className="flex items-center gap-2">
                <GaugeBar value={s.confidence_score} color="bg-primary-400" />
                <span className="text-xs text-navy-600 w-8 shrink-0">{s.confidence_score.toFixed(0)}</span>
              </div>
            </td>
            <td className="px-6 py-3">
              <div className="flex items-center gap-2">
                <GaugeBar value={s.quality_score} color="bg-secondary-400" />
                <span className="text-xs text-navy-600 w-8 shrink-0">{s.quality_score.toFixed(0)}</span>
              </div>
            </td>
            <td className="px-6 py-3">
              <div className="flex items-center gap-2">
                <GaugeBar value={s.completeness_score} color="bg-success-400" />
                <span className="text-xs text-navy-600 w-8 shrink-0">{s.completeness_score.toFixed(0)}</span>
              </div>
            </td>
            <td className="px-6 py-3">
              <div className="flex items-center gap-2">
                <GaugeBar value={s.reliability_score} color="bg-warning-400" />
                <span className="text-xs text-navy-600 w-8 shrink-0">{s.reliability_score.toFixed(0)}</span>
              </div>
            </td>
            <td className="px-6 py-3 text-xs text-center">
              {s.issue_count > 0 ? (
                <span className={`font-semibold ${s.critical_count > 0 ? 'text-error-700' : 'text-warning-600'}`}>{s.issue_count}</span>
              ) : <span className="text-navy-400">—</span>}
            </td>
            <td className="px-6 py-3"><DecisionBadge d={s.output_decision} /></td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

// ─── All Issues Tab ───────────────────────────────────────────────────────────
function IssuesTab({
  issues, onIssueClick, resolving,
}: {
  issues: QualityIssue[];
  onIssueClick: (i: QualityIssue) => void;
  resolving: boolean;
}) {
  const [search, setSearch]       = useState('');
  const [severityF, setSeverityF] = useState('');
  const [checkF, setCheckF]       = useState('');
  const [showResolved, setShowResolved] = useState(false);

  const filtered = issues.filter(i =>
    (!search || i.issue_description.toLowerCase().includes(search.toLowerCase()) || i.metric_name?.toLowerCase().includes(search.toLowerCase())) &&
    (!severityF || i.severity === severityF) &&
    (!checkF    || i.check_type === checkF) &&
    (showResolved || !i.resolved)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search issue or metric…" />
        <select className="input-field max-w-xs py-2 text-sm" value={severityF} onChange={e => setSeverityF(e.target.value)}>
          <option value="">All severities</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>
        <select className="input-field max-w-xs py-2 text-sm" value={checkF} onChange={e => setCheckF(e.target.value)}>
          <option value="">All check types</option>
          {Object.entries(CHECK_TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-navy-700 cursor-pointer ml-auto">
          <input type="checkbox" className="rounded" checked={showResolved} onChange={e => setShowResolved(e.target.checked)} />
          Show resolved
        </label>
      </div>
      <DataTable
        headers={['Severity', 'Check Type', 'Metric', 'Source', 'Field', 'Issue', 'Decision', 'Status']}
        loading={false}
        rows={6}
      >
        {filtered.length === 0 ? (
          <tr><td colSpan={8}><EmptyState icon={ShieldCheck} title="No issues found" description="All checks passed or no run is selected." /></td></tr>
        ) : filtered.map(i => (
          <tr
            key={i.id}
            onClick={() => onIssueClick(i)}
            className={`hover:bg-navy-50/50 cursor-pointer transition-colors ${i.severity === 'critical' && !i.resolved ? 'bg-error-50/20' : ''}`}
          >
            <td className="px-6 py-3"><SeverityBadge s={i.severity} /></td>
            <td className="px-6 py-3 text-xs text-navy-700 font-medium">{CHECK_TYPE_META[i.check_type]?.label ?? i.check_type}</td>
            <td className="px-6 py-3 text-xs text-navy-700 max-w-xs"><span className="truncate block">{i.metric_name ?? '—'}</span></td>
            <td className="px-6 py-3 text-xs text-navy-600">{i.source_name ?? '—'}</td>
            <td className="px-6 py-3">
              {i.field_name && <code className="text-xs bg-navy-50 px-1.5 py-0.5 rounded text-navy-600">{i.field_name}</code>}
            </td>
            <td className="px-6 py-3 text-xs text-navy-600 max-w-xs">
              <span className="truncate block" title={i.issue_description}>{i.issue_description}</span>
            </td>
            <td className="px-6 py-3"><DecisionBadge d={i.output_decision} /></td>
            <td className="px-6 py-3">
              {i.resolved
                ? <span className="flex items-center gap-1 text-xs text-success-700"><CheckCircle size={11} />Resolved</span>
                : <span className="text-xs text-warning-600 font-medium">Open</span>}
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

// ─── Run Config Modal ─────────────────────────────────────────────────────────
function RunModal({ onRun, onClose, running }: {
  onRun: (scope: 'all' | 'source' | 'upload', value?: string) => void;
  onClose: () => void;
  running: boolean;
}) {
  const [scope, setScope]   = useState<'all' | 'source' | 'upload'>('all');
  const [value, setValue]   = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">Run Data Quality Engine</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="input-label">Scope</label>
            <select className="input-field" value={scope} onChange={e => setScope(e.target.value as typeof scope)}>
              <option value="all">All staging records</option>
              <option value="source">Specific source</option>
              <option value="upload">Specific upload</option>
            </select>
          </div>
          {scope !== 'all' && (
            <div>
              <label className="input-label">{scope === 'source' ? 'Source Name' : 'Upload ID'}</label>
              <input
                className="input-field"
                value={value}
                onChange={e => setValue(e.target.value)}
                placeholder={scope === 'source' ? 'e.g. ATRI 2024 Report' : 'Upload UUID'}
              />
            </div>
          )}
          <div className="bg-primary-50 border border-primary-100 rounded-lg p-3 text-xs text-primary-700 space-y-1">
            <p className="font-semibold">Checks that will run:</p>
            {Object.values(CHECK_TYPE_META).map(m => (
              <p key={m.label} className="flex items-center gap-1"><CheckCircle size={10} />{m.label}</p>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-navy-100">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={() => onRun(scope, scope !== 'all' ? value : undefined)}
            disabled={running || (scope !== 'all' && !value.trim())}
            className="btn-primary text-sm py-2.5 px-5 flex items-center gap-2"
          >
            <Play size={13} />
            {running ? 'Running…' : 'Run Engine'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
const TABS = [
  { key: 'runs',    label: 'Run History',    icon: Activity },
  { key: 'checks',  label: 'Check Results',  icon: ShieldCheck },
  { key: 'scores',  label: 'Scores',         icon: BarChart2 },
  { key: 'issues',  label: 'All Issues',     icon: Layers },
];

export default function BenchmarkDataQualityEnginePage() {
  const {
    runs, selectedRunId, selectedRun, issues, scores, checkSummary,
    loading, running, resolving, stats,
    setSelectedRunId, triggerRun, resolveIssue, resolveAll, applyDecisionsToStaging,
    refresh,
  } = useBenchmarkDataQualityEngine();

  const [tab, setTab]             = useState('runs');
  const [showRunModal, setRunModal] = useState(false);
  const [issueDrawer, setIssueDrawer] = useState<QualityIssue | null>(null);
  const [scoreDrawer, setScoreDrawer] = useState<QualityScore | null>(null);

  const handleRun = async (scope: 'all' | 'source' | 'upload', value?: string) => {
    setRunModal(false);
    await triggerRun(scope, value);
    setTab('checks');
  };

  return (
    <PageWrapper>
      <SectionHeader
        title="Data Quality Engine"
        description="Automatically detect duplicates, missing values, invalid units, outliers, stale benchmarks, date errors, and missing source references across all staged benchmark records."
        action={
          <div className="flex gap-2">
            <button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
            <button onClick={() => setRunModal(true)} disabled={running} className="btn-primary text-sm py-2 px-4 gap-2">
              <Play size={14} />{running ? 'Running…' : 'Run Engine'}
            </button>
          </div>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <StatCard title="Total Runs"    value={stats.totalRuns}         icon={Activity}       />
        <StatCard title="Issues Found"  value={stats.totalIssues}       icon={ShieldCheck}    iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Critical"      value={stats.criticalCount}     icon={XCircle}        iconBg="bg-error-100"   iconColor="text-error-600" />
        <StatCard title="Warnings"      value={stats.warningCount}      icon={AlertTriangle}  iconBg="bg-warning-100" iconColor="text-warning-500" />
        <StatCard title="Approved"      value={stats.approvedScores}    icon={CheckCircle}    iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Needs Review"  value={stats.needsReviewScores} icon={AlertTriangle}  iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Rejected"      value={stats.rejectedScores}    icon={XCircle}        iconBg="bg-error-100"   iconColor="text-error-600" />
      </div>

      {/* Selected run scores summary */}
      {selectedRun && selectedRun.status === 'completed' && (
        <div className="bg-white border border-navy-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-semibold text-navy-800 text-sm">Latest Run Summary</p>
              <p className="text-xs text-navy-500">{new Date(selectedRun.started_at).toLocaleString()} — {selectedRun.records_checked} records checked</p>
            </div>
            <div className="flex gap-3">
              <ScorePill value={selectedRun.avg_confidence}   label="Confidence" />
              <ScorePill value={selectedRun.avg_quality}      label="Quality" />
              <ScorePill value={selectedRun.avg_completeness} label="Complete" />
              <ScorePill value={selectedRun.avg_reliability}  label="Reliable" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <ScoreRow label="Avg Confidence"   value={selectedRun.avg_confidence}   color="bg-primary-500" />
            <ScoreRow label="Avg Quality"      value={selectedRun.avg_quality}      color="bg-secondary-500" />
            <ScoreRow label="Avg Completeness" value={selectedRun.avg_completeness} color="bg-success-500" />
            <ScoreRow label="Avg Reliability"  value={selectedRun.avg_reliability}  color="bg-warning-500" />
          </div>
        </div>
      )}

      {/* Tabs */}
      <TabNav tabs={TABS} active={tab} onChange={setTab} />

      {tab === 'runs' && (
        <RunHistoryTab
          runs={runs}
          selectedRunId={selectedRunId}
          onSelect={setSelectedRunId}
          onApply={applyDecisionsToStaging}
          running={running}
        />
      )}

      {tab === 'checks' && (
        <CheckSummaryTab
          checkSummary={checkSummary}
          issues={issues}
          onResolveAll={resolveAll}
          resolving={resolving}
          onIssueClick={setIssueDrawer}
        />
      )}

      {tab === 'scores' && (
        <ScoresTab scores={scores} onScoreClick={setScoreDrawer} />
      )}

      {tab === 'issues' && (
        <IssuesTab issues={issues} onIssueClick={setIssueDrawer} resolving={resolving} />
      )}

      {/* Modals & Drawers */}
      {showRunModal && (
        <RunModal onRun={handleRun} onClose={() => setRunModal(false)} running={running} />
      )}
      {issueDrawer && (
        <IssueDrawer
          issue={issueDrawer}
          onClose={() => setIssueDrawer(null)}
          onResolve={async (id) => { await resolveIssue(id); setIssueDrawer(null); }}
          resolving={resolving}
        />
      )}
      {scoreDrawer && (
        <ScoreDrawer score={scoreDrawer} onClose={() => setScoreDrawer(null)} />
      )}
    </PageWrapper>
  );
}
