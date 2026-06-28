import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface CategoryComparison {
  category: string;
  label: string;
  client_score: number;
  benchmark_score: number;
  variance: number;
  percentile: number;
  risk_level: string;
  gap_priority: 'critical' | 'high' | 'medium' | 'low';
  revenue_impact_pct: number;
  impact_description: string;
  findings: string[];
  recommendations: string[];
}

export interface PriorityRec {
  rank: number;
  category: string;
  action: string;
  estimated_impact: string;
  timeframe: string;
  effort: 'low' | 'medium' | 'high';
  roi_estimate: string;
}

export interface ComparisonData {
  overall_variance: number;
  overall_percentile: number;
  priority_impact_summary: string;
  categories: CategoryComparison[];
  top_findings: string[];
  priority_recommendations: PriorityRec[];
  benchmark_notes: string;
  confidence_score: number;
}

export interface BenchmarkComparison {
  id: string;
  assessment_id: string;
  overall_score: number | null;
  overall_variance: number | null;
  overall_percentile: number | null;
  overall_risk_level: string | null;
  comparison_data: ComparisonData;
  ai_confidence_score: number | null;
  status: string;
  generated_at: string;
}

export function useBenchmarkComparison(assessmentId: string | null) {
  const [comparison, setComparison] = useState<BenchmarkComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!assessmentId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('benchmark_comparisons')
      .select('*')
      .eq('assessment_id', assessmentId)
      .neq('status', 'archived')
      .order('generated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setComparison(data as BenchmarkComparison | null);
    setLoading(false);
  }, [assessmentId]);

  useEffect(() => { load(); }, [load]);

  const generate = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!assessmentId) return { success: false, error: 'No assessment ID' };
    setGenerating(true);
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('benchmark-comparison', {
        body: { assessmentId },
      });
      if (fnErr) throw fnErr;
      if (!data?.success) throw new Error(data?.error ?? 'Generation failed');
      await load();
      return { success: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setGenerating(false);
    }
  }, [assessmentId, load]);

  return { comparison, loading, generating, error, generate, refresh: load };
}
