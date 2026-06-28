import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { BenchmarkSource } from '../types';

export interface BenchmarkSourceInsert {
  name: string;
  code: string;
  description?: string;
  api_base_url?: string;
  api_key_env?: string;
  refresh_frequency: string;
  status?: string;
}

export function useBenchmarkSources() {
  const [sources, setSources] = useState<BenchmarkSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('benchmark_sources')
      .select('*')
      .order('name');
    if (err) {
      setError(err.message);
    } else {
      setSources(data as BenchmarkSource[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const createSource = async (payload: BenchmarkSourceInsert) => {
    const { data, error: err } = await supabase
      .from('benchmark_sources')
      .insert(payload)
      .select()
      .single();
    if (err) throw err;
    setSources(prev => [...prev, data as BenchmarkSource]);
    return data as BenchmarkSource;
  };

  const updateSource = async (id: string, payload: Partial<BenchmarkSourceInsert>) => {
    const { data, error: err } = await supabase
      .from('benchmark_sources')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (err) throw err;
    setSources(prev => prev.map(s => s.id === id ? data as BenchmarkSource : s));
    return data as BenchmarkSource;
  };

  const deactivateSource = async (id: string) => {
    return updateSource(id, { status: 'inactive' } as Partial<BenchmarkSourceInsert>);
  };

  return { sources, loading, error, refetch: fetch, createSource, updateSource, deactivateSource };
}
