import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { BenchmarkHistory, BenchmarkCategory, BenchmarkMetric, BenchmarkRange } from '../types';

export interface BenchmarkHistoryRow extends BenchmarkHistory {
  metric?: BenchmarkMetric & {
    benchmark_category?: BenchmarkCategory & { benchmark_source?: { name: string; code: string } };
  };
}

export function useBenchmarkHistory(filters?: { metricId?: string; sourceId?: string; year?: number }) {
  const [history, setHistory] = useState<BenchmarkHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    let query = supabase
      .from('benchmark_history')
      .select(`
        *,
        metric:benchmark_metrics(
          *,
          benchmark_category:benchmark_categories(
            *,
            benchmark_source:benchmark_sources(name, code)
          )
        )
      `)
      .order('period_year', { ascending: false })
      .order('period_quarter', { ascending: false });

    if (filters?.metricId) query = query.eq('metric_id', filters.metricId);
    if (filters?.sourceId) query = query.eq('source_id', filters.sourceId);
    if (filters?.year) query = query.eq('period_year', filters.year);

    const { data, error: err } = await query.limit(200);
    if (err) {
      setError(err.message);
    } else {
      setHistory(data as BenchmarkHistoryRow[]);
    }
    setLoading(false);
  }, [filters?.metricId, filters?.sourceId, filters?.year]);

  useEffect(() => { fetch(); }, [fetch]);

  const approveRecord = async (id: string) => {
    const { error: err } = await supabase
      .from('benchmark_history')
      .update({ status: 'active', updated_at: new Date().toISOString() })
      .eq('id', id);
    if (err) throw err;
    setHistory(prev => prev.map(h => h.id === id ? { ...h, status: 'active' } : h));
  };

  const deprecateRecord = async (id: string) => {
    const { error: err } = await supabase
      .from('benchmark_history')
      .update({ status: 'deprecated', updated_at: new Date().toISOString() })
      .eq('id', id);
    if (err) throw err;
    setHistory(prev => prev.map(h => h.id === id ? { ...h, status: 'deprecated' } : h));
  };

  const createRecord = async (payload: Partial<BenchmarkHistory>) => {
    const { data, error: err } = await supabase
      .from('benchmark_history')
      .insert({ ...payload, status: 'draft' })
      .select()
      .single();
    if (err) throw err;
    await fetch();
    return data as BenchmarkHistory;
  };

  return { history, loading, error, refetch: fetch, approveRecord, deprecateRecord, createRecord };
}

export function useBenchmarkCategories(transportationModeId?: string) {
  const [categories, setCategories] = useState<BenchmarkCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('benchmark_categories')
      .select('*, benchmark_sources(name, code), transportation_modes(name, slug)')
      .order('name');
    if (transportationModeId) query = query.eq('transportation_mode_id', transportationModeId);
    const { data } = await query;
    setCategories((data ?? []) as BenchmarkCategory[]);
    setLoading(false);
  }, [transportationModeId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { categories, loading, refetch: fetch };
}

export function useBenchmarkMetrics(categoryId?: string) {
  const [metrics, setMetrics] = useState<BenchmarkMetric[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('benchmark_metrics')
      .select('*, benchmark_categories(category, name, benchmark_sources(name, code))')
      .order('metric_name');
    if (categoryId) query = query.eq('benchmark_category_id', categoryId);
    const { data } = await query;
    setMetrics((data ?? []) as BenchmarkMetric[]);
    setLoading(false);
  }, [categoryId]);

  useEffect(() => { fetch(); }, [fetch]);

  const createMetric = async (payload: Partial<BenchmarkMetric>) => {
    const { data, error: err } = await supabase
      .from('benchmark_metrics')
      .insert(payload)
      .select()
      .single();
    if (err) throw err;
    await fetch();
    return data as BenchmarkMetric;
  };

  const updateMetric = async (id: string, payload: Partial<BenchmarkMetric>) => {
    const { data, error: err } = await supabase
      .from('benchmark_metrics')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (err) throw err;
    setMetrics(prev => prev.map(m => m.id === id ? data as BenchmarkMetric : m));
    return data as BenchmarkMetric;
  };

  return { metrics, loading, refetch: fetch, createMetric, updateMetric };
}

export function useBenchmarkRanges(metricId?: string) {
  const [ranges, setRanges] = useState<BenchmarkRange[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!metricId) { setRanges([]); setLoading(false); return; }
    setLoading(true);
    supabase.from('benchmark_ranges').select('*').eq('metric_id', metricId).order('min_value')
      .then(({ data }) => {
        setRanges((data ?? []) as BenchmarkRange[]);
        setLoading(false);
      });
  }, [metricId]);

  return { ranges, loading };
}
