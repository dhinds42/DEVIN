import { useState, useCallback, useEffect } from 'react';
import {
  Settings, ToggleLeft, ToggleRight, Save, Package, Globe,
  CheckCircle2, AlertCircle, AlertTriangle, Eye, EyeOff,
  RefreshCw, Key, Cpu, Server, Bot, BarChart3, Zap, CreditCard,
  Shield, ShieldCheck, Activity, Terminal, UserPlus, FileText,
  Plug, Database, Lock, Unlock,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useConfig, type FeatureFlag } from '../../contexts/ConfigContext';

// ─── Types ─────────────────────────────────────────────────────────────────────
interface SystemSetting {
  id: string; key: string; value: unknown; description: string | null; category: string; is_public: boolean;
}
interface ModuleSetting {
  id: string; module: string; key: string; value: unknown; description: string | null;
}
interface EnvSetting {
  id: string; environment: string; key: string; name: string; value: string;
  description: string | null; is_secret: boolean; is_required: boolean;
  category: string; status: string;
}

// ─── Icon map for flag metadata ────────────────────────────────────────────────
const ICON_MAP: Record<string, React.ElementType> = {
  Ambulance: Shield, Ship: Globe, BarChart3, Activity, FileText,
  Zap, ShieldCheck, Plug, Bot, Globe, Cpu, RefreshCw, CreditCard,
  Server, Eye, AlertTriangle, Terminal, UserPlus, Key, Database,
};
function FlagIcon({ icon, color, size = 16 }: { icon?: string; color?: string; size?: number }) {
  const Icon = (icon && ICON_MAP[icon]) ? ICON_MAP[icon] : Settings;
  return <Icon size={size} style={{ color: color ?? '#64748b' }} />;
}

// ─── Category colors ───────────────────────────────────────────────────────────
const CAT_STYLE: Record<string, string> = {
  modules:         'bg-blue-50 text-blue-700 border-blue-200',
  ai_integrations: 'bg-violet-50 text-violet-700 border-violet-200',
  integrations:    'bg-amber-50 text-amber-700 border-amber-200',
  platform:        'bg-slate-100 text-slate-600 border-slate-200',
};
const CAT_LABEL: Record<string, string> = {
  modules:         'Modules',
  ai_integrations: 'AI Integrations',
  integrations:    'Integrations',
  platform:        'Platform',
};

// ─── Tab type ─────────────────────────────────────────────────────────────────
type Tab = 'flags' | 'modules' | 'system' | 'environment';

