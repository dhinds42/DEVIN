import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Edit2, Power, Globe, ExternalLink,
  RefreshCw, Cpu, FileText, UserCheck, Database, BookOpen, ArrowRight,
} from 'lucide-react';
import { useBenchmarkSources, type BenchmarkSourceInsert } from '../../hooks/useBenchmarkSources';
import {
  StatCard, StatusBadge, SourceTypeBadge, EmptyState,
  SectionHeader, PageWrapper, ConfirmModal, DataTable, SearchInput,
} from '../../components/benchmark/BenchmarkShared';
import PermissionGate from '../../components/auth/PermissionGate';

const SOURCE_TYPES = [
  { value: 'api', label: 'API', icon: Cpu },
  { value: 'research_report', label: 'Research Report', icon: FileText },
  { value: 'manual_entry', label: 'Manual Entry', icon: UserCheck },
  { value: 'client_data', label: 'Client Data', icon: Database },
];

const REFRESH_FREQUENCIES = ['realtime', 'daily', 'weekly', 'monthly', 'quarterly', 'annual', 'on_demand'];

interface FormState {
  name: string;
  code: string;
  description: string;
  source_type: string;
  api_base_url: string;
  api_key_env: string;
  refresh_frequency: string;
  status: string;
}

const DEFAULT_FORM: FormState = {
  name: '', code: '', description: '', source_type: 'api',
  api_base_url: '', api_key_env: '', refresh_frequency: 'monthly', status: 'active',
};

