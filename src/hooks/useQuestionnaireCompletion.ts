import { useMemo } from 'react';
import type { Question, QuestionSection } from './useEngineData';

interface AnswerMap {
  [questionId: string]: { answer_value: string | null };
}

interface CategoryCompletion {
  category: string;
  label: string;
  total: number;
  answered: number;
  required: number;
  requiredAnswered: number;
  pct: number;
  done: boolean;
}

interface SectionCompletion {
  sectionId: string;
  sectionName: string;
  total: number;
  answered: number;
  required: number;
  requiredAnswered: number;
  pct: number;
  done: boolean;
}

interface MissingDocumentAlert {
  questionId: string;
  questionText: string;
  documentRequired: string;
  category: string;
}

interface CompletionSummary {
  totalQuestions: number;
  totalAnswered: number;
  totalRequired: number;
  totalRequiredAnswered: number;
  overallPct: number;
  isComplete: boolean;
  requiredRemaining: number;
  categoryCompletion: CategoryCompletion[];
  sectionCompletion: SectionCompletion[];
  missingDocumentAlerts: MissingDocumentAlert[];
  unansweredRequired: Question[];
}

function shouldShow(
  q: Question,
  answers: AnswerMap,
): boolean {
  type Rule = { field: string; operator: string; value: unknown };
  const logic = (q.conditional_logic_json as { showIf?: Rule } | null)
    ?? (q.validation as { showIf?: Rule } | null);
  if (!logic?.showIf) return true;
  const { field, operator, value } = logic.showIf;
  const fieldVal = answers[field]?.answer_value ?? null;
  switch (operator) {
    case 'eq': return String(fieldVal) === String(value);
    case 'neq': return String(fieldVal) !== String(value);
    case 'gt': return fieldVal !== null && Number(fieldVal) > Number(value);
    case 'lt': return fieldVal !== null && Number(fieldVal) < Number(value);
    case 'includes': try { const p = JSON.parse(fieldVal ?? '[]'); return Array.isArray(p) && p.includes(value); } catch { return false; }
    case 'in': return Array.isArray(value) && (value as string[]).map(String).includes(String(fieldVal));
    default: return true;
  }
}

const CATEGORY_LABELS: Record<string, string> = {
  company_profile: 'Company Profile',
  financial_health: 'Financial Health',
  operations: 'Operations',
  fleet_management: 'Fleet & Assets',
  safety: 'Safety',
  compliance: 'Compliance',
  workforce: 'Workforce',
  technology: 'Technology',
  customer_performance: 'Customer Performance',
  growth_readiness: 'Growth Readiness',
  profitability_intelligence: 'Profitability Intelligence',
  leadership: 'Leadership',
  business_resilience: 'Business Resilience',
  benchmark_awareness: 'Benchmark Awareness',
  industry_position: 'Industry Position',
  strategic_risk: 'Strategic Risk',
  sustainability: 'Sustainability',
  mode_specific: 'Mode-Specific',
};

export function useQuestionnaireCompletion(
  questions: Question[],
  sections: QuestionSection[],
  answers: AnswerMap,
): CompletionSummary {
  return useMemo(() => {
    const visible = questions.filter(q => shouldShow(q, answers));

    const totalQuestions = visible.length;
    const totalAnswered = visible.filter(q => !!answers[q.id]?.answer_value).length;
    const totalRequired = visible.filter(q => q.is_required).length;
    const totalRequiredAnswered = visible.filter(q => q.is_required && !!answers[q.id]?.answer_value).length;
    const requiredRemaining = totalRequired - totalRequiredAnswered;
    const overallPct = totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;
    const isComplete = requiredRemaining === 0 && totalAnswered > 0;

    // Per-category completion
    const categoryMap = new Map<string, { qs: Question[] }>();
    visible.forEach(q => {
      const cat = q.category ?? 'general';
      if (!categoryMap.has(cat)) categoryMap.set(cat, { qs: [] });
      categoryMap.get(cat)!.qs.push(q);
    });
    const categoryCompletion: CategoryCompletion[] = Array.from(categoryMap.entries()).map(([cat, { qs }]) => {
      const answered = qs.filter(q => !!answers[q.id]?.answer_value).length;
      const required = qs.filter(q => q.is_required).length;
      const reqAnswered = qs.filter(q => q.is_required && !!answers[q.id]?.answer_value).length;
      const pct = qs.length > 0 ? Math.round((answered / qs.length) * 100) : 0;
      return {
        category: cat,
        label: CATEGORY_LABELS[cat] ?? cat.replace(/_/g, ' '),
        total: qs.length,
        answered,
        required,
        requiredAnswered: reqAnswered,
        pct,
        done: pct === 100,
      };
    });

    // Per-section completion
    const sectionMap = new Map<string, { sec: QuestionSection; qs: Question[] }>();
    sections.forEach(s => sectionMap.set(s.id, { sec: s, qs: [] }));
    visible.forEach(q => {
      if (q.section_id && sectionMap.has(q.section_id)) {
        sectionMap.get(q.section_id)!.qs.push(q);
      }
    });
    const sectionCompletion: SectionCompletion[] = Array.from(sectionMap.values())
      .filter(({ qs }) => qs.length > 0)
      .map(({ sec, qs }) => {
        const answered = qs.filter(q => !!answers[q.id]?.answer_value).length;
        const required = qs.filter(q => q.is_required).length;
        const reqAnswered = qs.filter(q => q.is_required && !!answers[q.id]?.answer_value).length;
        const pct = qs.length > 0 ? Math.round((answered / qs.length) * 100) : 0;
        return {
          sectionId: sec.id,
          sectionName: sec.name,
          total: qs.length,
          answered,
          required,
          requiredAnswered: reqAnswered,
          pct,
          done: pct === 100,
        };
      });

    // Missing document alerts
    const missingDocumentAlerts: MissingDocumentAlert[] = visible
      .filter(q => q.document_required && !answers[q.id]?.answer_value)
      .map(q => ({
        questionId: q.id,
        questionText: q.question_text,
        documentRequired: q.document_required!,
        category: q.category ?? 'general',
      }));

    // Unanswered required questions
    const unansweredRequired = visible.filter(q => q.is_required && !answers[q.id]?.answer_value);

    return {
      totalQuestions,
      totalAnswered,
      totalRequired,
      totalRequiredAnswered,
      overallPct,
      isComplete,
      requiredRemaining,
      categoryCompletion,
      sectionCompletion,
      missingDocumentAlerts,
      unansweredRequired,
    };
  }, [questions, sections, answers]);
}

export type { CompletionSummary, CategoryCompletion, SectionCompletion, MissingDocumentAlert };
