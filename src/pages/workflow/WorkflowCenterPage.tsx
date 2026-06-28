import { useState } from 'react';
import {
  GitBranch, Play, Pause, Trash2, Plus, CheckCircle2, XCircle,
  AlertCircle, Clock, Zap, Activity, Webhook, RefreshCw,
  Calendar, Bot, BarChart3, Bell, FileText, CreditCard, Link2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkflowCenter } from '../../hooks/useWorkflowCenter';
import type { WorkflowDefinition } from '../../hooks/useWorkflowCenter';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  notifications: Bell,
  data: BarChart3,
  reports: FileText,
  alerts: AlertCircle,
  billing: CreditCard,
  integrations: Link2,
};

const CATEGORY_COLORS: Record<string, string> = {
  notifications: 'bg-blue-50 border-blue-200 text-blue-700',
  data:           'bg-emerald-50 border-emerald-200 text-emerald-700',
  reports:        'bg-primary-50 border-primary-200 text-primary-700',
  alerts:         'bg-red-50 border-red-200 text-red-700',
  billing:        'bg-amber-50 border-amber-200 text-amber-700',
  integrations:   'bg-purple-50 border-purple-200 text-purple-700',
  general:        'bg-navy-50 border-navy-200 text-navy-600',
};

const TRIGGER_ICONS: Record<string, React.ElementType> = {
  webhook:  Webhook,
  schedule: Calendar,
  manual:   Play,
  event:    Zap,
};

const STATUS_CLS = {
  success:   'text-emerald-700 bg-emerald-50',
  failed:    'text-red-700 bg-red-50',
  running:   'text-blue-700 bg-blue-50',
  cancelled: 'text-slate-500 bg-slate-50',
} as const;

