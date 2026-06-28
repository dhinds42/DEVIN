import { useState } from 'react';
import {
  Play, RefreshCw, CheckCircle2, XCircle, AlertTriangle,
  Clock, X, Zap,
} from 'lucide-react';
import type { AIAgent, PromptLibraryItem, AgentRunResult } from '../../hooks/useAgentCenter';

// ── Run Modal ─────────────────────────────────────────────────

interface RunModalProps {
  agent: AIAgent;
  prompts: PromptLibraryItem[];
  onClose: () => void;
  onRun: (agentId: string, input: string, promptId?: string) => Promise<AgentRunResult>;
}

function RunModal({ agent, prompts, onClose, onRun }: RunModalProps) {
  const [selectedPromptId, setSelectedPromptId] = useState(
    prompts.find(p => p.is_default)?.id ?? (prompts[0]?.id ?? ''),
  );
  const [input, setInput] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AgentRunResult | null>(null);

  const handleRun = async () => {
    if (!input.trim()) return;
    setRunning(true);
    const res = await onRun(agent.id, input, selectedPromptId || undefined);
    setResult(res);
    setRunning(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 bg-black/60" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100 flex-shrink-0">
          <div>
            <h3 className="font-bold text-navy-900">{agent.agent_name ?? agent.display_name}</h3>
            <p className="text-xs text-navy-500">{agent.model} · {agent.max_tokens.toLocaleString()} max tokens</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg transition-colors">
            <X size={18} className="text-navy-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {!result ? (
            <div className="p-6 space-y-4">
              {prompts.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-navy-700 mb-1.5">Prompt Template</label>
                  <select value={selectedPromptId} onChange={e => setSelectedPromptId(e.target.value)} className="input w-full">
                    {prompts.map(p => (
                      <option key={p.id} value={p.id}>{p.name}{p.is_default ? ' (default)' : ''}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-navy-700 mb-1.5">
                  Input Data
                  <span className="ml-1 text-xs font-normal text-navy-400">— paste text, data, or a description to analyze</span>
                </label>
                <textarea value={input} onChange={e => setInput(e.target.value)}
                  placeholder="Paste or type the data for this agent to analyze..."
                  rows={8} className="input w-full font-mono text-sm resize-none" />
                <p className="text-xs text-navy-400 mt-1">{input.length.toLocaleString()} characters</p>
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-4">
              <div className={`flex items-center gap-3 p-3 rounded-xl border ${
                result.success ? 'bg-success-50 border-success-200' : 'bg-red-50 border-red-200'
              }`}>
                {result.success
                  ? <CheckCircle2 size={16} className="text-success-600" />
                  : <XCircle size={16} className="text-red-600" />}
                <span className={`text-sm font-semibold ${result.success ? 'text-success-800' : 'text-red-800'}`}>
                  {result.success ? 'Completed successfully' : `Failed: ${result.error}`}
                </span>
                {result.durationMs && (
                  <span className="ml-auto text-xs text-navy-500">{(result.durationMs / 1000).toFixed(1)}s</span>
                )}
              </div>

              {result.tokens && (
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Input',       value: result.tokens.input },
                    { label: 'Output',      value: result.tokens.output },
                    { label: 'Cache Read',  value: result.tokens.cacheRead },
                    { label: 'Cache Write', value: result.tokens.cacheWrite },
                  ].map(s => (
                    <div key={s.label} className="bg-navy-50 rounded-lg px-3 py-2 text-center">
                      <p className="text-sm font-bold text-navy-800">{s.value.toLocaleString()}</p>
                      <p className="text-xs text-navy-500">{s.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {result.output && (
                <div>
                  <p className="text-xs font-semibold text-navy-600 uppercase tracking-wide mb-2">Agent Output</p>
                  <div className="bg-navy-50 rounded-xl p-4 text-sm text-navy-800 whitespace-pre-wrap font-mono leading-relaxed max-h-80 overflow-y-auto">
                    {result.output}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-navy-100 flex gap-3 justify-end flex-shrink-0">
          {result ? (
            <>
              <button onClick={() => setResult(null)} className="btn-secondary">Run Again</button>
              <button onClick={onClose} className="btn-primary">Done</button>
            </>
          ) : (
            <>
              <button onClick={onClose} className="btn-secondary">Cancel</button>
              <button onClick={handleRun} disabled={!input.trim() || running} className="btn-primary gap-2 disabled:opacity-50">
                {running ? <><RefreshCw size={14} className="animate-spin" /> Running…</> : <><Play size={14} /> Run Agent</>}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Agent Card ────────────────────────────────────────────────

function AgentCard({ agent, isRunning, onRun }: { agent: AIAgent; isRunning: boolean; onRun: () => void }) {
  const statusColor =
    agent.status === 'running' ? 'text-blue-600 bg-blue-50' :
    agent.status === 'error'   ? 'text-red-600 bg-red-50' :
                                 'text-success-700 bg-success-50';
  const borderColor =
    agent.status === 'error'   ? 'border-l-red-400' :
    agent.status === 'running' ? 'border-l-blue-400' :
    agent.is_enabled           ? 'border-l-success-400' : 'border-l-navy-200';

  return (
    <div className={`card overflow-hidden flex flex-col border-l-4 ${borderColor}`}>
      <div className="p-5 flex-1">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center shrink-0">
            <Zap size={18} className="text-primary-600" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-navy-900 text-sm">{agent.agent_name ?? agent.display_name}</h3>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor}`}>{agent.status}</span>
            </div>
            <p className="text-xs text-navy-500 mt-0.5 line-clamp-2">{agent.description}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-navy-50 rounded-lg px-2.5 py-2 text-center">
            <p className="text-base font-bold text-navy-800">{agent.total_runs.toLocaleString()}</p>
            <p className="text-xs text-navy-500">Runs</p>
          </div>
          <div className="bg-navy-50 rounded-lg px-2.5 py-2 text-center">
            <p className="text-xs font-semibold text-navy-700">
              {agent.last_run_at ? new Date(agent.last_run_at).toLocaleDateString() : '—'}
            </p>
            <p className="text-xs text-navy-500">Last run</p>
          </div>
          <div className="bg-navy-50 rounded-lg px-2.5 py-2 text-center">
            <p className="text-xs font-semibold text-navy-700">
              {agent.avg_duration_ms ? `${(agent.avg_duration_ms / 1000).toFixed(1)}s` : '—'}
            </p>
            <p className="text-xs text-navy-500">Avg time</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-navy-400 flex-wrap">
          <span className="bg-navy-100 px-2 py-0.5 rounded font-mono">{agent.model}</span>
          <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-semibold capitalize">{agent.provider}</span>
          {!agent.is_enabled && <span className="text-amber-600 font-semibold">Disabled</span>}
        </div>
      </div>

      <div className="px-5 pb-4">
        <button onClick={onRun} disabled={!agent.is_enabled || isRunning}
          className="btn-primary w-full gap-2 text-sm disabled:opacity-50">
          {isRunning ? <><RefreshCw size={14} className="animate-spin" /> Running…</> : <><Play size={14} /> Run Agent</>}
        </button>
      </div>
    </div>
  );
}

// ── Stats ─────────────────────────────────────────────────────

function DashboardStats({ agents }: { agents: AIAgent[] }) {
  const enabled   = agents.filter(a => a.is_enabled).length;
  const errored   = agents.filter(a => a.status === 'error').length;
  const running   = agents.filter(a => a.status === 'running').length;
  const totalRuns = agents.reduce((s, a) => s + a.total_runs, 0);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'Enabled',    value: enabled,   Icon: CheckCircle2, color: 'text-success-600' },
        { label: 'Running',    value: running,   Icon: RefreshCw,    color: 'text-blue-600'    },
        { label: 'Errors',     value: errored,   Icon: AlertTriangle, color: 'text-red-600'    },
        { label: 'Total Runs', value: totalRuns, Icon: Clock,        color: 'text-navy-600'    },
      ].map(s => (
        <div key={s.label} className="card px-4 py-3 flex items-center gap-3">
          <div className={`p-2 rounded-lg bg-navy-50 ${s.color}`}><s.Icon size={16} /></div>
          <div>
            <p className="text-lg font-bold text-navy-900">{s.value}</p>
            <p className="text-xs text-navy-500">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────

interface AgentDashboardProps {
  agents: AIAgent[];
  prompts: PromptLibraryItem[];
  agentLabels: Record<string, string>;
  runningAgents: Set<string>;
  onRun: (agentId: string, input: string, promptId?: string) => Promise<AgentRunResult>;
}

export default function AgentDashboard({ agents, prompts, runningAgents, onRun }: AgentDashboardProps) {
  const [runTarget, setRunTarget] = useState<AIAgent | null>(null);

  return (
    <div className="space-y-6">
      <DashboardStats agents={agents} />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {agents.map(agent => (
          <AgentCard
            key={agent.id}
            agent={agent}
            isRunning={runningAgents.has(agent.id)}
            onRun={() => setRunTarget(agent)}
          />
        ))}
      </div>
      {runTarget && (
        <RunModal
          agent={runTarget}
          prompts={prompts.filter(p => p.agent_type === runTarget.agent_type)}
          onClose={() => setRunTarget(null)}
          onRun={onRun}
        />
      )}
    </div>
  );
}
