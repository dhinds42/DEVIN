import { useMemo, useState } from 'react';
import {
  DollarSign, Zap, Clock, BarChart2, TrendingUp, TrendingDown,
  CheckCircle2, XCircle, AlertTriangle, Filter,
} from 'lucide-react';
import type { LLMCall } from '../../hooks/useAgentCenter';

interface Props {
  llmCalls: LLMCall[];
}

function fmt(n: number | null, decimals = 0): string {
  if (n == null) return '—';
  return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtCost(n: number | null): string {
  if (n == null) return '—';
  if (n < 0.001) return `$${n.toFixed(5)}`;
  return `$${n.toFixed(4)}`;
}

export default function LLMCostTab({ llmCalls }: Props) {
  const [filterProvider, setFilterProvider] = useState('all');
  const [filterModel, setFilterModel] = useState('all');

  const providers = useMemo(() => ['all', ...Array.from(new Set(llmCalls.map(c => c.provider).filter(Boolean)))], [llmCalls]);
  const models = useMemo(() => {
    const src = filterProvider === 'all' ? llmCalls : llmCalls.filter(c => c.provider === filterProvider);
    return ['all', ...Array.from(new Set(src.map(c => c.model).filter(Boolean)))];
  }, [llmCalls, filterProvider]);

  const filtered = useMemo(() => llmCalls.filter(c => {
    if (filterProvider !== 'all' && c.provider !== filterProvider) return false;
    if (filterModel !== 'all' && c.model !== filterModel) return false;
    return true;
  }), [llmCalls, filterProvider, filterModel]);

  const stats = useMemo(() => {
    if (!filtered.length) return null;
    const totalCost = filtered.reduce((s, c) => s + (c.estimated_cost ?? 0), 0);
    const totalTokens = filtered.reduce((s, c) => s + (c.total_tokens ?? 0), 0);
    const latencies = filtered.filter(c => c.latency_ms != null).map(c => c.latency_ms!);
    const avgLatency = latencies.length ? latencies.reduce((s, v) => s + v, 0) / latencies.length : null;
    const succeeded = filtered.filter(c => c.status === 'success' || c.status === 'completed').length;
    const failed = filtered.filter(c => c.status === 'error' || c.status === 'failed').length;
    return { totalCost, totalTokens, avgLatency, succeeded, failed, count: filtered.length };
  }, [filtered]);

  // Per-agent aggregation
  const byAgent = useMemo(() => {
    const map = new Map<string, { calls: number; tokens: number; cost: number; totalMs: number; msCount: number }>();
    for (const c of filtered) {
      const key = c.agent_name ?? 'unknown';
      const existing = map.get(key) ?? { calls: 0, tokens: 0, cost: 0, totalMs: 0, msCount: 0 };
      existing.calls++;
      existing.tokens += c.total_tokens ?? 0;
      existing.cost += c.estimated_cost ?? 0;
      if (c.latency_ms != null) { existing.totalMs += c.latency_ms; existing.msCount++; }
      map.set(key, existing);
    }
    return Array.from(map.entries())
      .map(([agent, d]) => ({ agent, ...d, avgMs: d.msCount ? d.totalMs / d.msCount : null }))
      .sort((a, b) => b.cost - a.cost);
  }, [filtered]);

  // Per-model aggregation
  const byModel = useMemo(() => {
    const map = new Map<string, { calls: number; tokens: number; cost: number }>();
    for (const c of filtered) {
      const key = `${c.provider ?? '?'} / ${c.model ?? '?'}`;
      const e = map.get(key) ?? { calls: 0, tokens: 0, cost: 0 };
      e.calls++;
      e.tokens += c.total_tokens ?? 0;
      e.cost += c.estimated_cost ?? 0;
      map.set(key, e);
    }
    return Array.from(map.entries())
      .map(([model, d]) => ({ model, ...d }))
      .sort((a, b) => b.calls - a.calls);
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-navy-400" />
          <span className="text-xs font-semibold text-navy-500 uppercase tracking-wide">Filter</span>
        </div>
        <div className="flex gap-1.5">
          {providers.map(p => (
            <button key={p} onClick={() => { setFilterProvider(p); setFilterModel('all'); }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filterProvider === p ? 'bg-navy-900 text-white' : 'bg-navy-100 text-navy-600 hover:bg-navy-200'
              }`}>
              {p === 'all' ? 'All Providers' : p}
            </button>
          ))}
        </div>
        {models.length > 2 && (
          <div className="flex gap-1.5 flex-wrap">
            {models.map(m => (
              <button key={m} onClick={() => setFilterModel(m)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                  filterModel === m ? 'bg-primary-600 text-white' : 'bg-navy-50 border border-navy-200 text-navy-600 hover:border-navy-300'
                }`}>
                {m === 'all' ? 'All Models' : m}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stats strip */}
      {stats ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Calls',   value: fmt(stats.count),                  icon: BarChart2,    color: 'text-navy-600',    bg: 'bg-navy-50' },
            { label: 'Total Cost',    value: `$${stats.totalCost.toFixed(4)}`,   icon: DollarSign,   color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Total Tokens',  value: fmt(stats.totalTokens),             icon: Zap,          color: 'text-blue-600',    bg: 'bg-blue-50' },
            { label: 'Avg Latency',   value: stats.avgLatency ? `${(stats.avgLatency / 1000).toFixed(1)}s` : '—', icon: Clock, color: 'text-violet-600', bg: 'bg-violet-50' },
            { label: 'Succeeded',     value: fmt(stats.succeeded),               icon: CheckCircle2, color: 'text-success-600', bg: 'bg-success-50' },
            { label: 'Failed',        value: fmt(stats.failed),                  icon: XCircle,      color: 'text-red-600',     bg: 'bg-red-50' },
          ].map(s => (
            <div key={s.label} className="card px-4 py-3 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.bg} flex-shrink-0`}>
                <s.icon size={14} className={s.color} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-navy-900 truncate">{s.value}</p>
                <p className="text-xs text-navy-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card px-6 py-8 text-center text-navy-400">
          <DollarSign size={28} className="mx-auto mb-2 opacity-30" />
          <p className="text-sm font-medium">No LLM call records yet.</p>
          <p className="text-xs mt-1">Records will appear here once agents have been executed through the runner.</p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Cost by agent */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={15} className="text-emerald-600" />
              <h3 className="font-bold text-navy-900 text-sm">Cost by Agent</h3>
            </div>
            <div className="space-y-2">
              {byAgent.map(row => {
                const pct = stats ? (row.cost / stats.totalCost) * 100 : 0;
                return (
                  <div key={row.agent}>
                    <div className="flex items-center justify-between text-xs mb-0.5">
                      <span className="font-mono text-navy-700 truncate max-w-[60%]">{row.agent}</span>
                      <div className="flex items-center gap-2 text-navy-500">
                        <span>{fmt(row.calls)} calls</span>
                        <span className="font-semibold text-emerald-700">{fmtCost(row.cost)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-navy-100 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Latency by agent */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingDown size={15} className="text-blue-600" />
              <h3 className="font-bold text-navy-900 text-sm">Avg Latency by Agent</h3>
            </div>
            <div className="space-y-2">
              {byAgent.filter(r => r.avgMs != null).sort((a, b) => b.avgMs! - a.avgMs!).map(row => {
                const maxMs = Math.max(...byAgent.filter(r => r.avgMs).map(r => r.avgMs!));
                const pct = maxMs ? (row.avgMs! / maxMs) * 100 : 0;
                const s = (row.avgMs! / 1000).toFixed(1);
                const colorClass = row.avgMs! > 10000 ? 'bg-red-400' : row.avgMs! > 5000 ? 'bg-amber-400' : 'bg-blue-400';
                return (
                  <div key={row.agent}>
                    <div className="flex items-center justify-between text-xs mb-0.5">
                      <span className="font-mono text-navy-700 truncate max-w-[60%]">{row.agent}</span>
                      <span className="font-semibold text-blue-700">{s}s avg</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-navy-100 overflow-hidden">
                      <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Model usage table */}
          <div className="card p-5 lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Zap size={15} className="text-violet-600" />
              <h3 className="font-bold text-navy-900 text-sm">Token Usage by Model</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-navy-100">
                    <th className="text-left font-semibold text-navy-500 pb-2 uppercase tracking-wide">Model</th>
                    <th className="text-right font-semibold text-navy-500 pb-2 uppercase tracking-wide">Calls</th>
                    <th className="text-right font-semibold text-navy-500 pb-2 uppercase tracking-wide">Tokens</th>
                    <th className="text-right font-semibold text-navy-500 pb-2 uppercase tracking-wide">Est. Cost</th>
                    <th className="text-right font-semibold text-navy-500 pb-2 uppercase tracking-wide">Cost/Call</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-50">
                  {byModel.map(row => (
                    <tr key={row.model} className="hover:bg-navy-50/50 transition-colors">
                      <td className="py-2 font-mono text-navy-700">{row.model}</td>
                      <td className="py-2 text-right text-navy-600">{fmt(row.calls)}</td>
                      <td className="py-2 text-right text-navy-600">{fmt(row.tokens)}</td>
                      <td className="py-2 text-right font-semibold text-emerald-700">{fmtCost(row.cost)}</td>
                      <td className="py-2 text-right text-navy-500">{fmtCost(row.calls ? row.cost / row.calls : null)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Recent calls table */}
      {filtered.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={15} className="text-navy-500" />
            <h3 className="font-bold text-navy-900 text-sm">Recent LLM Calls</h3>
            <span className="text-xs text-navy-400 ml-auto">Last {Math.min(filtered.length, 50)} of {filtered.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-navy-100">
                  {['Agent','Model','Prompt v','Tokens','Cost','Latency','Status','Time'].map(h => (
                    <th key={h} className="text-left font-semibold text-navy-500 pb-2 pr-3 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {filtered.slice(0, 50).map(c => {
                  const statusIcon = c.status === 'error' || c.status === 'failed'
                    ? <XCircle size={12} className="text-red-500" />
                    : c.status === 'running'
                    ? <AlertTriangle size={12} className="text-amber-500" />
                    : <CheckCircle2 size={12} className="text-success-500" />;
                  return (
                    <tr key={c.id} className="hover:bg-navy-50/50 transition-colors">
                      <td className="py-1.5 pr-3 font-mono text-navy-700 truncate max-w-[120px]">{c.agent_name ?? '—'}</td>
                      <td className="py-1.5 pr-3 font-mono text-navy-500 whitespace-nowrap">{c.model ?? '—'}</td>
                      <td className="py-1.5 pr-3 text-navy-500">{c.prompt_version ?? '—'}</td>
                      <td className="py-1.5 pr-3 text-navy-600">{fmt(c.total_tokens)}</td>
                      <td className="py-1.5 pr-3 font-semibold text-emerald-700">{fmtCost(c.estimated_cost)}</td>
                      <td className="py-1.5 pr-3 text-navy-500">{c.latency_ms != null ? `${(c.latency_ms / 1000).toFixed(1)}s` : '—'}</td>
                      <td className="py-1.5 pr-3">{statusIcon}</td>
                      <td className="py-1.5 text-navy-400 whitespace-nowrap">
                        {new Date(c.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
