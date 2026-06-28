import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface IngestionWorkflow {
  workflow_id: string;
  workflow_name: string;
  source_type: string;
  file_id: string | null;
  source_url: string | null;
  source_description: string | null;
  transportation_mode: string | null;
  report_year: number | null;
  entity_count: number;
  record_count: number;
  current_step: number;
  total_steps: number;
  status: 'uploaded' | 'processing' | 'extracted' | 'reviewing' | 'approved' | 'rejected' | 'archived';
  assigned_to: string | null;
  submitted_by: string | null;
  approved_by: string | null;
  rejection_reason: string | null;
  metadata: Record<string, unknown>;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IngestionWorkflowStep {
  step_id: string;
  workflow_id: string;
  step_number: number;
  step_name: string;
  step_key: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  records_in: number;
  records_out: number;
  error_message: string | null;
  result_summary: Record<string, unknown>;
  created_at: string;
}

export interface IngestionWorkflowEvent {
  event_id: string;
  workflow_id: string;
  step_number: number | null;
  event_type: string;
  event_message: string;
  actor: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface WorkflowDetail {
  workflow_id: string;
  workflow_name: string;
  source_type: string;
  transportation_mode: string | null;
  report_year: number | null;
  entity_count: number;
  record_count: number;
  current_step: number;
  status: string;
  submitted_by: string | null;
  approved_by: string | null;
  rejection_reason: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  total_steps: number;
  steps_completed: number;
  steps_failed: number;
  pct_complete: number | null;
}

export interface WorkflowStats {
  total_workflows: number;
  uploaded: number;
  processing: number;
  extracted: number;
  reviewing: number;
  approved: number;
  rejected: number;
  archived: number;
  total_records: number;
  avg_steps_completed: number | null;
}

export const WORKFLOW_STEPS = [
  { number: 1,  key: 'upload_source',      label: 'Upload Source',      description: 'Source file or URL submitted for ingestion' },
  { number: 2,  key: 'store_file',         label: 'Store File',         description: 'File persisted to Supabase Storage with metadata' },
  { number: 3,  key: 'detect_type',        label: 'Detect Type',        description: 'File type auto-detected: PDF, Excel, CSV, JSON, XML' },
  { number: 4,  key: 'extract_data',       label: 'Extract Data',       description: 'Benchmark metrics extracted using appropriate parser' },
  { number: 5,  key: 'quality_review',     label: 'Quality Review',     description: 'Automated range checks, outlier detection, validation' },
  { number: 6,  key: 'approval_queue',     label: 'Approval Queue',     description: 'Records routed to admin review queue' },
  { number: 7,  key: 'normalize_data',     label: 'Normalize Data',     description: 'Values run through normalization engine (M10)' },
  { number: 8,  key: 'benchmark_database', label: 'Benchmark Database', description: 'Approved records promoted to benchmark_history' },
  { number: 9,  key: 'scoring_engine',     label: 'Scoring Engine',     description: 'TBHI scores computed for affected organizations' },
  { number: 10, key: 'report_engine',      label: 'Report Engine',      description: 'Reports regenerated and comparison results updated' },
] as const;

export const WORKFLOW_STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  uploaded:   { label: 'Uploaded',   color: 'text-blue-700',    bg: 'bg-blue-100' },
  processing: { label: 'Processing', color: 'text-amber-700',   bg: 'bg-amber-100' },
  extracted:  { label: 'Extracted',  color: 'text-cyan-700',    bg: 'bg-cyan-100' },
  reviewing:  { label: 'Reviewing',  color: 'text-purple-700',  bg: 'bg-purple-100' },
  approved:   { label: 'Approved',   color: 'text-success-700', bg: 'bg-success-100' },
  rejected:   { label: 'Rejected',   color: 'text-error-700',   bg: 'bg-error-100' },
  archived:   { label: 'Archived',   color: 'text-navy-600',    bg: 'bg-navy-100' },
};

// ── Workflows list hook ───────────────────────────────────────────────────────

export function useIngestionWorkflows(filters?: { status?: string; limit?: number }) {
  const [workflows, setWorkflows] = useState<IngestionWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('ingestion_workflows')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(filters?.limit ?? 100);
    if (filters?.status) q = q.eq('status', filters.status);
    const { data } = await q;
    setWorkflows((data ?? []) as IngestionWorkflow[]);
    setLoading(false);
  }, [filters?.status, filters?.limit]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: {
    workflow_name: string;
    source_type?: string;
    transportation_mode?: string;
    report_year?: number;
    source_description?: string;
  }): Promise<{ workflow_id?: string; error?: string }> => {
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('create_ingestion_workflow', {
        p_workflow_name:       payload.workflow_name,
        p_source_type:         payload.source_type ?? 'manual',
        p_file_id:             null,
        p_source_url:          null,
        p_source_description:  payload.source_description ?? null,
        p_transportation_mode: payload.transportation_mode ?? null,
        p_report_year:         payload.report_year ?? null,
        p_submitted_by:        'admin',
      });
      if (error) throw error;
      await load();
      return { workflow_id: data as string };
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    } finally {
      setSaving(false);
    }
  }, [load]);

  const setStatus = useCallback(async (workflowId: string, status: string, reason?: string): Promise<{ error?: string }> => {
    try {
      const { error } = await supabase.rpc('set_workflow_status', {
        p_workflow_id:      workflowId,
        p_status:           status,
        p_rejection_reason: reason ?? null,
        p_actor:            'admin',
      });
      if (error) throw error;
      await load();
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }, [load]);

  const advanceStep = useCallback(async (
    workflowId: string,
    stepNumber: number,
    opts?: { records_in?: number; records_out?: number; result_summary?: Record<string, unknown> }
  ): Promise<{ error?: string }> => {
    try {
      const { error } = await supabase.rpc('advance_workflow_step', {
        p_workflow_id:    workflowId,
        p_step_number:    stepNumber,
        p_records_in:     opts?.records_in ?? 0,
        p_records_out:    opts?.records_out ?? 0,
        p_result_summary: opts?.result_summary ?? {},
        p_actor:          'admin',
      });
      if (error) throw error;
      await load();
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }, [load]);

  const failStep = useCallback(async (workflowId: string, stepNumber: number, errorMessage: string): Promise<{ error?: string }> => {
    try {
      const { error } = await supabase.rpc('fail_workflow_step', {
        p_workflow_id:   workflowId,
        p_step_number:   stepNumber,
        p_error_message: errorMessage,
        p_actor:         'admin',
      });
      if (error) throw error;
      await load();
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }, [load]);

  const startStep = useCallback(async (workflowId: string, stepNumber: number): Promise<{ error?: string }> => {
    try {
      const { error } = await supabase.rpc('start_workflow_step', {
        p_workflow_id: workflowId,
        p_step_number: stepNumber,
        p_actor:       'admin',
      });
      if (error) throw error;
      await load();
      return {};
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }, [load]);

  const statusCounts = workflows.reduce((acc, w) => {
    acc[w.status] = (acc[w.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return { workflows, loading, saving, create, setStatus, advanceStep, failStep, startStep, refresh: load, statusCounts };
}

// ── Workflow steps hook ───────────────────────────────────────────────────────

export function useWorkflowSteps(workflowId: string | null) {
  const [steps, setSteps] = useState<IngestionWorkflowStep[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workflowId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('ingestion_workflow_steps')
      .select('*')
      .eq('workflow_id', workflowId)
      .order('step_number');
    setSteps((data ?? []) as IngestionWorkflowStep[]);
    setLoading(false);
  }, [workflowId]);

  useEffect(() => { load(); }, [load]);

  return { steps, loading, refresh: load };
}

// ── Workflow events hook ──────────────────────────────────────────────────────

export function useWorkflowEvents(workflowId: string | null) {
  const [events, setEvents] = useState<IngestionWorkflowEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workflowId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('ingestion_workflow_events')
      .select('*')
      .eq('workflow_id', workflowId)
      .order('created_at', { ascending: false })
      .limit(100);
    setEvents((data ?? []) as IngestionWorkflowEvent[]);
    setLoading(false);
  }, [workflowId]);

  useEffect(() => { load(); }, [load]);

  return { events, loading, refresh: load };
}

// ── Stats hook ────────────────────────────────────────────────────────────────

export function useWorkflowStats() {
  const [stats, setStats] = useState<WorkflowStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.rpc('get_ingestion_workflow_stats');
    setStats((data as WorkflowStats) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { stats, loading, refresh: load };
}

// ── Workflow detail view hook ─────────────────────────────────────────────────

export function useWorkflowDetail(limit = 50) {
  const [detail, setDetail] = useState<WorkflowDetail[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('ingestion_workflow_detail')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    setDetail((data ?? []) as WorkflowDetail[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  return { detail, loading, refresh: load };
}