function fmtDuration(ms: number | null) {
  if (!ms) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

interface ActivateModalProps {
  template: WorkflowDefinition;
  onActivate: (t: WorkflowDefinition, config: { webhook_url?: string; n8n_workflow_id?: string }) => Promise<{ error: unknown }>;
  onClose: () => void;
}

function ActivateModal({ template, onActivate, onClose }: ActivateModalProps) {
  const [webhookUrl, setWebhookUrl] = useState('');
  const [n8nId, setN8nId] = useState('');
  const [saving, setSaving] = useState(false);

  const handle = async () => {
    setSaving(true);
    await onActivate(template, { webhook_url: webhookUrl || undefined, n8n_workflow_id: n8nId || undefined });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <h3 className="font-bold text-navy-900">Activate Workflow</h3>
        <p className="text-sm text-navy-600">{template.name}</p>
        <p className="text-xs text-navy-400">{template.description}</p>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-navy-600 mb-1.5">n8n Workflow ID</label>
            <input value={n8nId} onChange={e => setN8nId(e.target.value)} className="input" placeholder="e.g. workflow-123" />
          </div>
          {template.trigger_type === 'webhook' && (
            <div>
              <label className="block text-xs font-semibold text-navy-600 mb-1.5">Webhook URL</label>
              <input value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} className="input" placeholder="https://n8n.yourdomain.com/webhook/..." />
            </div>
          )}
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button onClick={onClose} className="btn-secondary text-sm">Cancel</button>
          <button onClick={handle} disabled={saving} className="btn-primary text-sm gap-2">
            {saving ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Play size={13} />}
            Activate
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorkflowCenterPage() {
  const { profile } = useAuth();
  const {
    templates, activeWorkflows, executions,
    loading, saving,
    activateTemplate, toggleWorkflow, deleteWorkflow,
    successRate, todayExecs, refresh,
  } = useWorkflowCenter(profile?.organization_id ?? null);

  const [tab, setTab] = useState<'library' | 'active' | 'history'>('library');
  const [activating, setActivating] = useState<WorkflowDefinition | null>(null);

  const categories = [...new Set(templates.map(t => t.category))].sort();

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Workflow Center™</h1>
          <p className="text-navy-500 text-sm mt-1">Automate TBHI operations with pre-built n8n workflow templates.</p>
        </div>
        <button onClick={refresh} className="btn-secondary gap-2 text-sm self-start sm:self-auto">
          <RefreshCw size={14} />Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Active Workflows', value: activeWorkflows.filter(w => w.is_active).length, icon: Activity, color: 'text-emerald-600' },
          { label: 'Executions Today', value: todayExecs, icon: Play, color: 'text-primary-600' },
          { label: 'Success Rate', value: successRate !== null ? `${successRate}%` : '—', icon: CheckCircle2, color: 'text-blue-600' },
          { label: 'Templates Available', value: templates.length, icon: GitBranch, color: 'text-navy-500' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4 flex items-center gap-3">
              <Icon size={22} className={s.color} />
              <div>
                <p className="text-xl font-black text-navy-900">{s.value}</p>
                <p className="text-xs text-navy-400">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* n8n integration banner */}
      <div className="card p-4 flex items-start gap-4 border-l-4 border-l-amber-400 bg-amber-50/50">
        <Bot size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-navy-800 text-sm">n8n Integration Required</p>
          <p className="text-xs text-navy-500 mt-0.5">Connect your n8n instance to activate workflows. Add your n8n base URL and API key in <strong>API Integrations</strong> to enable automated execution.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-navy-100">
        <div className="flex gap-1">
          {([['library','Workflow Library'],['active','Active Workflows'],['history','Execution History']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === k ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="h-40 flex items-center justify-center"><div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>}

      {/* Workflow Library */}
      {!loading && tab === 'library' && (
        <div className="space-y-6">
          {categories.map(cat => {
            const CatIcon = CATEGORY_ICONS[cat] ?? GitBranch;
            const catColor = CATEGORY_COLORS[cat] ?? CATEGORY_COLORS.general;
            const catTemplates = templates.filter(t => t.category === cat);
            return (
              <div key={cat}>
                <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border mb-3 capitalize ${catColor}`}>
                  <CatIcon size={11} />{cat}
                </div>
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {catTemplates.map(t => {
                    const TrigIcon = TRIGGER_ICONS[t.trigger_type] ?? Zap;
                    const isActive = activeWorkflows.some(aw => aw.name === t.name);
                    return (
                      <div key={t.id} className={`card p-4 space-y-3 ${isActive ? 'border-emerald-300 bg-emerald-50/30' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-navy-900 text-sm">{t.name}</p>
                          {isActive && <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex-shrink-0">Active</span>}
                        </div>
                        <p className="text-xs text-navy-500">{t.description}</p>
                        <div className="flex items-center justify-between">
                          <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${catColor}`}>
                            <TrigIcon size={10} />{t.trigger_type}
                          </span>
                          {!isActive ? (
                            <button onClick={() => setActivating(t)} className="text-xs font-semibold text-primary-600 hover:text-primary-800 flex items-center gap-1">
                              <Plus size={12} />Activate
                            </button>
                          ) : (
                            <span className="text-xs text-emerald-600 flex items-center gap-1">
                              <CheckCircle2 size={11} />Activated
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Active Workflows */}
      {!loading && tab === 'active' && (
        <div className="space-y-2">
          {activeWorkflows.length === 0 && (
            <div className="card p-10 text-center space-y-3">
              <GitBranch size={36} className="mx-auto text-navy-300" />
              <p className="font-bold text-navy-700">No active workflows</p>
              <p className="text-sm text-navy-500">Activate a template from the Workflow Library to get started.</p>
              <button onClick={() => setTab('library')} className="btn-secondary text-sm mx-auto gap-2">
                <GitBranch size={14} />Browse Library
              </button>
            </div>
          )}
          {activeWorkflows.map(wf => {
            const TrigIcon = TRIGGER_ICONS[wf.trigger_type] ?? Zap;
            const catColor = CATEGORY_COLORS[wf.category] ?? CATEGORY_COLORS.general;
            return (
              <div key={wf.id} className="card p-4 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${catColor}`}>
                  <TrigIcon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-navy-900 text-sm">{wf.name}</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className="text-xs text-navy-400">{wf.run_count} runs</span>
                    {wf.last_run_at && <span className="text-xs text-navy-400">Last: {new Date(wf.last_run_at).toLocaleDateString()}</span>}
                    {wf.last_run_status && <span className={`text-xs font-medium capitalize ${STATUS_CLS[wf.last_run_status as keyof typeof STATUS_CLS] ?? ''} px-1.5 py-0.5 rounded`}>{wf.last_run_status}</span>}
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => toggleWorkflow(wf.id, !wf.is_active)}
                    className={`p-1.5 rounded-lg transition-colors ${wf.is_active ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-slate-400 hover:bg-navy-100'}`}>
                    {wf.is_active ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                  <button onClick={() => deleteWorkflow(wf.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-navy-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Execution History */}
      {!loading && tab === 'history' && (
        <div className="space-y-2">
          {executions.length === 0 && (
            <div className="card p-10 text-center">
              <Clock size={36} className="mx-auto text-navy-300 mb-3" />
              <p className="font-bold text-navy-700">No executions yet</p>
              <p className="text-sm text-navy-500">Execution logs appear here once workflows run.</p>
            </div>
          )}
          {executions.map(ex => {
            const StatusIcon = ex.status === 'success' ? CheckCircle2 : ex.status === 'failed' ? XCircle : ex.status === 'running' ? RefreshCw : Clock;
            return (
              <div key={ex.id} className="card p-3 flex items-center gap-3 text-sm">
                <StatusIcon size={15} className={`flex-shrink-0 ${ex.status === 'success' ? 'text-emerald-500' : ex.status === 'failed' ? 'text-red-500' : 'text-blue-500'}`} />
                <p className="flex-1 min-w-0 font-medium text-navy-800 truncate">{ex.workflow_name ?? 'Workflow'}</p>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded capitalize ${STATUS_CLS[ex.status] ?? ''}`}>{ex.status}</span>
                <span className="text-xs text-navy-400 hidden sm:block">{fmtDuration(ex.duration_ms)}</span>
                <span className="text-xs text-navy-400 flex-shrink-0">{new Date(ex.started_at).toLocaleString()}</span>
              </div>
            );
          })}
        </div>
      )}

      {activating && (
        <ActivateModal
          template={activating}
          onActivate={activateTemplate}
          onClose={() => setActivating(null)}
        />
      )}
    </div>
  );
}
