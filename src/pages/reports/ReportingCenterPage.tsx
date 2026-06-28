import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, Plus, BarChart3, Shield, TrendingUp, DollarSign, Truck,
  AlertTriangle, CheckCircle, Clock, ChevronRight, Trash2,
  BookOpen, Edit2, X, Save, AlertCircle, Bot, Activity, GitBranch,
  Globe2, TrendingDown, LineChart, Star, Users, Cpu, Database,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useReportingCenter } from '../../hooks/useReportingCenter';
import { useReportTemplates as useSystemTemplates } from '../../hooks/useEngineData';
import type { ReportTemplate } from '../../hooks/useReportingCenter';
import NewReportModal from '../../components/reports/NewReportModal';

// Icon resolver from template.icon string
const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  FileText, BarChart3, Shield, TrendingUp, DollarSign, Truck,
  AlertTriangle, Bot, Activity, GitBranch, Globe2, TrendingDown,
  LineChart, Star, Users, Cpu, Database, BookOpen,
};

function resolveIcon(name: string | null): React.ComponentType<{ size?: number; className?: string }> {
  return (name ? ICON_MAP[name] : null) ?? FileText;
}

// Fallback type config for reports that predate system templates
const FALLBACK_TYPE: { label: string; color: string } = { label: 'Report', color: 'text-primary-700 bg-primary-50 border-primary-200' };

const STATUS_CFG = {
  ready:      { label: 'Ready',      cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle },
  approved:   { label: 'Approved',   cls: 'text-blue-700 bg-blue-50 border-blue-200',         icon: CheckCircle },
  generating: { label: 'Generating', cls: 'text-amber-700 bg-amber-50 border-amber-200',      icon: Clock },
  failed:     { label: 'Failed',     cls: 'text-red-700 bg-red-50 border-red-200',            icon: AlertCircle },
} as const;

function scfg(status: string) { return STATUS_CFG[status as keyof typeof STATUS_CFG] ?? STATUS_CFG.failed; }

// ── Template editor ───────────────────────────────────────────────────────────

interface TemplateFormData {
  name: string;
  report_type: string;
  description: string;
  config: { custom_focus: string; include_benchmarks: boolean; include_action_plan: boolean };
  is_default: boolean;
}

const EMPTY_FORM: TemplateFormData = {
  name: '', report_type: 'tbhi_executive', description: '',
  config: { custom_focus: '', include_benchmarks: true, include_action_plan: true },
  is_default: false,
};

