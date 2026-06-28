import { useState, useMemo } from 'react';
import {
  FileText, ChevronRight, LayoutList, Database, CheckCircle2,
  Search, X, Tag, Layers, RefreshCw,
} from 'lucide-react';
import { useReportTemplates } from '../../hooks/useEngineData';
import { ReportEngine } from '../../components/engines/ReportEngine';

const DEMO_DATA = {
  organizationName: 'Apex Freight Solutions LLC',
  transportationMode: 'Trucking / Dry Van / LTL',
  assessmentDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
  overallScore: 74,
  grade: 'B',
  score_financial: 78,
  score_operations: 71,
  score_fleet: 68,
  score_safety: 82,
  score_compliance: 85,
  score_workforce: 63,
  score_technology: 58,
  score_customer: 76,
  risk_financial: 'medium',
  risk_operational: 'medium',
  risk_safety: 'low',
  risk_compliance: 'low',
  risk_workforce: 'high',
  risk_technology: 'high',
  driver_financial: 'Operating ratio trending above industry median',
  driver_workforce: 'Driver turnover at 72% — above P75 threshold',
  driver_technology: 'No TMS integration; ELD compliant only',
  findings: [
    { title: 'Driver turnover exceeds industry P75 benchmark', severity: 'high', category: 'Workforce' },
    { title: 'Technology stack below digital maturity threshold', severity: 'high', category: 'Technology' },
    { title: 'Operating ratio above 92% — margin compression risk', severity: 'medium', category: 'Financial' },
    { title: 'Average fleet age: 6.2 years — replacement needed', severity: 'medium', category: 'Fleet' },
    { title: 'Customer concentration: top 3 clients = 61% revenue', severity: 'medium', category: 'Customer' },
  ],
  recommendations: [
    { title: 'Launch driver retention programme', body: 'Implement structured pay increase aligned to P50 regional benchmark, plus home-time policy review. Target: reduce turnover from 72% to <55% within 12 months.', severity: 'high' },
    { title: 'Deploy TMS and telematics integration', body: 'Implement cloud-based TMS with API connectivity to top 5 customers. Extend telematics to 100% of fleet within 6 months.', severity: 'high' },
    { title: 'Fuel surcharge programme review', body: 'Restructure fuel surcharge index to protect gross margin during diesel price spikes above $4.50/gallon baseline.', severity: 'medium' },
  ],
};

const TEMPLATE_CATEGORY_MAP: Record<string, string> = {
  tbhi_executive: 'Assessment',
  benchmark_intelligence: 'Benchmark',
  benchmark_comparison: 'Benchmark',
  benchmark_trend: 'Benchmark',
  benchmark_source_reliability: 'Benchmark',
  industry_position: 'Intelligence',
  economic_risk: 'Intelligence',
  compliance_report: 'Category',
  safety_report: 'Category',
  fleet_performance: 'Category',
  financial_health: 'Category',
  workforce: 'Category',
  technology: 'Category',
  customer_performance: 'Category',
  strategic_growth: 'Category',
  ai_usage: 'Operations',
  api_health: 'Operations',
  workflow_performance: 'Operations',
};

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Assessment:  { bg: 'bg-blue-50',    text: 'text-blue-700'    },
  Benchmark:   { bg: 'bg-teal-50',    text: 'text-teal-700'    },
  Intelligence:{ bg: 'bg-violet-50',  text: 'text-violet-700'  },
  Category:    { bg: 'bg-emerald-50', text: 'text-emerald-700' },
  Operations:  { bg: 'bg-slate-100',  text: 'text-slate-700'   },
};

