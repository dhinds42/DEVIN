import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface QualityRun {
  run_id: string;
  scope: string;
  scope_value: string | null;
  status: 'running' | 'completed' | 'failed';
  records_checked: number;
  issues_found: number;
  approved_count: number;
  needs_review_count: number;
  rejected_count: number;
  avg_confidence: number | null;
  avg_quality: number | null;
  avg_completeness: number | null;
  avg_reliability: number | null;
  run_by: string | null;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  duration: string | null;
}

export interface QualityIssue {
  id: string;
  run_id: string;
  staging_id: string;
  check_type: CheckType;
  severity: 'critical' | 'warning' | 'info';
  field_name: string | null;
  issue_description: string;
  suggested_action: string | null;
  auto_correctable: boolean;
  duplicate_of_id: string | null;
  output_decision: 'approved' | 'needs_review' | 'rejected';
  resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  // joined from staging
  metric_name?: string;
  source_name?: string;
  report_year?: number | null;
}

export interface QualityScore {
  run_id: string;
  staging_id: string;
  confidence_score: number;
  quality_score: number;
  completeness_score: number;
  reliability_score: number;
  issue_count: number;
  critical_count: number;
  output_decision: 'approved' | 'needs_review' | 'rejected';
  // joined from staging
  metric_name?: string;
  source_name?: string;
  report_year?: number | null;
  unit?: string | null;
  transportation_mode?: string | null;
}

export interface CheckSummary {
  run_id: string;
  check_type: CheckType;
  total_issues: number;
  critical_count: number;
  warning_count: number;
  info_count: number;
  resolved_count: number;
  rejected_count: number;
  needs_review_count: number;
  approved_count: number;
}

export type CheckType =
  | 'duplicate_record'
  | 'missing_values'
  | 'invalid_unit'
  | 'outlier'
  | 'stale_benchmark'
  | 'invalid_date_range'
  | 'missing_source_reference';

export const CHECK_TYPE_META: Record<CheckType, { label: string; description: string }> = {
  duplicate_record:        { label: 'Duplicate Records',        description: 'Same metric + source + year found more than once' },
  missing_values:          { label: 'Missing Values',           description: 'Required fields are empty or null' },
  invalid_unit:            { label: 'Invalid Units',            description: 'Non-standard unit of measurement detected' },
  outlier:                 { label: 'Outliers',                 description: 'Value deviates >3σ from the mean for that metric' },
  stale_benchmark:         { label: 'Stale Benchmarks',         description: 'Report year is more than 3 years old' },
  invalid_date_range:      { label: 'Incorrect Date Ranges',    description: 'Future years or pre-1980 report years detected' },
  missing_source_reference:{ label: 'Missing Source Reference', description: 'Record has no linked benchmark source entry' },
};

