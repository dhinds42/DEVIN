import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { logServerEvent } from '../utils/serverLogger';

export interface Endpoint {
  name: string;
  path: string;
  method?: string;
  description?: string;
  params?: Record<string, string>;
}

export interface APIIntegration {
  id: string;
  source_code: string;
  display_name: string;
  description: string | null;
  api_base_url: string;
  documentation_url: string | null;
  config: Record<string, unknown>;
  schedule_enabled: boolean;
  schedule_interval_hours: number;
  cron_expression: string | null;
  next_sync_at: string | null;
  status: 'active' | 'inactive' | 'error' | 'rate_limited';
  last_tested_at: string | null;
  last_test_status: 'success' | 'failed' | 'timeout' | null;
  last_test_message: string | null;
  last_synced_at: string | null;
  total_records_synced: number;
  error_message: string | null;
  // Phase 9 extended fields
  category: string | null;
  auth_type: string | null;
  requires_api_key: boolean;
  endpoints: Endpoint[] | null;
  transport_mode_tags: string[] | null;
  benchmark_categories: string[] | null;
  retry_max_attempts: number;
  retry_backoff_seconds: number;
  consecutive_failures: number;
  last_error_at: string | null;
  data_format: string | null;
  rate_limit_per_day: number | null;
  benchmark_route: string | null;
  update_frequency: string | null;
  created_at: string;
  updated_at: string;
}

export interface SyncLog {
  id: string;
  integration_id: string;
  source_code: string;
  operation: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  endpoint_called: string | null;
  records_fetched: number;
  records_stored: number;
  records_skipped: number;
  error_message: string | null;
  response_preview: Record<string, unknown> | null;
  created_at: string;
}

export interface APIKeyEntry {
  id: string;
  source_id: string;
  provider_name: string;
  secret_name: string | null;
  environment: string;
  status: 'active' | 'expired' | 'revoked' | 'pending';
  expiration_date: string | null;
  last_tested: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface APISchedule {
  id: string;
  api_id: string;
  run_frequency: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'on_demand';
  cron_expression: string | null;
  next_run: string | null;
  last_run: string | null;
  last_run_status: string | null;
  status: string;
  run_count: number;
  failure_count: number;
  created_at: string;
  updated_at: string;
}

interface ProxyResult {
  success: boolean;
  operation: string;
  source: string;
  records?: number;
  durationMs?: number;
  error?: string;
  preview?: unknown;
}

export function useAPIIntegrations() {
  const { profile } = useAuth();
  const [integrations, setIntegrations] = useState<APIIntegration[]>([]);
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [keyManager, setKeyManager] = useState<APIKeyEntry[]>([]);
  const [schedules, setSchedules] = useState<APISchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeOps, setActiveOps] = useState<Record<string, 'test' | 'sync'>>({});

  const loadData = useCallback(async () => {
    const [intRes, logRes, keyRes, schedRes] = await Promise.all([
      supabase
        .from('api_integrations')
        .select('*')
        .order('display_name', { ascending: true }),
      supabase
        .from('api_sync_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('api_key_manager')
        .select('*')
        .order('provider_name', { ascending: true }),
      supabase
        .from('api_schedules')
        .select('*')
        .order('created_at', { ascending: true }),
    ]);

    if (intRes.error) {
      setError(intRes.error.message);
    } else {
      setIntegrations((intRes.data as APIIntegration[]) ?? []);
    }
    setLogs((logRes.data as SyncLog[]) ?? []);
    setKeyManager((keyRes.data as APIKeyEntry[]) ?? []);
    setSchedules((schedRes.data as APISchedule[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const callProxy = useCallback(async (
    integrationId: string,
    operation: 'test' | 'sync',
  ): Promise<ProxyResult> => {
    setActiveOps(p => ({ ...p, [integrationId]: operation }));
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('api-proxy', {
        body: { integrationId, operation, userId: profile?.id },
      });
      if (fnErr) throw fnErr;
      await loadData();
      return data as ProxyResult;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      void logServerEvent({
        module_name: 'API',
        event_name:  'api_import_failed',
        severity:    'error',
        message:     `API ${operation} failed: ${msg}`,
        metadata:    { integrationId, operation },
        user_id:     profile?.user_id,
        organization_id: profile?.organization_id ?? undefined,
      });
      throw err;
    } finally {
      setActiveOps(p => { const n = { ...p }; delete n[integrationId]; return n; });
    }
  }, [profile?.id, loadData]);

  const saveConfig = useCallback(async (
    integrationId: string,
    updates: Partial<Pick<APIIntegration, 'config' | 'schedule_enabled' | 'schedule_interval_hours' | 'cron_expression'>>,
  ) => {
    const payload: Record<string, unknown> = { ...updates };
    if (updates.schedule_enabled && updates.schedule_interval_hours) {
      payload.next_sync_at = new Date(
        Date.now() + updates.schedule_interval_hours * 3600_000,
      ).toISOString();
    }
    const { error: err } = await supabase
      .from('api_integrations')
      .update(payload)
      .eq('id', integrationId);
    if (err) throw err;
    await loadData();
  }, [loadData]);

  const logsForIntegration = useCallback(
    (integrationId: string) => logs.filter(l => l.integration_id === integrationId),
    [logs],
  );

  const keyForIntegration = useCallback(
    (integrationId: string) => keyManager.find(k => k.source_id === integrationId) ?? null,
    [keyManager],
  );

  const scheduleForIntegration = useCallback(
    (integrationId: string) => schedules.find(s => s.api_id === integrationId) ?? null,
    [schedules],
  );

  return {
    integrations,
    logs,
    keyManager,
    schedules,
    loading,
    error,
    activeOps,
    callProxy,
    saveConfig,
    logsForIntegration,
    keyForIntegration,
    scheduleForIntegration,
    refresh: loadData,
  };
}
