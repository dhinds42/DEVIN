import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useTrendAnalysis } from './useBenchmarkIntelligence';

export { useTrendAnalysis };

export interface MetricOption {
  id: string;
  metric_name: string;
  category: string | null;
}

export function useBenchmarkMetricList() {
  const [metrics, setMetrics] = useState<MetricOption[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('benchmark_metrics')
      .select('id, metric_name, category:benchmark_categories(category_name)')
      .order('metric_name');
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    setMetrics(rows.map(m => ({
      id: m.id as string,
      metric_name: m.metric_name as string,
      category: (m.category as Record<string, unknown> | null)?.category_name as string | null,
    })));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { metrics, loading };
}