// ─── Feature Flags Tab ────────────────────────────────────────────────────────
function FlagsTab({ flags, onToggle }: { flags: FeatureFlag[]; onToggle: (key: string, val: boolean) => void }) {
  const [filter, setFilter] = useState<string>('all');
  const categories = ['all', ...Array.from(new Set(flags.map(f => f.category)))];
  const visible = filter === 'all' ? flags : flags.filter(f => f.category === filter);
  const grouped = visible.reduce<Record<string, FeatureFlag[]>>((acc, f) => {
    (acc[f.category] = acc[f.category] ?? []).push(f);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map(c => (
          <button key={c} onClick={() => setFilter(c)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors capitalize ${
              filter === c ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-navy-500 border-navy-200 hover:border-navy-400'
            }`}>
            {c === 'all' ? 'All' : (CAT_LABEL[c] ?? c)} {c === 'all' ? `(${flags.length})` : `(${flags.filter(f => f.category === c).length})`}
          </button>
        ))}
      </div>

      {/* Summary bar */}
      <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-500">
        <CheckCircle2 size={13} className="text-emerald-500" />
        <span className="font-semibold text-emerald-700">{flags.filter(f => f.is_enabled).length} enabled</span>
        <span className="text-slate-300">·</span>
        <span>{flags.filter(f => !f.is_enabled).length} disabled</span>
        <span className="text-slate-300">·</span>
        <span>{flags.length} total flags</span>
      </div>

      {/* Flags grouped by category */}
      {Object.entries(grouped).map(([cat, catFlags]) => (
        <div key={cat} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2.5">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border capitalize ${CAT_STYLE[cat] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              {CAT_LABEL[cat] ?? cat}
            </span>
            <span className="text-xs text-slate-400">{catFlags.filter(f => f.is_enabled).length}/{catFlags.length} enabled</span>
          </div>
          <div className="divide-y divide-slate-50">
            {catFlags.map(flag => {
              const meta = flag.metadata as { icon?: string; color?: string; dangerous?: boolean; requiresKey?: string };
              return (
                <div key={flag.id} className={`flex items-start gap-4 px-5 py-4 ${!flag.is_enabled ? 'opacity-60' : ''}`}>
                  <div className="mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: (meta.color ?? '#64748b') + '18' }}>
                    <FlagIcon icon={meta.icon} color={meta.color} size={15} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-800">{flag.name}</p>
                      {meta.dangerous && (
                        <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <AlertTriangle size={8} />DANGER
                        </span>
                      )}
                      {meta.requiresKey && !flag.is_enabled && (
                        <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                          Requires {meta.requiresKey}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{flag.description}</p>
                    <p className="text-[10px] text-slate-300 mt-1 font-mono">{flag.key}</p>
                  </div>
                  <button onClick={() => onToggle(flag.key, !flag.is_enabled)}
                    className={`shrink-0 mt-0.5 transition-colors ${flag.is_enabled ? 'text-emerald-600 hover:text-emerald-700' : 'text-slate-300 hover:text-slate-400'}`}>
                    {flag.is_enabled ? <ToggleRight size={30} /> : <ToggleLeft size={30} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Module Settings Tab ──────────────────────────────────────────────────────
function ModulesTab() {
  const [settings, setSettings] = useState<ModuleSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const { data } = await supabase.from('module_settings').select('*').order('module').order('key');
    setSettings((data ?? []) as ModuleSetting[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveRow = async (s: ModuleSetting) => {
    const raw = editing[s.id] ?? JSON.stringify(s.value).replace(/^"|"$/g, '');
    let parsed: unknown = raw;
    try { parsed = JSON.parse(raw); } catch { /* keep string */ }
    await supabase.from('module_settings').update({ value: parsed }).eq('id', s.id);
    setSaved(p => ({ ...p, [s.id]: true }));
    setTimeout(() => setSaved(p => ({ ...p, [s.id]: false })), 2000);
    await load();
  };

  const grouped = settings.reduce<Record<string, ModuleSetting[]>>((acc, s) => {
    (acc[s.module] = acc[s.module] ?? []).push(s);
    return acc;
  }, {});

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([mod, items]) => (
        <div key={mod} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
            <Package size={14} className="text-navy-500" />
            <p className="text-sm font-bold text-navy-800 capitalize">{mod}</p>
            <span className="text-xs text-slate-400 ml-1">({items.length} settings)</span>
          </div>
          <div className="divide-y divide-slate-50">
            {items.map(s => {
              const rawVal = JSON.stringify(s.value).replace(/^"|"$/g, '');
              const editVal = editing[s.id] ?? rawVal;
              return (
                <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 font-mono">{s.key}</p>
                    {s.description && <p className="text-xs text-slate-400 mt-0.5">{s.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      className="w-36 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-300 bg-slate-50"
                      value={editVal}
                      onChange={e => setEditing(p => ({ ...p, [s.id]: e.target.value }))}
                    />
                    <button onClick={() => saveRow(s)}
                      className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                      {saved[s.id] ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Save size={14} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── System Settings Tab ──────────────────────────────────────────────────────
function SystemTab() {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const { data } = await supabase.from('system_settings').select('*').order('category').order('key');
    setSettings((data ?? []) as SystemSetting[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveRow = async (s: SystemSetting) => {
    const raw = editing[s.id] ?? JSON.stringify(s.value).replace(/^"|"$/g, '');
    let parsed: unknown = raw;
    try { parsed = JSON.parse(raw); } catch { /* keep string */ }
    await supabase.from('system_settings').update({ value: parsed }).eq('id', s.id);
    setSaved(p => ({ ...p, [s.id]: true }));
    setTimeout(() => setSaved(p => ({ ...p, [s.id]: false })), 2000);
    await load();
  };

  const grouped = settings.reduce<Record<string, SystemSetting[]>>((acc, s) => {
    (acc[s.category] = acc[s.category] ?? []).push(s);
    return acc;
  }, {});

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
            <Database size={14} className="text-navy-500" />
            <p className="text-sm font-bold text-navy-800 capitalize">{cat}</p>
          </div>
          <div className="divide-y divide-slate-50">
            {items.map(s => {
              const rawVal = JSON.stringify(s.value).replace(/^"|"$/g, '');
              const editVal = editing[s.id] ?? rawVal;
              return (
                <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-slate-700 font-mono">{s.key}</p>
                      {s.is_public && (
                        <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">public</span>
                      )}
                    </div>
                    {s.description && <p className="text-xs text-slate-400 mt-0.5">{s.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      className="w-44 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-300 bg-slate-50"
                      value={editVal}
                      onChange={e => setEditing(p => ({ ...p, [s.id]: e.target.value }))}
                    />
                    <button onClick={() => saveRow(s)}
                      className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                      {saved[s.id] ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Save size={14} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Environment Settings Tab ─────────────────────────────────────────────────
const STATUS_STYLE: Record<string, string> = {
  set:        'text-emerald-700 bg-emerald-50 border-emerald-200',
  unset:      'text-amber-700 bg-amber-50 border-amber-200',
  invalid:    'text-red-700 bg-red-50 border-red-200',
  deprecated: 'text-slate-500 bg-slate-50 border-slate-200',
};

function EnvironmentTab() {
  const [settings, setSettings] = useState<EnvSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [editVals, setEditVals] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const { data } = await supabase.from('environment_settings').select('*').order('category').order('key');
    setSettings((data ?? []) as EnvSetting[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveRow = async (s: EnvSetting) => {
    const val = editVals[s.id] ?? s.value;
    setSaving(p => ({ ...p, [s.id]: true }));
    const newStatus = val && val !== '' && val !== '[configured]' ? 'set' : 'unset';
    await supabase.from('environment_settings').update({ value: `"${val}"`, status: newStatus }).eq('id', s.id);
    setSaving(p => ({ ...p, [s.id]: false }));
    setSaved(p => ({ ...p, [s.id]: true }));
    setTimeout(() => setSaved(p => ({ ...p, [s.id]: false })), 2000);
    await load();
  };

  const grouped = settings.reduce<Record<string, EnvSetting[]>>((acc, s) => {
    (acc[s.category] = acc[s.category] ?? []).push(s);
    return acc;
  }, {});

  const setCount = settings.filter(s => s.status === 'set').length;
  const reqUnset = settings.filter(s => s.is_required && s.status === 'unset').length;

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className={`flex items-center gap-3 rounded-xl px-4 py-3 text-xs border ${reqUnset > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
        {reqUnset > 0
          ? <><AlertCircle size={14} className="text-amber-600" /><span className="font-semibold text-amber-700">{reqUnset} required variable{reqUnset !== 1 ? 's' : ''} not configured</span></>
          : <><CheckCircle2 size={14} className="text-emerald-600" /><span className="font-semibold text-emerald-700">All required variables configured</span></>
        }
        <span className="text-slate-400 ml-auto">{setCount}/{settings.length} set</span>
      </div>

      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
            <Key size={14} className="text-navy-500" />
            <p className="text-sm font-bold text-navy-800 capitalize">{cat}</p>
            <span className="text-xs text-slate-400">({items.filter(i => i.status === 'set').length}/{items.length} configured)</span>
          </div>
          <div className="divide-y divide-slate-50">
            {items.map(s => {
              const displayVal = s.is_secret && !revealed[s.id]
                ? (s.status === 'set' ? '••••••••••••' : '')
                : (editVals[s.id] ?? (s.value === '[configured]' || s.value === '""' ? '' : s.value));
              return (
                <div key={s.id} className="px-5 py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <p className="text-xs font-bold text-slate-800 font-mono">{s.key}</p>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border capitalize ${STATUS_STYLE[s.status] ?? STATUS_STYLE.unset}`}>
                          {s.status}
                        </span>
                        {s.is_required && (
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">required</span>
                        )}
                        {s.is_secret && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5"><Lock size={8} />secret</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{s.name} — {s.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="relative flex-1 max-w-sm">
                      <input
                        type={s.is_secret && !revealed[s.id] ? 'password' : 'text'}
                        placeholder={s.is_secret ? 'Enter secret value…' : 'Enter value…'}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-300 bg-slate-50 pr-8"
                        value={displayVal}
                        onChange={e => setEditVals(p => ({ ...p, [s.id]: e.target.value }))}
                      />
                      {s.is_secret && (
                        <button onClick={() => setRevealed(p => ({ ...p, [s.id]: !p[s.id] }))}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500">
                          {revealed[s.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      )}
                    </div>
                    <button onClick={() => saveRow(s)} disabled={saving[s.id]}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors disabled:opacity-50">
                      {saving[s.id] ? <RefreshCw size={11} className="animate-spin" /> : saved[s.id] ? <CheckCircle2 size={11} /> : <Save size={11} />}
                      Save
                    </button>
                    {s.status === 'set' && (
                      <button onClick={async () => {
                        await supabase.from('environment_settings').update({ value: '""', status: 'unset' }).eq('id', s.id);
                        setEditVals(p => ({ ...p, [s.id]: '' }));
                        await load();
                      }} className="p-1.5 text-slate-300 hover:text-red-400 transition-colors" title="Clear value">
                        <Unlock size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main ConfigurationManager ────────────────────────────────────────────────
export function ConfigurationManager({ defaultTab = 'flags' }: { defaultTab?: Tab }) {
  const { flagList, loading, refresh } = useConfig();
  const [tab, setTab] = useState<Tab>(defaultTab);

  const toggleFlag = async (key: string, val: boolean) => {
    await supabase.from('feature_flags').update({ is_enabled: val }).eq('key', key);
    await refresh();
  };

  const tabs: { key: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { key: 'flags',       label: 'Feature Flags',        icon: ToggleRight, count: flagList.length },
    { key: 'modules',     label: 'Module Settings',      icon: Package },
    { key: 'system',      label: 'System Settings',      icon: Settings },
    { key: 'environment', label: 'Environment',          icon: Key },
  ];

  if (loading && flagList.length === 0) {
    return <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;
  }

  return (
    <div className="space-y-5">
      {/* Tab bar */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit flex-wrap">
        {tabs.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}>
              <Icon size={13} />{t.label}
              {t.count !== undefined && <span className="text-slate-400 font-normal">({t.count})</span>}
            </button>
          );
        })}
      </div>

      {tab === 'flags'       && <FlagsTab flags={flagList} onToggle={toggleFlag} />}
      {tab === 'modules'     && <ModulesTab />}
      {tab === 'system'      && <SystemTab />}
      {tab === 'environment' && <EnvironmentTab />}
    </div>
  );
}
