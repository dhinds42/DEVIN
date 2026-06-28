import { useState, useMemo } from 'react';
import {
  FileText, ChevronDown, ChevronUp, Database, LayoutList,
  BarChart3, Shield, AlertTriangle, Star, TrendingUp,
  CheckCircle2, XCircle, Minus, Map, BookOpen, Flag,
  Flame, Target, DollarSign, Clock,
} from 'lucide-react';
import { useReportTemplates, type ReportTemplate, type ReportSection } from '../../hooks/useEngineData';

export interface ReportData {
  organizationName?: string;
  overallScore?: number;
  grade?: string;
  transportationMode?: string;
  assessmentDate?: string;
  findings?: { title: string; severity: string; category: string }[];
  recommendations?: { title: string; body: string; severity: string }[];
  [key: string]: unknown;
}

interface Props {
  templateId?: string;
  data?: ReportData;
}

// ── Interpolation ─────────────────────────────────────────────────────────────

function interpolate(template: string, data: ReportData): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = data[key];
    if (val == null) return `{{${key}}}`;
    return String(val);
  });
}

// ── Section type icons ────────────────────────────────────────────────────────

const SECTION_ICONS: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  cover:           FileText,
  toc:             LayoutList,
  summary:         Star,
  score:           BarChart3,
  scorecard:       BarChart3,
  methodology:     BookOpen,
  analysis:        TrendingUp,
  benchmarks:      Database,
  comparison:      BarChart3,
  context:         Map,
  positioning:     TrendingUp,
  findings:        AlertTriangle,
  risks:           Flame,
  risk_heatmap:    Flame,
  opportunities:   Target,
  recommendations: CheckCircle2,
  action_plan:     Flag,
  roadmap:         TrendingUp,
  appendix:        BookOpen,
  disclaimer:      Shield,
  profit_leak:     DollarSign,
};

function sectionIcon(type: string) {
  return SECTION_ICONS[type] ?? FileText;
}

// ── Risk level styling ────────────────────────────────────────────────────────

