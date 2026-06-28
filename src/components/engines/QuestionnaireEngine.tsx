import { useState } from 'react';
import {
  ChevronRight, ChevronLeft, CheckCircle2, Circle, HelpCircle,
  Database, FileText, Tag, BarChart3, Bot, AlertCircle, Star,
  Upload, Calendar, Calculator, AlertTriangle, Sparkles,
} from 'lucide-react';
import {
  useQuestionnaireSections, useQuestionBank, useAssessmentAnswers,
  type Question, type QuestionSection,
} from '../../hooks/useEngineData';
import { useQuestionnaireCompletion } from '../../hooks/useQuestionnaireCompletion';

interface Props {
  assessmentId: string;
  modeId?: string;
  assessmentType?: string;
  readOnly?: boolean;
  onComplete?: (answeredCount: number) => void;
}

// ─── Conditional logic evaluation ─────────────────────────────────────────────
interface ConditionalRule {
  field: string;
  operator: 'eq' | 'neq' | 'includes' | 'gt' | 'lt' | 'in';
  value: string | number | boolean | string[];
}

function shouldShowQuestion(
  question: Question,
  answers: Record<string, { answer_value: string | null }>
): boolean {
  const logic = (question.conditional_logic_json as { showIf?: ConditionalRule } | null)
    ?? (question.validation as { showIf?: ConditionalRule } | null);
  if (!logic?.showIf) return true;
  const { field, operator, value } = logic.showIf;
  const fieldVal = answers[field]?.answer_value ?? null;
  switch (operator) {
    case 'eq':      return String(fieldVal) === String(value);
    case 'neq':     return String(fieldVal) !== String(value);
    case 'gt':      return fieldVal !== null && Number(fieldVal) > Number(value);
    case 'lt':      return fieldVal !== null && Number(fieldVal) < Number(value);
    case 'includes':
      try { const p = JSON.parse(fieldVal ?? '[]'); return Array.isArray(p) && p.includes(value); }
      catch { return false; }
    case 'in':      return Array.isArray(value) && value.map(String).includes(String(fieldVal));
    default:        return true;
  }
}

