import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface MethodologyVersion {
  id: string;
  version_code: string;
  version_name: string;
  description: string | null;
  category_weights: Record<string, number>;
  indicator_weights: Record<string, number>;
  normalization_config: Record<string, unknown>;
  scoring_formula: string | null;
  is_active: boolean;
  is_published: boolean;
  released_at: string | null;
  deprecated_at: string | null;
  notes: string | null;
  changelog: string | null;
  created_at: string;
  updated_at: string;
}

export function useMethodology() {
  const [versions, setVersions] = useState<MethodologyVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('benchmark_methodology_versions')
      .select('*')
      .order('created_at', { ascending: false });
    setVersions((data ?? []) as MethodologyVersion[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<MethodologyVersion>) => {
    setSaving(true);
    const { error } = await supabase.from('benchmark_methodology_versions').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<MethodologyVersion>) => {
    setSaving(true);
    const { error } = await supabase
      .from('benchmark_methodology_versions')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const activate = useCallback(async (id: string) => {
    setSaving(true);
    await supabase.from('benchmark_methodology_versions').update({ is_active: false }).neq('id', id);
    await supabase.from('benchmark_methodology_versions').update({ is_active: true, is_published: true, released_at: new Date().toISOString().split('T')[0] }).eq('id', id);
    setSaving(false);
    await load();
  }, [load]);

  const active = versions.find(v => v.is_active) ?? null;

  return { versions, active, loading, saving, create, update, activate, refresh: load };
}
