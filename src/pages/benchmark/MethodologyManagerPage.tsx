import { useState } from 'react';
import { Award, Plus, Edit2, CheckCircle, RefreshCw, X, ChevronDown, ChevronUp } from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, DataTable, EmptyState, StatusBadge, ConfirmModal,
} from '../../components/benchmark/BenchmarkShared';
import { useMethodology, type MethodologyVersion } from '../../hooks/useMethodology';

const BLANK: Partial<MethodologyVersion> = { is_active: false, is_published: false, category_weights: {}, indicator_weights: {}, normalization_config: {} };
const CORE_CATEGORIES = ['financial_health','operations','fleet_asset_management','safety','compliance','workforce','technology','customer_performance','growth_readiness','profitability_intelligence','leadership','business_resilience'];

interface ModalProps { initial: Partial<MethodologyVersion>; onSave: (p: Partial<MethodologyVersion>) => void; onClose: () => void; saving: boolean }

function MethodologyModal({ initial, onSave, onClose, saving }: ModalProps) {
  const [form, setForm] = useState<Partial<MethodologyVersion>>(initial);
  const set = (k: keyof MethodologyVersion, v: unknown) => setForm(p => ({ ...p, [k]: v }));
  const [weightsOpen, setWeightsOpen] = useState(false);
  const totalWeight = Object.values(form.category_weights ?? {}).reduce((s, v) => s + (v as number), 0);
  const setWeight = (cat: string, val: number) => set('category_weights', { ...(form.category_weights ?? {}), [cat]: val });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">{form.id ? 'Edit Version' : 'New Methodology Version'}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div>
            <label className="input-label">Version Code *</label>
            <input className="input-field font-mono" value={form.version_code ?? ''} onChange={e => set('version_code', e.target.value)} placeholder="v2.0" />
          </div>
          <div>
            <label className="input-label">Version Name *</label>
            <input className="input-field" value={form.version_name ?? ''} onChange={e => set('version_name', e.target.value)} placeholder="TBHI 2.0" />
          </div>
          <div className="col-span-2">
            <label className="input-label">Description</label>
            <textarea className="input-field" rows={2} value={form.description ?? ''} onChange={e => set('description', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="input-label">Scoring Formula</label>
            <textarea className="input-field font-mono text-xs" rows={2} value={form.scoring_formula ?? ''} onChange={e => set('scoring_formula', e.target.value)} placeholder="SUM(category_score * category_weight)" />
          </div>
          <div className="col-span-2">
            <label className="input-label">Changelog</label>
            <textarea className="input-field" rows={2} value={form.changelog ?? ''} onChange={e => set('changelog', e.target.value)} />
          </div>
          <div className="col-span-2">
            <button type="button" onClick={() => setWeightsOpen(o => !o)} className="flex items-center gap-2 text-sm font-medium text-navy-700 hover:text-navy-900 w-full py-2">
              {weightsOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              Category Weights
              {Math.abs(totalWeight - 1) > 0.001 && totalWeight > 0 && (
                <span className="ml-auto text-xs text-warning-600 font-normal">Total: {(totalWeight * 100).toFixed(1)}% (should equal 100%)</span>
              )}
            </button>
            {weightsOpen && (
              <div className="grid grid-cols-2 gap-3 mt-2 p-4 bg-navy-50 rounded-lg">
                {CORE_CATEGORIES.map(cat => (
                  <div key={cat}>
                    <label className="text-xs text-navy-600 capitalize">{cat.replace(/_/g, ' ')}</label>
                    <input type="number" step="0.01" min="0" max="1" className="input-field text-xs py-1.5"
                      value={(form.category_weights as Record<string, number>)?.[cat] ?? ''}
                      onChange={e => setWeight(cat, parseFloat(e.target.value) || 0)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-navy-100">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.version_code || !form.version_name} className="btn-primary text-sm py-2.5 px-5">
            {saving ? 'Saving…' : 'Save Version'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MethodologyManagerPage() {
  const { versions, active, loading, saving, create, update, activate, refresh } = useMethodology();
  const [modal, setModal]       = useState<Partial<MethodologyVersion> | null>(null);
  const [activating, setActivating] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const handleSave = async (payload: Partial<MethodologyVersion>) => {
    if (payload.id) await update(payload.id, payload);
    else await create(payload);
    setModal(null);
  };

  return (
    <PageWrapper>
      <SectionHeader
        title="Methodology Manager"
        description="Manage TBHI scoring methodology versions — category weights, formulas, and normalization configuration."
        action={
          <div className="flex gap-2">
            <button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
            <button onClick={() => setModal(BLANK)} className="btn-primary text-sm py-2 px-4 gap-2"><Plus size={14} />New Version</button>
          </div>
        }
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Versions" value={versions.length} icon={Award} />
        <StatCard title="Active Version" value={active?.version_code ?? '—'} icon={Award} iconBg="bg-success-100" iconColor="text-success-600" subtitle={active?.version_name} />
        <StatCard title="Published"      value={versions.filter(v => v.is_published).length} icon={Award} iconBg="bg-accent-100" iconColor="text-accent-600" />
        <StatCard title="Draft"          value={versions.filter(v => !v.is_published).length} icon={Award} iconBg="bg-warning-100" iconColor="text-warning-600" />
      </div>
      <DataTable headers={['Version','Name','Description','Status','Released','Actions']} loading={loading} rows={4}>
        {versions.length === 0 && !loading ? (
          <tr><td colSpan={6}><EmptyState icon={Award} title="No versions" description="Create the first methodology version." action={<button onClick={() => setModal(BLANK)} className="btn-primary text-sm">New Version</button>} /></td></tr>
        ) : versions.map(v => (
          <>
            <tr key={v.id} className="hover:bg-navy-50/50 transition-colors">
              <td className="px-6 py-3 font-mono text-xs font-bold text-primary-700">
                {v.version_code}
                {v.is_active && <span className="ml-2 text-xs bg-success-100 text-success-700 px-1.5 py-0.5 rounded-full font-medium">ACTIVE</span>}
              </td>
              <td className="px-6 py-3 font-medium text-navy-900 text-sm">{v.version_name}</td>
              <td className="px-6 py-3 text-xs text-navy-500 max-w-xs truncate">{v.description ?? '—'}</td>
              <td className="px-6 py-3"><StatusBadge status={v.is_active ? 'active' : v.is_published ? 'active' : 'draft'} /></td>
              <td className="px-6 py-3 text-xs text-navy-500">{v.released_at ?? '—'}</td>
              <td className="px-6 py-3">
                <div className="flex gap-1">
                  <button onClick={() => setExpanded(expanded === v.id ? null : v.id)} className="p-1.5 hover:bg-accent-50 rounded text-navy-400 hover:text-accent-600">
                    {expanded === v.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                  <button onClick={() => setModal(v)} className="p-1.5 hover:bg-primary-50 rounded text-navy-400 hover:text-primary-600"><Edit2 size={13} /></button>
                  {!v.is_active && (
                    <button onClick={() => setActivating(v.id)} className="p-1.5 hover:bg-success-50 rounded text-navy-400 hover:text-success-600" title="Activate"><CheckCircle size={13} /></button>
                  )}
                </div>
              </td>
            </tr>
            {expanded === v.id && (
              <tr key={`${v.id}-exp`} className="bg-navy-50/50">
                <td colSpan={6} className="px-6 py-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.entries(v.category_weights ?? {}).length === 0 ? (
                      <p className="col-span-4 text-xs text-navy-400 italic">No category weights defined</p>
                    ) : Object.entries(v.category_weights ?? {}).map(([cat, w]) => (
                      <div key={cat} className="bg-white rounded-lg p-3 border border-navy-100">
                        <p className="text-xs text-navy-500 capitalize">{cat.replace(/_/g, ' ')}</p>
                        <p className="text-sm font-bold text-navy-900 mt-1">{((w as number) * 100).toFixed(1)}%</p>
                      </div>
                    ))}
                  </div>
                </td>
              </tr>
            )}
          </>
        ))}
      </DataTable>
      {modal && <MethodologyModal initial={modal} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />}
      <ConfirmModal
        open={!!activating} title="Activate Methodology Version"
        message="This version will become the active TBHI scoring methodology. All future scoring runs will use this version."
        confirmLabel="Activate" confirmClass="btn-primary bg-success-600 hover:bg-success-700"
        loading={saving}
        onConfirm={async () => { if (activating) { await activate(activating); setActivating(null); } }}
        onCancel={() => setActivating(null)}
      />
    </PageWrapper>
  );
}
