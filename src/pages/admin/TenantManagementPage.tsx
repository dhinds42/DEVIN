import { useState } from 'react';
import {
  Building2, Users, Plus, Edit2, ChevronDown, ChevronRight,
  CheckCircle2, XCircle, AlertTriangle, Database, GitBranch,
  RefreshCw, Shield,
} from 'lucide-react';
import {
  useTenants, useEntities,
  useTaxonomyVersions, useResamplingPolicies,
  useDenominatorChecks, useRLSValidationRules,
  type TBHITenant,
} from '../../hooks/useTenantManagement';

const ENTITY_TYPE_COLOR: Record<string, string> = {
  carrier: 'bg-blue-100 text-blue-700',
  broker: 'bg-purple-100 text-purple-700',
  shipper: 'bg-green-100 text-green-700',
  fleet: 'bg-orange-100 text-orange-700',
  association: 'bg-slate-100 text-slate-700',
};

const SEVERITY_COLOR: Record<string, string> = {
  critical: 'text-red-600 bg-red-50 border-red-200',
  warning: 'text-amber-600 bg-amber-50 border-amber-200',
  info: 'text-blue-600 bg-blue-50 border-blue-200',
};

const EMPTY_TENANT: Partial<TBHITenant> = {
  tenant_name: '', tenant_slug: '', plan_tier: 'standard', active_status: true,
};