export default function BenchmarkSourcesPage() {
  const navigate = useNavigate();
  const { sources, loading, createSource, updateSource, deactivateSource } = useBenchmarkSources();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filtered = sources.filter(s => {
    const matchSearch = search === '' ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const openCreate = () => {
    setEditId(null);
    setForm(DEFAULT_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (id: string) => {
    const src = sources.find(s => s.id === id);
    if (!src) return;
    setEditId(id);
    setForm({
      name: src.name,
      code: src.code,
      description: src.description ?? '',
      source_type: (src as { source_type?: string }).source_type ?? 'api',
      api_base_url: src.api_base_url ?? '',
      api_key_env: src.api_key_env ?? '',
      refresh_frequency: src.refresh_frequency,
      status: src.status,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      setError('Name and Code are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: BenchmarkSourceInsert = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description || undefined,
        api_base_url: form.api_base_url || undefined,
        api_key_env: form.api_key_env || undefined,
        refresh_frequency: form.refresh_frequency,
        status: form.status,
      };
      if (editId) {
        await updateSource(editId, payload);
      } else {
        await createSource(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save source.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setDeactivating(true);
    try {
      await deactivateSource(confirmDeactivate);
    } finally {
      setDeactivating(false);
      setConfirmDeactivate(null);
    }
  };

  const activeSources = sources.filter(s => s.status === 'active').length;
  const inactiveSources = sources.filter(s => s.status === 'inactive').length;
  const errorSources = sources.filter(s => s.status === 'error').length;

  return (
    <PageWrapper>
      <SectionHeader
        title="Benchmark Sources"
        description="Manage data providers that supply benchmark intelligence."
        action={
          <PermissionGate permission="benchmark:create">
            <button onClick={openCreate} className="btn-primary gap-2">
              <Plus size={18} />
              Add Source
            </button>
          </PermissionGate>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Sources" value={sources.length} icon={Globe} iconBg="bg-primary-100" iconColor="text-primary-600" accent />
        <StatCard title="Active" value={activeSources} icon={RefreshCw} iconBg="bg-success-100" iconColor="text-success-600" />
        <StatCard title="Inactive" value={inactiveSources} icon={Power} iconBg="bg-navy-100" iconColor="text-navy-500" />
        <StatCard title="Error State" value={errorSources} icon={Globe} iconBg="bg-error-100" iconColor="text-error-600" />
      </div>

      {/* Source Audit Framework link */}
      <button
        onClick={() => navigate('/benchmarks/source-audit')}
        className="w-full flex items-center gap-3 p-4 bg-teal-50 border border-teal-200 rounded-xl hover:bg-teal-100 transition-colors text-left group"
      >
        <div className="w-9 h-9 bg-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <BookOpen size={16} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-teal-800">TBHI Source Audit Framework</p>
          <p className="text-xs text-teal-600">Review API availability, reliability scores, refresh schedules, and TBHI priority rankings for all data sources.</p>
        </div>
        <ArrowRight size={16} className="text-teal-600 group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Filters */}
      <div className="card p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search sources…" />
        <div className="flex gap-2">
          {['all', 'active', 'inactive', 'error', 'deprecated'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterStatus === st
                  ? 'bg-primary-600 text-white'
                  : 'bg-navy-100 text-navy-600 hover:bg-navy-200'
              }`}
            >
              {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <DataTable
        headers={['Source', 'Code', 'Type', 'Refresh', 'Last Synced', 'Status', 'Actions']}
        loading={loading}
        rows={5}
      >
        {filtered.length === 0 && !loading ? (
          <tr>
            <td colSpan={7}>
              <EmptyState
                icon={Globe}
                title="No sources found"
                description="Add your first benchmark data source to start importing industry data."
                action={
                  <PermissionGate permission="benchmark:create">
                    <button onClick={openCreate} className="btn-primary">Add Source</button>
                  </PermissionGate>
                }
              />
            </td>
          </tr>
        ) : (
          filtered.map(source => (
            <tr key={source.id} className="hover:bg-navy-50/50 transition-colors">
              <td className="px-6 py-4">
                <div>
                  <p className="font-medium text-navy-900">{source.name}</p>
                  {source.description && (
                    <p className="text-xs text-navy-400 mt-0.5 max-w-xs truncate">{source.description}</p>
                  )}
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="font-mono text-xs font-semibold bg-navy-100 text-navy-700 px-2 py-1 rounded">
                  {source.code}
                </span>
              </td>
              <td className="px-6 py-4">
                <SourceTypeBadge type={(source as { source_type?: string }).source_type ?? 'api'} />
              </td>
              <td className="px-6 py-4 text-navy-600 text-xs capitalize">
                {source.refresh_frequency}
              </td>
              <td className="px-6 py-4 text-navy-500 text-xs">
                {source.last_synced_at
                  ? new Date(source.last_synced_at).toLocaleDateString()
                  : <span className="text-navy-300">Never</span>}
              </td>
              <td className="px-6 py-4">
                <StatusBadge status={source.status} />
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <PermissionGate permission="benchmark:update">
                    <button
                      onClick={() => openEdit(source.id)}
                      className="p-1.5 text-navy-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit2 size={15} />
                    </button>
                  </PermissionGate>
                  {source.api_base_url && (
                    <a
                      href={source.api_base_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 text-navy-400 hover:text-navy-600 hover:bg-navy-50 rounded-lg transition-colors"
                      title="Visit API"
                    >
                      <ExternalLink size={15} />
                    </a>
                  )}
                  {source.status === 'active' && (
                    <PermissionGate permission="benchmark:delete">
                      <button
                        onClick={() => setConfirmDeactivate(source.id)}
                        className="p-1.5 text-navy-400 hover:text-warning-600 hover:bg-warning-50 rounded-lg transition-colors"
                        title="Deactivate"
                      >
                        <Power size={15} />
                      </button>
                    </PermissionGate>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </DataTable>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="p-6 border-b border-navy-100">
              <h2 className="text-lg font-semibold text-navy-900">
                {editId ? 'Edit Source' : 'Add Benchmark Source'}
              </h2>
              <p className="text-sm text-navy-500 mt-1">
                {editId ? 'Update source configuration.' : 'Connect a new data provider.'}
              </p>
            </div>

            <div className="p-6 space-y-5">
              {error && (
                <div className="bg-error-50 border border-error-200 rounded-lg p-3 text-sm text-error-700">
                  {error}
                </div>
              )}

              {/* Source Type */}
              <div>
                <label className="input-label">Source Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {SOURCE_TYPES.map(st => {
                    const Icon = st.icon;
                    return (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => setForm(f => ({ ...f, source_type: st.value }))}
                        className={`flex items-center gap-2 p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          form.source_type === st.value
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-navy-200 text-navy-600 hover:border-navy-300'
                        }`}
                      >
                        <Icon size={16} />
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Name <span className="text-error-500">*</span></label>
                  <input
                    className="input-field"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. FMCSA"
                  />
                </div>
                <div>
                  <label className="input-label">Code <span className="text-error-500">*</span></label>
                  <input
                    className="input-field font-mono uppercase"
                    value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="e.g. FMCSA"
                  />
                </div>
              </div>

              <div>
                <label className="input-label">Description</label>
                <textarea
                  className="input-field resize-none"
                  rows={2}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Brief description of this data source…"
                />
              </div>

              {form.source_type === 'api' && (
                <>
                  <div>
                    <label className="input-label">API Base URL</label>
                    <input
                      className="input-field"
                      value={form.api_base_url}
                      onChange={e => setForm(f => ({ ...f, api_base_url: e.target.value }))}
                      placeholder="https://api.example.com"
                    />
                  </div>
                  <div>
                    <label className="input-label">API Key Env Variable</label>
                    <input
                      className="input-field font-mono"
                      value={form.api_key_env}
                      onChange={e => setForm(f => ({ ...f, api_key_env: e.target.value }))}
                      placeholder="FMCSA_API_KEY"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="input-label">Refresh Frequency</label>
                <select
                  className="input-field"
                  value={form.refresh_frequency}
                  onChange={e => setForm(f => ({ ...f, refresh_frequency: e.target.value }))}
                >
                  {REFRESH_FREQUENCIES.map(f => (
                    <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="input-label">Status</label>
                <select
                  className="input-field"
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="deprecated">Deprecated</option>
                </select>
              </div>
            </div>

            <div className="p-6 border-t border-navy-100 flex gap-3 justify-end">
              <button onClick={() => setModalOpen(false)} className="btn-ghost" disabled={saving}>Cancel</button>
              <button onClick={handleSave} className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editId ? 'Save Changes' : 'Add Source'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivate confirm */}
      <ConfirmModal
        open={!!confirmDeactivate}
        title="Deactivate Source"
        message="This will prevent new data imports from this source. Existing benchmark records will remain active."
        confirmLabel="Deactivate"
        confirmClass="inline-flex items-center justify-center px-6 py-3 bg-warning-600 text-white font-semibold rounded-lg hover:bg-warning-700 transition-all"
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(null)}
        loading={deactivating}
      />
    </PageWrapper>
  );
}