export default function ReportEnginePage() {
  const { templates, sections, loading } = useReportTemplates();
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | undefined>(undefined);
  const [previewMode, setPreviewMode] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set(templates.map(t => TEMPLATE_CATEGORY_MAP[t.report_type] ?? 'Other'));
    return ['All', ...Array.from(cats).sort()];
  }, [templates]);

  const filtered = useMemo(() => {
    return templates.filter(t => {
      const cat = TEMPLATE_CATEGORY_MAP[t.report_type] ?? 'Other';
      if (filterCat !== 'All' && cat !== filterCat) return false;
      if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [templates, search, filterCat]);

  const selectedTemplate = useMemo(
    () => templates.find(t => t.id === selectedTemplateId) ?? (templates.find(t => t.is_default) ?? templates[0]),
    [templates, selectedTemplateId]
  );

  const templateSections = useMemo(
    () => selectedTemplate
      ? sections.filter(s => s.template_id === selectedTemplate.id).sort((a, b) => a.sort_order - b.sort_order)
      : [],
    [sections, selectedTemplate]
  );

  const totalSections = sections.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-3">
        <RefreshCw size={22} className="text-primary-500 animate-spin" />
        <span className="text-slate-500 font-medium">Loading Report Engine…</span>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
          <span>Engines</span>
          <ChevronRight size={11} />
          <span className="text-slate-600 font-medium">Report Engine</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Report Engine</h1>
            <p className="text-sm text-slate-500 mt-1">
              Template-based report generation — {templates.length} templates · {totalSections} total sections · all content database-driven.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              <CheckCircle2 size={13} className="text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">Engine Active</span>
            </div>
            <button
              onClick={() => setPreviewMode(p => !p)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors border ${
                previewMode
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {previewMode ? 'Exit Preview' : 'Preview Report'}
            </button>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Templates',        value: templates.length,                      icon: FileText,   color: 'text-blue-600',    bg: 'bg-blue-50'    },
          { label: 'Total Sections',   value: totalSections,                         icon: LayoutList, color: 'text-violet-600',  bg: 'bg-violet-50'  },
          { label: 'System Templates', value: templates.filter(t => t.is_system).length, icon: Layers,     color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Active Templates', value: templates.filter(t => t.is_active).length, icon: CheckCircle2, color: 'text-teal-600', bg: 'bg-teal-50' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm px-4 py-3 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
              <s.icon size={16} className={s.color} />
            </div>
            <div>
              <p className="text-xl font-black text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {previewMode ? (
        // ── Report Preview Mode ───────────────────────────────────────────
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700">Live Report Preview — Demo Data</h2>
            <button onClick={() => setPreviewMode(false)} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700">
              <X size={13} /> Exit Preview
            </button>
          </div>
          <ReportEngine templateId={selectedTemplate?.id} data={DEMO_DATA} />
        </div>
      ) : (
        // ── Template Browser Mode ─────────────────────────────────────────
        <div className="grid lg:grid-cols-3 gap-6">

          {/* Left: template list */}
          <div className="lg:col-span-1 space-y-3">
            <div className="flex flex-col gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search templates…"
                  className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-primary-400"
                />
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {categories.map(c => (
                  <button key={c} onClick={() => setFilterCat(c)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      filterCat === c ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
              {filtered.map(t => {
                const cat = TEMPLATE_CATEGORY_MAP[t.report_type] ?? 'Other';
                const colors = CATEGORY_COLORS[cat] ?? { bg: 'bg-slate-100', text: 'text-slate-700' };
                const sectionCount = sections.filter(s => s.template_id === t.id).length;
                const isSelected = selectedTemplate?.id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTemplateId(t.id)}
                    className={`w-full text-left rounded-xl border p-3 transition-all ${
                      isSelected
                        ? 'border-primary-300 bg-primary-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                          style={{ backgroundColor: t.color ? `${t.color}20` : '#dbeafe' }}
                        >
                          <FileText size={12} style={{ color: t.color ?? '#1e40af' }} />
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold truncate ${isSelected ? 'text-primary-800' : 'text-slate-800'}`}>{t.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{t.report_type}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full ${colors.bg} ${colors.text}`}>
                          {cat}
                        </span>
                        <span className="text-[10px] text-slate-400">{sectionCount} sec</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: section detail */}
          <div className="lg:col-span-2 space-y-4">
            {selectedTemplate ? (
              <>
                <div
                  className="rounded-2xl p-5 text-white"
                  style={{
                    background: selectedTemplate.color
                      ? `linear-gradient(135deg, ${selectedTemplate.color}ee, ${selectedTemplate.color}88)`
                      : 'linear-gradient(135deg, #1e40af, #1e3a8a)',
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold opacity-70 uppercase tracking-wide mb-1">Selected Template</p>
                      <h2 className="text-lg font-black">{selectedTemplate.name}</h2>
                      {selectedTemplate.description && (
                        <p className="opacity-75 text-sm mt-1 leading-relaxed max-w-xl">{selectedTemplate.description}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-2xl font-black">{templateSections.length}</p>
                      <p className="opacity-70 text-xs">sections</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 mt-3 text-xs opacity-60">
                    <span className="flex items-center gap-1"><Tag size={10} /> {selectedTemplate.report_type}</span>
                    {selectedTemplate.is_default && <span className="flex items-center gap-1"><CheckCircle2 size={10} /> Default</span>}
                    {selectedTemplate.is_system && <span className="flex items-center gap-1"><Database size={10} /> System</span>}
                  </div>
                </div>

                {/* Section list */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LayoutList size={14} className="text-slate-400" />
                      <span className="text-sm font-bold text-slate-800">Sections</span>
                      <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full font-semibold">{templateSections.length}</span>
                    </div>
                    <button
                      onClick={() => setPreviewMode(true)}
                      className="text-xs font-semibold text-primary-600 hover:text-primary-800 flex items-center gap-1"
                    >
                      Preview with demo data <ChevronRight size={10} />
                    </button>
                  </div>
                  {templateSections.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                      <LayoutList size={24} className="mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No sections configured.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {templateSections.map((sec, i) => (
                        <div key={sec.id} className="px-5 py-3 flex items-start gap-3 hover:bg-slate-50/50 transition-colors">
                          <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-xs font-black text-slate-500">
                            {i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-slate-800">{sec.title}</p>
                              {sec.is_required && (
                                <span className="text-[10px] font-bold text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded">Required</span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">{sec.section_type}</p>
                            {sec.content && (
                              <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                {sec.content.slice(0, 120)}{sec.content.length > 120 ? '…' : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                <FileText size={28} className="mb-2 opacity-30" />
                <p className="text-sm font-medium">Select a template to inspect its sections</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Architecture callout */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-violet-600 flex items-center justify-center">
            <FileText size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold">Report Engine Architecture</p>
            <p className="text-xs text-slate-400">How templates, sections, and variable interpolation work</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-300">
          {[
            { label: 'Template Registry',   desc: 'report_templates table stores all 18 system templates with type, colour, icon, and display order. Zero hardcoded template names in code.' },
            { label: 'Section Library',      desc: 'report_template_sections stores ordered sections per template with section_type, content, and is_required flags — all DB-driven.' },
            { label: 'Variable Interpolation', desc: 'Section content uses {{variable}} placeholders. The engine substitutes values from the ReportData object at render time.' },
            { label: 'Specialised Renderers', desc: 'section_type drives the renderer: cover, score, scorecard, risk_heatmap, findings, and recommendations each have purpose-built visual components.' },
          ].map(({ label, desc }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3">
              <p className="font-semibold text-white text-xs mb-1">{label}</p>
              <p className="leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