function TemplateCard({ template, typeLabel, typeColor, TypeIcon, onEdit, onDelete }: {
  template: ReportTemplate;
  typeLabel: string;
  typeColor: string;
  TypeIcon: React.ComponentType<{ size?: number; className?: string }>;
  onEdit: (t: ReportTemplate) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${typeColor}`}>
        <TypeIcon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="font-semibold text-navy-900 text-sm">{template.name}</span>
          {template.is_default && (
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">Default</span>
          )}
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${typeColor}`}>{typeLabel}</span>
        </div>
        {template.description && <p className="text-xs text-navy-500 mb-2">{template.description}</p>}
        <p className="text-xs text-navy-400">{new Date(template.created_at).toLocaleDateString()}</p>
      </div>
      <div className="flex gap-1 flex-shrink-0">
        <button onClick={() => onEdit(template)} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><Edit2 size={13} /></button>
        <button onClick={() => onDelete(template.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-navy-400 hover:text-red-500"><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ReportingCenterPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const {
    reports, templates, assessments,
    loading, generating, error,
    generateReport, saveTemplate, updateTemplate, deleteTemplate,
    deleteReport,
  } = useReportingCenter(profile?.organization_id ?? null);

  // Load system templates for type labels/icons
  const { templates: systemTemplates } = useSystemTemplates();

  // Build dynamic type config from system templates
  const typeCfg = useMemo(() => {
    const map: Record<string, { label: string; color: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {};
    systemTemplates.forEach(t => {
      const colorHex = t.color ?? '#1e40af';
      map[t.report_type] = {
        label: t.name,
        color: 'text-primary-700 bg-primary-50 border-primary-200',
        icon: resolveIcon(t.icon),
      };
    });
    return map;
  }, [systemTemplates]);

  const filterOptions = useMemo(() => [
    { key: 'all', label: 'All Reports' },
    ...systemTemplates.map(t => ({ key: t.report_type, label: t.name })),
  ], [systemTemplates]);

  const [tab, setTab] = useState<'reports' | 'templates'>('reports');
  const [filter, setFilter] = useState<string>('all');
  const [showNewReport, setShowNewReport] = useState(false);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ReportTemplate | null>(null);
  const [form, setForm] = useState<TemplateFormData>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);

  const filtered = filter === 'all' ? reports : reports.filter(r => r.report_type === filter);

  const openNewTemplate = () => {
    setEditingTemplate(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setShowTemplateForm(true);
  };

  const openEditTemplate = (t: ReportTemplate) => {
    setEditingTemplate(t);
    setForm({
      name: t.name,
      report_type: t.report_type,
      description: t.description ?? '',
      config: { custom_focus: t.config?.custom_focus ?? '', include_benchmarks: t.config?.include_benchmarks !== false, include_action_plan: t.config?.include_action_plan !== false },
      is_default: t.is_default,
    });
    setFormError(null);
    setShowTemplateForm(true);
  };

  const handleSaveTemplate = async () => {
    if (!form.name.trim()) { setFormError('Name is required'); return; }
    setFormSaving(true);
    setFormError(null);
    const payload = { ...form, organization_id: profile!.organization_id!, created_by: profile!.id! };
    const result = editingTemplate
      ? await updateTemplate(editingTemplate.id, payload)
      : await saveTemplate(payload as Parameters<typeof saveTemplate>[0]);
    setFormSaving(false);
    if (result.success) {
      setShowTemplateForm(false);
    } else {
      setFormError(result.error ?? 'Save failed');
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Reporting Center</h1>
          <p className="text-navy-500 text-sm mt-1">Generate, manage and export Transportation Business Health Check reports.</p>
        </div>
        <button onClick={() => setShowNewReport(true)} className="btn-primary gap-2 self-start sm:self-auto">
          <Plus size={16} />New Report
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Reports', val: reports.length, icon: FileText, color: 'text-primary-600' },
          { label: 'Ready', val: reports.filter(r => r.status === 'ready' || r.status === 'approved').length, icon: CheckCircle, color: 'text-emerald-600' },
          { label: 'Templates', val: templates.length, icon: BookOpen, color: 'text-blue-600' },
          { label: 'Assessments', val: assessments.length, icon: BarChart3, color: 'text-navy-600' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4 flex items-center gap-3">
              <Icon size={20} className={s.color} />
              <div>
                <p className="text-xl font-black text-navy-900">{s.val}</p>
                <p className="text-xs text-navy-400">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="border-b border-navy-100">
        <div className="flex gap-1">
          {([['reports','Reports'], ['templates','Templates']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === k ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          <AlertTriangle size={15} />{error}
        </div>
      )}

      {/* Reports tab */}
      {tab === 'reports' && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {filterOptions.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${filter === f.key ? 'bg-primary-600 text-white' : 'bg-navy-100 text-navy-500 hover:bg-navy-200'}`}>
                {f.label}
              </button>
            ))}
          </div>

          {loading && (
            <div className="flex items-center justify-center h-32 gap-3">
              <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-navy-500 text-sm">Loading…</span>
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <div className="card p-12 text-center space-y-4">
              <FileText size={44} className="mx-auto text-navy-300" />
              <div>
                <p className="font-bold text-navy-800">No Reports Yet</p>
                <p className="text-sm text-navy-500 mt-1">Click <strong>New Report</strong> to generate your first report.</p>
              </div>
              <button onClick={() => setShowNewReport(true)} className="btn-primary gap-2 mx-auto"><Plus size={15} />New Report</button>
            </div>
          )}

          {!loading && filtered.length > 0 && (
            <div className="space-y-2">
              {filtered.map(r => {
                const tcfg = typeCfg[r.report_type] ?? { ...FALLBACK_TYPE, icon: FileText };
                const TypeIcon = tcfg.icon;
                const s = scfg(r.status);
                const StatusIcon = s.icon;
                return (
                  <div key={r.id} className="card p-4 flex items-center gap-4 group hover:border-primary-200 hover:shadow-sm transition-all">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${tcfg.color}`}>
                      <TypeIcon size={16} />
                    </div>
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => navigate(`/reports/${r.id}`)}>
                      <p className="font-semibold text-navy-900 truncate text-sm">{r.title ?? 'Report'}</p>
                      <p className="text-xs text-navy-400 mt-0.5">{tcfg.label} · {new Date(r.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${s.cls}`}>
                        <StatusIcon size={11} />{s.label}
                      </span>
                      <button onClick={() => navigate(`/reports/${r.id}`)} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400 group-hover:text-primary-600 transition-colors">
                        <ChevronRight size={16} />
                      </button>
                      <button onClick={() => deleteReport(r.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-navy-300 hover:text-red-500 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Templates tab */}
      {tab === 'templates' && (
        <>
          <div className="flex justify-end">
            <button onClick={openNewTemplate} className="btn-secondary gap-2 text-sm">
              <Plus size={14} />New Template
            </button>
          </div>

          {templates.length === 0 && !showTemplateForm && (
            <div className="card p-10 text-center space-y-3">
              <BookOpen size={36} className="mx-auto text-navy-300" />
              <div>
                <p className="font-bold text-navy-700">No Templates</p>
                <p className="text-sm text-navy-500 mt-1">Create templates to pre-configure report focus, custom headers, and section selection.</p>
              </div>
              <button onClick={openNewTemplate} className="btn-secondary gap-2 mx-auto text-sm"><Plus size={14} />Create Template</button>
            </div>
          )}

          {templates.length > 0 && (
            <div className="space-y-3">
              {templates.map(t => {
                const tcfg = typeCfg[t.report_type] ?? { ...FALLBACK_TYPE, icon: FileText };
                return (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    typeLabel={tcfg.label}
                    typeColor={tcfg.color}
                    TypeIcon={tcfg.icon}
                    onEdit={openEditTemplate}
                    onDelete={deleteTemplate}
                  />
                );
              })}
            </div>
          )}

          {showTemplateForm && (
            <div className="card p-6 border-2 border-primary-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy-900">{editingTemplate ? 'Edit Template' : 'New Template'}</h3>
                <button onClick={() => setShowTemplateForm(false)} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400"><X size={16} /></button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-600 mb-1.5">Template Name *</label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Q2 Executive Summary" className="input" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-600 mb-1.5">Report Type</label>
                  <select value={form.report_type} onChange={e => setForm(f => ({ ...f, report_type: e.target.value }))} className="input">
                    {systemTemplates.map(t => <option key={t.report_type} value={t.report_type}>{t.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-600 mb-1.5">Description</label>
                <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Brief description of this template's purpose" className="input" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-600 mb-1.5">Custom Focus / Instructions for AI</label>
                <textarea value={form.config.custom_focus} onChange={e => setForm(f => ({ ...f, config: { ...f.config, custom_focus: e.target.value } }))}
                  placeholder="e.g. Focus extra attention on cash flow and driver retention."
                  rows={3} className="input resize-none" />
              </div>

              <div className="flex flex-wrap gap-4">
                {[
                  { key: 'include_benchmarks', label: 'Include Benchmark Data' },
                  { key: 'include_action_plan', label: 'Include Action Plan' },
                  { key: 'is_default', label: 'Set as Default', isTop: true },
                ].map(opt => {
                  const checked = opt.isTop ? form.is_default : form.config[opt.key as keyof typeof form.config] as boolean;
                  return (
                    <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={checked} onChange={e => {
                        if (opt.isTop) setForm(f => ({ ...f, is_default: e.target.checked }));
                        else setForm(f => ({ ...f, config: { ...f.config, [opt.key]: e.target.checked } }));
                      }} className="rounded border-navy-300 text-primary-600" />
                      <span className="text-sm text-navy-700">{opt.label}</span>
                    </label>
                  );
                })}
              </div>

              {formError && (
                <p className="text-sm text-red-600 flex items-center gap-1.5"><AlertTriangle size={13} />{formError}</p>
              )}

              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowTemplateForm(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleSaveTemplate} disabled={formSaving} className="btn-primary text-sm gap-2">
                  {formSaving ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : <><Save size={14} />Save Template</>}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {showNewReport && (
        <NewReportModal
          assessments={assessments}
          templates={templates}
          generating={generating}
          onGenerate={generateReport}
          onClose={() => setShowNewReport(false)}
        />
      )}
    </div>
  );
}
