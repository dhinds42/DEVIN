import { useState, useEffect } from 'react';
import { GitBranch, Play, CheckCircle2, XCircle, Clock, ChevronRight, Database, Zap, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface WorkflowDef {
  id: string; name: string; description: string | null;
  trigger_type: string; category: string | null;
  workflow_json: { steps?: { name: string; action: string }[] } | null;
  is_active: boolean; version: number;
}
interface WorkflowRun {
  id: string; workflow_id: string; status: string;
  started_at: string; completed_at: string | null;
  trigger_source: string | null; error_message: string | null;
  duration_ms: number | null;
}

const STATUS_CFG: Record<string, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  pending:   { icon: Clock,        color: 'text-slate-500',   bg: 'bg-slate-100' },
  running:   { icon: Play,         color: 'text-primary-600', bg: 'bg-primary-50' },
  success:   { icon: CheckCircle2, color: 'text-success-600', bg: 'bg-success-50' },
  completed: { icon: CheckCircle2, color: 'text-success-600', bg: 'bg-success-50' },
  failed:    { icon: XCircle,      color: 'text-error-600',   bg: 'bg-error-50' },
};

const TRIGGER_ICON: Record<string, typeof Play> = {
  manual: Play, event: Zap, schedule: Calendar, webhook: GitBranch,
};

const CATEGORY_COLOR: Record<string, string> = {
  assessment: 'bg-primary-50 text-primary-700',
  ai:         'bg-violet-50 text-violet-700',
  reporting:  'bg-success-50 text-success-700',
  risk:       'bg-error-50 text-error-700',
  benchmark:  'bg-warning-50 text-warning-700',
};

export function WorkflowRunner({ contextId, contextType }: { contextId?: string; contextType?: string }) {
  const { profile } = useAuth();
  const [workflows, setWorkflows] = useState<WorkflowDef[]>([]);
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from('workflow_definitions').select('id,name,description,trigger_type,category,workflow_json,is_active,version')
        .eq('is_active', true).order('name'),
      supabase.from('workflow_runs').select('id,workflow_id,status,started_at,completed_at,trigger_source,error_message,duration_ms')
        .order('started_at', { ascending: false }).limit(20),
    ]).then(([wRes, rRes]) => {
      if (wRes.data) setWorkflows(wRes.data as WorkflowDef[]);
      if (rRes.data) setRuns(rRes.data as WorkflowRun[]);
      setLoading(false);
    });
  }, []);

  const triggerWorkflow = async (workflowId: string) => {
    if (!profile) return;
    setTriggering(workflowId);
    const { data } = await supabase.from('workflow_runs').insert({
      workflow_id: workflowId,
      status: 'pending',
      started_at: new Date().toISOString(),
      trigger_source: 'manual',
      input_payload: { triggered_by: profile.id, context_id: contextId, context_type: contextType },
    }).select().single();
    if (data) setRuns(prev => [data as WorkflowRun, ...prev]);
    setTriggering(null);
  };

  const getSteps = (wf: WorkflowDef) => wf.workflow_json?.steps ?? [];

  if (loading) {
    return <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  }

  if (workflows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No workflows configured</p>
        <p className="text-xs text-slate-400 mt-1">Add workflows to the <code className="bg-slate-100 px-1 rounded">workflow_definitions</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Workflows</p>
        {workflows.map(wf => {
          const steps = getSteps(wf);
          const TriggerIcon = TRIGGER_ICON[wf.trigger_type] ?? Play;
          const catCls = CATEGORY_COLOR[wf.category ?? ''] ?? 'bg-slate-100 text-slate-600';
          return (
            <div key={wf.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="p-2 bg-primary-50 rounded-xl shrink-0"><GitBranch size={15} className="text-primary-600" /></div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800">{wf.name}</p>
                    {wf.description && <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{wf.description}</p>}
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className={`text-xs px-1.5 py-0.5 rounded capitalize font-medium ${catCls}`}>{wf.category ?? 'general'}</span>
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <TriggerIcon size={10} />
                        <span className="capitalize">{wf.trigger_type}</span>
                      </div>
                      <span className="text-xs text-slate-400">v{wf.version}</span>
                      {steps.length > 0 && <span className="text-xs text-slate-400">{steps.length} steps</span>}
                    </div>
                    {steps.length > 0 && (
                      <div className="flex items-center gap-1 mt-2 flex-wrap">
                        {steps.slice(0, 5).map((step, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span className="text-xs bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded">{step.name ?? `Step ${i+1}`}</span>
                            {i < Math.min(steps.length, 5) - 1 && <ChevronRight size={10} className="text-slate-300" />}
                          </div>
                        ))}
                        {steps.length > 5 && <span className="text-xs text-slate-400">+{steps.length - 5} more</span>}
                      </div>
                    )}
                  </div>
                </div>
                {wf.trigger_type === 'manual' && (
                  <button
                    onClick={() => triggerWorkflow(wf.id)}
                    disabled={triggering === wf.id}
                    className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-400 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    {triggering === wf.id ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Play size={11} />}
                    Run
                  </button>
                )}
                {wf.trigger_type !== 'manual' && (
                  <span className="shrink-0 flex items-center gap-1 text-xs text-slate-400 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                    <TriggerIcon size={10} />
                    <span className="capitalize">{wf.trigger_type}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {runs.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Run History</p>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-50 overflow-hidden">
            {runs.slice(0, 10).map(run => {
              const cfg = STATUS_CFG[run.status] ?? STATUS_CFG.pending;
              const Icon = cfg.icon;
              const wf = workflows.find(w => w.id === run.workflow_id);
              return (
                <div key={run.id} className="flex items-center gap-3 px-4 py-3">
                  <div className={`p-1.5 rounded-lg shrink-0 ${cfg.bg}`}>
                    <Icon size={12} className={cfg.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate">{wf?.name ?? 'Workflow'}</p>
                    <p className="text-xs text-slate-400">{new Date(run.started_at).toLocaleString()}</p>
                  </div>
                  {run.duration_ms != null && (
                    <span className="text-xs text-slate-400 shrink-0">{(run.duration_ms / 1000).toFixed(1)}s</span>
                  )}
                  <span className={`text-xs font-semibold capitalize shrink-0 ${cfg.color}`}>{run.status}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