export function useBenchmarkDataQualityEngine() {
  const [runs, setRuns]               = useState<QualityRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [issues, setIssues]           = useState<QualityIssue[]>([]);
  const [scores, setScores]           = useState<QualityScore[]>([]);
  const [checkSummary, setCheckSummary] = useState<CheckSummary[]>([]);
  const [loading, setLoading]         = useState(true);
  const [running, setRunning]         = useState(false);
  const [resolving, setResolving]     = useState(false);

  const loadRuns = useCallback(async () => {
    const { data } = await supabase
      .from('benchmark_quality_run_detail')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(50);
    const rows = (data ?? []) as QualityRun[];
    setRuns(rows);
    if (rows.length && !selectedRunId) setSelectedRunId(rows[0].run_id);
    setLoading(false);
  }, [selectedRunId]);

  useEffect(() => { loadRuns(); }, [loadRuns]);

  const loadRunDetail = useCallback(async (runId: string) => {
    const [issueRes, scoreRes, summaryRes] = await Promise.all([
      supabase
        .from('benchmark_quality_issues')
        .select('*, benchmark_import_staging!inner(metric_name, source_name, report_year)')
        .eq('run_id', runId)
        .order('severity', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('benchmark_quality_scores')
        .select('*, benchmark_import_staging!inner(metric_name, source_name, report_year, unit, transportation_mode)')
        .eq('run_id', runId)
        .order('quality_score', { ascending: true }),
      supabase
        .from('benchmark_quality_check_summary')
        .select('*')
        .eq('run_id', runId),
    ]);

    const flatIssues: QualityIssue[] = (issueRes.data ?? []).map((r: Record<string, unknown>) => {
      const staging = r.benchmark_import_staging as Record<string, unknown> | null;
      return {
        ...(r as unknown as QualityIssue),
        metric_name: (staging?.metric_name as string) ?? undefined,
        source_name: (staging?.source_name as string) ?? undefined,
        report_year: (staging?.report_year as number | null) ?? undefined,
      };
    });

    const flatScores: QualityScore[] = (scoreRes.data ?? []).map((r: Record<string, unknown>) => {
      const staging = r.benchmark_import_staging as Record<string, unknown> | null;
      return {
        ...(r as unknown as QualityScore),
        metric_name: (staging?.metric_name as string) ?? undefined,
        source_name: (staging?.source_name as string) ?? undefined,
        report_year: (staging?.report_year as number | null) ?? undefined,
        unit:        (staging?.unit as string | null) ?? undefined,
        transportation_mode: (staging?.transportation_mode as string | null) ?? undefined,
      };
    });

    setIssues(flatIssues);
    setScores(flatScores);
    setCheckSummary((summaryRes.data ?? []) as CheckSummary[]);
  }, []);

  useEffect(() => {
    if (selectedRunId) loadRunDetail(selectedRunId);
  }, [selectedRunId, loadRunDetail]);

  const triggerRun = useCallback(async (scope: 'all' | 'source' | 'upload' = 'all', scopeValue?: string) => {
    setRunning(true);
    try {
      const { data, error } = await supabase.rpc('run_data_quality_engine', {
        p_scope:       scope,
        p_scope_value: scopeValue ?? null,
        p_run_by:      'admin',
      });
      if (error) throw error;
      const newRunId = data as string;
      await loadRuns();
      setSelectedRunId(newRunId);
    } catch (err) {
      console.error('Quality engine run failed:', err);
    } finally {
      setRunning(false);
    }
  }, [loadRuns]);

  const resolveIssue = useCallback(async (issueId: string, resolvedBy = 'admin') => {
    setResolving(true);
    await supabase
      .from('benchmark_quality_issues')
      .update({ resolved: true, resolved_by: resolvedBy, resolved_at: new Date().toISOString() })
      .eq('id', issueId);
    if (selectedRunId) await loadRunDetail(selectedRunId);
    setResolving(false);
  }, [selectedRunId, loadRunDetail]);

  const resolveAll = useCallback(async (checkType?: CheckType) => {
    setResolving(true);
    if (!selectedRunId) { setResolving(false); return; }
    const query = supabase
      .from('benchmark_quality_issues')
      .update({ resolved: true, resolved_by: 'admin', resolved_at: new Date().toISOString() })
      .eq('run_id', selectedRunId)
      .eq('resolved', false);
    if (checkType) query.eq('check_type', checkType);
    await query;
    await loadRunDetail(selectedRunId);
    setResolving(false);
  }, [selectedRunId, loadRunDetail]);

  const applyDecisionsToStaging = useCallback(async (runId: string) => {
    setRunning(true);
    const { data: scoreData } = await supabase
      .from('benchmark_quality_scores')
      .select('staging_id, output_decision')
      .eq('run_id', runId);

    if (scoreData && scoreData.length > 0) {
      const approved    = scoreData.filter(s => s.output_decision === 'approved').map(s => s.staging_id);
      const needsReview = scoreData.filter(s => s.output_decision === 'needs_review').map(s => s.staging_id);
      const rejected    = scoreData.filter(s => s.output_decision === 'rejected').map(s => s.staging_id);

      if (approved.length)    await supabase.from('benchmark_import_staging').update({ review_status: 'approved'     }).in('id', approved);
      if (needsReview.length) await supabase.from('benchmark_import_staging').update({ review_status: 'needs_review' }).in('id', needsReview);
      if (rejected.length)    await supabase.from('benchmark_import_staging').update({ review_status: 'rejected'     }).in('id', rejected);
    }
    setRunning(false);
    await loadRuns();
  }, [loadRuns]);

  const selectedRun = runs.find(r => r.run_id === selectedRunId) ?? null;

  const stats = {
    totalRuns:    runs.length,
    latestStatus: runs[0]?.status ?? null,
    totalIssues:  issues.length,
    criticalCount: issues.filter(i => i.severity === 'critical').length,
    warningCount:  issues.filter(i => i.severity === 'warning').length,
    resolvedCount: issues.filter(i => i.resolved).length,
    approvedScores:    scores.filter(s => s.output_decision === 'approved').length,
    needsReviewScores: scores.filter(s => s.output_decision === 'needs_review').length,
    rejectedScores:    scores.filter(s => s.output_decision === 'rejected').length,
  };

  return {
    runs, selectedRunId, selectedRun, issues, scores, checkSummary,
    loading, running, resolving,
    stats,
    setSelectedRunId,
    triggerRun, resolveIssue, resolveAll, applyDecisionsToStaging,
    refresh: loadRuns,
  };
}
