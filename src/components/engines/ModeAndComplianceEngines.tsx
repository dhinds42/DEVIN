import { useState } from 'react';
import { Truck, CheckCircle2, Circle, AlertCircle, Database, ChevronDown, ChevronUp, Shield, FileText } from 'lucide-react';
import { useTransportationModes, useModeRequirements, useComplianceChecklists, type TransportationMode, type ModeRequirement, type ComplianceChecklist } from '../../hooks/useEngineData';

// ─── Transportation Mode Renderer ─────────────────────────────────────────────

const REQ_TYPE_COLORS: Record<string, string> = {
  regulatory: 'bg-error-50 text-error-700', insurance: 'bg-warning-50 text-warning-700',
  certification: 'bg-primary-50 text-primary-700', equipment: 'bg-accent-50 text-accent-700',
  operational: 'bg-slate-100 text-slate-600', licensing: 'bg-success-50 text-success-700',
  reporting: 'bg-orange-50 text-orange-700',
};

function RequirementItem({ req }: { req: ModeRequirement }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
      {req.is_mandatory
        ? <AlertCircle size={14} className="text-warning-500 shrink-0 mt-0.5" />
        : <Circle size={14} className="text-slate-300 shrink-0 mt-0.5" />}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-slate-800">{req.name}</p>
          <span className={`text-xs font-medium px-1.5 py-0.5 rounded capitalize ${REQ_TYPE_COLORS[req.requirement_type] ?? 'bg-slate-100 text-slate-600'}`}>
            {req.requirement_type}
          </span>
          {!req.is_mandatory && <span className="text-xs text-slate-400">Optional</span>}
        </div>
        {req.description && <p className="text-xs text-slate-500 mt-0.5">{req.description}</p>}
        {req.regulatory_body && <p className="text-xs text-slate-400 mt-0.5">Authority: {req.regulatory_body}</p>}
        {req.regulation_reference && <p className="text-xs text-slate-400">Ref: {req.regulation_reference}</p>}
        {req.renewal_period_days != null && (
          <p className="text-xs text-warning-600 mt-0.5">Renews every {req.renewal_period_days} days</p>
        )}
      </div>
    </div>
  );
}

export function TransportationModeRenderer({ selectedModeId, onSelectMode, showRequirements = true }: {
  selectedModeId?: string; onSelectMode?: (id: string) => void; showRequirements?: boolean;
}) {
  const { data: modes, loading: modesLoading } = useTransportationModes();
  const { requirements, loading: reqLoading } = useModeRequirements(selectedModeId);
  const [reqFilter, setReqFilter] = useState('all');

  const selectedMode = modes.find(m => m.id === selectedModeId);
  const reqTypes = ['all', ...Array.from(new Set(requirements.map(r => r.requirement_type)))];
  const filteredReqs = reqFilter === 'all' ? requirements : requirements.filter(r => r.requirement_type === reqFilter);

  if (modesLoading) {
    return <div className="grid grid-cols-2 gap-2">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />)}</div>;
  }

  if (modes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No transportation modes configured</p>
        <p className="text-xs text-slate-400 mt-1">Add modes to the <code className="bg-slate-100 px-1 rounded">transportation_modes</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {modes.map(m => (
          <button key={m.id} onClick={() => onSelectMode?.(m.id)}
            className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all text-sm font-semibold ${
              m.id === selectedModeId
                ? 'bg-primary-600 border-primary-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:border-primary-300 hover:text-primary-700'
            }`}>
            <Truck size={13} className="shrink-0" />
            <span className="truncate">{m.name}</span>
          </button>
        ))}
      </div>

      {selectedMode && showRequirements && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-primary-500" />
            <p className="text-sm font-bold text-slate-800">Requirements for {selectedMode.name}</p>
            <span className="text-xs text-slate-400">({requirements.length} total)</span>
          </div>

          {reqLoading ? (
            <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>
          ) : requirements.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8 bg-slate-50 rounded-xl">
              No requirements configured for this mode. Add to <code className="bg-slate-100 px-1 rounded">mode_requirements</code>.
            </p>
          ) : (
            <>
              <div className="flex gap-1.5 flex-wrap">
                {reqTypes.map(t => (
                  <button key={t} onClick={() => setReqFilter(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${reqFilter === t ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                    {t}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {filteredReqs.map(r => <RequirementItem key={r.id} req={r} />)}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Compliance Checklist Renderer ─────────────────────────────────────────────
interface ChecklistItem { id: string; text: string; required: boolean; category?: string; }

function ChecklistBlock({ checklist, completedIds, onToggle }: {
  checklist: ComplianceChecklist;
  completedIds: Set<string>;
  onToggle?: (id: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const items = (checklist.items as ChecklistItem[]) ?? [];
  const completed = items.filter(item => completedIds.has(item.id)).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <FileText size={14} className="text-primary-500" />
            <p className="text-sm font-bold text-slate-800">{checklist.name}</p>
          </div>
          <span className={`text-xs font-medium px-2 py-0.5 rounded capitalize ${
            checklist.checklist_type === 'regulatory' ? 'bg-error-50 text-error-700' :
            checklist.checklist_type === 'safety' ? 'bg-warning-50 text-warning-700' :
            'bg-slate-100 text-slate-600'
          }`}>{checklist.checklist_type}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs font-bold ${completed === items.length && items.length > 0 ? 'text-success-600' : 'text-slate-400'}`}>
            {completed}/{items.length}
          </span>
          {open ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
        </div>
      </button>

      {open && items.length > 0 && (
        <div className="px-5 pb-4 border-t border-slate-100 space-y-2 mt-3">
          {items.map(item => {
            const done = completedIds.has(item.id);
            return (
              <button key={item.id} onClick={() => onToggle?.(item.id)}
                className="w-full flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors text-left">
                <div className={`mt-0.5 shrink-0 ${done ? 'text-success-500' : 'text-slate-300'}`}>
                  {done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                </div>
                <span className={`text-sm ${done ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{item.text}</span>
                {item.required && !done && <span className="ml-auto text-xs text-error-500 shrink-0">Required</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ComplianceChecklistRenderer({ modeId }: { modeId?: string }) {
  const { checklists, loading } = useComplianceChecklists(modeId);
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const toggle = (itemId: string) => setCompleted(prev => {
    const next = new Set(prev);
    next.has(itemId) ? next.delete(itemId) : next.add(itemId);
    return next;
  });

  if (loading) return <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-24 bg-slate-100 rounded-2xl animate-pulse" />)}</div>;

  if (checklists.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No checklists configured</p>
        <p className="text-xs text-slate-400 mt-1">Add checklists to the <code className="bg-slate-100 px-1 rounded">compliance_checklists</code> table.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {checklists.map(cl => <ChecklistBlock key={cl.id} checklist={cl} completedIds={completed} onToggle={toggle} />)}
    </div>
  );
}
