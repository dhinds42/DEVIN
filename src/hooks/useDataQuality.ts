import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { INTAKE_SECTIONS, IntakeSection } from '../pages/assessment/intakeDefinitions';

export interface SectionQuality {
  key: string;
  title: string;
  answered: number;
  total: number;
  required_answered: number;
  required_total: number;
  completeness_pct: number;
  quality_score: number;
  issues: string[];
}

export interface DataQualityResult {
  assessment_id: string;
  overall_score: number;
  completeness_pct: number;
  sections: SectionQuality[];
  issues: { severity: 'critical' | 'warning' | 'info'; field: string; section: string; message: string }[];
  recommendations: string[];
  calculated_at: string;
}

interface AssessmentRow {
  id: string;
  organization_id: string;
  status: string;
  created_at: string;
  organizations?: { name?: string };
}

export function useDataQuality(organizationId: string | null) {
  const [assessments, setAssessments] = useState<AssessmentRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<DataQualityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);

  const loadAssessments = useCallback(async () => {
    if (!organizationId) { setLoading(false); return; }
    const { data } = await supabase
      .from('assessments')
      .select('id, organization_id, status, created_at, organizations(name)')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });
    setAssessments((data ?? []) as AssessmentRow[]);
    if (data?.length && !selectedId) setSelectedId(data[0].id);
    setLoading(false);
  }, [organizationId, selectedId]);

  useEffect(() => { loadAssessments(); }, [loadAssessments]);

  const computeQuality = useCallback(async (assessmentId: string): Promise<DataQualityResult | null> => {
    setComputing(true);

    const { data: existing } = await supabase
      .from('data_quality_results')
      .select('*')
      .eq('assessment_id', assessmentId)
      .maybeSingle();

    if (existing) {
      const r: DataQualityResult = {
        assessment_id: existing.assessment_id,
        overall_score: Number(existing.overall_score),
        completeness_pct: Number(existing.completeness_pct),
        sections: existing.section_scores as SectionQuality[],
        issues: existing.issues as DataQualityResult['issues'],
        recommendations: existing.recommendations as string[],
        calculated_at: existing.calculated_at,
      };
      setResult(r);
      setComputing(false);
      return r;
    }

    const { data: intake } = await supabase
      .from('intake_submissions')
      .select('section_data')
      .eq('assessment_id', assessmentId)
      .maybeSingle();

    const sectionData = (intake?.section_data ?? {}) as Record<string, Record<string, unknown>>;

    const sections: SectionQuality[] = INTAKE_SECTIONS.map((section: IntakeSection) => {
      const data = sectionData[section.key] ?? {};
      const required = section.questions.filter(q => q.required);
      const answered = section.questions.filter(q => {
        const v = data[q.id];
        return v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);
      });
      const requiredAnswered = required.filter(q => {
        const v = data[q.id];
        return v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);
      });

      const completeness = section.questions.length > 0 ? (answered.length / section.questions.length) * 100 : 0;
      const requiredCompleteness = required.length > 0 ? (requiredAnswered.length / required.length) * 100 : 100;
      const quality_score = (completeness * 0.4 + requiredCompleteness * 0.6);

      const issues: string[] = [];
      required.forEach(q => {
        const v = data[q.id];
        if (v === undefined || v === null || v === '') {
          issues.push(`Missing required field: ${q.label}`);
        }
      });

      return {
        key: section.key,
        title: section.title,
        answered: answered.length,
        total: section.questions.length,
        required_answered: requiredAnswered.length,
        required_total: required.length,
        completeness_pct: Math.round(completeness),
        quality_score: Math.round(quality_score),
        issues,
      };
    });

    const totalQ = sections.reduce((s, sec) => s + sec.total, 0);
    const answeredQ = sections.reduce((s, sec) => s + sec.answered, 0);
    const completeness_pct = totalQ > 0 ? Math.round((answeredQ / totalQ) * 100) : 0;
    const overall_score = Math.round(sections.reduce((s, sec) => s + sec.quality_score, 0) / sections.length);

    const allIssues: DataQualityResult['issues'] = sections.flatMap(sec =>
      sec.issues.map(msg => ({
        severity: 'warning' as const,
        field: msg,
        section: sec.title,
        message: msg,
      }))
    );

    const recommendations: string[] = [];
    sections.filter(s => s.quality_score < 70).forEach(s => {
      recommendations.push(`Complete ${s.title} section — ${s.required_total - s.required_answered} required fields missing`);
    });
    if (completeness_pct < 80) recommendations.push('Overall completion is below 80% — low completion reduces TBHI score accuracy');
    if (allIssues.length === 0) recommendations.push('Data quality is excellent — all required fields are complete');

    const qResult: DataQualityResult = {
      assessment_id: assessmentId,
      overall_score,
      completeness_pct,
      sections,
      issues: allIssues,
      recommendations,
      calculated_at: new Date().toISOString(),
    };

    // Persist result
    const { data: orgData } = await supabase.from('assessments').select('organization_id').eq('id', assessmentId).single();
    if (orgData) {
      await supabase.from('data_quality_results').upsert({
        assessment_id: assessmentId,
        organization_id: orgData.organization_id,
        overall_score,
        completeness_pct,
        section_scores: sections,
        issues: allIssues,
        recommendations,
        calculated_at: new Date().toISOString(),
      }, { onConflict: 'assessment_id' });
    }

    setResult(qResult);
    setComputing(false);
    return qResult;
  }, []);

  useEffect(() => {
    if (selectedId) computeQuality(selectedId);
  }, [selectedId, computeQuality]);

  return {
    assessments, selectedId, result,
    loading, computing,
    setSelectedId, computeQuality,
  };
}
