import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface CategoryScore {
  category: string;
  label: string;
  score: number;
  weight_pct: number;
  risk_level: string;
  summary: string;
}

export interface RiskHeatMapEntry {
  category: string;
  label: string;
  risk_level: 'critical' | 'high' | 'medium' | 'low';
  impact: 'high' | 'medium' | 'low';
  likelihood: 'high' | 'medium' | 'low';
  description: string;
}

export interface BenchmarkCatItem {
  category: string;
  label: string;
  client_score: number;
  benchmark_score: number;
  variance: number;
  gap_priority: string;
}

export interface TopRisk {
  rank: number;
  title: string;
  category: string;
  severity: 'critical' | 'high' | 'medium';
  description: string;
  potential_impact: string;
  mitigation: string;
}

export interface TopOpportunity {
  rank: number;
  title: string;
  category: string;
  potential_value: string;
  description: string;
  quick_win: boolean;
  timeframe: string;
}

export interface PlanItem {
  priority: number;
  action: string;
  category: string;
  owner?: string;
  expected_outcome: string;
  dependencies?: string[];
  effort: 'low' | 'medium' | 'high';
  kpi: string;
}

export interface RoadmapQuarter {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  theme: string;
  initiatives: { title: string; description: string; expected_outcome: string; category: string }[];
}

export interface ReportData {
  executive_summary: {
    headline: string;
    overall_health_statement: string;
    key_strengths: string[];
    critical_concerns: string[];
    primary_opportunity: string;
    financial_impact_estimate: string;
  };
  tbhi_score: {
    overall_score: number;
    risk_level: string;
    percentile: number;
    score_interpretation: string;
    completion_pct: number;
    score_trend: string;
  };
  category_scores: CategoryScore[];
  risk_heat_map: RiskHeatMapEntry[];
  benchmark_comparison: {
    summary: string;
    overall_variance: number;
    percentile: number;
    above_benchmark: string[];
    below_benchmark: string[];
    categories: BenchmarkCatItem[];
  };
  top_risks: TopRisk[];
  top_opportunities: TopOpportunity[];
  plan_30_day: PlanItem[];
  plan_90_day: PlanItem[];
  roadmap_12_month: RoadmapQuarter[];
  generated_at: string;
  organization_name: string;
  transportation_mode: string;
  confidence_score: number;
}

export interface HealthReport {
  id: string;
  assessment_id: string;
  organization_id: string;
  title: string | null;
  transportation_mode: string | null;
  report_data: ReportData;
  status: string;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
}

export function useHealthReport(assessmentId: string | null) {
  const [report, setReport] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!assessmentId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('reports')
      .select('*')
      .eq('assessment_id', assessmentId)
      .eq('report_type', 'health_check')
      .eq('status', 'ready')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setReport(data as HealthReport | null);
    setLoading(false);
  }, [assessmentId]);

  useEffect(() => { load(); }, [load]);

  const generate = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!assessmentId) return { success: false, error: 'No assessment ID' };
    setGenerating(true);
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('report-generator', {
        body: { assessmentId },
      });
      if (fnErr) throw fnErr;
      if (!data?.success) throw new Error(data?.error ?? 'Report generation failed');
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

  return { report, loading, generating, error, generate, refresh: load };
}

export function useOrgReports(organizationId: string | null) {
  const [reports, setReports] = useState<HealthReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!organizationId) { setLoading(false); return; }
    supabase
      .from('reports')
      .select('id, assessment_id, title, transportation_mode, status, created_at, updated_at, approved_at')
      .eq('organization_id', organizationId)
      .eq('report_type', 'health_check')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setReports((data ?? []) as HealthReport[]);
        setLoading(false);
      });
  }, [organizationId]);

  return { reports, loading };
}
