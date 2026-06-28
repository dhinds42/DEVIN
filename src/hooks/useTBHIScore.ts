import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  calculateTBHIScore,
  buildScoreInsertRows,
  getRiskBand,
  TBHIScoreResult,
  CategoryScoreResult,
  TBHICategory,
} from '../services/scoringEngine';
import { FormData } from '../pages/assessment/intakeDefinitions';

interface UseTBHIScoreOptions {
  assessmentId: string | null;
  organizationId: string | null;
}

interface UseTBHIScore {
  result: TBHIScoreResult | null;
  loading: boolean;
  computing: boolean;
  computeAndSave: (formData: FormData) => Promise<TBHIScoreResult>;
  loadExisting: () => Promise<void>;
}

export function useTBHIScore({ assessmentId, organizationId }: UseTBHIScoreOptions): UseTBHIScore {
  const [result, setResult] = useState<TBHIScoreResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [computing, setComputing] = useState(false);

  const loadExisting = useCallback(async () => {
    if (!assessmentId) return;
    setLoading(true);

    const { data } = await supabase
      .from('tbhi_scores')
      .select('*')
      .eq('assessment_id', assessmentId)
      .eq('status', 'active')
      .order('calculated_at', { ascending: false });

    if (!data || data.length === 0) { setLoading(false); return; }

    const overall = data.find(r => r.is_overall);
    const catRows = data.filter(r => !r.is_overall);
    if (!overall) { setLoading(false); return; }

    const categories: CategoryScoreResult[] = catRows.map(r => ({
      category: r.category as TBHICategory,
      label: r.category as string,
      rawScore: Number(r.raw_score),
      weight: Number(r.weight),
      weightedScore: Number(r.weighted_score),
      riskLevel: r.risk_level,
      questionsAnswered: r.questions_answered,
      questionsTotal: r.questions_total,
      coveragePct: r.questions_total > 0 ? Math.round((r.questions_answered / r.questions_total) * 100) : 0,
      details: (r.calculation_details as { details?: [] })?.details ?? [],
    }));

    const score = Number(overall.overall_score);
    setResult({
      overallScore: score,
      riskLevel: overall.risk_level,
      riskBand: getRiskBand(score),
      categories,
      calculatedAt: overall.calculated_at,
      completionPct: (overall.calculation_details as { completionPct?: number })?.completionPct ?? 0,
    });
    setLoading(false);
  }, [assessmentId]);

  useEffect(() => { loadExisting(); }, [loadExisting]);

  const computeAndSave = useCallback(async (formData: FormData): Promise<TBHIScoreResult> => {
    setComputing(true);
    const scoreResult = calculateTBHIScore(formData);
    setResult(scoreResult);

    if (assessmentId && organizationId) {
      await supabase
        .from('tbhi_scores')
        .update({ status: 'superseded' })
        .eq('assessment_id', assessmentId)
        .eq('status', 'active');

      const rows = buildScoreInsertRows(scoreResult, assessmentId, organizationId);
      await supabase.from('tbhi_scores').insert(rows);

      await supabase
        .from('assessments')
        .update({ overall_score: scoreResult.overallScore })
        .eq('id', assessmentId);
    }

    setComputing(false);
    return scoreResult;
  }, [assessmentId, organizationId]);

  return { result, loading, computing, computeAndSave, loadExisting };
}
