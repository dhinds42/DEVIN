import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, Plus, Edit2, PowerOff, RefreshCw, X, ExternalLink, Key, Activity, ArrowRight } from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, DataTable, EmptyState,
  StatusBadge, SourceTypeBadge, SearchInput, ConfirmModal,
} from '../../components/benchmark/BenchmarkShared';
import { useDataSourceCatalog, type DataSourceEntry } from '../../hooks/useDataSourceCatalog';

const SOURCE_TYPES = ['api','research_report','manual_entry','client_data','survey','government_database','market_data','calculated'];
const ACCESS_TYPES = ['free','subscription','api_key','licensed','restricted'];
const FREQUENCIES   = ['realtime','daily','weekly','monthly','quarterly','annual','on_demand'];
const BLANK: Partial<DataSourceEntry> = { status: 'active', access_type: 'free', source_type: 'api', api_key_required: false, subscription_required: false };

interface ModalProps { initial: Partial<DataSourceEntry>; onSave: (p: Partial<DataSourceEntry>) => void; onClose: () => void; saving: boolean }

function SourceModal({ initial, onSave, onClose, saving }: ModalProps) {
  const [form, setForm] = useState<Partial<DataSourceEntry>>(initial);
  const set = (k: keyof DataSourceEntry, v: unknown) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">{form.id ? 'Edit Data Source' : 'Add Data Source'}</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label className="input-label">Source Name *</label>
            <input className="input-field" value={form.source_name ?? ''} onChange={e => set('source_name', e.target.value)} />
          </div>
          <div>
            <label className="input-label">Publisher</label>
            <input className="input-field" value={form.publisher ?? ''} onChange={e => set('publisher', e.target.value)} />
          </div>
          <div>
            <label className="input-label">Source Type</label>
            <select className="input-field" value={form.source_type ?? 'api'} onChange={e => set('source_type', e.target.value)}>
              {SOURCE_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Access Type</label>
            <select className="input-field" value={form.access_type ?? 'free'} onChange={e => set('access_type', e.target.value)}>
              {ACCESS_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Update Frequency</label>
            <select className="input-field" value={form.update_frequency ?? ''} onChange={e => set('update_frequency', e.target.value)}>
              <option value="">— select —</option>
              {FREQUENCIES.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Geographic Scope</label>
            <input className="input-field" value={form.geographic_scope ?? ''} onChange={e => set('geographic_scope', e.target.value)} placeholder="e.g. USA, Global" />
          </div>
          <div className="col-span-2">
            <label className="input-label">Website URL</label>
            <input className="input-field" type="url" value={form.website_url ?? ''} onChange={e => set('website_url', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="input-label">API URL</label>
            <input className="input-field font-mono text-xs" type="url" value={form.api_url ?? ''} onChange={e => set('api_url', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="input-label">Notes</label>
            <textarea className="input-field" rows={2} value={form.notes ?? ''} onChange={e => set('notes', e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="api_key_req" className="rounded" checked={form.api_key_required ?? false} onChange={e => set('api_key_required', e.target.checked)} />
            <label htmlFor="api_key_req" className="text-sm text-navy-700">API Key Required</label>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="sub_req" className="rounded" checked={form.subscription_required ?? false} onChange={e => set('subscription_required', e.target.checked)} />
            <label htmlFor="sub_req" className="text-sm text-navy-700">Subscription Required</label>
          </div>
          <div>
            <label className="input-label">Status</label>
            <select className="input-field" value={form.status ?? 'active'} onChange={e => set('status', e.target.value)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="deprecated">Deprecated</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-navy-100">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.source_name} className="btn-primary text-sm py-2.5 px-5">
            {saving ? 'Saving…' : 'Save Source'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DataSourceCatalogPage() {
  const navigate = useNavigate();
  const { sources, loading, saving, create, update, deactivate, refresh } = useDataSourceCatalog();
  const [search, setSearch]       = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modal, setModal]         = useState<Partial<DataSourceEntry> | null>(null);
  const [deactivating, setDeactivating] = useState<string | null>(null);

  const filtered = sources.filter(s =>
    (!search || s.source_name.toLowerCase().includes(search.toLowerCase()) || s.publisher?.toLowerCase().includes(search.toLowerCase())) &&
    (!typeFilter || s.source_type === typeFilter)
  );

  const handleSave = async (payload: Partial<DataSourceEntry>) => {
    if (payload.id) await update(payload.id, payload);
    else await create(payload);
    setModal(null);
  };

  return (
    <PageWrapper>
      <SectionHeader
        title="Data Source Catalog"
        description="Manage all external data sources feeding the TBHI benchmark intelligence engine."
        action={
          <div className="flex gap-2">
            <button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
            <button onClick={() => setModal(BLANK)} className="btn-primary text-sm py-2 px-4 gap-2"><Plus size={14} />Add Source</button>
          </div>
        }
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Sources"    value={sources.length}                                        icon={Database} />
        <StatCard title="Active"           value={sources.filter(s => s.status === 'active').length}     icon={Database} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="API Sources"      value={sources.filter(s => s.source_type === 'api').length}   icon={Database} iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="API Key Required" value={sources.filter(s => s.api_key_required).length}        icon={Key}      iconBg="bg-warning-100" iconColor="text-warning-600" />
      </div>
      <div className="flex flex-wrap gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or publisher…" />
        <select className="input-field max-w-xs py-2 text-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All source types</option>
          {SOURCE_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      <DataTable headers={['Source','Publisher','Type','Access','Frequency','Status','Links','Actions']} loading={loading} rows={6}>
        {filtered.length === 0 && !loading ? (
          <tr><td colSpan={8}><EmptyState icon={Database} title="No sources" description="Add data sources to populate the benchmark catalog." action={<button onClick={() => setModal(BLANK)} className="btn-primary text-sm">Add Source</button>} /></td></tr>
        ) : filtered.map(s => (
          <tr key={s.id} className="hover:bg-navy-50/50 transition-colors">
            <td className="px-6 py-3">
              <p className="font-medium text-navy-900 text-sm">{s.source_name}</p>
              {s.notes && <p className="text-xs text-navy-400 truncate max-w-xs">{s.notes}</p>}
            </td>
            <td className="px-6 py-3 text-xs text-navy-600">{s.publisher ?? '—'}</td>
            <td className="px-6 py-3"><SourceTypeBadge type={s.source_type} /></td>
            <td className="px-6 py-3 text-xs text-navy-500 capitalize">{s.access_type.replace(/_/g, ' ')}</td>
            <td className="px-6 py-3 text-xs text-navy-500">{s.update_frequency ?? '—'}</td>
            <td className="px-6 py-3"><StatusBadge status={s.status} /></td>
            <td className="px-6 py-3">
              {s.website_url && <a href={s.website_url} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-navy-100 rounded text-navy-400 hover:text-navy-700 inline-flex"><ExternalLink size={12} /></a>}
            </td>
            <td className="px-6 py-3">
              <div className="flex gap-1">
                <button onClick={() => setModal(s)} className="p-1.5 hover:bg-primary-50 rounded text-navy-400 hover:text-primary-600"><Edit2 size={13} /></button>
                {s.status === 'active' && <button onClick={() => setDeactivating(s.id)} className="p-1.5 hover:bg-error-50 rounded text-navy-400 hover:text-error-600"><PowerOff size={13} /></button>}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>
      {modal && <SourceModal initial={modal} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />}
      <ConfirmModal
        open={!!deactivating} title="Deactivate Data Source"
        message="This source will be marked inactive and excluded from future data collection runs."
        confirmLabel="Deactivate" confirmClass="btn-primary bg-error-600 hover:bg-error-700"
        loading={saving}
        onConfirm={async () => { if (deactivating) { await deactivate(deactivating); setDeactivating(null); } }}
        onCancel={() => setDeactivating(null)}
      />
      {/* Feed Health Monitor link */}
      <button
        onClick={() => navigate('/benchmarks/feed-health')}
        className="w-full flex items-center gap-3 p-4 bg-sky-50 border border-sky-200 rounded-xl hover:bg-sky-100 transition-colors text-left group"
      >
        <div className="w-9 h-9 bg-sky-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Activity size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-sky-800">Feed Health Monitor</p>
          <p className="text-xs text-sky-600">Real-time and batch feed status, stale source detection, failed sync alerts, and high-priority issue tracking.</p>
        </div>
        <ArrowRight size={16} className="text-sky-600 group-hover:translate-x-1 transition-transform" />
      </button>
    </PageWrapper>
  );
}
