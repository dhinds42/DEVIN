import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface DataSourceEntry {
  id: string;
  source_name: string;
  publisher: string | null;
  website_url: string | null;
  api_url: string | null;
  source_type: string;
  data_format: string | null;
  access_type: string;
  api_key_required: boolean;
  subscription_required: boolean;
  update_frequency: string | null;
  geographic_scope: string | null;
  transportation_modes: string[] | null;
  benchmark_categories: string[] | null;
  status: string;
  notes: string | null;
  // Phase 23 additions
  source_group: string | null;
  api_endpoint: string | null;
  ingestion_method: string | null;
  tbhi_use_case: string | null;
  source_priority: number | null;
  mode_coverage: string[] | null;
  geographic_coverage: string | null;
  created_at: string;
  updated_at: string;
}

export interface APIKey {
  id: string;
  source_id: string | null;
  provider_name: string;
  encrypted_api_key: string | null;
  secret_name: string | null;
  environment: string;
  expiration_date: string | null;
  last_tested: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  source?: { source_name: string } | null;
}

export function useDataSourceCatalog() {
  const [sources, setSources] = useState<DataSourceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('data_source_catalog')
      .select('*')
      .order('source_type')
      .order('source_name');
    setSources((data ?? []) as DataSourceEntry[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<DataSourceEntry>) => {
    setSaving(true);
    const { error } = await supabase.from('data_source_catalog').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<DataSourceEntry>) => {
    setSaving(true);
    const { error } = await supabase
      .from('data_source_catalog')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const deactivate = useCallback(async (id: string) => {
    await supabase.from('data_source_catalog').update({ status: 'inactive' }).eq('id', id);
    await load();
  }, [load]);

  return { sources, loading, saving, create, update, deactivate, refresh: load };
}

export function useAPIKeyManager() {
  const [keys, setKeys] = useState<APIKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('api_key_manager')
      .select('*, source:data_source_catalog(source_name)')
      .order('provider_name');
    setKeys((data ?? []) as APIKey[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<APIKey>) => {
    setSaving(true);
    const { error } = await supabase.from('api_key_manager').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<APIKey>) => {
    setSaving(true);
    const { error } = await supabase
      .from('api_key_manager')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const revoke = useCallback(async (id: string) => {
    await supabase.from('api_key_manager').update({ status: 'revoked' }).eq('id', id);
    await load();
  }, [load]);

  const expiringSoon = keys.filter(k => {
    if (!k.expiration_date || k.status !== 'active') return false;
    const days = Math.ceil((new Date(k.expiration_date).getTime() - Date.now()) / 86400000);
    return days <= 30;
  });

  return { keys, expiringSoon, loading, saving, create, update, revoke, refresh: load };
}
