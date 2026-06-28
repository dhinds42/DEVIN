import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface BenchmarkMetricSummary {
  id: string;
  metric_name: string;
  metric_code: string | null;
  unit: string | null;
  category: string | null;
}

export interface BenchmarkRange {
  id: string;
  metric_id: string;
  zone: string;
  min_value: number | null;
  max_value: number | null;
  transportation_mode: string | null;
}

export function useBenchmarkRanges() {
  const [ranges, setRanges] = useState<BenchmarkRange[]>([]);
  const [metrics, setMetrics] = useState<BenchmarkMetricSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [mRes, rRes] = await Promise.all([
      supabase
        .from('benchmark_metrics')
        .select('id, metric_name, metric_code, unit, category:benchmark_categories(category_name)')
        .order('metric_name'),
      supabase.from('benchmark_ranges').select('*'),
    ]);
    const rawMetrics = (mRes.data ?? []) as Array<Record<string, unknown>>;
    setMetrics(rawMetrics.map(m => ({
      id: m.id as string,
      metric_name: m.metric_name as string,
      metric_code: m.metric_code as string | null,
      unit: m.unit as string | null,
      category: (m.category as Record<string, unknown> | null)?.category_name as string | null,
    })));
    setRanges((rRes.data ?? []) as BenchmarkRange[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { ranges, metrics, loading, refresh: load };
}
