import { useState } from 'react';
import {
  CheckCircle2, XCircle, RefreshCw, AlertTriangle,
  ChevronDown, ChevronUp, Search, Filter,
} from 'lucide-react';
import type { AgentRun } from '../../hooks/useAgentCenter';

function RunRow({ run, agentLabel }: { run: AgentRun; agentLabel: string }) {
  const [expanded, setExpanded] = useState(false);

  const StatusIcon =
    run.status === 'completed' ? CheckCircle2 :
    run.status === 'failed'    ? XCircle :
    run.status === 'running'   ? RefreshCw : AlertTriangle;
  const statusColor =
    run.status === 'completed' ? 'text-success-600' :
    run.status === 'failed'    ? 'text-red-600' :
    run.status === 'running'   ? 'text-blue-600' : 'text-amber-600';

  return (
    <>
      <tr className="border-b border-navy-50 hover:bg-navy-50/50 transition-colors cursor-pointer"
        onClick={() => setExpanded(e => !e)}>
        <td className="px-4 py-3 text-xs font-mono text-navy-500">
          {new Date(run.created_at).toLocaleString()}
        </td>
        <td className="px-4 py-3">
          <span className="text-xs font-semibold bg-primary-50 text-primary-700 px-2 py-0.5 rounded">
            {agentLabel}
          </span>
        </td>
        <td className="px-4 py-3">
          <span className={`flex items-center gap-1 text-xs font-semibold ${statusColor}`}>
            <StatusIcon size={13} className={run.status === 'running' ? 'animate-spin' : ''} />
            {run.status}
          </span>
        </td>
        <td className="px-4 py-3 text-right text-sm text-navy-700">
          {run.total_tokens != null ? run.total_tokens.toLocaleString() : '—'}
        </td>
        <td className="px-4 py-3 text-right text-xs text-navy-500">
          {run.duration_ms != null ? `${(run.duration_ms / 1000).toFixed(1)}s` : '—'}
        </td>
        <td className="px-4 py-3 text-xs text-red-600 max-w-xs truncate">{run.error_message ?? ''}</td>
        <td className="px-4 py-3 text-navy-400">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-navy-100 bg-navy-50/30">
          <td colSpan={7} className="px-4 py-4">
            <div className="space-y-3">
              {run.input_text && (
                <div>
                  <p className="text-xs font-semibold text-navy-600 mb-1">Input</p>
                  <pre className="text-xs text-navy-700 bg-white border border-navy-100 rounded-lg p-3 whitespace-pre-wrap max-h-32 overflow-y-auto font-mono">
                    {run.input_text}
                  </pre>
                </div>
              )}
              {run.output_text && (
                <div>
                  <p className="text-xs font-semibold text-navy-600 mb-1">Output</p>
                  <pre className="text-xs text-navy-700 bg-white border border-navy-100 rounded-lg p-3 whitespace-pre-wrap max-h-48 overflow-y-auto font-mono">
                    {run.output_text}
                  </pre>
                </div>
              )}
              {run.error_message && (
                <div>
                  <p className="text-xs font-semibold text-red-600 mb-1">Error</p>
                  <p className="text-xs text-red-700 bg-red-50 rounded-lg p-3">{run.error_message}</p>
                </div>
              )}
              <div className="flex gap-4 text-xs text-navy-500">
                <span>Model: <span className="font-mono text-navy-700">{run.model_used ?? '—'}</span></span>
                <span>Prompt tokens: {run.prompt_tokens?.toLocaleString() ?? '—'}</span>
                <span>Completion tokens: {run.completion_tokens?.toLocaleString() ?? '—'}</span>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

interface Props {
  runs: AgentRun[];
  agentLabels: Record<string, string>;
}

export default function AgentLogsTab({ runs, agentLabels }: Props) {
  const [filterAgent, setFilterAgent] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = runs.filter(r => {
    if (filterAgent !== 'all' && r.agent_type !== filterAgent) return false;
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return (r.input_text ?? '').toLowerCase().includes(q) ||
             (r.output_text ?? '').toLowerCase().includes(q) ||
             (r.error_message ?? '').toLowerCase().includes(q);
    }
    return true;
  });

  const agentTypes = [...new Set(runs.map(r => r.agent_type))];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search input/output…" className="input pl-9 w-full" />
        </div>
        <select value={filterAgent} onChange={e => setFilterAgent(e.target.value)} className="input w-56">
          <option value="all">All agents</option>
          {agentTypes.map(t => <option key={t} value={t}>{agentLabels[t] ?? t}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-36">
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="running">Running</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="flex items-center gap-2 text-xs text-navy-500 flex-shrink-0">
          <Filter size={14} />
          <span>{filtered.length} of {runs.length}</span>
        </div>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-navy-500 font-medium">No runs yet</p>
            <p className="text-navy-400 text-sm mt-1">Run an agent from the Dashboard tab to see logs here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy-50 border-b border-navy-100">
                  {['Time', 'Agent', 'Status', 'Tokens', 'Duration', 'Error', ''].map(h => (
                    <th key={h} className={`px-4 py-3 text-xs font-semibold text-navy-500 uppercase tracking-wide ${
                      h === 'Tokens' || h === 'Duration' ? 'text-right' : 'text-left'
                    }`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(run => (
                  <RunRow key={run.id} run={run} agentLabel={agentLabels[run.agent_type] ?? run.agent_type} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
