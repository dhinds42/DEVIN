import { useState } from 'react';
import { AlertTriangle, Shield, AlertCircle, Info, CheckCircle2, Database, ChevronDown, ChevronUp } from 'lucide-react';
import { useRiskRules, useRecommendationLibrary, type RiskRule, type RecommendationEntry } from '../../hooks/useEngineData';

// ─── Risk Evaluator ────────────────────────────────────────────────────────────

const RISK_CFG: Record<string, { icon: typeof AlertTriangle; color: string; bg: string; border: string }> = {
  critical: { icon: AlertTriangle, color: 'text-error-700',   bg: 'bg-error-50',   border: 'border-error-200' },
  high:     { icon: AlertCircle,   color: 'text-error-600',   bg: 'bg-error-50',   border: 'border-error-100' },
  medium:   { icon: AlertCircle,   color: 'text-warning-700', bg: 'bg-warning-50', border: 'border-warning-200' },
  low:      { icon: Info,          color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-100' },
};

function RuleCard({ rule, triggered = false }: { rule: RiskRule; triggered?: boolean }) {
  const [open, setOpen] = useState(false);
  const cfg = RISK_CFG[rule.risk_level] ?? RISK_CFG.medium;
  const Icon = cfg.icon;

  return (
    <div className={`rounded-xl border p-4 ${triggered ? cfg.bg + ' ' + cfg.border : 'bg-white border-slate-200'}`}>
      <button className="w-full flex items-start gap-3 text-left" onClick={() => setOpen(o => !o)}>
        <Icon size={15} className={`${cfg.color} shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-slate-800">{rule.name}</p>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${cfg.bg} ${cfg.color}`}>{rule.risk_level}</span>
            {triggered && <span className="text-xs font-semibold text-error-600 bg-error-50 px-1.5 py-0.5 rounded">Triggered</span>}
          </div>
          {rule.description && <p className="text-xs text-slate-500 mt-0.5">{rule.description}</p>}
          <div className="flex items-center gap-2 mt-1">
            {rule.category && <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded capitalize">{rule.category}</span>}
            <span className="text-xs text-slate-400 capitalize">Action: {rule.action}</span>
          </div>
        </div>
        {open ? <ChevronUp size={14} className="text-slate-400 shrink-0" /> : <ChevronDown size={14} className="text-slate-400 shrink-0" />}
      </button>
      {open && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 mb-1.5">Conditions</p>
          <pre className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 overflow-x-auto">
            {JSON.stringify(rule.conditions, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export function RiskEvaluator({ modeId, triggeredRuleIds = [] }: { modeId?: string; triggeredRuleIds?: string[] }) {
  const { rules, loading } = useRiskRules(modeId);
  const [filter, setFilter] = useState<string>('all');

  const levels = ['all', 'critical', 'high', 'medium', 'low'] as const;
  const filtered = rules.filter(r => filter === 'all' || r.risk_level === filter);
  const triggered = rules.filter(r => triggeredRuleIds.includes(r.id));

  if (loading) return <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>;

  if (rules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No risk rules configured</p>
        <p className="text-xs text-slate-400 mt-1">Add rules to the <code className="bg-slate-100 px-1 rounded">risk_rules</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {triggered.length > 0 && (
        <div className="bg-error-50 border border-error-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={14} className="text-error-600" />
            <p className="text-sm font-bold text-error-700">{triggered.length} rule{triggered.length !== 1 ? 's' : ''} triggered</p>
          </div>
          <div className="space-y-1">
            {triggered.map(r => <p key={r.id} className="text-xs text-error-600">• {r.name}</p>)}
          </div>
        </div>
      )}

      <div className="flex gap-1.5 flex-wrap">
        {levels.map(l => (
          <button key={l} onClick={() => setFilter(l)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${filter === l ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {l} {l !== 'all' && `(${rules.filter(r => r.risk_level === l).length})`}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(r => <RuleCard key={r.id} rule={r} triggered={triggeredRuleIds.includes(r.id)} />)}
      </div>
    </div>
  );
}

// ─── Recommendation Renderer ───────────────────────────────────────────────────
const SEV_CFG: Record<string, { color: string; bg: string; border: string }> = {
  critical: { color: 'text-error-700',   bg: 'bg-error-50',   border: 'border-l-error-500' },
  high:     { color: 'text-error-600',   bg: 'bg-error-50',   border: 'border-l-error-400' },
  medium:   { color: 'text-warning-700', bg: 'bg-warning-50', border: 'border-l-warning-400' },
  low:      { color: 'text-success-700', bg: 'bg-success-50', border: 'border-l-success-400' },
};

function RecCard({ rec }: { rec: RecommendationEntry }) {
  const [open, setOpen] = useState(false);
  const cfg = SEV_CFG[rec.severity] ?? SEV_CFG.medium;

  return (
    <div className={`rounded-xl border-l-4 p-4 ${cfg.bg} ${cfg.border}`}>
      <button className="w-full flex items-start justify-between text-left gap-2" onClick={() => setOpen(o => !o)}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-slate-800">{rec.title}</p>
            <span className={`text-xs font-semibold capitalize ${cfg.color}`}>{rec.severity}</span>
          </div>
          <p className="text-xs text-slate-600 mt-1 line-clamp-2">{rec.body}</p>
        </div>
        {open ? <ChevronUp size={14} className="text-slate-400 shrink-0" /> : <ChevronDown size={14} className="text-slate-400 shrink-0" />}
      </button>
      {open && (
        <div className="mt-3 space-y-3 border-t border-white/50 pt-3">
          {rec.action_items && rec.action_items.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-1.5">Action Items</p>
              <ul className="space-y-1">
                {rec.action_items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 size={11} className="text-success-500 shrink-0 mt-0.5" />{item}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rec.regulatory_references && rec.regulatory_references.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-1">References</p>
              <div className="flex flex-wrap gap-1">
                {rec.regulatory_references.map((ref, i) => (
                  <span key={i} className="text-xs bg-white/70 text-slate-600 px-2 py-0.5 rounded border border-white">{ref}</span>
                ))}
              </div>
            </div>
          )}
          {rec.estimated_impact && (
            <p className="text-xs text-slate-500"><span className="font-semibold">Estimated impact:</span> {rec.estimated_impact}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function RecommendationRenderer({ modeId, maxItems }: { modeId?: string; maxItems?: number }) {
  const { data: recs, loading } = useRecommendationLibrary(modeId);
  const [filter, setFilter] = useState('all');

  const byMode = modeId ? recs.filter(r => r.applies_to_all_modes || r.transportation_mode_id === modeId) : recs;
  const filtered = filter === 'all' ? byMode : byMode.filter(r => r.severity === filter);
  const shown = maxItems ? filtered.slice(0, maxItems) : filtered;

  if (loading) return <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>;

  if (recs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No recommendations configured</p>
        <p className="text-xs text-slate-400 mt-1">Add entries to <code className="bg-slate-100 px-1 rounded">recommendation_library</code>.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 flex-wrap">
        {['all','critical','high','medium','low'].map(l => (
          <button key={l} onClick={() => setFilter(l)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${filter === l ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {shown.map(r => <RecCard key={r.id} rec={r} />)}
        {filtered.length > shown.length && (
          <p className="text-xs text-slate-400 text-center py-2">+{filtered.length - shown.length} more recommendations</p>
        )}
      </div>
    </div>
  );
}
