import { useMemo, useState } from 'react';
import { Bot, LayoutDashboard, BookOpen, Activity, Settings, RefreshCw, AlertTriangle, DollarSign } from 'lucide-react';
import { useAgentCenter } from '../../hooks/useAgentCenter';
import AgentDashboard from './AgentDashboard';
import PromptLibraryTab from './PromptLibraryTab';
import AgentLogsTab from './AgentLogsTab';
import AgentConfigTab from './AgentConfigTab';
import LLMCostTab from './LLMCostTab';

type Tab = 'dashboard' | 'prompts' | 'logs' | 'cost' | 'config';

const TABS: { key: Tab; label: string; icon: React.ComponentType<{ size?: number | string }> }[] = [
  { key: 'dashboard', label: 'Dashboard',      icon: LayoutDashboard },
  { key: 'prompts',   label: 'Prompt Manager',  icon: BookOpen },
  { key: 'logs',      label: 'Agent Logs',      icon: Activity },
  { key: 'cost',      label: 'Cost & Latency',  icon: DollarSign },
  { key: 'config',    label: 'Configuration',   icon: Settings },
];

export default function AgentCenterPage() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const {
    agents, prompts, runs, llmCalls, loading, error,
    runningAgents, runAgent, updateAgentConfig,
    savePrompt, deletePrompt, refresh,
  } = useAgentCenter();

  // Build dynamic label maps from the DB — no hardcoded agent types
  const { agentTypes, agentLabels } = useMemo(() => {
    const types = agents.map(a => a.agent_type);
    const labels: Record<string, string> = {};
    agents.forEach(a => { labels[a.agent_type] = a.agent_name ?? a.display_name; });
    return { agentTypes: types, agentLabels: labels };
  }, [agents]);

  const totalRuns = agents.reduce((s, a) => s + a.total_runs, 0);
  const totalCost = llmCalls.reduce((s, c) => s + (c.estimated_cost ?? 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-3">
        <RefreshCw size={22} className="text-primary-500 animate-spin" />
        <span className="text-navy-500 font-medium">Loading AI Agent Center…</span>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-600 flex items-center justify-center flex-shrink-0">
            <Bot size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">AI Agent Center</h1>
            <p className="text-navy-500 text-sm mt-0.5">
              {agents.length} agents · {prompts.length} prompts · {totalRuns.toLocaleString()} runs · ${totalCost.toFixed(4)} est. cost
            </p>
          </div>
        </div>
        <button onClick={refresh} className="btn-secondary gap-2 self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-navy-100">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(t => {
            const Icon = t.icon;
            const badge = t.key === 'logs' && runs.length > 0 ? runs.length
          : t.key === 'cost' && llmCalls.length > 0 ? llmCalls.length
          : 0;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === t.key
                    ? 'border-primary-500 text-primary-700'
                    : 'border-transparent text-navy-400 hover:text-navy-700'
                }`}
              >
                <Icon size={15} />
                {t.label}
                {badge > 0 && (
                  <span className="text-xs bg-navy-100 text-navy-600 rounded-full px-1.5 py-0.5 ml-1">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <AgentDashboard
          agents={agents}
          prompts={prompts}
          agentLabels={agentLabels}
          runningAgents={runningAgents}
          onRun={runAgent}
        />
      )}

      {activeTab === 'prompts' && (
        <PromptLibraryTab
          prompts={prompts}
          agentTypes={agentTypes}
          agentLabels={agentLabels}
          onSave={savePrompt}
          onDelete={deletePrompt}
        />
      )}

      {activeTab === 'logs' && (
        <AgentLogsTab runs={runs} agentLabels={agentLabels} />
      )}

      {activeTab === 'cost' && (
        <LLMCostTab llmCalls={llmCalls} />
      )}

      {activeTab === 'config' && (
        <AgentConfigTab agents={agents} onUpdate={updateAgentConfig} />
      )}
    </div>
  );
}
