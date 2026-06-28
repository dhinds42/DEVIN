import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu, Upload, CheckCircle2, XCircle, AlertTriangle,
  ArrowRight, ToggleLeft, ToggleRight, RefreshCw,
  FileText, Eye, ChevronDown, ChevronRight, Info,
} from 'lucide-react';
import {
  useDetectionRules, useFileDetector,
  type DatasetDetectionRule, type DetectionResult, type RuleMatchDetail,
} from '../../hooks/useDatasetDetection';

// ── Workflow routes ────────────────────────────────────────────────────────────

const WORKFLOW_ROUTES: Record<string, string> = {
  'FMCSA Crash Import Workflow':                    '/fmcsa',
  'FMCSA BASIC Measure Import Workflow':            '/fmcsa/basic-measures',
  'IRS SOI Financial Benchmark Import Workflow':    '/irs-soi',
  'IRS SOI Release Calendar Import Workflow':       '/irs-soi/release-calendar',
};

const FAMILY_COLORS: Record<string, string> = {
  FMCSA:   'bg-blue-100 text-blue-700 border-blue-200',
  IRS_SOI: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const STATUS_CONFIG = {
  confident:      { color: 'bg-emerald-50 border-emerald-300 text-emerald-800', icon: CheckCircle2 },
  low_confidence: { color: 'bg-amber-50 border-amber-300 text-amber-800',   icon: AlertTriangle },
  manual_review:  { color: 'bg-orange-50 border-orange-300 text-orange-800', icon: AlertTriangle },
  no_match:       { color: 'bg-red-50 border-red-300 text-red-800',          icon: XCircle },
};

// ── Confidence bar ─────────────────────────────────────────────────────────────

function ConfidenceBar({ score, threshold }: { score: number; threshold: number }) {
  const barColor = score >= threshold ? 'bg-emerald-500' : score >= 40 ? 'bg-amber-500' : 'bg-red-400';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-slate-200 rounded-full h-2 relative">
        <div className={`h-2 rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${Math.min(score, 100)}%` }} />
        {/* threshold marker */}
        <div className="absolute top-0 h-2 w-0.5 bg-slate-500" style={{ left: `${threshold}%` }} title={`Threshold: ${threshold}%`} />
      </div>
      <span className={`text-xs font-mono font-bold w-10 text-right ${score >= threshold ? 'text-emerald-700' : score >= 40 ? 'text-amber-700' : 'text-red-600'}`}>
        {score.toFixed(0)}%
      </span>
    </div>
  );
}

// ── Detection result card ──────────────────────────────────────────────────────

