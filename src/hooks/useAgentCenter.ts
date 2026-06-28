import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { logAiEvent } from '../utils/serverLogger';

export interface AIAgent {
  id: string;
  agent_type: string;
  display_name: string;
  agent_name: string | null;
  description: string | null;
  system_prompt: string;
  provider: 'openai' | 'grok' | 'anthropic';
  model: string;
  max_tokens: number;
  prompt_id: string | null;
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  token_tracking_enabled: boolean;
  cost_tracking_enabled: boolean;
  cost_per_1k_tokens: number;
  is_enabled: boolean;
  status: 'idle' | 'running' | 'error';
  last_run_at: string | null;
  total_runs: number;
  avg_duration_ms: number | null;
  configuration: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PromptInput {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  description?: string;
}

export interface PromptOutput {
  key: string;
  label: string;
  type: string;
  description?: string;
}

export interface PromptLibraryItem {
  id: string;
  agent_type: string;
  name: string;
  description: string | null;
  prompt_text: string;
  variables: string[];
  required_inputs: PromptInput[];
  expected_outputs: PromptOutput[];
  status: 'active' | 'inactive' | 'draft' | 'archived';
  last_updated: string;
  version: number;
  is_default: boolean;
  is_active: boolean;
  transport_mode_support: string[] | null;
  prompt_group: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentRun {
  id: string;
  agent_id: string;
  agent_type: string;
  prompt_id: string | null;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  input_text: string | null;
  output_text: string | null;
  structured_output: Record<string, unknown> | null;
  model_used: string | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  duration_ms: number | null;
  error_message: string | null;
  assessment_id: string | null;
  organization_id: string | null;
  initiated_by: string | null;
  created_at: string;
}

export interface AgentRunResult {
  success: boolean;
  runId?: string;
  output?: string;
  structuredOutput?: unknown;
  tokens?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  durationMs?: number;
  error?: string;
}

export interface LLMCall {
  id: string;
  provider: string;
  model: string;
  agent_name: string | null;
  prompt_version: string | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  token_usage: Record<string, unknown> | null;
  estimated_cost: number | null;
  latency_ms: number | null;
  status: string | null;
  error_message: string | null;
  organization_id: string | null;
  assessment_id: string | null;
  agent_run_id: string | null;
  created_at: string;
}

export function useAgentCenter() {
  const { profile } = useAuth();
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [prompts, setPrompts] = useState<PromptLibraryItem[]>([]);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [llmCalls, setLlmCalls] = useState<LLMCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningAgents, setRunningAgents] = useState<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    const [agentsRes, promptsRes, runsRes, llmRes] = await Promise.all([
      supabase.from('ai_agents').select('*').order('display_name'),
      supabase.from('ai_prompt_library').select('*').eq('is_active', true).order('agent_type').order('name'),
      supabase.from('ai_agent_runs').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('llm_calls').select('*').order('created_at', { ascending: false }).limit(500),
    ]);
    if (agentsRes.error) setError(agentsRes.error.message);
    else setAgents((agentsRes.data as AIAgent[]) ?? []);
    setPrompts((promptsRes.data as PromptLibraryItem[]) ?? []);
    setRuns((runsRes.data as AgentRun[]) ?? []);
    setLlmCalls((llmRes.data as LLMCall[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const runAgent = useCallback(async (
    agentId: string,
    inputText: string,
    promptId?: string,
    assessmentId?: string,
  ): Promise<AgentRunResult> => {
    setRunningAgents(prev => new Set(prev).add(agentId));
    logAiEvent('ai_run_started', 'info', `AI agent run started`, {
      metadata: { agentId, assessmentId, hasPromptId: !!promptId },
      organization_id: profile?.organization_id ?? undefined,
      user_id: profile?.user_id,
    });
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('agent-runner', {
        body: {
          agentId,
          promptId,
          inputText,
          assessmentId,
          organizationId: profile?.organization_id,
          userId: profile?.id,
        },
      });
      if (fnErr) throw fnErr;
      logAiEvent('ai_run_completed', 'info', `AI agent run completed`, {
        metadata: { agentId, assessmentId },
        organization_id: profile?.organization_id ?? undefined,
        user_id: profile?.user_id,
      });
      await loadData();
      return data as AgentRunResult;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logAiEvent('ai_run_failed', 'error', `AI agent run failed: ${msg}`, {
        metadata: { agentId, assessmentId, hasPromptId: !!promptId },
        organization_id: profile?.organization_id ?? undefined,
        user_id: profile?.user_id,
      });
      throw err;
    } finally {
      setRunningAgents(prev => { const n = new Set(prev); n.delete(agentId); return n; });
    }
  }, [profile, loadData]);

  const updateAgentConfig = useCallback(async (
    agentId: string,
    updates: Partial<Pick<AIAgent, 'system_prompt' | 'model' | 'max_tokens' | 'is_enabled' | 'configuration'>>,
  ) => {
    const { error: err } = await supabase.from('ai_agents').update(updates).eq('id', agentId);
    if (err) throw err;
    await loadData();
  }, [loadData]);

  const savePrompt = useCallback(async (
    prompt: Omit<PromptLibraryItem, 'id' | 'created_at' | 'updated_at'> & { id?: string },
  ) => {
    if (prompt.id) {
      const { error: err } = await supabase.from('ai_prompt_library').update({
        name: prompt.name,
        description: prompt.description,
        prompt_text: prompt.prompt_text,
        variables: prompt.variables,
        is_active: prompt.is_active,
        is_default: prompt.is_default,
      }).eq('id', prompt.id);
      if (err) throw err;
    } else {
      const { error: err } = await supabase.from('ai_prompt_library').insert({
        agent_type: prompt.agent_type,
        name: prompt.name,
        description: prompt.description,
        prompt_text: prompt.prompt_text,
        variables: prompt.variables,
        is_default: prompt.is_default,
        is_active: prompt.is_active,
      });
      if (err) throw err;
    }
    await loadData();
  }, [loadData]);

  const deletePrompt = useCallback(async (promptId: string) => {
    const { error: err } = await supabase.from('ai_prompt_library').delete().eq('id', promptId);
    if (err) throw err;
    await loadData();
  }, [loadData]);

  const promptsForAgent = useCallback(
    (agentType: string) => prompts.filter(p => p.agent_type === agentType),
    [prompts],
  );

  const runsForAgent = useCallback(
    (agentId: string) => runs.filter(r => r.agent_id === agentId),
    [runs],
  );

  return {
    agents, prompts, runs, llmCalls, loading, error,
    runningAgents, runAgent, updateAgentConfig,
    savePrompt, deletePrompt, promptsForAgent, runsForAgent,
    refresh: loadData,
  };
}
