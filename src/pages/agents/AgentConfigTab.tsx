import { useState } from 'react';
import { Save, RefreshCw, ChevronDown, ChevronUp, ToggleLeft, ToggleRight } from 'lucide-react';
import type { AIAgent } from '../../hooks/useAgentCenter';

interface Props {
  agents: AIAgent[];
  onUpdate: (agentId: string, updates: Partial<Pick<AIAgent, 'system_prompt' | 'model' | 'max_tokens' | 'is_enabled'>>) => Promise<void>;
}

const MODELS = [
  { id: 'claude-opus-4-7',   label: 'Claude Opus 4.7 (recommended)' },
  { id: 'claude-opus-4-6',   label: 'Claude Opus 4.6' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (faster)' },
  { id: 'claude-haiku-4-5',  label: 'Claude Haiku 4.5 (fastest)' },
];

function AgentConfigRow({ agent, onUpdate }: { agent: AIAgent; onUpdate: Props['onUpdate'] }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    system_prompt: agent.system_prompt,
    model: agent.model,
    max_tokens: agent.max_tokens,
    is_enabled: agent.is_enabled,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const isDirty =
    form.system_prompt !== agent.system_prompt ||
    form.model !== agent.model ||
    form.max_tokens !== agent.max_tokens ||
    form.is_enabled !== agent.is_enabled;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate(agent.id, form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-navy-50 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-3">
          <div>
            <p className="font-semibold text-navy-900 text-sm text-left">{agent.display_name}</p>
            <p className="text-xs text-navy-400 text-left mt-0.5 font-mono">{agent.model}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={e => {
              e.stopPropagation();
              const updated = { ...form, is_enabled: !form.is_enabled };
              setForm(updated);
              onUpdate(agent.id, { is_enabled: updated.is_enabled });
            }}
            className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
              form.is_enabled ? 'bg-success-100 text-success-700' : 'bg-navy-100 text-navy-500'
            }`}
          >
            {form.is_enabled
              ? <><ToggleRight size={14} /> Enabled</>
              : <><ToggleLeft size={14} /> Disabled</>}
          </button>
          {open ? <ChevronUp size={15} className="text-navy-400" /> : <ChevronDown size={15} className="text-navy-400" />}
        </div>
      </button>

      {open && (
        <div className="border-t border-navy-100 px-5 pb-5 pt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-navy-700 mb-1.5">Model</label>
              <select
                value={form.model}
                onChange={e => setForm(f => ({ ...f, model: e.target.value }))}
                className="input w-full"
              >
                {MODELS.map(m => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-navy-700 mb-1.5">Max Tokens</label>
              <input
                type="number"
                min={256}
                max={128000}
                step={256}
                value={form.max_tokens}
                onChange={e => setForm(f => ({ ...f, max_tokens: Number(e.target.value) }))}
                className="input w-full"
              />
              <p className="text-xs text-navy-400 mt-1">256 – 128,000</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy-700 mb-1.5">
              System Prompt
              <span className="ml-1 text-xs font-normal text-navy-400">
                — defines the agent's role, expertise, and output format
              </span>
            </label>
            <textarea
              value={form.system_prompt}
              onChange={e => setForm(f => ({ ...f, system_prompt: e.target.value }))}
              rows={10}
              className="input w-full font-mono text-xs resize-y leading-relaxed"
            />
            <p className="text-xs text-navy-400 mt-1">
              {form.system_prompt.length.toLocaleString()} chars
              {form.model === 'claude-opus-4-7' && (
                <span className="ml-2 text-primary-600">Adaptive thinking enabled · No temperature (Opus 4.7)</span>
              )}
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setForm({
                system_prompt: agent.system_prompt,
                model: agent.model,
                max_tokens: agent.max_tokens,
                is_enabled: agent.is_enabled,
              })}
              disabled={!isDirty}
              className="btn-ghost text-sm disabled:opacity-40"
            >
              Reset
            </button>
            <button
              onClick={handleSave}
              disabled={!isDirty || saving}
              className={`btn-primary gap-2 text-sm disabled:opacity-50 ${saved ? 'bg-success-600 hover:bg-success-700' : ''}`}
            >
              {saving ? (
                <><RefreshCw size={14} className="animate-spin" /> Saving…</>
              ) : saved ? (
                <><Save size={14} /> Saved!</>
              ) : (
                <><Save size={14} /> Save Changes</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgentConfigTab({ agents, onUpdate }: Props) {
  return (
    <div className="space-y-3">
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
        <strong>Note:</strong> Claude Opus 4.7 uses adaptive thinking automatically and does not support temperature or top-p settings.
        System prompt changes take effect on the next run and are cached to reduce costs.
      </div>
      {agents.map(agent => (
        <AgentConfigRow key={agent.id} agent={agent} onUpdate={onUpdate} />
      ))}
    </div>
  );
}