function DetectionResultCard({ result, onRoute }: { result: DetectionResult; onRoute: (path: string) => void }) {
  const [showDetails, setShowDetails] = useState(false);
  const cfg = STATUS_CONFIG[result.status];
  const StatusIcon = cfg.icon;

  const topMatch = result.matched_rules[0];
  const routePath = result.recommended_workflow ? WORKFLOW_ROUTES[result.recommended_workflow] : null;

  return (
    <div className={`border rounded-xl overflow-hidden ${cfg.color}`}>
      {/* Header */}
      <div className="px-5 py-4">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-2">
            <StatusIcon size={18} />
            <p className="font-bold text-base">
              {result.status === 'confident' ? 'Dataset Identified' :
               result.status === 'low_confidence' ? 'Low Confidence Match' :
               result.status === 'manual_review' ? 'Manual Review Required' :
               'No Match Found'}
            </p>
          </div>
          {result.dataset_family && (
            <span className={`text-xs px-2 py-0.5 rounded border ${FAMILY_COLORS[result.dataset_family] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {result.dataset_family}
            </span>
          )}
        </div>

        {/* File info */}
        <div className="flex items-center gap-2 text-sm mb-3">
          <FileText size={14} />
          <span className="font-medium">{result.file_name}</span>
          <span className="opacity-60">·</span>
          <span className="opacity-70">{result.headers_detected.length} columns detected</span>
          {result.is_wide_format && (
            <>
              <span className="opacity-60">·</span>
              <span className="text-blue-700 font-medium">Wide format ({result.detected_year_columns.length} year columns)</span>
            </>
          )}
        </div>

        {/* Best match details */}
        {topMatch && (
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{topMatch.rule.dataset_type.replace(/_/g, ' ')} — {topMatch.rule.source_name ?? topMatch.rule.dataset_family}</span>
              <span className="opacity-70">threshold: {topMatch.rule.confidence_threshold}%</span>
            </div>
            <ConfidenceBar score={topMatch.confidence_score} threshold={topMatch.rule.confidence_threshold} />
          </div>
        )}

        {/* Recommended workflow */}
        {result.recommended_workflow && (
          <div className="flex items-center justify-between gap-3 p-3 bg-white/60 rounded-lg border border-current/20">
            <div>
              <p className="text-xs font-semibold opacity-70 uppercase tracking-wide mb-0.5">Recommended Workflow</p>
              <p className="font-semibold text-sm">{result.recommended_workflow}</p>
            </div>
            {routePath && (
              <button onClick={() => onRoute(routePath)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors flex-shrink-0">
                Route <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}

        {/* Missing columns */}
        {result.missing_required_columns.length > 0 && (
          <div className="mt-3 p-3 bg-white/40 rounded-lg">
            <p className="text-xs font-semibold opacity-70 mb-1.5">Missing Required Columns</p>
            <div className="flex flex-wrap gap-1.5">
              {result.missing_required_columns.map(col => (
                <span key={col} className="text-xs px-2 py-0.5 bg-red-100 text-red-700 border border-red-200 rounded font-mono">{col}</span>
              ))}
            </div>
          </div>
        )}

        {result.status === 'no_match' && (
          <div className="mt-2 text-sm opacity-75">
            No detection rules matched the uploaded file headers. Route manually to the appropriate import workflow.
          </div>
        )}
      </div>

      {/* Expandable: all rule scores */}
      <div className="border-t border-current/20">
        <button onClick={() => setShowDetails(!showDetails)}
          className="w-full flex items-center gap-2 px-5 py-2.5 text-xs font-semibold hover:bg-white/20 transition-colors">
          {showDetails ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          All Rule Scores ({result.matched_rules.length})
        </button>
        {showDetails && (
          <div className="px-5 pb-4 space-y-2">
            {result.matched_rules.map(m => (
              <RuleMatchRow key={m.rule.rule_id} match={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RuleMatchRow({ match }: { match: RuleMatchDetail }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white/50 rounded-lg overflow-hidden border border-current/10">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/40 transition-colors text-xs">
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${FAMILY_COLORS[match.rule.dataset_family] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
          {match.rule.dataset_family}
        </span>
        <span className="font-medium flex-1 text-left">{match.rule.dataset_type.replace(/_/g, ' ')}</span>
        <span className={`text-xs font-mono font-bold ${match.passes_threshold ? 'text-emerald-700' : 'text-slate-500'}`}>
          {match.confidence_score.toFixed(1)}%
        </span>
        {match.passes_threshold
          ? <CheckCircle2 size={12} className="text-emerald-600 flex-shrink-0" />
          : <XCircle size={12} className="text-slate-400 flex-shrink-0" />}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2 text-xs border-t border-current/10">
          <ConfidenceBar score={match.confidence_score} threshold={match.rule.confidence_threshold} />
          <div className="flex gap-4">
            <div>
              <p className="font-semibold text-emerald-700 mb-1">Matched ({match.matched_required.length})</p>
              <div className="flex flex-wrap gap-1">
                {match.matched_required.map(c => <span key={c} className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded font-mono">{c}</span>)}
                {match.matched_optional.map(c => <span key={c} className="px-1.5 py-0.5 bg-sky-100 text-sky-700 rounded font-mono">{c}*</span>)}
              </div>
            </div>
            {match.missing_required.length > 0 && (
              <div>
                <p className="font-semibold text-red-600 mb-1">Missing ({match.missing_required.length})</p>
                <div className="flex flex-wrap gap-1">
                  {match.missing_required.map(c => <span key={c} className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded font-mono">{c}</span>)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Rules management table ─────────────────────────────────────────────────────

function RulesTable({
  rules, loading, onToggle,
}: {
  rules: DatasetDetectionRule[];
  loading: boolean;
  onToggle: (id: string, current: boolean) => void;
}) {
  const [expandedRule, setExpandedRule] = useState<string | null>(null);

  if (loading) return (
    <div className="flex justify-center py-8">
      <div className="w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
          <tr>
            <th className="px-4 py-3 text-left w-8"></th>
            <th className="px-4 py-3 text-left font-semibold">Family / Type</th>
            <th className="px-4 py-3 text-left font-semibold">Source Name</th>
            <th className="px-4 py-3 text-center font-semibold">Required</th>
            <th className="px-4 py-3 text-center font-semibold">Optional</th>
            <th className="px-4 py-3 text-center font-semibold">Threshold</th>
            <th className="px-4 py-3 text-left font-semibold">Routes To</th>
            <th className="px-4 py-3 text-center font-semibold">Active</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rules.map(rule => {
            const isExpanded = expandedRule === rule.rule_id;
            return (
              <>
                <tr key={rule.rule_id} className={`hover:bg-slate-50 transition-colors ${!rule.active_status ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3">
                    <button onClick={() => setExpandedRule(isExpanded ? null : rule.rule_id)}
                      className="text-slate-400 hover:text-slate-600">
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-1.5 py-0.5 rounded border mr-2 ${FAMILY_COLORS[rule.dataset_family] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {rule.dataset_family}
                    </span>
                    <span className="font-medium text-slate-800">{rule.dataset_type.replace(/_/g, ' ')}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs max-w-[200px] truncate">{rule.source_name ?? '—'}</td>
                  <td className="px-4 py-3 text-center text-slate-900 font-semibold">{rule.required_columns_json.length}</td>
                  <td className="px-4 py-3 text-center text-slate-500">{rule.optional_columns_json.length}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs font-mono font-bold ${rule.confidence_threshold >= 80 ? 'text-emerald-600' : rule.confidence_threshold >= 60 ? 'text-amber-600' : 'text-blue-600'}`}>
                      {rule.confidence_threshold}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs max-w-[200px] truncate">{rule.route_to_workflow}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => onToggle(rule.rule_id, rule.active_status)}
                      className="hover:opacity-80 transition-opacity">
                      {rule.active_status
                        ? <ToggleRight size={20} className="text-emerald-500" />
                        : <ToggleLeft size={20} className="text-slate-400" />}
                    </button>
                  </td>
                </tr>
                {isExpanded && (
                  <tr key={`${rule.rule_id}-exp`}>
                    <td colSpan={8} className="px-4 py-4 bg-slate-50 border-t border-slate-100">
                      <div className="grid grid-cols-2 gap-6 text-xs">
                        <div>
                          <p className="font-semibold text-slate-700 mb-2">Required Columns ({rule.required_columns_json.length})</p>
                          <div className="flex flex-wrap gap-1.5">
                            {rule.required_columns_json.map(col => (
                              <span key={col} className="px-2 py-0.5 bg-red-100 text-red-700 border border-red-200 rounded font-mono">{col}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="font-semibold text-slate-700 mb-2">Optional Columns ({rule.optional_columns_json.length})</p>
                          <div className="flex flex-wrap gap-1.5">
                            {rule.optional_columns_json.map(col => (
                              <span key={col} className="px-2 py-0.5 bg-sky-100 text-sky-700 border border-sky-200 rounded font-mono">{col}</span>
                            ))}
                          </div>
                        </div>
                        {rule.notes && (
                          <div className="col-span-2">
                            <p className="font-semibold text-slate-700 mb-1">Notes</p>
                            <p className="text-slate-600 leading-relaxed">{rule.notes}</p>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function DatasetDetectionEnginePage() {
  const navigate = useNavigate();
  const { rules, loading, stats, refresh, toggleActive } = useDetectionRules();
  const { detecting, result, detectFile, reset } = useFileDetector(rules);
  const [dragging, setDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<'detect' | 'rules'>('detect');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) return;
    await detectFile(file);
  }, [detectFile]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Cpu size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Dataset Detection Engine</h1>
          </div>
          <p className="text-slate-500 text-sm">Phase 31 · Automatic dataset type detection and workflow routing</p>
        </div>
        <button onClick={refresh} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-blue-300 transition-colors">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary widgets */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Detection Rules</p>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-emerald-600 mb-1">Active Rules</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        {stats.byFamily.map(f => (
          <div key={f.family} className={`border rounded-xl p-4 ${FAMILY_COLORS[f.family] ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
            <p className={`text-xs mb-1 ${FAMILY_COLORS[f.family] ? 'text-blue-600' : 'text-slate-500'}`}>{f.family} Rules</p>
            <p className={`text-2xl font-bold ${FAMILY_COLORS[f.family] ? 'text-blue-700' : 'text-slate-900'}`}>{f.count}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['detect', 'rules'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${activeTab === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}>
            {tab === 'detect' ? 'Detect & Route' : 'Detection Rules'}
          </button>
        ))}
      </div>

      {/* DETECT TAB */}
      {activeTab === 'detect' && (
        <div className="space-y-5">
          {/* Info banner */}
          <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">
            <Info size={16} className="mt-0.5 flex-shrink-0 text-blue-600" />
            <div>
              <p className="font-semibold mb-0.5">How it works</p>
              <p className="text-blue-700">Upload any CSV file. The engine reads the header row, scores it against all active detection rules, and recommends the correct import workflow. Confidence ≥ threshold triggers automatic routing. Below threshold routes to manual review.</p>
            </div>
          </div>

          {/* Upload zone */}
          {!result && (
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
                dragging ? 'border-blue-400 bg-blue-50' :
                detecting ? 'border-blue-300 bg-blue-50/50' :
                'border-slate-300 hover:border-blue-300 hover:bg-slate-50'
              }`}>
              <input ref={fileRef} type="file" accept=".csv" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
              {detecting ? (
                <>
                  <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
                  <p className="font-semibold text-blue-700">Analyzing headers...</p>
                </>
              ) : (
                <>
                  <Upload size={36} className="mx-auto text-slate-400 mb-3" />
                  <p className="font-semibold text-slate-700 mb-1">Drop CSV file to detect dataset type</p>
                  <p className="text-sm text-slate-500">Only the header row is read — no data is uploaded or stored during detection</p>
                </>
              )}
            </div>
          )}

          {/* Detection result */}
          {result && (
            <div className="space-y-4">
              <DetectionResultCard result={result} onRoute={navigate} />
              <div className="flex gap-3">
                <button onClick={reset}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-blue-300 transition-colors">
                  <Upload size={14} />
                  Detect Another File
                </button>
                {result.auto_route && result.recommended_workflow && WORKFLOW_ROUTES[result.recommended_workflow] && (
                  <button onClick={() => navigate(WORKFLOW_ROUTES[result.recommended_workflow!])}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
                    Open Import Workflow <ArrowRight size={14} />
                  </button>
                )}
              </div>

              {/* Detected headers */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Eye size={14} className="text-slate-500" />
                  <p className="text-sm font-semibold text-slate-700">Detected Headers ({result.headers_detected.length})</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.headers_detected.map((h, i) => (
                    <span key={i} className={`text-xs px-2 py-0.5 rounded border font-mono ${
                      /^(19|20)\d{2}$/.test(h) ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>{h}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Workflow routing map */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-semibold text-slate-800 mb-4 text-sm">Configured Workflow Routes</p>
            <div className="space-y-2">
              {rules.filter(r => r.active_status).map(r => (
                <div key={r.rule_id} className="flex items-center gap-3 text-sm">
                  <span className={`text-xs px-1.5 py-0.5 rounded border flex-shrink-0 ${FAMILY_COLORS[r.dataset_family] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                    {r.dataset_family}
                  </span>
                  <span className="text-slate-600 w-32 flex-shrink-0">{r.dataset_type.replace(/_/g, ' ')}</span>
                  <span className="text-slate-400 flex-shrink-0">→</span>
                  <span className="text-slate-800 font-medium flex-1">{r.route_to_workflow}</span>
                  <span className="text-xs font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded flex-shrink-0">
                    ≥{r.confidence_threshold}%
                  </span>
                  {WORKFLOW_ROUTES[r.route_to_workflow] && (
                    <button onClick={() => navigate(WORKFLOW_ROUTES[r.route_to_workflow])}
                      className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1">
                      Open <ArrowRight size={11} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RULES TAB */}
      {activeTab === 'rules' && (
        <RulesTable rules={rules} loading={loading} onToggle={toggleActive} />
      )}
    </div>
  );
}