function riskLevelStyle(level: string) {
  switch (level?.toLowerCase()) {
    case 'critical': return 'bg-red-100 text-red-800 border border-red-300';
    case 'high':     return 'bg-orange-100 text-orange-800 border border-orange-300';
    case 'medium':   return 'bg-amber-100 text-amber-800 border border-amber-300';
    default:         return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}

function severityBorder(severity: string) {
  switch (severity?.toLowerCase()) {
    case 'critical': return 'border-l-red-600 bg-red-50';
    case 'high':     return 'border-l-orange-500 bg-orange-50';
    case 'medium':   return 'border-l-amber-400 bg-amber-50';
    default:         return 'border-l-slate-300 bg-slate-50';
  }
}

// ── Specialised section renderers ─────────────────────────────────────────────

function CoverSection({ data }: { data: ReportData }) {
  return (
    <div className="bg-gradient-to-br from-primary-700 via-primary-600 to-primary-500 rounded-2xl p-8 text-white text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mx-auto">
        <FileText size={28} className="text-white" />
      </div>
      <div>
        <p className="text-xs font-semibold text-primary-200 uppercase tracking-widest mb-2">
          Transportation Benchmarking &amp; Health Institute
        </p>
        <h1 className="text-2xl font-black">TBHI Executive Report</h1>
      </div>
      <div className="border-t border-white/20 pt-4 space-y-1 text-sm text-primary-100">
        {data.organizationName && <p className="font-semibold text-white text-lg">{data.organizationName}</p>}
        {data.transportationMode && <p>Transportation Mode: {data.transportationMode}</p>}
        {data.assessmentDate && <p>Assessment Date: {data.assessmentDate}</p>}
      </div>
      {data.overallScore != null && (
        <div className="inline-flex flex-col items-center bg-white/15 rounded-2xl px-8 py-4 mt-2">
          <p className="text-5xl font-black">{data.overallScore}</p>
          <p className="text-primary-200 text-xs mt-1">TBHI Score</p>
          {data.grade && <p className="text-2xl font-bold mt-1">Grade {data.grade}</p>}
        </div>
      )}
      <p className="text-xs text-primary-300 pt-2">CONFIDENTIAL — FOR AUTHORIZED RECIPIENTS ONLY</p>
    </div>
  );
}

function ScoreSection({ data }: { data: ReportData }) {
  const categories = [
    { label: 'Financial Health',     key: 'score_financial' },
    { label: 'Operations',           key: 'score_operations' },
    { label: 'Fleet Management',     key: 'score_fleet' },
    { label: 'Safety',               key: 'score_safety' },
    { label: 'Compliance',           key: 'score_compliance' },
    { label: 'Workforce',            key: 'score_workforce' },
    { label: 'Technology',           key: 'score_technology' },
    { label: 'Customer Performance', key: 'score_customer' },
  ];

  return (
    <div className="space-y-4">
      {data.overallScore != null && (
        <div className="flex items-center gap-6 p-5 bg-primary-50 rounded-xl border border-primary-100">
          <div className="text-center">
            <p className="text-5xl font-black text-primary-700">{data.overallScore}</p>
            <p className="text-xs text-primary-500 font-semibold mt-1">Overall TBHI Score</p>
          </div>
          {data.grade && (
            <div className="text-center border-l border-primary-200 pl-6">
              <p className="text-5xl font-black text-primary-700">{data.grade}</p>
              <p className="text-xs text-primary-500 font-semibold mt-1">Grade</p>
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {categories.map(({ label, key }) => {
          const val = data[key] as number | undefined;
          const pct = val ?? 0;
          const barColor = pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-400' : 'bg-red-500';
          return (
            <div key={key} className="bg-white border border-slate-200 rounded-xl p-3">
              <p className="text-xs text-slate-500 font-medium mb-2 leading-tight">{label}</p>
              <div className="h-1.5 bg-slate-100 rounded-full mb-1.5 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-base font-black text-slate-800">{val != null ? val : '—'}<span className="text-xs font-normal text-slate-400">/100</span></p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FindingsSection({ data }: { data: ReportData }) {
  const findings = data.findings ?? [];
  if (findings.length === 0) {
    return <EmptyData message="No findings data. Run the assessment to generate findings." />;
  }
  return (
    <div className="space-y-2">
      {findings.map((f, i) => (
        <div key={i} className={`p-3 rounded-xl border-l-4 text-xs ${severityBorder(f.severity)}`}>
          <div className="flex items-center gap-2">
            {f.severity === 'critical' ? <XCircle size={13} className="text-red-600 shrink-0" /> :
             f.severity === 'high' ? <AlertTriangle size={13} className="text-orange-600 shrink-0" /> :
             <Minus size={13} className="text-slate-400 shrink-0" />}
            <span className="font-bold text-slate-800">{f.title}</span>
            <span className="ml-auto capitalize text-slate-500">{f.severity} · {f.category}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function RecommendationsSection({ data }: { data: ReportData }) {
  const recs = data.recommendations ?? [];
  if (recs.length === 0) {
    return <EmptyData message="No recommendations data available." />;
  }
  return (
    <div className="space-y-3">
      {recs.map((r, i) => (
        <div key={i} className={`p-4 rounded-xl border-l-4 ${severityBorder(r.severity)}`}>
          <p className="text-sm font-bold text-slate-800 mb-1">{r.title}</p>
          <p className="text-xs text-slate-600 leading-relaxed">{r.body}</p>
        </div>
      ))}
    </div>
  );
}

function RiskHeatmap({ section, data }: { section: ReportSection; data: ReportData }) {
  const riskCategories = [
    { label: 'Financial',    riskKey: 'risk_financial',   driverKey: 'driver_financial' },
    { label: 'Operational',  riskKey: 'risk_operational', driverKey: 'driver_operational' },
    { label: 'Safety',       riskKey: 'risk_safety',      driverKey: 'driver_safety' },
    { label: 'Compliance',   riskKey: 'risk_compliance',  driverKey: 'driver_compliance' },
    { label: 'Workforce',    riskKey: 'risk_workforce',   driverKey: 'driver_workforce' },
    { label: 'Technology',   riskKey: 'risk_technology',  driverKey: 'driver_technology' },
  ];

  const hasRiskData = riskCategories.some(c => data[c.riskKey] != null);

  return (
    <div className="space-y-3">
      {hasRiskData ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {riskCategories.map(({ label, riskKey, driverKey }) => {
            const level = data[riskKey] as string | undefined;
            return (
              <div key={label} className="bg-white border border-slate-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-slate-500 mb-2">{label}</p>
                {level ? (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${riskLevelStyle(level)}`}>
                    {level.toUpperCase()}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
                {!!data[driverKey] && (
                  <p className="text-xs text-slate-500 mt-2 leading-tight">{String(data[driverKey])}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <pre className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
          {interpolate(section.content ?? '', data)}
        </pre>
      )}
    </div>
  );
}

function EmptyData({ message }: { message: string }) {
  return (
    <div className="text-center py-6">
      <Clock size={20} className="mx-auto text-slate-300 mb-2" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

function GenericContent({ section, data }: { section: ReportSection; data: ReportData }) {
  if (!section.content) return <EmptyData message="No content configured for this section." />;
  return (
    <pre className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
      {interpolate(section.content, data)}
    </pre>
  );
}

function renderSectionBody(section: ReportSection, data: ReportData) {
  switch (section.section_type) {
    case 'cover':           return <CoverSection data={data} />;
    case 'score':           return <ScoreSection data={data} />;
    case 'scorecard':       return <ScoreSection data={data} />;
    case 'findings':        return <FindingsSection data={data} />;
    case 'risks':           return <GenericContent section={section} data={data} />;
    case 'risk_heatmap':    return <RiskHeatmap section={section} data={data} />;
    case 'opportunities':   return <GenericContent section={section} data={data} />;
    case 'recommendations': return <RecommendationsSection data={data} />;
    default:                return <GenericContent section={section} data={data} />;
  }
}

// ── Section accordion block ───────────────────────────────────────────────────

function ReportSectionBlock({ section, data, defaultOpen }: {
  section: ReportSection; data: ReportData; defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = sectionIcon(section.section_type);

  if (section.section_type === 'cover') {
    return <CoverSection data={data} />;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon size={14} className="text-primary-500 shrink-0" />
          <span className="text-sm font-bold text-slate-800 truncate">{section.title}</span>
          {section.is_required && (
            <span className="text-xs text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded font-medium shrink-0">Required</span>
          )}
        </div>
        {open
          ? <ChevronUp size={15} className="text-slate-400 shrink-0 ml-2" />
          : <ChevronDown size={15} className="text-slate-400 shrink-0 ml-2" />}
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-slate-100 pt-4">
          {renderSectionBody(section, data)}
        </div>
      )}
    </div>
  );
}

// ── Template selector pills ───────────────────────────────────────────────────

function TemplatePill({ template, active, onClick }: {
  template: ReportTemplate; active: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={active ? { backgroundColor: template.color ?? '#1e40af', borderColor: template.color ?? '#1e40af' } : undefined}
      className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
        active ? 'text-white' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300 hover:text-primary-700'
      }`}
    >
      {template.name}
    </button>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function ReportEngine({ templateId, data = {} }: Props) {
  const { templates, sections, loading } = useReportTemplates();
  const [selectedId, setSelectedId] = useState<string | undefined>(templateId);

  const template = useMemo(() => {
    const id = selectedId ?? templateId;
    if (id) return templates.find(t => t.id === id);
    return templates.find(t => t.is_default) ?? templates[0];
  }, [templates, selectedId, templateId]);

  const templateSections = useMemo(() =>
    template
      ? sections
          .filter(s => s.template_id === template.id)
          .sort((a, b) => a.sort_order - b.sort_order)
      : [],
    [sections, template]
  );

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No report templates configured</p>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          System templates are loaded from <code className="bg-slate-100 px-1 rounded">report_templates</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Template selector */}
      {templates.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {templates.map(t => (
            <TemplatePill
              key={t.id}
              template={t}
              active={t.id === template?.id}
              onClick={() => setSelectedId(t.id)}
            />
          ))}
        </div>
      )}

      {/* Report header banner */}
      {template && (
        <div
          className="rounded-2xl p-5 text-white"
          style={{
            background: template.color
              ? `linear-gradient(135deg, ${template.color}ee, ${template.color}99)`
              : 'linear-gradient(135deg, #1e40af, #1e3a8a)',
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold opacity-70 uppercase tracking-wide mb-1">Report Template</p>
              <h2 className="text-lg font-black">{template.name}</h2>
              {template.description && (
                <p className="opacity-75 text-sm mt-1 leading-relaxed max-w-xl line-clamp-2">
                  {template.description}
                </p>
              )}
            </div>
            {data.overallScore != null && (
              <div className="text-right shrink-0">
                <p className="text-4xl font-black">{data.overallScore}</p>
                <p className="opacity-70 text-xs">TBHI Score</p>
                {data.grade && <p className="text-lg font-bold opacity-90">Grade {data.grade}</p>}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3 mt-3 text-xs opacity-60">
            {data.organizationName && <span>{data.organizationName}</span>}
            {data.transportationMode && <span>· {data.transportationMode}</span>}
            {data.assessmentDate && <span>· {data.assessmentDate}</span>}
            <span>· {templateSections.length} sections</span>
          </div>
        </div>
      )}

      {/* Sections */}
      {templateSections.length === 0 ? (
        <div className="text-center py-10 text-slate-400 text-sm">
          No sections configured for this template.
        </div>
      ) : (
        <div className="space-y-3">
          {templateSections.map((sec, i) => (
            <ReportSectionBlock key={sec.id} section={sec} data={data} defaultOpen={i < 2} />
          ))}
        </div>
      )}

      {/* Findings panel — shown when findings data is present but not in a findings section */}
      {data.findings && data.findings.length > 0 && !templateSections.some(s => s.section_type === 'findings') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <p className="text-sm font-bold text-slate-800 mb-3">
            All Findings ({data.findings.length})
          </p>
          <div className="space-y-2">
            {data.findings.map((f, i) => (
              <div key={i} className={`p-3 rounded-xl border-l-4 text-xs ${severityBorder(f.severity)}`}>
                <span className="font-bold text-slate-800">{f.title}</span>
                <span className="text-slate-500 ml-2 capitalize">{f.severity} · {f.category}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