export default function TenantManagementPage() {
  const { tenants, loading: tLoading, saving, stats, create, update } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const { entities, loading: eLoading } = useEntities(selectedTenantId ?? undefined);
  const { versions, current: currentVersion } = useTaxonomyVersions();
  const { policies } = useResamplingPolicies();
  const { checks, bySeverity } = useDenominatorChecks();
  const { rules, byTable } = useRLSValidationRules();

  const [tab, setTab] = useState<'tenants' | 'taxonomy' | 'resampling' | 'denominator' | 'rls'>('tenants');
  const [expandedTable, setExpandedTable] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: Partial<TBHITenant> }>({ open: false, mode: 'add', data: EMPTY_TENANT });
  const [error, setError] = useState('');

  const toggleTable = (t: string) =>
    setExpandedTable(prev => { const s = new Set(prev); s.has(t) ? s.delete(t) : s.add(t); return s; });

  const openAdd = () => setModal({ open: true, mode: 'add', data: { ...EMPTY_TENANT } });
  const openEdit = (t: TBHITenant) => setModal({ open: true, mode: 'edit', data: { ...t } });
  const closeModal = () => { setModal(m => ({ ...m, open: false })); setError(''); };

  const handleSave = async () => {
    if (!modal.data.tenant_name?.trim()) { setError('Tenant name is required.'); return; }
    if (!modal.data.tenant_slug?.trim()) { setError('Slug is required.'); return; }
    const result = modal.mode === 'add'
      ? await create(modal.data)
      : await update(modal.data.tenant_id!, modal.data);
    if (result.error) { setError(result.error.message); return; }
    closeModal();
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Tenant Management</h1>
          </div>
          <p className="text-slate-500 text-sm">Multi-tenant architecture, taxonomy versions, resampling policies, and RLS rules — Phase 28</p>
        </div>
        {tab === 'tenants' && (
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> New Tenant
          </button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Tenants</p>
          <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Active</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.active}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Current Taxonomy</p>
          <p className="text-sm font-bold text-blue-600 truncate">{currentVersion?.version_label ?? 'None'}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">RLS Rules</p>
          <p className="text-2xl font-bold text-slate-800">{rules.length}</p>
        </div>
      </div>

      {/* Tab nav */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-1 -mb-px overflow-x-auto">
          {([
            { key: 'tenants', label: 'Tenants', count: tenants.length },
            { key: 'taxonomy', label: 'Taxonomy Versions', count: versions.length },
            { key: 'resampling', label: 'Resampling Policies', count: policies.length },
            { key: 'denominator', label: 'Denominator Checks', count: checks.length },
            { key: 'rls', label: 'RLS Validation', count: rules.length },
          ] as const).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                tab === t.key ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}>
              {t.label}
              <span className="ml-1.5 text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{t.count}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tenants tab */}
      {tab === 'tenants' && (
        <div className="space-y-3">
          {tLoading ? (
            <div className="flex justify-center py-10"><div className="w-7 h-7 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
          ) : tenants.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Building2 size={40} className="mx-auto mb-3 opacity-40" />
              <p>No tenants yet</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Tenant</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Slug</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Plan</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Entities</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenants.map(t => {
                    const isSelected = selectedTenantId === t.tenant_id;
                    const tenantEntities = isSelected ? entities : [];
                    return (
                      <>
                        <tr key={t.tenant_id}
                          className={`hover:bg-slate-50 transition-colors cursor-pointer ${isSelected ? 'bg-blue-50' : ''}`}
                          onClick={() => setSelectedTenantId(isSelected ? null : t.tenant_id)}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {isSelected ? <ChevronDown size={14} className="text-blue-500" /> : <ChevronRight size={14} className="text-slate-400" />}
                              <span className="font-semibold text-slate-800">{t.tenant_name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-500">{t.tenant_slug}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full capitalize">{t.plan_tier ?? '—'}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.active_status ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {t.active_status ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs">
                            {isSelected ? (eLoading ? '…' : `${tenantEntities.length} entities`) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={e => { e.stopPropagation(); openEdit(t); }}
                              className="p-1.5 hover:bg-blue-50 rounded text-slate-400 hover:text-blue-600 transition-colors">
                              <Edit2 size={14} />
                            </button>
                          </td>
                        </tr>
                        {isSelected && !eLoading && tenantEntities.length > 0 && (
                          <tr key={`${t.tenant_id}-entities`}>
                            <td colSpan={6} className="px-6 pb-3 bg-blue-50">
                              <div className="flex flex-wrap gap-2 pt-1">
                                {tenantEntities.map(e => (
                                  <span key={e.entity_id}
                                    className={`text-xs px-2.5 py-1 rounded-full border font-medium ${ENTITY_TYPE_COLOR[e.entity_type] ?? 'bg-slate-100 text-slate-700'}`}>
                                    {e.entity_name}
                                    <span className="opacity-60 ml-1">({e.entity_type})</span>
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Taxonomy Versions tab */}
      {tab === 'taxonomy' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Version</th>
                <th className="px-4 py-2.5 text-left font-semibold">Mode</th>
                <th className="px-4 py-2.5 text-left font-semibold">Effective Date</th>
                <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                <th className="px-4 py-2.5 text-left font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {versions.map(v => (
                <tr key={v.version_id} className={`hover:bg-slate-50 ${v.is_current ? 'bg-emerald-50' : ''}`}>
                  <td className="px-4 py-3 font-semibold text-slate-800">{v.version_label}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{v.taxonomy_mode}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs">{v.effective_date}</td>
                  <td className="px-4 py-3">
                    {v.is_current
                      ? <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">Current</span>
                      : v.deprecated_date
                        ? <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Deprecated</span>
                        : <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">Historical</span>
                    }
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{v.notes ?? '—'}</td>
                </tr>
              ))}
              {versions.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No taxonomy versions</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Resampling Policies tab */}
      {tab === 'resampling' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Metric Slug</th>
                <th className="px-4 py-2.5 text-left font-semibold">Method</th>
                <th className="px-4 py-2.5 text-left font-semibold">Min Coverage</th>
                <th className="px-4 py-2.5 text-left font-semibold">Max Gap (days)</th>
                <th className="px-4 py-2.5 text-left font-semibold">Fallback</th>
                <th className="px-4 py-2.5 text-left font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {policies.map(p => (
                <tr key={p.policy_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-blue-700">{p.metric_slug ?? '*'}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">{p.resampling_method}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.min_coverage_pct != null ? `${p.min_coverage_pct}%` : '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{p.max_gap_days ?? '—'}</td>
                  <td className="px-4 py-3 text-xs font-mono text-slate-500">{p.fallback_method ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{p.notes ?? '—'}</td>
                </tr>
              ))}
              {policies.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No resampling policies</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Denominator Checks tab */}
      {tab === 'denominator' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {(['critical', 'warning', 'info'] as const).map(sev => (
              <div key={sev} className={`border rounded-xl p-4 ${SEVERITY_COLOR[sev]}`}>
                <p className="text-2xl font-bold">{bySeverity[sev]}</p>
                <p className="text-xs mt-0.5 capitalize">{sev} checks</p>
              </div>
            ))}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Check</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Type</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Metric</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Severity</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {checks.map(c => (
                  <tr key={c.check_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{c.check_name}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">{c.check_type}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-blue-600">{c.metric_slug ?? '*'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium ${SEVERITY_COLOR[c.severity] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {c.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{c.description ?? '—'}</td>
                  </tr>
                ))}
                {checks.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No denominator checks</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RLS Validation tab */}
      {tab === 'rls' && (
        <div className="space-y-3">
          {Object.entries(byTable).map(([tableName, tableRules]) => {
            const isOpen = expandedTable.has(tableName);
            return (
              <div key={tableName} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => toggleTable(tableName)}
                  className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                  <Shield size={14} className="text-blue-500" />
                  <span className="font-mono font-semibold text-slate-800 flex-1 text-left">{tableName}</span>
                  <span className="text-xs text-slate-400">{tableRules.length} rules</span>
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2 text-left font-semibold">Rule</th>
                          <th className="px-4 py-2 text-left font-semibold">Policy Type</th>
                          <th className="px-4 py-2 text-left font-semibold">Expected Predicate</th>
                          <th className="px-4 py-2 text-left font-semibold">Last Validated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tableRules.map(r => (
                          <tr key={r.rule_id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-medium text-slate-700">{r.rule_name}</td>
                            <td className="px-4 py-2.5">
                              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium">{r.policy_type}</span>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-500 max-w-xs truncate">
                              {r.expected_predicate ?? '—'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-400 text-xs">
                              {r.last_validated_at ? new Date(r.last_validated_at).toLocaleDateString() : 'Never'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          {rules.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Shield size={40} className="mx-auto mb-3 opacity-40" />
              <p>No RLS validation rules</p>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">
              {modal.mode === 'add' ? 'New Tenant' : 'Edit Tenant'}
            </h2>
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="input-label">Tenant Name *</label>
                <input className="input-field" value={modal.data.tenant_name ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, tenant_name: e.target.value } }))} />
              </div>
              <div>
                <label className="input-label">Slug *</label>
                <input className="input-field font-mono" value={modal.data.tenant_slug ?? ''} onChange={e => setModal(m => ({ ...m, data: { ...m.data, tenant_slug: e.target.value.toLowerCase().replace(/\s+/g, '-') } }))} />
              </div>
              <div>
                <label className="input-label">Plan Tier</label>
                <select className="input-field" value={modal.data.plan_tier ?? 'standard'} onChange={e => setModal(m => ({ ...m, data: { ...m.data, plan_tier: e.target.value } }))}>
                  {['starter', 'standard', 'professional', 'enterprise'].map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={modal.data.active_status ?? true} onChange={e => setModal(m => ({ ...m, data: { ...m.data, active_status: e.target.checked } }))} className="w-4 h-4 rounded" />
                <span className="text-sm text-slate-700">Active</span>
              </label>
            </div>
            <div className="mt-6 flex gap-3 justify-end">
              <button onClick={closeModal} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : modal.mode === 'add' ? 'Create Tenant' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
