import { useMemo, useState } from 'react';
import {
  Bot, Play, Square, Clock, CheckCircle2, XCircle, AlertCircle,
  Database, ChevronDown, ChevronUp, Code, Zap, DollarSign,
  RefreshCw, Filter, Search,
} from 'lucide-react';
import { useAgentCenter, type AIAgent, type AgentRun } from '../../hooks/useAgentCenter';

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  idle:      { icon: Clock,        color: 'text-slate-400',   bg: 'bg-slate-100' },
  running:   { icon: Play,         color: 'text-primary-600', bg: 'bg-primary-50' },
  completed: { icon: CheckCircle2, color: 'text-success-600', bg: 'bg-success-50' },
  failed:    { icon: XCircle,      color: 'text-error-600',   bg: 'bg-error-50' },
  cancelled: { icon: Square,       color: 'text-warning-600', bg: 'bg-warning-50' },
  error:     { icon: AlertCircle,  color: 'text-error-600',   bg: 'bg-error-50' },
};

const PROVIDER_CFG: Record<string, { label: string; color: string }> = {
  openai:    { label: 'OpenAI',    color: 'bg-emerald-50 text-emerald-700' },
  grok:      { label: 'Grok',      color: 'bg-sky-50 text-sky-700' },
  anthropic: { label: 'Anthropic', color: 'bg-amber-50 text-amber-700' },
};

const CATEGORY_GROUPS: Record<string, string[]> = {
  'Intake & Docs':     ['intake_summary', 'document_extraction'],
  'Benchmark':         ['benchmark_extraction', 'benchmark_comparison', 'benchmark_intelligence', 'benchmark_routing'],
  'Data Quality':      ['data_quality'],
  'Category Analysis': ['financial_analysis', 'operations_analysis', 'fleet_analysis', 'safety_analysis',
                        'compliance_analysis', 'workforce_analysis', 'technology_analysis',
                        'customer_performance', 'growth_readiness'],
  'Market & Industry': ['economic_conditions', 'industry_positioning'],
  'Synthesis':         ['recommendation', 'executive_report', 'report_quality_review', 'workflow_orchestrator'],
};

function groupForType(agentType: string): string {
  for (const [group, types] of Object.entries(CATEGORY_GROUPS)) {
    if (types.includes(agentType)) return group;
  }
  return 'Other';
}

// ─── Schema viewer ────────────────────────────────────────────────────────────

