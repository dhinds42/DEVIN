import { useState } from 'react';
import { ShieldCheck, Plus, RefreshCw, CheckCircle, X } from 'lucide-react';
import {
  PageWrapper, SectionHeader, StatCard, DataTable, EmptyState, SearchInput,
} from '../../components/benchmark/BenchmarkShared';
import { useDataQualityReview, type DataQualityCheck } from '../../hooks/useBenchmarkIntelligence';

const SEVERITY: Record<string, { cls: string; label: string }> = {
  critical: { cls: 'bg-error-100 text-error-700 border border-error-200',     label: 'Critical' },
  warning:  { cls: 'bg-warning-100 text-warning-700 border border-warning-200', label: 'Warning' },
  info:     { cls: 'bg-primary-100 text-primary-700 border border-primary-200', label: 'Info' },
};

function SeverityBadge({ s }: { s: string }) {
  const cfg = SEVERITY[s] ?? { cls: 'bg-navy-100 text-navy-700', label: s };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.cls}`}>{cfg.label}</span>;
}

function ResultBadge({ r }: { r: string }) {
  const pass = r === 'pass';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${pass ? 'bg-success-100 text-success-700' : 'bg-error-100 text-error-700'}`}>
      {pass ? <CheckCircle size={10} /> : <X size={10} />}
      {pass ? 'Pass' : 'Fail'}
    </span>
  );
}

const BLANK: Partial<DataQualityCheck> = { severity: 'warning', result: 'fail', auto_correctable: false };

interface ModalProps { initial: Partial<DataQualityCheck>; onSave: (p: Partial<DataQualityCheck>) => void; onClose: () => void; saving: boolean }