// ─── Question input renderer ───────────────────────────────────────────────────
function QuestionInput({ question, value, onChange, readOnly }: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
  readOnly: boolean;
}) {
  const opts = question.options as { label: string; value: string }[] | null;
  const validation = question.validation as {
    min?: number; max?: number; step?: number; placeholder?: string; labels?: string[];
  } | null;
  const min = validation?.min ?? 0;
  const max = validation?.max ?? 100;
  const step = validation?.step;
  const placeholder = validation?.placeholder;
  const type = question.question_type;

  const base = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white disabled:bg-slate-50 disabled:text-slate-500';

  if (type === 'select' && opts) {
    return (
      <select className={base} value={value} onChange={e => onChange(e.target.value)} disabled={readOnly}>
        <option value="">— Select —</option>
        {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }

  if (type === 'radio' && opts) {
    return (
      <div className="space-y-2">
        {opts.map(o => (
          <label key={o.value} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
            value === o.value ? 'border-primary-400 bg-primary-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          } ${readOnly ? 'cursor-default' : ''}`}>
            <input type="radio" name={question.id} value={o.value} checked={value === o.value}
              onChange={() => !readOnly && onChange(o.value)} disabled={readOnly}
              className="accent-primary-600 w-4 h-4 shrink-0" />
            <span className="text-sm text-slate-700">{o.label}</span>
          </label>
        ))}
      </div>
    );
  }

  if ((type === 'multiselect' || type === 'multi_select') && opts) {
    let selected: string[] = [];
    try { selected = JSON.parse(value || '[]'); } catch { selected = []; }
    const toggle = (val: string) => {
      if (readOnly) return;
      const next = selected.includes(val) ? selected.filter(v => v !== val) : [...selected, val];
      onChange(JSON.stringify(next));
    };
    return (
      <div className="space-y-2">
        {opts.map(o => (
          <label key={o.value} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
            selected.includes(o.value) ? 'border-primary-400 bg-primary-50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          } ${readOnly ? 'cursor-default' : ''}`}>
            <input type="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)}
              disabled={readOnly} className="accent-primary-600 w-4 h-4 shrink-0 rounded" />
            <span className="text-sm text-slate-700">{o.label}</span>
          </label>
        ))}
      </div>
    );
  }

  if (type === 'boolean' || type === 'yes_no') {
    return (
      <div className="flex gap-3">
        {(['yes', 'no'] as const).map(opt => (
          <button key={opt} type="button" disabled={readOnly} onClick={() => onChange(opt)}
            className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-colors capitalize ${
              value === opt ? 'bg-primary-600 border-primary-600 text-white' : 'border-slate-200 text-slate-600 hover:border-primary-300'
            }`}>
            {opt === 'yes' ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
    );
  }

  if (type === 'slider' || type === 'scale') {
    const sMin = validation?.min ?? 1;
    const sMax = validation?.max ?? 10;
    const current = value ? Number(value) : sMin;
    return (
      <div className="space-y-3">
        <input type="range" min={sMin} max={sMax} value={current} disabled={readOnly}
          onChange={e => onChange(e.target.value)} className="w-full accent-primary-600" />
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>{sMin}</span>
          <span className="font-bold text-primary-600 text-base">{value || '—'}</span>
          <span>{sMax}</span>
        </div>
      </div>
    );
  }

  // Rating (star-like 1–5 scale with optional labels)
  if (type === 'rating') {
    const rMin = validation?.min ?? 1;
    const rMax = validation?.max ?? 5;
    const labels = validation?.labels ?? [];
    const selected = value ? Number(value) : 0;
    return (
      <div className="space-y-2">
        <div className="flex gap-2 flex-wrap">
          {Array.from({ length: rMax - rMin + 1 }, (_, i) => rMin + i).map(n => (
            <button key={n} type="button" disabled={readOnly}
              onClick={() => onChange(String(n))}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors min-w-[52px] ${
                selected === n
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : 'border-slate-200 text-slate-600 hover:border-primary-300 hover:bg-primary-50'
              }`}>
              <Star size={13} className={selected === n ? 'fill-white' : 'fill-none'} />
              <span>{n}</span>
              {labels[n - rMin] && (
                <span className="text-[9px] leading-tight text-center opacity-80 max-w-[48px] font-normal">
                  {labels[n - rMin]}
                </span>
              )}
            </button>
          ))}
        </div>
        {selected > 0 && labels[selected - rMin] && (
          <p className="text-xs text-primary-600 font-medium">{selected} — {labels[selected - rMin]}</p>
        )}
      </div>
    );
  }

  // Date input
  if (type === 'date') {
    return (
      <div className="relative">
        <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input type="date" className={`${base} pl-9`} value={value} disabled={readOnly}
          onChange={e => onChange(e.target.value)} />
      </div>
    );
  }

  // File required (visual indicator — actual upload handled externally)
  if (type === 'file_required' || type === 'file') {
    return (
      <div className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${
        value ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50'
      } ${readOnly ? '' : 'cursor-pointer hover:border-primary-300'}`}>
        {value ? (
          <div className="flex items-center justify-center gap-2 text-emerald-600">
            <CheckCircle2 size={16} />
            <span className="text-sm font-semibold">{value}</span>
          </div>
        ) : (
          <>
            <Upload size={18} className="mx-auto text-slate-400 mb-1.5" />
            <p className="text-xs text-slate-500 font-semibold">Document Required</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Upload via the Documents section</p>
            {!readOnly && (
              <button type="button"
                onClick={() => onChange('uploaded')}
                className="mt-2 text-xs text-primary-600 font-semibold hover:text-primary-700">
                Mark as uploaded
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  // Calculated metric (read-only computed display)
  if (type === 'calculated_metric') {
    return (
      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
        <Calculator size={14} className="text-slate-400 shrink-0" />
        <span className="text-sm font-mono text-slate-700 flex-1">{value || 'Auto-calculated from your answers'}</span>
        <span className="text-xs text-slate-400">computed</span>
      </div>
    );
  }

  if (type === 'textarea') {
    return (
      <textarea className={`${base} resize-none`} rows={3} value={value} disabled={readOnly}
        onChange={e => onChange(e.target.value)} placeholder={placeholder ?? 'Enter your response…'} />
    );
  }

  if (type === 'number' || type === 'percentage' || type === 'currency') {
    const prefix = type === 'currency' ? '$' : undefined;
    const suffix = type === 'percentage' ? '%' : undefined;
    return (
      <div className="relative flex items-center">
        {prefix && <span className="absolute left-3 text-sm text-slate-400 pointer-events-none">{prefix}</span>}
        <input type="number" min={min} max={max !== 100 || type !== 'percentage' ? max : undefined}
          step={step ?? (type === 'currency' ? 1 : type === 'percentage' ? 0.1 : 1)}
          className={`${base} ${prefix ? 'pl-7' : ''} ${suffix ? 'pr-8' : ''}`}
          value={value} disabled={readOnly} onChange={e => onChange(e.target.value)}
          placeholder={placeholder ?? `Enter ${type === 'percentage' ? 'a percentage' : type === 'currency' ? 'an amount' : 'a number'}…`} />
        {suffix && <span className="absolute right-3 text-sm text-slate-400 pointer-events-none">{suffix}</span>}
      </div>
    );
  }

  return (
    <input type="text" className={base} value={value} disabled={readOnly}
      onChange={e => onChange(e.target.value)} placeholder={placeholder ?? 'Enter your response…'} />
  );
}

// ─── Empty state ───────────────────────────────────────────────────────────────
function EmptyEngine() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
        <Database size={24} className="text-slate-400" />
      </div>
      <p className="text-sm font-semibold text-slate-700">No questions loaded</p>
      <p className="text-xs text-slate-400 mt-1 max-w-xs">
        Questions load from <code className="bg-slate-100 px-1 rounded">question_bank</code>.
        Check transportation mode and assessment type filters.
      </p>
    </div>
  );
}

// ─── Question card ─────────────────────────────────────────────────────────────
function QuestionCard({ question, answers, saving, readOnly, onAnswer }: {
  question: Question;
  answers: Record<string, { answer_value: string | null }>;
  saving: string | null;
  readOnly: boolean;
  onAnswer: (qId: string, v: string) => void;
}) {
  const ans = answers[question.id]?.answer_value ?? '';
  const isAnswered = !!ans;

  if (!shouldShowQuestion(question, answers)) return null;

  return (
    <div className="space-y-2.5 py-5 border-b border-slate-100 last:border-0">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
            {question.is_required && (
              <span className="text-[10px] font-bold text-red-500">*</span>
            )}
            <label className="text-sm font-semibold text-slate-800 leading-relaxed">
              {question.question_text}
            </label>
          </div>
          {/* Engine badges */}
          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
            {question.ai_analysis_enabled && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-violet-600 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded-full">
                <Bot size={8} />AI Analysis
              </span>
            )}
            {question.is_benchmark_linked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-full">
                <BarChart3 size={8} />Benchmarked
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
          {saving === question.id && (
            <div className="w-3.5 h-3.5 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin" />
          )}
          {isAnswered && saving !== question.id && (
            <CheckCircle2 size={14} className="text-emerald-500" />
          )}
          {!isAnswered && question.is_required && (
            <AlertCircle size={13} className="text-amber-400" />
          )}
        </div>
      </div>

      {question.help_text && (
        <div className="flex items-start gap-1.5 text-xs text-slate-400">
          <HelpCircle size={12} className="shrink-0 mt-0.5" />
          <span>{question.help_text}</span>
        </div>
      )}

      <QuestionInput question={question} value={ans} onChange={v => onAnswer(question.id, v)} readOnly={readOnly} />

      {/* Metadata badges */}
      {(question.related_metric || question.document_required || question.related_document_type || question.benchmark_metric_key) && (
        <div className="flex gap-1.5 flex-wrap pt-0.5">
          {question.benchmark_metric_key && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-blue-50 border border-blue-200 text-blue-500 px-1.5 py-0.5 rounded">
              <BarChart3 size={8} />{question.benchmark_metric_key}
            </span>
          )}
          {question.related_metric && !question.benchmark_metric_key && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-slate-50 border border-slate-200 text-slate-400 px-1.5 py-0.5 rounded">
              <Tag size={8} />{question.related_metric}
            </span>
          )}
          {(question.document_required || question.related_document_type) && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-amber-50 border border-amber-200 text-amber-600 px-1.5 py-0.5 rounded">
              <FileText size={8} />{(question.document_required ?? question.related_document_type)?.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Completion sidebar panel ──────────────────────────────────────────────────
function CompletionPanel({ completion, onJump, activeSectionId }: {
  completion: ReturnType<typeof useQuestionnaireCompletion>;
  onJump: (sectionId: string) => void;
  activeSectionId: string;
}) {
  return (
    <div className="space-y-3">
      {/* Overall progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-700">Overall Progress</p>
          <span className="text-xs font-bold text-primary-600">{completion.overallPct}%</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-primary-600 rounded-full transition-all duration-500"
            style={{ width: `${completion.overallPct}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-50 rounded-lg p-2 text-center">
            <p className="font-bold text-slate-800">{completion.totalAnswered}/{completion.totalQuestions}</p>
            <p className="text-slate-400">Answered</p>
          </div>
          <div className={`rounded-lg p-2 text-center ${completion.requiredRemaining > 0 ? 'bg-amber-50' : 'bg-emerald-50'}`}>
            <p className={`font-bold ${completion.requiredRemaining > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {completion.requiredRemaining}
            </p>
            <p className={completion.requiredRemaining > 0 ? 'text-amber-500' : 'text-emerald-500'}>Required left</p>
          </div>
        </div>
      </div>

      {/* Section completion */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <p className="text-xs font-bold text-slate-700 mb-2">Sections</p>
        {completion.sectionCompletion.map(sc => (
          <button key={sc.sectionId} onClick={() => onJump(sc.sectionId)}
            className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors ${
              sc.sectionId === activeSectionId ? 'bg-primary-50 border border-primary-200' : 'hover:bg-slate-50'
            }`}>
            {sc.done
              ? <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
              : sc.pct > 0
              ? <div className="w-3.5 h-3.5 rounded-full border-2 border-primary-400 shrink-0 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary-400" />
                </div>
              : <Circle size={13} className="text-slate-300 shrink-0" />}
            <span className="flex-1 text-xs font-medium text-slate-700 truncate">{sc.sectionName}</span>
            <span className="text-[10px] text-slate-400 shrink-0">{sc.answered}/{sc.total}</span>
          </button>
        ))}
      </div>

      {/* Missing document alerts */}
      {completion.missingDocumentAlerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5">
            <AlertTriangle size={13} className="text-amber-600" />
            <p className="text-xs font-bold text-amber-700">{completion.missingDocumentAlerts.length} Document{completion.missingDocumentAlerts.length !== 1 ? 's' : ''} Required</p>
          </div>
          {completion.missingDocumentAlerts.slice(0, 3).map(a => (
            <div key={a.questionId} className="flex items-start gap-1.5 text-[10px] text-amber-700">
              <FileText size={9} className="shrink-0 mt-0.5" />
              <span>{a.documentRequired.replace(/_/g, ' ')}</span>
            </div>
          ))}
          {completion.missingDocumentAlerts.length > 3 && (
            <p className="text-[10px] text-amber-500">+{completion.missingDocumentAlerts.length - 3} more</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main engine ───────────────────────────────────────────────────────────────
export function QuestionnaireEngine({ assessmentId, modeId, assessmentType, readOnly = false, onComplete }: Props) {
  const { sections, loading: sectionsLoading } = useQuestionnaireSections(modeId);
  const { questions, loading: questionsLoading } = useQuestionBank(modeId);
  const { answers, saveAnswer } = useAssessmentAnswers(assessmentId);
  const [activeSection, setActiveSection] = useState(0);
  const [saving, setSaving] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);

  const loading = sectionsLoading || questionsLoading;

  const filteredQuestions = assessmentType
    ? questions.filter(q => q.assessment_type === assessmentType || q.assessment_type === 'all')
    : questions;

  const activeSections = sections.filter(s =>
    filteredQuestions.some(q => q.section_id === s.id)
  );

  const getQuestionsForSection = (sectionId: string) =>
    filteredQuestions.filter(q => q.section_id === sectionId).sort((a, b) => a.sort_order - b.sort_order);

  const getVisibleQuestionsForSection = (sectionId: string) =>
    getQuestionsForSection(sectionId).filter(q => shouldShowQuestion(q, answers));

  const getSectionCompletion = (sectionId: string) => {
    const visible = getVisibleQuestionsForSection(sectionId);
    if (visible.length === 0) return { answered: 0, total: 0, done: false };
    const answered = visible.filter(q => answers[q.id]?.answer_value).length;
    return { answered, total: visible.length, done: answered === visible.length };
  };

  const handleAnswer = async (questionId: string, value: string) => {
    setSaving(questionId);
    await saveAnswer(questionId, value);
    setSaving(null);
  };

  const jumpToSection = (sectionId: string) => {
    const idx = activeSections.findIndex(s => s.id === sectionId);
    if (idx !== -1) setActiveSection(idx);
  };

  const completion = useQuestionnaireCompletion(filteredQuestions, sections, answers);

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  if (activeSections.length === 0 || filteredQuestions.length === 0) {
    return <EmptyEngine />;
  }

  const currentSection = activeSections[activeSection];
  const currentQuestions = currentSection ? getQuestionsForSection(currentSection.id) : [];

  return (
    <div className="flex gap-5">
      {/* Main questionnaire */}
      <div className="flex-1 min-w-0 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Progress header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {completion.totalAnswered} of {completion.totalQuestions} answered
              </span>
              {completion.requiredRemaining > 0 && (
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <AlertCircle size={9} />{completion.requiredRemaining} required remaining
                </span>
              )}
              {completion.isComplete && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Sparkles size={9} />All required answered
                </span>
              )}
            </div>
            <span className="text-xs font-bold text-primary-600">{completion.overallPct}%</span>
          </div>
          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-primary-600 rounded-full transition-all duration-500"
              style={{ width: `${completion.overallPct}%` }} />
          </div>
        </div>

        {/* Section tabs */}
        <div className="flex overflow-x-auto gap-1 px-4 py-3 border-b border-slate-100 scrollbar-none">
          {activeSections.map((sec, i) => {
            const { answered, total, done } = getSectionCompletion(sec.id);
            return (
              <button key={sec.id} onClick={() => setActiveSection(i)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  i === activeSection ? 'bg-primary-600 text-white'
                  : done ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}>
                {done ? <CheckCircle2 size={11} /> : <Circle size={11} />}
                {sec.name}
                {total > 0 && <span className="opacity-70">({answered}/{total})</span>}
              </button>
            );
          })}
        </div>

        {/* Section header + questions */}
        <div className="px-6 pt-5 pb-2">
          {currentSection && (
            <div className="mb-4 pb-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">{currentSection.name}</h3>
              {currentSection.description && (
                <p className="text-xs text-slate-400 mt-0.5">{currentSection.description}</p>
              )}
            </div>
          )}

          {currentQuestions.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No questions in this section.</p>
          ) : (
            currentQuestions.map(q => (
              <QuestionCard key={q.id} question={q} answers={answers}
                saving={saving} readOnly={readOnly} onAnswer={handleAnswer} />
            ))
          )}
        </div>

        {/* Navigation */}
        {!readOnly && (
          <div className="px-6 pb-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <button disabled={activeSection === 0} onClick={() => setActiveSection(i => i - 1)}
              className="flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
              <ChevronLeft size={16} />Previous
            </button>
            {activeSection < activeSections.length - 1 ? (
              <button onClick={() => setActiveSection(i => i + 1)}
                className="flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors">
                Next<ChevronRight size={16} />
              </button>
            ) : (
              <button onClick={() => onComplete?.(completion.totalAnswered)}
                disabled={completion.requiredRemaining > 0}
                className="flex items-center gap-1.5 btn-primary text-sm px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed">
                <CheckCircle2 size={14} />
                {completion.requiredRemaining > 0 ? `${completion.requiredRemaining} required remaining` : 'Complete Assessment'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Completion sidebar */}
      {showSidebar && (
        <div className="w-56 xl:w-64 shrink-0 hidden lg:block">
          <CompletionPanel
            completion={completion}
            onJump={jumpToSection}
            activeSectionId={currentSection?.id ?? ''}
          />
        </div>
      )}
    </div>
  );
}

// ─── Standalone single-question renderer ──────────────────────────────────────
export function QuestionRenderer({ question, value, onChange, readOnly = false }: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-800">{question.question_text}</label>
      {question.help_text && <p className="text-xs text-slate-400">{question.help_text}</p>}
      <QuestionInput question={question} value={value} onChange={onChange} readOnly={readOnly} />
    </div>
  );
}
