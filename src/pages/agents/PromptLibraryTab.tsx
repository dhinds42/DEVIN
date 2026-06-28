import { useMemo, useState } from 'react';
import {
  Plus, Pencil, Trash2, Save, RefreshCw, Star, Search,
  X, ChevronDown, ChevronUp, CheckCircle2, Archive,
  EyeOff, FileText, Code, Copy, Clock, GitBranch,
  AlertCircle, Truck, Layers,
} from 'lucide-react';
import type { PromptLibraryItem, PromptInput, PromptOutput } from '../../hooks/useAgentCenter';

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  active:   { label: 'Active',   color: 'bg-success-50 text-success-700',  icon: CheckCircle2 },
  inactive: { label: 'Inactive', color: 'bg-slate-100 text-slate-500',     icon: EyeOff },
  draft:    { label: 'Draft',    color: 'bg-amber-50 text-amber-700',       icon: FileText },
  archived: { label: 'Archived', color: 'bg-red-50 text-red-600',           icon: Archive },
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface PromptFormState {
  id?: string;
  agent_type: string;
  name: string;
  description: string;
  prompt_text: string;
  required_inputs: PromptInput[];
  expected_outputs: PromptOutput[];
  is_default: boolean;
  is_active: boolean;
  status: 'active' | 'inactive' | 'draft' | 'archived';
  variables: string[];
  version: number;
}

const DEFAULT_FORM: PromptFormState = {
  agent_type: 'intake_summary',
  name: '',
  description: '',
  prompt_text: 'You are a transportation specialist.\n\n{{input}}',
  required_inputs: [{ key: 'input', label: 'Input Data', type: 'string', required: true }],
  expected_outputs: [],
  is_default: false,
  is_active: true,
  status: 'active',
  variables: ['input'],
  version: 1,
};

