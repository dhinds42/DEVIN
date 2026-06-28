import { useState } from 'react';
import { X, FileText, BarChart3, Shield, TrendingUp, DollarSign, Truck, ChevronRight, Zap, AlertTriangle } from 'lucide-react';
import type { AssessmentOption, ReportTemplate } from '../../hooks/useReportingCenter';

const REPORT_TYPES = [
  { key: 'health_check',     label: 'TBHI Executive',     desc: '9-section full health check with roadmap',          icon: FileText,  color: 'bg-primary-50 border-primary-200 text-primary-700' },
  { key: 'benchmark_report', label: 'Benchmark Analysis', desc: 'Industry gap analysis & competitive positioning',    icon: BarChart3, color: 'bg-blue-50 border-blue-200 text-blue-700' },
  { key: 'compliance',       label: 'Compliance Report',  desc: 'DOT/FMCSA regulatory status & audit readiness',     icon: Shield,    color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
  { key: 'safety',           label: 'Safety Report',      desc: 'Safety management system & incident analysis',      icon: AlertTriangle, color: 'bg-amber-50 border-amber-200 text-amber-700' },
  { key: 'financial',        label: 'Financial Report',   desc: 'Financial health, operating ratio & profitability',  icon: DollarSign, color: 'bg-green-50 border-green-200 text-green-700' },
  { key: 'fleet',            label: 'Fleet Report',       desc: 'Fleet utilization, maintenance & TCO analysis',     icon: Truck,     color: 'bg-orange-50 border-orange-200 text-orange-700' },
] as const;

interface Props {
  assessments: AssessmentOption[];
  templates: ReportTemplate[];
  generating: boolean;
  onGenerate: (assessmentId: string, reportType: string, templateId?: string) => Promise<{ success: boolean; error?: string }>;
  onClose: () => void;
}

type Step = 'type' | 'assessment' | 'template';

export default function NewReportModal({ assessments, templates, generating, onGenerate, onClose }: Props) {
  const [step, setStep] = useState<Step>('type');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedAssessment, setSelectedAssessment] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const availableTemplates = templates.filter(t => !selectedType || t.report_type === selectedType || t.report_type === 'all');

  const handleGenerate = async () => {
    setError(null);
    const result = await onGenerate(selectedAssessment, selectedType, selectedTemplate || undefined);
    if (result.success) {
      onClose();
    } else {
      setError(result.error ?? 'Generation failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100">
          <div>
            <h2 className="text-lg font-bold text-navy-900">New Report</h2>
            <div className="flex items-center gap-2 mt-1">
              {(['type','assessment','template'] as Step[]).map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step === s ? 'bg-primary-600 text-white' : (step === 'template' && s !== 'template') || (step === 'assessment' && s === 'type') ? 'bg-emerald-500 text-white' : 'bg-navy-100 text-navy-400'}`}>{i+1}</div>
                  <span className={`text-xs font-medium capitalize ${step === s ? 'text-navy-700' : 'text-navy-400'}`}>{s}</span>
                  {i < 2 && <ChevronRight size={12} className="text-navy-300" />}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-navy-100 rounded-lg text-navy-400"><X size={18} /></button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">

          {/* Step 1: Report type */}
          {step === 'type' && (
            <div className="space-y-3">
              <p className="text-sm text-navy-500 mb-4">Select the type of report to generate:</p>
              {REPORT_TYPES.map(rt => {
                const Icon = rt.icon;
                return (
                  <button key={rt.key} onClick={() => setSelectedType(rt.key)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${selectedType === rt.key ? 'border-primary-500 bg-primary-50' : 'border-navy-100 hover:border-navy-200 hover:bg-navy-50'}`}>
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${rt.color}`}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-navy-900 text-sm">{rt.label}</p>
                      <p className="text-xs text-navy-500">{rt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Step 2: Assessment */}
          {step === 'assessment' && (
            <div className="space-y-3">
              <p className="text-sm text-navy-500 mb-4">Select the assessment to base this report on:</p>
              {assessments.length === 0 && (
                <div className="text-center py-8 text-navy-400 text-sm">No assessments found. Complete a TBHI intake first.</div>
              )}
              {assessments.map(a => (
                <button key={a.id} onClick={() => setSelectedAssessment(a.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${selectedAssessment === a.id ? 'border-primary-500 bg-primary-50' : 'border-navy-100 hover:border-navy-200 hover:bg-navy-50'}`}>
                  <div className="w-10 h-10 rounded-xl bg-navy-50 border border-navy-100 flex items-center justify-center flex-shrink-0">
                    <FileText size={16} className="text-navy-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-navy-900 text-sm">{a.organization_name ?? 'Assessment'}</p>
                    <p className="text-xs text-navy-500">{a.transportation_mode ?? 'Transportation'} · {new Date(a.created_at).toLocaleDateString()}</p>
                  </div>
                  {a.overall_score != null && (
                    <span className="text-lg font-black text-navy-700 flex-shrink-0">{Math.round(a.overall_score)}</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Step 3: Template */}
          {step === 'template' && (
            <div className="space-y-3">
              <p className="text-sm text-navy-500 mb-4">Apply a template to customise report focus (optional):</p>
              <button onClick={() => setSelectedTemplate('')}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${!selectedTemplate ? 'border-primary-500 bg-primary-50' : 'border-navy-100 hover:border-navy-200 hover:bg-navy-50'}`}>
                <div className="w-10 h-10 rounded-xl bg-navy-50 border border-navy-100 flex items-center justify-center flex-shrink-0">
                  <Zap size={16} className="text-navy-400" />
                </div>
                <div>
                  <p className="font-semibold text-navy-900 text-sm">No Template (Standard)</p>
                  <p className="text-xs text-navy-500">Use the default report structure</p>
                </div>
              </button>
              {availableTemplates.map(t => (
                <button key={t.id} onClick={() => setSelectedTemplate(t.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${selectedTemplate === t.id ? 'border-primary-500 bg-primary-50' : 'border-navy-100 hover:border-navy-200 hover:bg-navy-50'}`}>
                  <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center flex-shrink-0">
                    <FileText size={16} className="text-primary-500" />
                  </div>
                  <div>
                    <p className="font-semibold text-navy-900 text-sm">{t.name}</p>
                    <p className="text-xs text-navy-500">{t.description ?? t.report_type}</p>
                  </div>
                  {t.is_default && <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex-shrink-0">Default</span>}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              <AlertTriangle size={14} />{error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-navy-100 flex items-center justify-between">
          <button onClick={() => {
            if (step === 'assessment') setStep('type');
            else if (step === 'template') setStep('assessment');
            else onClose();
          }} className="btn-secondary text-sm">
            {step === 'type' ? 'Cancel' : 'Back'}
          </button>
          <div className="flex gap-2">
            {step !== 'template' ? (
              <button
                onClick={() => { if (step === 'type') setStep('assessment'); else setStep('template'); }}
                disabled={(step === 'type' && !selectedType) || (step === 'assessment' && !selectedAssessment)}
                className="btn-primary text-sm gap-2">
                Next <ChevronRight size={14} />
              </button>
            ) : (
              <button onClick={handleGenerate} disabled={generating} className="btn-primary text-sm gap-2">
                {generating ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Generating…</> : <><Zap size={14} />Generate Report</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
