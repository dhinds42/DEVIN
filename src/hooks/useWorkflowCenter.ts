import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logWorkflowEvent } from '../utils/serverLogger';

export interface WorkflowDefinition {
  id: string;
  organization_id: string | null;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  trigger_type: 'webhook' | 'schedule' | 'manual' | 'event';
  trigger_config: Record<string, unknown>;
  n8n_workflow_id: string | null;
  webhook_url: string | null;
  is_active: boolean;
  is_template: boolean;
  run_count: number;
  last_run_at: string | null;
  last_run_status: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowExecution {
  id: string;
  workflow_id: string;
  organization_id: string | null;
  status: 'running' | 'success' | 'failed' | 'cancelled';
  trigger_source: string | null;
  input_data: Record<string, unknown> | null;
  output_data: Record<string, unknown> | null;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  workflow_name?: string;
}

export function useWorkflowCenter(organizationId: string | null) {
  const [templates, setTemplates] = useState<WorkflowDefinition[]>([]);
  const [activeWorkflows, setActiveWorkflows] = useState<WorkflowDefinition[]>([]);
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!organizationId) { setLoading(false); return; }
    setLoading(true);

    const [tRes, aRes, eRes] = await Promise.all([
      supabase.from('workflow_definitions')
        .select('*')
        .eq('is_template', true)
        .is('organization_id', null)
        .order('category'),
      supabase.from('workflow_definitions')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false }),
      supabase.from('workflow_executions')
        .select('*, workflow_definitions(name)')
        .eq('organization_id', organizationId)
        .order('started_at', { ascending: false })
        .limit(50),
    ]);

    setTemplates((tRes.data ?? []) as WorkflowDefinition[]);
    setActiveWorkflows((aRes.data ?? []) as WorkflowDefinition[]);
    setExecutions(((eRes.data ?? []) as Record<string, unknown>[]).map(e => ({
      ...e,
      workflow_name: (e.workflow_definitions as Record<string, unknown> | null)?.name as string,
    })) as WorkflowExecution[]);
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { load(); }, [load]);

  const activateTemplate = useCallback(async (
    template: WorkflowDefinition,
    config: { webhook_url?: string; n8n_workflow_id?: string }
  ) => {
    if (!organizationId) return { error: 'No organization' };
    setSaving(true);
    const { error } = await supabase.from('workflow_definitions').insert({
      organization_id: organizationId,
      name: template.name,
      slug: `${template.slug}-${Date.now()}`,
      category: template.category,
      description: template.description,
      trigger_type: template.trigger_type,
      trigger_config: template.trigger_config,
      n8n_workflow_id: config.n8n_workflow_id ?? null,
      webhook_url: config.webhook_url ?? null,
      is_active: true,
      is_template: false,
    });
    setSaving(false);
    if (error) {
      logWorkflowEvent('workflow_activation_failed', 'error', `Failed to activate workflow "${template.name}": ${error.message}`, {
        organization_id: organizationId, metadata: { workflow_name: template.name, category: template.category },
      });
    } else {
      logWorkflowEvent('workflow_started', 'info', `Workflow "${template.name}" activated`, {
        organization_id: organizationId, metadata: { workflow_name: template.name, category: template.category },
      });
      await load();
    }
    return { error };
  }, [organizationId, load]);

  const toggleWorkflow = useCallback(async (id: string, isActive: boolean) => {
    await supabase.from('workflow_definitions').update({ is_active: isActive, updated_at: new Date().toISOString() }).eq('id', id);
    await load();
  }, [load]);

  const deleteWorkflow = useCallback(async (id: string) => {
    await supabase.from('workflow_definitions').delete().eq('id', id);
    await load();
  }, [load]);

  const successRate = executions.length > 0
    ? Math.round((executions.filter(e => e.status === 'success').length / executions.length) * 100)
    : null;

  const todayExecs = executions.filter(e =>
    new Date(e.started_at).toDateString() === new Date().toDateString()
  ).length;

  return {
    templates, activeWorkflows, executions,
    loading, saving,
    activateTemplate, toggleWorkflow, deleteWorkflow,
    successRate, todayExecs,
    refresh: load,
  };
}