interface Props {
  prompts: PromptLibraryItem[];
  agentTypes: string[];
  agentLabels: Record<string, string>;
  onSave: (prompt: Omit<PromptLibraryItem, 'id' | 'created_at' | 'updated_at'> & { id?: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

// ─── Field list editor ────────────────────────────────────────────────────────

function FieldList({
  fields,
  label,
  onChange,
}: {
  fields: PromptInput[];
  label: string;
  onChange: (fields: PromptInput[]) => void;
}) {
  const addField = () => onChange([...fields, { key: '', label: '', type: 'string', required: false }]);
  const removeField = (i: number) => onChange(fields.filter((_, idx) => idx !== i));
  const updateField = (i: number, patch: Partial<PromptInput>) => {
    const updated = [...fields];
    updated[i] = { ...updated[i], ...patch };
    onChange(updated);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">{label}</label>
        <button type="button" onClick={addField}
          className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-800 font-semibold transition-colors">
          <Plus size={11} />Add Field
        </button>
      </div>
      {fields.length === 0 && <p className="text-xs text-slate-400 italic">No fields defined.</p>}
      {fields.map((f, i) => (
        <div key={i} className="flex items-center gap-2">
          <input value={f.key} onChange={e => updateField(i, { key: e.target.value })}
            placeholder="key" className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-primary-300 font-mono" />
          <input value={f.label} onChange={e => updateField(i, { label: e.target.value })}
            placeholder="label" className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-primary-300" />
          <select value={f.type} onChange={e => updateField(i, { type: e.target.value })}
            className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none">
            {['string','object','array','number','boolean'].map(t => <option key={t}>{t}</option>)}
          </select>
          <button type="button" onClick={() => removeField(i)}
            className="p-1 hover:bg-red-50 rounded text-slate-400 hover:text-red-500 transition-colors">
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── Prompt card ──────────────────────────────────────────────────────────────

function PromptCard({
  prompt,
  agentLabel,
  onEdit,
  onDelete,
  onNewVersion,
  onToggleStatus,
  deleting,
}: {
  prompt: PromptLibraryItem;
  agentLabel: string;
  onEdit: () => void;
  onDelete: () => void;
  onNewVersion: () => void;
  onToggleStatus: (status: 'active' | 'inactive' | 'archived') => void;
  deleting: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [copied, setCopied] = useState(false);
  const sCfg = STATUS_CFG[prompt.status ?? 'active'] ?? STATUS_CFG.active;
  const SIcon = sCfg.icon;

  const copyPrompt = () => {
    navigator.clipboard.writeText(prompt.prompt_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-start gap-3 p-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold bg-primary-50 text-primary-700 px-2 py-0.5 rounded">{agentLabel}</span>
            {prompt.prompt_group && (
              <span className="flex items-center gap-1 text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                <Layers size={9} />{prompt.prompt_group}
              </span>
            )}
            <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded ${sCfg.color}`}>
              <SIcon size={10} />{sCfg.label}
            </span>
            {prompt.is_default && (
              <span className="flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-700 px-2 py-0.5 rounded">
                <Star size={10} />Default
              </span>
            )}
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <GitBranch size={10} />v{prompt.version}
            </span>
          </div>
          <p className="font-bold text-slate-800 text-sm mt-1">{prompt.name}</p>
          {prompt.description && <p className="text-xs text-slate-500 mt-0.5">{prompt.description}</p>}
          <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Clock size={10} />
              {new Date(prompt.last_updated ?? prompt.updated_at).toLocaleDateString()}
            </span>
            {prompt.variables.length > 0 && (
              <span>
                Variables:{' '}
                {prompt.variables.map(v => (
                  <code key={v} className="bg-slate-100 px-1 rounded ml-1 font-mono">{`{{${v}}}`}</code>
                ))}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={copyPrompt} title="Copy prompt text"
            className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600">
            {copied ? <CheckCircle2 size={14} className="text-success-600" /> : <Copy size={14} />}
          </button>
          <button onClick={onNewVersion} title="Create new version"
            className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-primary-600">
            <GitBranch size={14} />
          </button>
          <button onClick={() => setExpanded(e => !e)}
            className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button onClick={onEdit}
            className="p-1.5 hover:bg-primary-50 rounded-lg transition-colors text-slate-400 hover:text-primary-600">
            <Pencil size={14} />
          </button>
          <button onClick={onDelete} disabled={deleting}
            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-slate-400 hover:text-red-500 disabled:opacity-50">
            {deleting ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded */}
      {expanded && (
        <div className="border-t border-slate-100 p-4 bg-slate-50 space-y-3">
          {/* Status controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide mr-1">Status:</span>
            {(['active','inactive','archived'] as const).map(s => (
              <button key={s} onClick={() => onToggleStatus(s)}
                className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors capitalize ${
                  (prompt.status ?? 'active') === s ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}>
                {s}
              </button>
            ))}
          </div>

          {/* Required inputs */}
          {(prompt.required_inputs?.length ?? 0) > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Required Inputs</p>
              <div className="space-y-1">
                {prompt.required_inputs.map(inp => (
                  <div key={inp.key} className="flex items-center gap-2 text-xs bg-white rounded-lg border border-slate-100 px-3 py-1.5">
                    <code className="text-primary-700 font-mono font-semibold">{inp.key}</code>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">{inp.label}</span>
                    <span className="text-slate-400 ml-auto">{inp.type}</span>
                    {inp.required && <span className="text-error-600 font-semibold text-xs">required</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expected outputs */}
          {(prompt.expected_outputs?.length ?? 0) > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Expected Outputs</p>
              <div className="space-y-1">
                {prompt.expected_outputs.map(out => (
                  <div key={out.key} className="flex items-center gap-2 text-xs bg-white rounded-lg border border-slate-100 px-3 py-1.5">
                    <code className="text-success-700 font-mono font-semibold">{out.key}</code>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600">{out.label}</span>
                    <span className="text-slate-400 ml-auto">{out.type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transport mode support */}
          {(prompt.transport_mode_support?.length ?? 0) > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                <Truck size={10} />Transport Mode Support
              </p>
              <div className="flex flex-wrap gap-1">
                {(prompt.transport_mode_support ?? []).map(mode => (
                  <span key={mode} className={`text-[10px] px-2 py-0.5 rounded-full font-medium capitalize ${
                    mode === 'all' ? 'bg-primary-50 text-primary-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {mode === 'all' ? 'All Modes' : mode.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Prompt text */}
          <div>
            <button onClick={() => setShowPrompt(p => !p)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors font-semibold">
              <Code size={11} />
              {showPrompt ? 'Hide' : 'View'} Prompt Text
              {showPrompt ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
            </button>
            {showPrompt && (
              <pre className="mt-2 text-xs bg-slate-900 text-slate-200 rounded-xl p-4 overflow-x-auto whitespace-pre-wrap max-h-64 overflow-y-auto leading-relaxed">
                {prompt.prompt_text}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Edit / New Modal ─────────────────────────────────────────────────────────

function PromptModal({
  form, agentTypes, agentLabels, saving, onClose, onChange, onSave,
}: {
  form: PromptFormState;
  agentTypes: string[];
  agentLabels: Record<string, string>;
  saving: boolean;
  onClose: () => void;
  onChange: (patch: Partial<PromptFormState>) => void;
  onSave: () => void;
}) {
  const extractVariables = (text: string) =>
    [...new Set((text.match(/\{\{(\w+)\}\}/g) ?? []).map(m => m.replace(/[{}]/g, '')))];

  const handleTextChange = (text: string) =>
    onChange({ prompt_text: text, variables: extractVariables(text) });

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-8 bg-black/50 overflow-y-auto"
      onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">{form.id ? 'Edit Prompt' : 'New Prompt'}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[72vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Agent</label>
              <select value={form.agent_type} onChange={e => onChange({ agent_type: e.target.value })}
                disabled={!!form.id}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:bg-slate-50">
                {agentTypes.map(t => <option key={t} value={t}>{agentLabels[t] ?? t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Prompt Name</label>
              <input type="text" value={form.name} onChange={e => onChange({ name: e.target.value })}
                placeholder="e.g. Intake Summary – v2"
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Description</label>
              <input type="text" value={form.description} onChange={e => onChange({ description: e.target.value })}
                placeholder="What this prompt does…"
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Status</label>
              <select value={form.status} onChange={e => onChange({ status: e.target.value as PromptFormState['status'] })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300">
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Prompt Text</label>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                Variables detected:
                {form.variables.length > 0
                  ? form.variables.map(v => <code key={v} className="bg-slate-100 px-1 rounded ml-1 font-mono">{`{{${v}}}`}</code>)
                  : <span className="italic ml-1">none</span>}
              </span>
            </div>
            <textarea value={form.prompt_text} onChange={e => handleTextChange(e.target.value)}
              rows={10}
              className="w-full text-xs font-mono border border-slate-200 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 resize-y leading-relaxed" />
            <p className="text-xs text-slate-400 mt-1">{form.prompt_text.length.toLocaleString()} chars</p>
          </div>

          <FieldList
            fields={form.required_inputs}
            label="Required Inputs"
            onChange={fields => onChange({ required_inputs: fields })}
          />
          <FieldList
            fields={form.expected_outputs as PromptInput[]}
            label="Expected Outputs"
            onChange={fields => onChange({ expected_outputs: fields })}
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_default}
              onChange={e => onChange({ is_default: e.target.checked })}
              className="rounded border-slate-300" />
            <span className="text-sm text-slate-700">Set as default prompt for this agent</span>
          </label>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-400">Version {form.version}{form.id ? '' : ' (new)'}</p>
          <div className="flex gap-3">
            <button onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
              Cancel
            </button>
            <button onClick={onSave} disabled={saving || !form.name.trim() || !form.prompt_text.trim()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 rounded-xl transition-colors">
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Saving…' : 'Save Prompt'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function PromptLibraryTab({ prompts, agentTypes, agentLabels, onSave, onDelete }: Props) {
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterGroup, setFilterGroup] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<PromptFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const promptGroups = useMemo(() => {
    const groups = new Set(prompts.map(p => p.prompt_group).filter(Boolean) as string[]);
    return [...groups].sort();
  }, [prompts]);

  const filtered = useMemo(() => prompts.filter(p => {
    if (filterType !== 'all' && p.agent_type !== filterType) return false;
    if (filterStatus !== 'all' && (p.status ?? 'active') !== filterStatus) return false;
    if (filterGroup !== 'all' && p.prompt_group !== filterGroup) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) ||
        p.prompt_text.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q);
    }
    return true;
  }), [prompts, filterType, filterStatus, filterGroup, search]);

  const openNew = () => setEditing({
    ...DEFAULT_FORM,
    agent_type: filterType !== 'all' ? filterType : (agentTypes[0] ?? 'intake_summary'),
  });

  const openEdit = (p: PromptLibraryItem) => setEditing({
    id: p.id,
    agent_type: p.agent_type,
    name: p.name,
    description: p.description ?? '',
    prompt_text: p.prompt_text,
    required_inputs: p.required_inputs ?? [],
    expected_outputs: p.expected_outputs ?? [],
    is_default: p.is_default,
    is_active: p.is_active,
    status: p.status ?? 'active',
    variables: p.variables,
    version: p.version,
  });

  const openNewVersion = (p: PromptLibraryItem) => setEditing({
    agent_type: p.agent_type,
    name: p.name.replace(/–\s*v\d+$/, '').trim() + ` – v${p.version + 1}`,
    description: p.description ?? '',
    prompt_text: p.prompt_text,
    required_inputs: p.required_inputs ?? [],
    expected_outputs: p.expected_outputs ?? [],
    is_default: false,
    is_active: true,
    status: 'draft',
    variables: p.variables,
    version: p.version + 1,
  });

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await onSave(editing as unknown as PromptLibraryItem);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try { await onDelete(id); } finally { setDeleting(null); }
  };

  const handleToggleStatus = async (p: PromptLibraryItem, status: 'active' | 'inactive' | 'archived') => {
    await onSave({ ...p, status, is_active: status === 'active' });
  };

  const activeCount  = prompts.filter(p => (p.status ?? 'active') === 'active').length;
  const draftCount   = prompts.filter(p => p.status === 'draft').length;

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Prompts', value: prompts.length, color: 'text-primary-600', bg: 'bg-primary-50' },
          { label: 'Active',        value: activeCount,    color: 'text-success-600', bg: 'bg-success-50' },
          { label: 'Draft',         value: draftCount,     color: 'text-amber-600',   bg: 'bg-amber-50'   },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-sm shrink-0 ${s.bg} ${s.color}`}>
              {s.value}
            </div>
            <p className="text-xs text-slate-500 font-medium">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Prompt Group Filter Pills */}
      {promptGroups.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {['all', ...promptGroups].map(group => (
            <button
              key={group}
              onClick={() => setFilterGroup(group)}
              className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                filterGroup === group
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {group === 'all' ? `All Groups (${prompts.length})` : group}
              {group !== 'all' && (
                <span className="ml-1 opacity-60">({prompts.filter(p => p.prompt_group === group).length})</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search prompts…"
            className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary-300" />
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none w-52">
          <option value="all">All agents</option>
          {agentTypes.map(t => <option key={t} value={t}>{agentLabels[t] ?? t}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none w-36">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
        <button onClick={openNew}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-colors shrink-0">
          <Plus size={14} />New Prompt
        </button>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 bg-white rounded-2xl border border-slate-200 text-center">
          <AlertCircle size={24} className="text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-600">No prompts match your filters</p>
          <button onClick={openNew}
            className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline">
            <Plus size={12} />Create a prompt
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(p => (
            <PromptCard
              key={p.id}
              prompt={p}
              agentLabel={agentLabels[p.agent_type] ?? p.agent_type}
              onEdit={() => openEdit(p)}
              onDelete={() => handleDelete(p.id)}
              onNewVersion={() => openNewVersion(p)}
              onToggleStatus={status => handleToggleStatus(p, status)}
              deleting={deleting === p.id}
            />
          ))}
        </div>
      )}

      {editing && (
        <PromptModal
          form={editing}
          agentTypes={agentTypes}
          agentLabels={agentLabels}
          saving={saving}
          onClose={() => setEditing(null)}
          onChange={patch => setEditing(f => f ? { ...f, ...patch } : f)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
