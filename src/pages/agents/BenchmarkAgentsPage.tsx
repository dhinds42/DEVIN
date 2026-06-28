import { useState, useMemo } from 'react';
import {
  Bot, Play, CheckCircle, XCircle, Clock, RefreshCw,
  ChevronDown, ChevronRight, Zap, Shield, Activity,
  UsersRound, TrendingUp, BarChart2, Database, ArrowRight,
  AlertTriangle, Copy, Eye,
} from 'lucide-react';
import { PageWrapper, SectionHeader, TabNav } from '../../components/benchmark/BenchmarkShared';
import {
  useAgentCenter,
  type AIAgent, type AgentRun, type PromptLibraryItem,
} from '../../hooks/useAgentCenter';

// ── Constants ─────────────────────────────────────────────────────────────────

const BENCHMARK_AGENT_TYPES = [
  'benchmark_extraction',
  'benchmark_validation',
  'data_quality',
  'source_monitoring',
  'peer_group_assignment',
  'benchmark_trend',
  'benchmark_intelligence',
];

const AGENT_META: Record<string, {
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  tag: string;
  module: string;
}> = {
  benchmark_extraction:   { icon: Database,    color: 'text-blue-600',    bg: 'bg-blue-50',    border: 'border-blue-200',    tag: 'Extraction',   module: 'M14' },
  benchmark_validation:   { icon: Shield,      color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', tag: 'Validation',   module: 'M14' },
  data_quality:           { icon: CheckCircle, color: 'text-success-600', bg: 'bg-success-50', border: 'border-success-200', tag: 'Quality',      module: 'M14' },
  source_monitoring:      { icon: Activity,    color: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-200',   tag: 'Monitoring',   module: 'M14' },
  peer_group_assignment:  { icon: UsersRound,  color: 'text-purple-600',  bg: 'bg-purple-50',  border: 'border-purple-200',  tag: 'Peer Groups',  module: 'M14' },
  benchmark_trend:        { icon: TrendingUp,  color: 'text-orange-600',  bg: 'bg-orange-50',  border: 'border-orange-200',  tag: 'Trends',       module: 'M14' },
  benchmark_intelligence: { icon: BarChart2,   color: 'text-primary-600', bg: 'bg-primary-50', border: 'border-primary-200', tag: 'Intelligence', module: 'M14' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string | null) {
  if (!iso) return 'Never';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function StatusDot({ status }: { status: string }) {
  if (status === 'idle')    return <span className="inline-block w-2 h-2 rounded-full bg-success-400" />;
  if (status === 'running') return <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse" />;
  if (status === 'error')   return <span className="inline-block w-2 h-2 rounded-full bg-error-500" />;
  return <span className="inline-block w-2 h-2 rounded-full bg-navy-300" />;
}

function RunStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: 'bg-success-100 text-success-700',
    running:   'bg-amber-100 text-amber-700',
    failed:    'bg-error-100 text-error-700',
    cancelled: 'bg-navy-100 text-navy-500',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] ?? 'bg-navy-100 text-navy-500'}`}>
      {status}
    </span>
  );
}

// ── Run Output Viewer ─────────────────────────────────────────────────────────

function OutputViewer({ run }: { run: AgentRun }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = run.output_text ?? JSON.stringify(run.structured_output, null, 2) ?? '';
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const hasStructured = run.structured_output && Object.keys(run.structured_output).length > 0;
  const displayText = hasStructured
    ? JSON.stringify(run.structured_output, null, 2)
    : run.output_text ?? 'No output';

  return (
    <div className="mt-3 rounded-lg border border-navy-100 bg-navy-50 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-navy-100 bg-white">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-navy-600">Output</span>
          {run.total_tokens != null && (
            <span className="text-xs text-navy-400">{run.total_tokens.toLocaleString()} tokens</span>
          )}
          {run.duration_ms != null && (
            <span className="text-xs text-navy-400">{run.duration_ms}ms</span>
          )}
        </div>
        <button onClick={handleCopy} className="text-xs text-navy-500 hover:text-navy-800 flex items-center gap-1">
          <Copy size={11} />{copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 text-xs text-navy-700 overflow-x-auto max-h-64 leading-relaxed whitespace-pre-wrap">
        {displayText}
      </pre>
    </div>
  );
}

// ── Run Agent Modal ───────────────────────────────────────────────────────────

function RunAgentModal({ agent, prompts, onRun, onClose, running }: {
  agent: AIAgent;
  prompts: PromptLibraryItem[];
  onRun: (inputText: string, promptId?: string) => Promise<void>;
  onClose: () => void;
  running: boolean;
}) {
  const agentPrompts = prompts.filter(p => p.agent_type === agent.agent_type);
  const defaultPrompt = agentPrompts.find(p => p.is_default) ?? agentPrompts[0];
  const [selectedPromptId, setSelectedPromptId] = useState(defaultPrompt?.id ?? '');
  const [inputText, setInputText] = useState('');

  const selectedPrompt = agentPrompts.find(p => p.id === selectedPromptId);

  // Pre-fill input placeholder based on agent type
  const placeholder: Record<string, string> = {
    benchmark_extraction:   '{"content": "Operating ratio for dry van carriers averaged 94.2% in FY2023...", "source_name": "ATRI", "source_year": 2023}',
    benchmark_validation:   '{"records": [{"record_id": "r1", "metric_name": "operating_ratio", "value": 94.2, "unit": "%", "source": "ATRI", "time_period": "2023"}], "transportation_mode": "truck"}',
    data_quality:           '{"dataset": [{"metric_name": "fuel_cost_pct", "value": 35.2, "period": "2023", "source": "internal"}], "context": "Q4 2023 benchmark batch"}',
    source_monitoring:      '{"sources": [{"source_name": "ATRI", "refresh_status": "stale", "last_successful_sync": "2024-01-01", "source_reliability_score": 85, "consecutive_failures": 2}], "alert_threshold_hours": 72}',
    peer_group_assignment:  '{"org_profile": {"transportation_mode": "bus", "fleet_size": 45, "annual_revenue": 8500000, "geography": "regional", "service_type": "scheduled"}, "peer_groups": [{"peer_group_id": "pg1", "peer_group_name": "Mid-Size Urban Bus", "transportation_mode": "bus", "fleet_size_min": 20, "fleet_size_max": 100}]}',
    benchmark_trend:        '{"metric_name": "operating_ratio", "transportation_mode": "truck", "time_series": [{"period": "2019", "value": 91.5}, {"period": "2020", "value": 95.1}, {"period": "2021", "value": 97.8}, {"period": "2022", "value": 94.3}, {"period": "2023", "value": 93.1}], "analysis_window_years": 5}',
    benchmark_intelligence: '{"benchmark_dataset": [{"metric_name": "operating_ratio", "p50": 94.2, "year": 2023}], "time_range": "2019-2023", "transportation_mode": "truck", "focus_category": "financial"}',
  };

  const meta = AGENT_META[agent.agent_type];
  const Icon = meta?.icon ?? Bot;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className={`p-4 rounded-t-xl border-b border-navy-100 flex items-center gap-3 ${meta?.bg ?? 'bg-navy-50'}`}>
          <div className={`p-2 rounded-lg ${meta?.bg ?? 'bg-navy-100'} border ${meta?.border ?? 'border-navy-200'}`}>
            <Icon size={18} className={meta?.color ?? 'text-navy-600'} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-navy-900">{agent.display_name}</h3>
            <p className="text-xs text-navy-500">{agent.model} · {agent.provider}</p>
          </div>
          <button onClick={onClose} className="text-navy-400 hover:text-navy-700 p-1.5 rounded-lg hover:bg-navy-100">
            <XCircle size={16} />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-4">
          {/* Prompt selector */}
          {agentPrompts.length > 1 && (
            <div>
              <label className="input-label">Prompt Template</label>
              <select
                className="input-field text-sm"
                value={selectedPromptId}
                onChange={e => setSelectedPromptId(e.target.value)}
              >
                {agentPrompts.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (v{p.version})</option>
                ))}
              </select>
            </div>
          )}

          {/* Prompt preview */}
          {selectedPrompt && (
            <div className="bg-navy-50 rounded-lg p-3 border border-navy-100">
              <p className="text-xs font-semibold text-navy-600 mb-1">Prompt: {selectedPrompt.name}</p>
              <p className="text-xs text-navy-500 leading-relaxed">{selectedPrompt.description}</p>
              {selectedPrompt.required_inputs?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedPrompt.required_inputs.map(inp => (
                    <span key={inp.key} className={`text-xs px-1.5 py-0.5 rounded font-mono ${inp.required ? 'bg-primary-100 text-primary-700' : 'bg-navy-100 text-navy-600'}`}>
                      {inp.key}{inp.required ? '*' : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Input */}
          <div>
            <label className="input-label">Input (JSON)</label>
            <textarea
              className="input-field font-mono text-xs min-h-[160px] resize-none"
              placeholder={placeholder[agent.agent_type] ?? '{"input": "..."}'}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
            />
            <p className="text-xs text-navy-400 mt-1">Provide JSON matching the agent input schema. See the placeholder for the expected format.</p>
          </div>
        </div>

        <div className="p-4 border-t border-navy-100 flex justify-end gap-3">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={() => onRun(inputText, selectedPromptId || undefined)}
            disabled={running || !inputText.trim()}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            {running ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}
            {running ? 'Running…' : 'Run Agent'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Agent Card ────────────────────────────────────────────────────────────────

function AgentCard({ agent, prompts, runs, onRun, running }: {
  agent: AIAgent;
  prompts: PromptLibraryItem[];
  runs: AgentRun[];
  onRun: (agent: AIAgent) => void;
  running: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const meta = AGENT_META[agent.agent_type];
  const Icon = meta?.icon ?? Bot;
  const agentRuns = runs.filter(r => r.agent_type === agent.agent_type);
  const lastRun = agentRuns[0];
  const successRate = agentRuns.length
    ? Math.round((agentRuns.filter(r => r.status === 'completed').length / agentRuns.length) * 100)
    : null;
  const agentPromptCount = prompts.filter(p => p.agent_type === agent.agent_type).length;

  return (
    <div className={`rounded-xl border ${meta?.border ?? 'border-navy-200'} bg-white shadow-sm overflow-hidden`}>
      {/* Card header */}
      <div className={`p-4 ${meta?.bg ?? 'bg-navy-50'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${meta?.border ?? 'border-navy-200'} ${meta?.bg ?? 'bg-white'}`}>
              <Icon size={20} className={meta?.color ?? 'text-navy-600'} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-navy-900 text-sm leading-tight">{agent.display_name}</h3>
                <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${meta?.bg ?? 'bg-navy-100'} ${meta?.color ?? 'text-navy-600'}`}>
                  {meta?.tag ?? agent.agent_type}
                </span>
              </div>
              <p className="text-xs text-navy-400 mt-0.5">{agent.model} · {agent.provider}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <StatusDot status={running ? 'running' : agent.status} />
            <span className="text-xs text-navy-500">{running ? 'Running' : agent.status}</span>
          </div>
        </div>
        <p className="text-xs text-navy-600 mt-3 leading-relaxed">{agent.description}</p>
      </div>

      {/* Stats row */}
      <div className="px-4 py-2.5 grid grid-cols-4 gap-2 border-b border-navy-100 bg-white">
        <div className="text-center">
          <p className="text-sm font-bold text-navy-900">{agent.total_runs}</p>
          <p className="text-[10px] text-navy-400">Runs</p>
        </div>
        <div className="text-center">
          <p className={`text-sm font-bold ${successRate === null ? 'text-navy-400' : successRate >= 80 ? 'text-success-600' : 'text-amber-600'}`}>
            {successRate === null ? '—' : `${successRate}%`}
          </p>
          <p className="text-[10px] text-navy-400">Success</p>
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-navy-900">{agentPromptCount}</p>
          <p className="text-[10px] text-navy-400">Prompts</p>
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-navy-900">{agent.avg_duration_ms ? `${(agent.avg_duration_ms / 1000).toFixed(1)}s` : '—'}</p>
          <p className="text-[10px] text-navy-400">Avg Time</p>
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="text-xs text-navy-400">
          Last run: {timeAgo(agent.last_run_at)}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setExpanded(e => !e)}
            className="p-1.5 rounded-lg hover:bg-navy-100 text-navy-400"
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <button
            onClick={() => onRun(agent)}
            disabled={running || !agent.is_enabled}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
              agent.is_enabled
                ? `${meta?.bg ?? 'bg-navy-100'} ${meta?.color ?? 'text-navy-700'} hover:opacity-80`
                : 'bg-navy-100 text-navy-400 cursor-not-allowed'
            }`}
          >
            {running ? <RefreshCw size={11} className="animate-spin" /> : <Play size={11} />}
            {running ? 'Running' : 'Run'}
          </button>
        </div>
      </div>

      {/* Expanded: recent runs */}
      {expanded && (
        <div className="border-t border-navy-100 bg-navy-50/50 px-4 py-3">
          <p className="text-xs font-semibold text-navy-600 mb-2">Recent Runs</p>
          {agentRuns.length === 0 ? (
            <p className="text-xs text-navy-400">No runs yet for this agent.</p>
          ) : (
            <div className="space-y-2">
              {agentRuns.slice(0, 3).map(run => (
                <div key={run.id} className="bg-white rounded-lg border border-navy-100 p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <RunStatusBadge status={run.status} />
                    <span className="text-xs text-navy-400">{timeAgo(run.created_at)}</span>
                  </div>
                  {run.status === 'failed' && run.error_message && (
                    <p className="text-xs text-error-600 flex items-start gap-1">
                      <AlertTriangle size={11} className="shrink-0 mt-0.5" />{run.error_message}
                    </p>
                  )}
                  {run.status === 'completed' && (
                    <OutputViewer run={run} />
                  )}
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-navy-400">
                    {run.total_tokens != null && <span>{run.total_tokens.toLocaleString()} tokens</span>}
                    {run.duration_ms != null && <span>{run.duration_ms}ms</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Tab: All Agents ───────────────────────────────────────────────────────────

function AgentGridTab({ agents, prompts, runs, runningAgents, onRun }: {
  agents: AIAgent[];
  prompts: PromptLibraryItem[];
  runs: AgentRun[];
  runningAgents: Set<string>;
  onRun: (agent: AIAgent) => void;
}) {
  const [search, setSearch] = useState('');

  const filtered = agents.filter(a =>
    !search || a.display_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <input
        className="input-field w-64 py-2 text-sm"
        placeholder="Filter agents…"
        value={search}
        onChange={e => setSearch(e.target.value)}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map(agent => (
          <AgentCard
            key={agent.id}
            agent={agent}
            prompts={prompts}
            runs={runs}
            onRun={onRun}
            running={runningAgents.has(agent.id)}
          />
        ))}
      </div>
    </div>
  );
}

// ── Tab: Run History ──────────────────────────────────────────────────────────

function RunHistoryTab({ runs, agents }: { runs: AgentRun[]; agents: AIAgent[] }) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterAgent, setFilterAgent] = useState('all');
  const [expandedRun, setExpandedRun] = useState<string | null>(null);

  const filtered = runs.filter(r => {
    const matchStatus = filterStatus === 'all' || r.status === filterStatus;
    const matchAgent = filterAgent === 'all' || r.agent_type === filterAgent;
    return matchStatus && matchAgent;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <select className="input-field py-2 text-xs w-auto" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="running">Running</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="input-field py-2 text-xs w-auto" value={filterAgent} onChange={e => setFilterAgent(e.target.value)}>
          <option value="all">All Agents</option>
          {agents.map(a => <option key={a.agent_type} value={a.agent_type}>{a.display_name}</option>)}
        </select>
        <span className="text-xs text-navy-400 ml-auto">{filtered.length} runs</span>
      </div>

      <div className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Clock size={28} className="text-navy-300 mx-auto mb-2" />
            <p className="text-sm text-navy-500">No runs found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-navy-50 border-b border-navy-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Agent</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Tokens</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">Duration</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-navy-600">When</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {filtered.slice(0, 50).map(run => {
                const agentMeta = AGENT_META[run.agent_type];
                const Icon = agentMeta?.icon ?? Bot;
                return (
                  <>
                    <tr key={run.id} className="hover:bg-navy-50/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Icon size={14} className={agentMeta?.color ?? 'text-navy-500'} />
                          <span className="font-medium text-navy-800 text-xs">
                            {agents.find(a => a.agent_type === run.agent_type)?.display_name ?? run.agent_type}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><RunStatusBadge status={run.status} /></td>
                      <td className="px-4 py-3 text-xs text-navy-500 font-mono">{run.total_tokens?.toLocaleString() ?? '—'}</td>
                      <td className="px-4 py-3 text-xs text-navy-500">{run.duration_ms != null ? `${run.duration_ms}ms` : '—'}</td>
                      <td className="px-4 py-3 text-xs text-navy-400">{timeAgo(run.created_at)}</td>
                      <td className="px-4 py-3">
                        {(run.output_text || run.structured_output) && (
                          <button onClick={() => setExpandedRun(expandedRun === run.id ? null : run.id)} className="p-1.5 rounded hover:bg-navy-100 text-navy-400">
                            <Eye size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                    {expandedRun === run.id && (
                      <tr key={`${run.id}-exp`} className="bg-navy-50/50">
                        <td colSpan={6} className="px-6 py-4">
                          {run.status === 'failed' && run.error_message && (
                            <p className="text-xs text-error-600">{run.error_message}</p>
                          )}
                          {run.status === 'completed' && <OutputViewer run={run} />}
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Tab: Prompt Library ───────────────────────────────────────────────────────

function PromptLibraryTab({ prompts }: { prompts: PromptLibraryItem[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const g: Record<string, PromptLibraryItem[]> = {};
    prompts.forEach(p => { g[p.agent_type] = g[p.agent_type] ?? []; g[p.agent_type].push(p); });
    return g;
  }, [prompts]);

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([agentType, agentPrompts]) => {
        const meta = AGENT_META[agentType];
        const Icon = meta?.icon ?? Bot;
        return (
          <div key={agentType} className="bg-white rounded-xl border border-navy-100 shadow-sm overflow-hidden">
            <div className={`px-4 py-3 flex items-center gap-2 border-b border-navy-100 ${meta?.bg ?? 'bg-navy-50'}`}>
              <Icon size={14} className={meta?.color ?? 'text-navy-600'} />
              <span className="font-semibold text-navy-900 text-sm">{BENCHMARK_AGENT_TYPES.includes(agentType)
                ? agentPrompts[0] ? agentType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : agentType
                : agentType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
              }</span>
              <span className="text-xs text-navy-400 ml-auto">{agentPrompts.length} prompt{agentPrompts.length > 1 ? 's' : ''}</span>
            </div>
            <div className="divide-y divide-navy-50">
              {agentPrompts.map(p => (
                <div key={p.id}>
                  <div
                    className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-navy-50/40"
                    onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-navy-800">{p.name}</span>
                          {p.is_default && <span className="text-[10px] bg-primary-100 text-primary-700 px-1.5 py-0.5 rounded font-semibold">DEFAULT</span>}
                        </div>
                        <p className="text-xs text-navy-400">{p.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${p.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-navy-100 text-navy-500'}`}>{p.status}</span>
                      {expanded === p.id ? <ChevronDown size={13} className="text-navy-400" /> : <ChevronRight size={13} className="text-navy-400" />}
                    </div>
                  </div>
                  {expanded === p.id && (
                    <div className="px-4 pb-4 bg-navy-50/40">
                      <div className="grid grid-cols-2 gap-4 mb-3">
                        <div>
                          <p className="text-xs font-semibold text-navy-600 mb-1.5">Required Inputs</p>
                          {(p.required_inputs ?? []).map(inp => (
                            <div key={inp.key} className="text-xs flex items-center gap-1.5 py-0.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${inp.required ? 'bg-primary-500' : 'bg-navy-300'}`} />
                              <code className="text-navy-700 font-mono">{inp.key}</code>
                              <span className="text-navy-400">{inp.label}</span>
                              <span className="text-navy-300">({inp.type})</span>
                            </div>
                          ))}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-navy-600 mb-1.5">Expected Outputs</p>
                          {(p.expected_outputs ?? []).map(out => (
                            <div key={out.key} className="text-xs flex items-center gap-1.5 py-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-success-400" />
                              <code className="text-navy-700 font-mono">{out.key}</code>
                              <span className="text-navy-400">{out.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-lg border border-navy-200 bg-white overflow-hidden">
                        <div className="px-3 py-1.5 bg-navy-100 border-b border-navy-200">
                          <span className="text-xs font-semibold text-navy-600">Prompt Text (preview)</span>
                        </div>
                        <pre className="p-3 text-xs text-navy-600 overflow-x-auto max-h-40 whitespace-pre-wrap leading-relaxed">
                          {p.prompt_text.slice(0, 800)}{p.prompt_text.length > 800 ? '\n…' : ''}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Page Shell ────────────────────────────────────────────────────────────────

export default function BenchmarkAgentsPage() {
  const { agents, prompts, runs, loading, runningAgents, runAgent, refresh } = useAgentCenter();
  const [tab, setTab] = useState('agents');
  const [runTarget, setRunTarget] = useState<AIAgent | null>(null);
  const [lastResult, setLastResult] = useState<{ success: boolean; output?: string; error?: string } | null>(null);

  // Filter to benchmark domain agents
  const benchmarkAgents = agents.filter(a => BENCHMARK_AGENT_TYPES.includes(a.agent_type));
  const benchmarkRuns = runs.filter(r => BENCHMARK_AGENT_TYPES.includes(r.agent_type));
  const benchmarkPrompts = prompts.filter(p => BENCHMARK_AGENT_TYPES.includes(p.agent_type));

  // Stats
  const totalRuns = benchmarkRuns.length;
  const completedRuns = benchmarkRuns.filter(r => r.status === 'completed').length;
  const failedRuns = benchmarkRuns.filter(r => r.status === 'failed').length;
  const totalTokens = benchmarkRuns.reduce((s, r) => s + (r.total_tokens ?? 0), 0);
  const activeAgents = benchmarkAgents.filter(a => a.is_enabled).length;

  const handleRun = async (inputText: string, promptId?: string) => {
    if (!runTarget) return;
    setLastResult(null);
    const result = await runAgent(runTarget.id, inputText, promptId);
    setLastResult({ success: result.success, output: result.output, error: result.error });
    setRunTarget(null);
  };

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark AI Agents"
        description="MODULE 14 — 7 specialized agents for benchmark extraction, validation, quality, source monitoring, peer group assignment, trend analysis, and intelligence."
        action={
          <div className="flex items-center gap-2">
            <button onClick={refresh} className="btn-ghost text-sm flex items-center gap-2">
              <RefreshCw size={14} />Refresh
            </button>
          </div>
        }
      />

      {/* Run modal */}
      {runTarget && (
        <RunAgentModal
          agent={runTarget}
          prompts={benchmarkPrompts}
          onRun={handleRun}
          onClose={() => setRunTarget(null)}
          running={runningAgents.has(runTarget.id)}
        />
      )}

      {/* Last result banner */}
      {lastResult && (
        <div className={`flex items-start gap-3 p-4 rounded-xl border ${
          lastResult.success ? 'bg-success-50 border-success-200' : 'bg-error-50 border-error-200'
        }`}>
          {lastResult.success
            ? <CheckCircle size={16} className="text-success-600 shrink-0 mt-0.5" />
            : <AlertTriangle size={16} className="text-error-600 shrink-0 mt-0.5" />}
          <div className="flex-1">
            <p className={`text-sm font-semibold ${lastResult.success ? 'text-success-800' : 'text-error-800'}`}>
              {lastResult.success ? 'Agent run completed successfully' : `Agent run failed: ${lastResult.error}`}
            </p>
          </div>
          <button onClick={() => setLastResult(null)} className="text-navy-400 hover:text-navy-600 p-1"><XCircle size={14} /></button>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Active Agents',    value: loading ? '…' : activeAgents,              color: 'text-success-600', bg: 'bg-success-100', icon: Bot },
          { label: 'Total Runs',       value: loading ? '…' : totalRuns,                 color: 'text-primary-600', bg: 'bg-primary-100', icon: Play },
          { label: 'Completed',        value: loading ? '…' : completedRuns,             color: 'text-success-600', bg: 'bg-success-100', icon: CheckCircle },
          { label: 'Failed',           value: loading ? '…' : failedRuns,                color: 'text-error-600',   bg: 'bg-error-100',   icon: XCircle },
          { label: 'Total Tokens',     value: loading ? '…' : totalTokens.toLocaleString(), color: 'text-purple-600', bg: 'bg-purple-100', icon: Zap },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.bg}`}><Icon size={16} className={s.color} /></div>
              <div>
                <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-navy-500">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Agent capability matrix */}
      <div className="bg-white rounded-xl border border-navy-100 shadow-sm p-5">
        <h3 className="font-bold text-navy-900 mb-4">MODULE 14 — Benchmark Agent Capabilities</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[
            { type: 'benchmark_extraction',   steps: ['Parse source content', 'Identify KPI metrics', 'Score confidence', 'Tag by category'] },
            { type: 'benchmark_validation',    steps: ['Range check values', 'Unit consistency', 'Outlier detection', 'Source credibility'] },
            { type: 'data_quality',            steps: ['Completeness audit', 'Consistency check', 'Freshness analysis', 'Duplicate detection'] },
            { type: 'source_monitoring',       steps: ['Staleness detection', 'API health check', 'Reliability trends', 'Remediation actions'] },
            { type: 'peer_group_assignment',   steps: ['Mode matching (40%)', 'Fleet size check (25%)', 'Revenue range (20%)', 'Geography + service'] },
            { type: 'benchmark_trend',         steps: ['CAGR calculation', 'YoY changes', 'Anomaly detection', 'Forecast next period'] },
            { type: 'benchmark_intelligence',  steps: ['Market trends', 'Competitive gaps', 'Emerging risks', 'Strategic opportunities'] },
          ].map(a => {
            const meta = AGENT_META[a.type];
            const Icon = meta?.icon ?? Bot;
            const agent = benchmarkAgents.find(ag => ag.agent_type === a.type);
            return (
              <div key={a.type} className={`rounded-xl border p-3 ${meta?.border ?? 'border-navy-200'}`}>
                <div className="flex items-center gap-2 mb-2.5">
                  <div className={`p-1.5 rounded-lg ${meta?.bg ?? 'bg-navy-50'}`}>
                    <Icon size={14} className={meta?.color ?? 'text-navy-600'} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-navy-900 leading-tight">{a.type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
                    <p className="text-[10px] text-navy-400">{agent?.model ?? '—'}</p>
                  </div>
                </div>
                <div className="space-y-0.5">
                  {a.steps.map(step => (
                    <div key={step} className="flex items-center gap-1.5 text-[11px] text-navy-600">
                      <ArrowRight size={9} className={meta?.color ?? 'text-navy-400'} />
                      {step}
                    </div>
                  ))}
                </div>
                {agent && (
                  <button
                    onClick={() => setRunTarget(agent)}
                    disabled={runningAgents.has(agent.id) || !agent.is_enabled}
                    className={`mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${meta?.bg ?? 'bg-navy-100'} ${meta?.color ?? 'text-navy-600'} hover:opacity-80`}
                  >
                    {runningAgents.has(agent.id) ? <RefreshCw size={11} className="animate-spin" /> : <Play size={11} />}
                    {runningAgents.has(agent.id) ? 'Running…' : 'Run Agent'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <TabNav
        tabs={[
          { key: 'agents',   label: 'All Agents' },
          { key: 'history',  label: 'Run History', count: totalRuns },
          { key: 'prompts',  label: 'Prompt Library', count: benchmarkPrompts.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="mt-6">
        {tab === 'agents' && (
          <AgentGridTab
            agents={benchmarkAgents}
            prompts={benchmarkPrompts}
            runs={benchmarkRuns}
            runningAgents={runningAgents}
            onRun={setRunTarget}
          />
        )}
        {tab === 'history' && (
          <RunHistoryTab runs={benchmarkRuns} agents={benchmarkAgents} />
        )}
        {tab === 'prompts' && (
          <PromptLibraryTab prompts={benchmarkPrompts} />
        )}
      </div>
    </PageWrapper>
  );
}