function SchemaViewer({ schema, label }: { schema: Record<string, unknown>; label: string }) {
  const [open, setOpen] = useState(false);
  if (!schema || Object.keys(schema).length === 0) return null;
  return (
    <div>
      <button onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors">
        <Code size={11} />
        {label}
        {open ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
      </button>
      {open && (
        <pre className="mt-1.5 text-xs bg-slate-900 text-slate-200 rounded-lg p-3 overflow-x-auto">
          {JSON.stringify(schema, null, 2)}
        </pre>
      )}
    </div>
  );
}

// ─── Agent card ───────────────────────────────────────────────────────────────

function AgentCard({
  agent, runs, isRunning, onRun,
}: {
  agent: AIAgent;
  runs: AgentRun[];
  isRunning: boolean;
  onRun: (agentId: string, input: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [inputText, setInputText] = useState('');
  const [showInput, setShowInput] = useState(false);
  const [localRunning, setLocalRunning] = useState(false);

  const pCfg = PROVIDER_CFG[agent.provider] ?? PROVIDER_CFG.openai;
  const agentRuns = runs.slice(0, 5);
  const lastRun = agentRuns[0];
  const lastStatus = lastRun?.status ?? agent.status;
  const sCfg = STATUS_CFG[lastStatus] ?? STATUS_CFG.idle;
  const StatusIcon = sCfg.icon;

  const totalTokens = agentRuns.reduce((s, r) => s + (r.total_tokens ?? 0), 0);
  const estimatedCost = (totalTokens / 1000) * agent.cost_per_1k_tokens;

  const handleRun = async () => {
    setLocalRunning(true);
    try {
      await onRun(agent.id, inputText || `Run ${agent.display_name}`);
    } finally {
      setLocalRunning(false);
      setShowInput(false);
      setInputText('');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3 p-4">
        <div className={`p-2.5 rounded-xl shrink-0 ${sCfg.bg}`}>
          <Bot size={16} className={sCfg.color} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800">{agent.agent_name ?? agent.display_name}</p>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{agent.description}</p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${pCfg.color}`}>{pCfg.label}</span>
              <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{agent.model}</span>
              {agent.token_tracking_enabled && (
                <span className="text-xs bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded flex items-center gap-1">
                  <Zap size={9} />Tokens
                </span>
              )}
              {agent.cost_tracking_enabled && (
                <span className="text-xs bg-success-50 text-success-700 px-1.5 py-0.5 rounded flex items-center gap-1">
                  <DollarSign size={9} />Cost
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <div className="flex items-center gap-1">
              <StatusIcon size={11} className={sCfg.color} />
              <span className={`text-xs font-medium capitalize ${sCfg.color}`}>{lastStatus}</span>
            </div>
            {agent.total_runs > 0 && <span className="text-xs text-slate-400">{agent.total_runs} runs</span>}
            {totalTokens > 0 && <span className="text-xs text-slate-400">{totalTokens.toLocaleString()} tokens</span>}
            {estimatedCost > 0 && <span className="text-xs text-slate-400">${estimatedCost.toFixed(4)}</span>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={() => setExpanded(e => !e)}
            className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            {expanded ? <ChevronUp size={13} className="text-slate-400" /> : <ChevronDown size={13} className="text-slate-400" />}
          </button>
          <button
            onClick={() => setShowInput(s => !s)}
            disabled={isRunning || localRunning || !agent.is_enabled}
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-400 px-3 py-1.5 rounded-lg transition-colors"
          >
            {localRunning
              ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <Play size={11} />}
            Run
          </button>
        </div>
      </div>

      {/* Input panel */}
      {showInput && (
        <div className="border-t border-slate-100 p-3 bg-slate-50 space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Input</p>
          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder={`Paste data or describe the task for ${agent.display_name}...`}
            rows={4}
            className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 resize-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button onClick={() => setShowInput(false)} className="text-xs text-slate-500 hover:text-slate-700 transition-colors">Cancel</button>
            <button onClick={handleRun} disabled={localRunning}
              className="flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 px-3 py-1.5 rounded-lg transition-colors">
              {localRunning
                ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <Play size={11} />}
              Execute
            </button>
          </div>
        </div>
      )}

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-slate-100 p-4 bg-slate-50 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-400">Max Tokens</span>
              <p className="font-semibold text-slate-700 mt-0.5">{agent.max_tokens.toLocaleString()}</p>
            </div>
            <div>
              <span className="text-slate-400">Cost / 1K Tokens</span>
              <p className="font-semibold text-slate-700 mt-0.5">${agent.cost_per_1k_tokens.toFixed(6)}</p>
            </div>
          </div>

          <div className="space-y-2">
            <SchemaViewer schema={agent.input_schema} label="Input Schema" />
            <SchemaViewer schema={agent.output_schema} label="Output Schema" />
          </div>

          {agentRuns.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Recent Runs</p>
              <div className="space-y-1">
                {agentRuns.map(run => {
                  const rCfg = STATUS_CFG[run.status] ?? STATUS_CFG.idle;
                  const RIcon = rCfg.icon;
                  return (
                    <div key={run.id} className="flex items-center gap-2 text-xs text-slate-600 bg-white rounded-lg px-3 py-1.5 border border-slate-100">
                      <RIcon size={11} className={rCfg.color} />
                      <span className="flex-1 truncate">{new Date(run.created_at).toLocaleString()}</span>
                      {run.total_tokens != null && <span className="text-slate-400">{run.total_tokens.toLocaleString()} tok</span>}
                      {run.duration_ms != null && <span className="text-slate-400">{(run.duration_ms / 1000).toFixed(1)}s</span>}
                      <span className={`font-semibold capitalize ${rCfg.color}`}>{run.status}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function AIAgentRunner({ contextId, contextType }: { contextId?: string; contextType?: string }) {
  const { agents, runs, loading, error, runningAgents, runAgent, refresh } = useAgentCenter();
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const groups = useMemo(() => [...new Set(agents.map(a => groupForType(a.agent_type)))], [agents]);

  const filtered = useMemo(() => {
    let list = agents;
    if (groupFilter !== 'all') list = list.filter(a => groupForType(a.agent_type) === groupFilter);
    if (providerFilter !== 'all') list = list.filter(a => a.provider === providerFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        (a.agent_name ?? a.display_name).toLowerCase().includes(q) ||
        (a.description ?? '').toLowerCase().includes(q) ||
        a.agent_type.includes(q)
      );
    }
    return list;
  }, [agents, groupFilter, providerFilter, search]);

  const handleRun = async (agentId: string, inputText: string) => {
    await runAgent(agentId, inputText, undefined, contextId);
  };

  const totalTokens = runs.reduce((s, r) => s + (r.total_tokens ?? 0), 0);
  const completedRuns = runs.filter(r => r.status === 'completed').length;
  const failedRuns = runs.filter(r => r.status === 'failed').length;

  if (loading) {
    return <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-24 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <AlertCircle size={28} className="text-error-400 mb-3" />
        <p className="text-sm font-semibold text-slate-700">Failed to load agents</p>
        <p className="text-xs text-slate-400 mt-1">{error}</p>
        <button onClick={refresh} className="mt-3 text-xs text-primary-600 hover:underline">Retry</button>
      </div>
    );
  }

  if (agents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No agents configured</p>
        <p className="text-xs text-slate-400 mt-1">Add agents to the <code className="bg-slate-100 px-1 rounded">ai_agents</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Agents',     value: agents.length,    Icon: Bot,       color: 'text-primary-600', bg: 'bg-primary-50' },
          { label: 'Total Runs', value: runs.length,      Icon: Play,      color: 'text-success-600', bg: 'bg-success-50' },
          { label: 'Tokens',     value: totalTokens > 0 ? `${(totalTokens/1000).toFixed(1)}K` : '—', Icon: Zap, color: 'text-warning-600', bg: 'bg-warning-50' },
          { label: 'Failed',     value: failedRuns,       Icon: XCircle,   color: 'text-error-600',   bg: 'bg-error-50' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
            <div className={`p-2 rounded-lg shrink-0 ${s.bg}`}><s.Icon size={14} className={s.color} /></div>
            <div>
              <p className="text-xs text-slate-500">{s.label}</p>
              <p className="text-base font-black text-slate-800">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-36">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Search agents..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-300" />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {['all', ...groups].map(g => (
            <button key={g} onClick={() => setGroupFilter(g)}
              className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold transition-colors ${
                groupFilter === g ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}>
              {g === 'all' ? `All (${agents.length})` : g}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {(['all', 'openai', 'grok'] as const).map(p => {
            const pCfg = PROVIDER_CFG[p];
            const active = providerFilter === p;
            return (
              <button key={p} onClick={() => setProviderFilter(p)}
                className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold transition-colors ${
                  active ? 'bg-slate-800 text-white' : (pCfg?.color ?? 'bg-slate-100 text-slate-600') + ' hover:opacity-80'
                }`}>
                {p === 'all' ? 'All Providers' : pCfg?.label ?? p}
              </button>
            );
          })}
        </div>
        <button onClick={refresh} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors ml-auto" title="Refresh">
          <RefreshCw size={13} className="text-slate-400" />
        </button>
      </div>

      {/* Agent list */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <Filter size={20} className="text-slate-300 mb-2" />
          <p className="text-sm text-slate-500">No agents match the current filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              runs={runs.filter(r => r.agent_id === agent.id)}
              isRunning={runningAgents.has(agent.id)}
              onRun={handleRun}
            />
          ))}
        </div>
      )}

      {/* Run log */}
      {runs.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Run Log</p>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-success-600 font-semibold">{completedRuns} completed</span>
              <span className="text-slate-300">·</span>
              <span className="text-error-600 font-semibold">{failedRuns} failed</span>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-50 overflow-hidden">
            {runs.slice(0, 10).map(run => {
              const rCfg = STATUS_CFG[run.status] ?? STATUS_CFG.idle;
              const RIcon = rCfg.icon;
              const agent = agents.find(a => a.id === run.agent_id);
              const pCfg = agent ? (PROVIDER_CFG[agent.provider] ?? PROVIDER_CFG.openai) : null;
              return (
                <div key={run.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-xs">
                  <RIcon size={13} className={rCfg.color} />
                  <div className="flex-1 min-w-0 flex items-center gap-1.5 truncate">
                    <span className="font-semibold text-slate-700 truncate">{agent?.agent_name ?? agent?.display_name ?? 'Unknown'}</span>
                    {pCfg && <span className={`text-xs px-1 py-0.5 rounded shrink-0 ${pCfg.color}`}>{pCfg.label}</span>}
                    <span className="text-slate-400 truncate">{new Date(run.created_at).toLocaleString()}</span>
                  </div>
                  {run.total_tokens != null && <span className="text-slate-400 shrink-0">{run.total_tokens.toLocaleString()} tok</span>}
                  {run.duration_ms != null && <span className="text-slate-400 shrink-0">{(run.duration_ms / 1000).toFixed(1)}s</span>}
                  <span className={`font-semibold capitalize shrink-0 ${rCfg.color}`}>{run.status}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
