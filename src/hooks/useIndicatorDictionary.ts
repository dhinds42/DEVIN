import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface Indicator {
  id: string;
  indicator_name: string;
  indicator_code: string;
  // Core definition
  kpi_definition: string | null;
  definition: string | null;
  // Formula decomposition
  numerator: string | null;
  denominator: string | null;
  formula_text: string | null;
  // Units and measurement
  unit: string | null;
  directionality: 'higher_is_better' | 'lower_is_better' | 'target_value' | 'neutral';
  // Classification
  benchmark_category: string | null;
  scoring_domain: string | null;
  // Transport applicability
  transportation_mode: string | null;
  applicable_modes: string[] | null;
  // Data sourcing
  source_id: string | null;
  source_priority: string[] | null;
  exposure_basis: 'per_mile' | 'per_vehicle' | 'per_driver' | 'per_revenue_dollar' | 'per_shipment' | 'per_load' | 'none';
  // Benchmarking
  peer_group_required: boolean;
  benchmark_grain: 'national' | 'regional' | 'state' | 'msa' | 'peer_group';
  normalization_method: string | null;
  // Scoring
  weight_in_index: number;
  scoring_weight: number;
  data_quality_required: number;
  // Lifecycle
  update_frequency: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  // Joined
  source?: { source_name: string } | null;
}

export function useIndicatorDictionary() {
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('indicator_dictionary')
      .select('*, source:data_source_catalog(source_name)')
      .order('scoring_domain')
      .order('indicator_code');
    setIndicators((data ?? []) as Indicator[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<Indicator>) => {
    setSaving(true);
    const { error } = await supabase.from('indicator_dictionary').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<Indicator>) => {
    setSaving(true);
    const { error } = await supabase
      .from('indicator_dictionary')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const deactivate = useCallback(async (id: string) => {
    await supabase.from('indicator_dictionary').update({ status: 'inactive' }).eq('id', id);
    await load();
  }, [load]);

  return { indicators, loading, saving, create, update, deactivate, refresh: load };
}
