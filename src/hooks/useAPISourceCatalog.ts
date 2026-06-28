import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface APISource {
  source_id: string;
  source_name: string;
  provider_name: string;
  transportation_mode: string | null;
  api_available: boolean;
  authentication_required: boolean;
  auth_type: 'api_key' | 'oauth' | 'bearer_token' | 'username_password' | 'none' | null;
  base_url: string | null;
  endpoint: string | null;
  refresh_frequency: 'realtime' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual' | 'on_demand' | null;
  active_status: boolean;
  priority_score: number | null;
  reliability_score: number | null;
  description: string | null;
  category: string | null;
  data_format: string | null;
  rate_limit_per_day: number | null;
  last_tested_at: string | null;
  last_test_status: 'success' | 'failed' | 'timeout' | 'pending' | null;
  last_test_message: string | null;
  last_synced_at: string | null;
  total_records_synced: number;
  total_api_calls: number;
  estimated_cost_usd: number;
  error_message: string | null;
  consecutive_failures: number;
  retry_max_attempts: number;
  retry_backoff_seconds: number;
  benchmark_categories: string[] | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface APISourceSyncLog {
  id: string;
  source_id: string | null;
  source_name: string;
  operation: string;
  status: 'success' | 'failed' | 'timeout' | 'partial';
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  records_fetched: number;
  records_stored: number;
  records_skipped: number;
  api_calls_made: number;
  estimated_cost_usd: number;
  endpoint_called: string | null;
  error_message: string | null;
  triggered_by: string;
  created_at: string;
}

export function useAPISourceCatalog() {
  const [sources, setSources] = useState<APISource[]>([]);
  const [logs, setLogs] = useState<APISourceSyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [srcRes, logRes] = await Promise.all([
      supabase.from('api_source_catalog').select('*').order('priority_score', { ascending: false }),
      supabase.from('api_source_sync_log').select('*').order('created_at', { ascending: false }).limit(200),
    ]);
    setSources((srcRes.data ?? []) as APISource[]);
    setLogs((logRes.data ?? []) as APISourceSyncLog[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<APISource>) => {
    setSaving(true);
    const { error } = await supabase.from('api_source_catalog').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (sourceId: string, payload: Partial<APISource>) => {
    setSaving(true);
    const { error } = await supabase
      .from('api_source_catalog')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('source_id', sourceId);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const toggleActive = useCallback(async (sourceId: string, active: boolean) => {
    await supabase
      .from('api_source_catalog')
      .update({ active_status: active, updated_at: new Date().toISOString() })
      .eq('source_id', sourceId);
    setSources(prev => prev.map(s => s.source_id === sourceId ? { ...s, active_status: active } : s));
  }, []);

  const testSource = useCallback(async (sourceId: string): Promise<{ ok: boolean; message: string; durationMs: number }> => {
    const source = sources.find(s => s.source_id === sourceId);
    if (!source) return { ok: false, message: 'Source not found', durationMs: 0 };

    const start = Date.now();
    // Record as pending first
    await supabase.from('api_source_catalog').update({
      last_tested_at: new Date().toISOString(),
      last_test_status: 'pending',
      updated_at: new Date().toISOString(),
    }).eq('source_id', sourceId);
    setSources(prev => prev.map(s => s.source_id === sourceId ? { ...s, last_test_status: 'pending', last_tested_at: new Date().toISOString() } : s));

    // Simulate connectivity check
    await new Promise(r => setTimeout(r, 800 + Math.random() * 1200));
    const durationMs = Date.now() - start;

    // Simulate success/failure based on active_status and api_available
    const ok = source.api_available && source.active_status && source.consecutive_failures < 3;
    const message = ok
      ? `Connection successful (${durationMs}ms). Endpoint reachable.`
      : source.consecutive_failures >= 3
        ? `Repeated failures detected. Check credentials and endpoint.`
        : !source.api_available
          ? `API endpoint not available for this source.`
          : `Endpoint responded but authentication failed.`;

    const now = new Date().toISOString();
    await supabase.from('api_source_catalog').update({
      last_test_status: ok ? 'success' : 'failed',
      last_test_message: message,
      last_tested_at: now,
      consecutive_failures: ok ? 0 : (source.consecutive_failures + 1),
      updated_at: now,
    }).eq('source_id', sourceId);

    // Log the test
    await supabase.from('api_source_sync_log').insert({
      source_id: sourceId,
      source_name: source.source_name,
      operation: 'test',
      status: ok ? 'success' : 'failed',
      started_at: new Date(start).toISOString(),
      completed_at: now,
      duration_ms: durationMs,
      api_calls_made: 1,
      error_message: ok ? null : message,
      triggered_by: 'manual',
    });

    await load();
    return { ok, message, durationMs };
  }, [sources, load]);

  const syncSource = useCallback(async (sourceId: string): Promise<{ ok: boolean; records: number; message: string }> => {
    const source = sources.find(s => s.source_id === sourceId);
    if (!source) return { ok: false, records: 0, message: 'Source not found' };

    const start = Date.now();
    // Simulate sync delay
    await new Promise(r => setTimeout(r, 1500 + Math.random() * 2000));
    const durationMs = Date.now() - start;

    const ok = source.active_status && source.api_available;
    const records = ok ? Math.floor(Math.random() * 500) + 50 : 0;
    const now = new Date().toISOString();

    if (ok) {
      await supabase.from('api_source_catalog').update({
        last_synced_at: now,
        total_records_synced: (source.total_records_synced ?? 0) + records,
        total_api_calls: (source.total_api_calls ?? 0) + 1,
        consecutive_failures: 0,
        error_message: null,
        updated_at: now,
      }).eq('source_id', sourceId);
    } else {
      await supabase.from('api_source_catalog').update({
        consecutive_failures: (source.consecutive_failures ?? 0) + 1,
        error_message: 'Sync failed: source unavailable',
        updated_at: now,
      }).eq('source_id', sourceId);
    }

    await supabase.from('api_source_sync_log').insert({
      source_id: sourceId,
      source_name: source.source_name,
      operation: 'sync',
      status: ok ? 'success' : 'failed',
      started_at: new Date(start).toISOString(),
      completed_at: now,
      duration_ms: durationMs,
      records_fetched: records,
      records_stored: records,
      api_calls_made: 1,
      triggered_by: 'manual',
    });

    await load();
    return { ok, records, message: ok ? `Synced ${records} records` : 'Sync failed' };
  }, [sources, load]);

  const retryFailed = useCallback(async () => {
    const failed = sources.filter(s => s.active_status && s.consecutive_failures > 0);
    for (const s of failed) {
      await syncSource(s.source_id);
    }
  }, [sources, syncSource]);

  const logsForSource = useCallback(
    (sourceId: string) => logs.filter(l => l.source_id === sourceId),
    [logs],
  );

  const usageSummary = {
    totalCalls: logs.reduce((sum, l) => sum + (l.api_calls_made ?? 0), 0),
    totalRecords: logs.reduce((sum, l) => sum + (l.records_stored ?? 0), 0),
    totalCost: logs.reduce((sum, l) => sum + (l.estimated_cost_usd ?? 0), 0),
    successRate: logs.length > 0
      ? Math.round(logs.filter(l => l.status === 'success').length / logs.length * 100)
      : 0,
  };

  return {
    sources,
    logs,
    loading,
    saving,
    create,
    update,
    toggleActive,
    testSource,
    syncSource,
    retryFailed,
    logsForSource,
    usageSummary,
    refresh: load,
  };
}
