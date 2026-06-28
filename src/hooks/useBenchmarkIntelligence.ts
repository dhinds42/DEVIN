import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface TrendPoint {
  period_date: string;
  period_year: number;
  period_quarter: number;
  percentile_25: number;
  percentile_50: number;
  percentile_75: number;
  percentile_90: number;
  sample_size: number | null;
}

export interface TrendMeta {
  metricId: string;
  metricName: string;
  unit: string | null;
  category: string | null;
}

export function useTrendAnalysis(metricId: string | null) {
  const [points, setPoints] = useState<TrendPoint[]>([]);
  const [meta, setMeta] = useState<TrendMeta | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!metricId) { setPoints([]); setMeta(null); return; }
    setLoading(true);
    const [histRes, metRes] = await Promise.all([
      supabase
        .from('benchmark_history')
        .select('period_year, period_quarter, percentile_25, percentile_50, percentile_75, percentile_90, sample_size')
        .eq('metric_id', metricId)
        .eq('status', 'active')
        .order('period_year')
        .order('period_quarter'),
      supabase
        .from('benchmark_metrics')
        .select('metric_name, unit, category:benchmark_categories(category_name)')
        .eq('id', metricId)
        .maybeSingle(),
    ]);
    const rows = (histRes.data ?? []) as TrendPoint[];
    setPoints(rows.map(r => ({ ...r, period_date: `Q${r.period_quarter} ${r.period_year}` })));
    if (metRes.data) {
      const m = metRes.data as Record<string, unknown>;
      setMeta({
        metricId,
        metricName: m.metric_name as string,
        unit: m.unit as string | null,
        category: (m.category as Record<string, unknown> | null)?.category_name as string | null,
      });
    }
    setLoading(false);
  }, [metricId]);

  useEffect(() => { load(); }, [load]);

  const yoy = points.length >= 2
    ? ((points[points.length - 1].percentile_50 - points[0].percentile_50) / points[0].percentile_50 * 100).toFixed(1)
    : null;
  const latest = points[points.length - 1] ?? null;
  const prior  = points[points.length - 2] ?? null;
  const qoq = latest && prior
    ? ((latest.percentile_50 - prior.percentile_50) / prior.percentile_50 * 100).toFixed(1)
    : null;

  return { points, meta, loading, yoy, qoq, latest, refresh: load };
}

export interface IndustryRanking {
  transportation_mode: string;
  period_date: string;
  composite_score: number;
  sample_size: number | null;
  methodology_version: string;
  rank?: number;
}

export function useIndustryRankings() {
  const [indexScores, setIndexScores] = useState<IndustryRanking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('index_scores')
      .select('transportation_mode, period_date, composite_score, sample_size, methodology_version')
      .eq('published', true)
      .order('period_date', { ascending: false })
      .order('composite_score', { ascending: false });
    const rows = (data ?? []) as IndustryRanking[];
    setIndexScores(rows);
    const periods = [...new Set(rows.map(r => r.period_date))];
    if (!selectedPeriod && periods[0]) setSelectedPeriod(periods[0]);
    setLoading(false);
  }, [selectedPeriod]);

  useEffect(() => { load(); }, [load]);

  const periods = [...new Set(indexScores.map(r => r.period_date))].sort().reverse();
  const filtered = indexScores
    .filter(r => r.period_date === (selectedPeriod || periods[0]))
    .map((r, i) => ({ ...r, rank: i + 1 }));

  return { rankings: filtered, indexScores, periods, selectedPeriod, setSelectedPeriod, loading, refresh: load };
}

export interface DataQualityCheck {
  id: string;
  source_id: string | null;
  metric_id: string | null;
  check_type: string;
  result: string;
  issue_found: string | null;
  severity: string;
  recommended_action: string | null;
  auto_correctable: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  source?: { source_name: string } | null;
  metric?: { metric_name: string } | null;
}

export function useDataQualityReview() {
  const [checks, setChecks] = useState<DataQualityCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('data_quality_checks')
      .select('*, source:data_source_catalog(source_name), metric:benchmark_metrics(metric_name)')
      .order('severity')
      .order('created_at', { ascending: false });
    setChecks((data ?? []) as DataQualityCheck[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const markReviewed = useCallback(async (id: string, userId: string) => {
    setSaving(true);
    await supabase.from('data_quality_checks')
      .update({ reviewed_by: userId, reviewed_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    await load();
  }, [load]);

  const create = useCallback(async (payload: Partial<DataQualityCheck>) => {
    setSaving(true);
    const { error } = await supabase.from('data_quality_checks').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const critical   = checks.filter(c => c.severity === 'critical' && !c.reviewed_at).length;
  const warnings   = checks.filter(c => c.severity === 'warning'  && !c.reviewed_at).length;
  const unreviewed = checks.filter(c => !c.reviewed_at).length;

  return { checks, critical, warnings, unreviewed, loading, saving, markReviewed, create, refresh: load };
}