function CheckModal({ initial, onSave, onClose, saving }: ModalProps) {
  const [form, setForm] = useState<Partial<DataQualityCheck>>(initial);
  const set = (k: keyof DataQualityCheck, v: unknown) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-navy-100">
          <h3 className="font-bold text-navy-900">Log Quality Check</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="input-label">Check Type *</label>
            <input className="input-field" value={form.check_type ?? ''} onChange={e => set('check_type', e.target.value)} placeholder="e.g. outlier_detection, missing_data" />
          </div>
          <div>
            <label className="input-label">Result</label>
            <select className="input-field" value={form.result ?? 'fail'} onChange={e => set('result', e.target.value)}>
              <option value="pass">Pass</option><option value="fail">Fail</option><option value="warning">Warning</option>
            </select>
          </div>
          <div>
            <label className="input-label">Severity</label>
            <select className="input-field" value={form.severity ?? 'warning'} onChange={e => set('severity', e.target.value)}>
              <option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Info</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="input-label">Issue Found</label>
            <textarea className="input-field" rows={2} value={form.issue_found ?? ''} onChange={e => set('issue_found', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="input-label">Recommended Action</label>
            <textarea className="input-field" rows={2} value={form.recommended_action ?? ''} onChange={e => set('recommended_action', e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="auto_fix" className="rounded" checked={form.auto_correctable ?? false} onChange={e => set('auto_correctable', e.target.checked)} />
            <label htmlFor="auto_fix" className="text-sm text-navy-700">Auto-correctable</label>
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-navy-100">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.check_type} className="btn-primary text-sm py-2.5 px-5">
            {saving ? 'Saving…' : 'Save Check'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DataQualityReviewPage() {
  const { checks, critical, warnings, unreviewed, loading, saving, markReviewed, create, refresh } = useDataQualityReview();
  const [search, setSearch]           = useState('');
  const [severityFilter, setSeverity] = useState('');
  const [showReviewed, setShowReviewed] = useState(false);
  const [modal, setModal]             = useState<Partial<DataQualityCheck> | null>(null);

  const filtered = checks.filter(c =>
    (!search || c.check_type.toLowerCase().includes(search.toLowerCase()) || c.issue_found?.toLowerCase().includes(search.toLowerCase())) &&
    (!severityFilter || c.severity === severityFilter) &&
    (showReviewed || !c.reviewed_at)
  );

  const handleSave = async (payload: Partial<DataQualityCheck>) => { await create(payload); setModal(null); };

  return (
    <PageWrapper>
      <SectionHeader
        title="Data Quality Review"
        description="Review automated data quality checks — flag issues, assign recommended actions, and track resolution."
        action={
          <div className="flex gap-2">
            <button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>
            <button onClick={() => setModal(BLANK)} className="btn-primary text-sm py-2 px-4 gap-2"><Plus size={14} />Log Check</button>
          </div>
        }
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Critical Issues" value={critical}      icon={ShieldCheck} iconBg="bg-error-100"   iconColor="text-error-600" />
        <StatCard title="Warnings"        value={warnings}      icon={ShieldCheck} iconBg="bg-warning-100" iconColor="text-warning-600" />
        <StatCard title="Unreviewed"      value={unreviewed}    icon={ShieldCheck} iconBg="bg-primary-100" iconColor="text-primary-600" />
        <StatCard title="Total Checks"    value={checks.length} icon={ShieldCheck} />
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search check type or issue…" />
        <select className="input-field max-w-xs py-2 text-sm" value={severityFilter} onChange={e => setSeverity(e.target.value)}>
          <option value="">All severities</option>
          <option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Info</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-navy-700 cursor-pointer ml-auto">
          <input type="checkbox" className="rounded" checked={showReviewed} onChange={e => setShowReviewed(e.target.checked)} />
          Show reviewed
        </label>
      </div>
      <DataTable headers={['Check Type','Source','Metric','Result','Severity','Issue','Recommended Action','Auto-Fix','Reviewed','Actions']} loading={loading} rows={6}>
        {filtered.length === 0 && !loading ? (
          <tr><td colSpan={10}><EmptyState icon={ShieldCheck} title="No quality checks" description="All checks are resolved or none have been logged yet." /></td></tr>
        ) : filtered.map(c => (
          <tr key={c.id} className={`hover:bg-navy-50/50 transition-colors ${c.severity === 'critical' && !c.reviewed_at ? 'bg-error-50/30' : ''}`}>
            <td className="px-6 py-3 font-medium text-navy-900 text-xs">{c.check_type}</td>
            <td className="px-6 py-3 text-xs text-navy-600">{c.source?.source_name ?? '—'}</td>
            <td className="px-6 py-3 text-xs text-navy-600">{c.metric?.metric_name ?? '—'}</td>
            <td className="px-6 py-3"><ResultBadge r={c.result} /></td>
            <td className="px-6 py-3"><SeverityBadge s={c.severity} /></td>
            <td className="px-6 py-3 text-xs text-navy-600 max-w-xs"><span className="truncate block" title={c.issue_found ?? ''}>{c.issue_found ?? '—'}</span></td>
            <td className="px-6 py-3 text-xs text-navy-500 max-w-xs"><span className="truncate block" title={c.recommended_action ?? ''}>{c.recommended_action ?? '—'}</span></td>
            <td className="px-6 py-3 text-center">
              {c.auto_correctable ? <span className="text-xs bg-success-100 text-success-700 px-2 py-0.5 rounded-full">Yes</span> : <span className="text-xs text-navy-400">—</span>}
            </td>
            <td className="px-6 py-3 text-xs">
              {c.reviewed_at
                ? <span className="text-success-600 font-medium"><CheckCircle size={12} className="inline mr-1" />{c.reviewed_at.split('T')[0]}</span>
                : <span className="text-warning-600 font-medium">Pending</span>}
            </td>
            <td className="px-6 py-3">
              {!c.reviewed_at && (
                <button onClick={() => markReviewed(c.id, 'admin')} disabled={saving}
                  className="text-xs px-2.5 py-1.5 bg-success-50 text-success-700 hover:bg-success-100 rounded-lg font-medium transition-colors">
                  Mark Reviewed
                </button>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
      {modal && <CheckModal initial={modal} saving={saving} onSave={handleSave} onClose={() => setModal(null)} />}
    </PageWrapper>
  );
}
