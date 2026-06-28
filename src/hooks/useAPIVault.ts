import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type VaultStatus = 'active' | 'inactive' | 'revoked' | 'rotation_pending' | 'expired';
export type AuthType = 'api_key' | 'bearer_token' | 'oauth2' | 'basic' | 'hmac' | 'custom';
export type MonitorAlertType = 'error_rate' | 'response_time' | 'rate_limit' | 'key_expiry' | 'consecutive_failures' | 'daily_quota';
export type IngestionStatus = 'pending' | 'validating' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface VaultKey {
  vault_id: string;
  key_name: string;
  provider: string;
  service_label: string | null;
  integration_id: string | null;
  masked_value: string | null;
  secret_env_var: string | null;
  auth_type: AuthType;
  scope: string[] | null;
  status: VaultStatus;
  last_rotated: string | null;
  rotation_due: string | null;
  rotation_interval_days: number;
  usage_count: number;
  last_used_at: string | null;
  rate_limit_per_day: number | null;
  rate_limit_per_minute: number | null;
  daily_usage_count: number;
  test_endpoint: string | null;
  last_test_status: 'ok' | 'fail' | 'timeout' | 'unknown' | null;
  last_tested_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonitorLog {
  log_id: string;
  integration_id: string | null;
  vault_id: string | null;
  provider: string | null;
  endpoint_url: string | null;
  http_method: string;
  status_code: number | null;
  response_time_ms: number | null;
  request_size_bytes: number | null;
  response_size_bytes: number | null;
  is_success: boolean | null;
  error_code: string | null;
  error_message: string | null;
  triggered_by: string | null;
  rate_limited: boolean;
  retried: boolean;
  retry_count: number;
  logged_at: string;
}

export interface MonitorAlert {
  alert_id: string;
  integration_id: string | null;
  vault_id: string | null;
  provider: string | null;
  alert_type: MonitorAlertType;
  threshold_value: number | null;
  current_value: number | null;
  severity: 'info' | 'warning' | 'critical';
  status: 'open' | 'acknowledged' | 'resolved' | 'suppressed';
  message: string | null;
  triggered_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  notified: boolean;
}

export interface IngestionJob {
  job_id: string;
  job_name: string | null;
  source_id: string | null;
  file_name: string;
  file_type: string;
  file_size_bytes: number | null;
  storage_path: string | null;
  status: IngestionStatus;
  transportation_mode: string | null;
  period_start: string | null;
  period_end: string | null;
  import_batch_label: string | null;
  mapping_config: Record<string, unknown> | null;
  row_count_total: number | null;
  row_count_valid: number;
  row_count_invalid: number;
  row_count_skipped: number;
  error_summary: Record<string, unknown> | null;
  target_table: string;
  auto_normalize: boolean;
  upload_started_at: string | null;
  completed_at: string | null;
  processing_ms: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ── Hook: useAPIVault ─────────────────────────────────────────────────────────

export function useAPIVault() {
  const [keys, setKeys] = useState<VaultKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('api_key_vault')
      .select('*')
      .order('provider')
      .order('key_name');
    if (err) setError(err.message);
    else setKeys((data ?? []) as VaultKey[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async (payload: Partial<VaultKey>) => {
    const { error: err } = await supabase.from('api_key_vault').insert(payload);
    if (err) throw err;
    await load();
  };

  const update = async (id: string, payload: Partial<VaultKey>) => {
    const { error: err } = await supabase.from('api_key_vault').update(payload).eq('vault_id', id);
    if (err) throw err;
    setKeys(prev => prev.map(k => k.vault_id === id ? { ...k, ...payload } : k));
  };

  const remove = async (id: string) => {
    const { error: err } = await supabase.from('api_key_vault').delete().eq('vault_id', id);
    if (err) throw err;
    setKeys(prev => prev.filter(k => k.vault_id !== id));
  };

  const markRotated = async (id: string) => {
    const now = new Date();
    const key = keys.find(k => k.vault_id === id);
    const days = key?.rotation_interval_days ?? 90;
    const due = new Date(now.getTime() + days * 86400000).toISOString();
    await update(id, { last_rotated: now.toISOString(), rotation_due: due, status: 'active' });
  };

  const testKey = async (id: string): Promise<void> => {
    await update(id, { last_test_status: 'unknown', last_tested_at: new Date().toISOString() });
  };

  const stats = {
    total: keys.length,
    active: keys.filter(k => k.status === 'active').length,
    rotationDue: keys.filter(k => {
      if (!k.rotation_due || k.rotation_interval_days === 0) return false;
      return new Date(k.rotation_due) <= new Date(Date.now() + 14 * 86400000);
    }).length,
    expired: keys.filter(k => k.status === 'expired' || k.status === 'revoked').length,
    providers: [...new Set(keys.map(k => k.provider))].length,
  };

  return { keys, loading, error, stats, create, update, remove, markRotated, testKey, reload: load };
}

// ── Hook: useAPIMonitoring ────────────────────────────────────────────────────

export function useAPIMonitoring() {
  const [logs, setLogs] = useState<MonitorLog[]>([]);
  const [alerts, setAlerts] = useState<MonitorAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: logData }, { data: alertData }] = await Promise.all([
      supabase.from('api_monitoring_logs').select('*').order('logged_at', { ascending: false }).limit(500),
      supabase.from('api_monitoring_alerts').select('*').order('triggered_at', { ascending: false }),
    ]);
    setLogs((logData ?? []) as MonitorLog[]);
    setAlerts((alertData ?? []) as MonitorAlert[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const acknowledgeAlert = async (id: string) => {
    await supabase.from('api_monitoring_alerts').update({ status: 'acknowledged', acknowledged_at: new Date().toISOString() }).eq('alert_id', id);
    setAlerts(prev => prev.map(a => a.alert_id === id ? { ...a, status: 'acknowledged' as const, acknowledged_at: new Date().toISOString() } : a));
  };

  const resolveAlert = async (id: string) => {
    await supabase.from('api_monitoring_alerts').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('alert_id', id);
    setAlerts(prev => prev.map(a => a.alert_id === id ? { ...a, status: 'resolved' as const } : a));
  };

  const providers = [...new Set(logs.map(l => l.provider).filter(Boolean))];

  const providerStats = providers.map(p => {
    const pLogs = logs.filter(l => l.provider === p);
    const success = pLogs.filter(l => l.is_success).length;
    const avgTime = pLogs.length ? Math.round(pLogs.reduce((s, l) => s + (l.response_time_ms ?? 0), 0) / pLogs.length) : 0;
    return { provider: p!, total: pLogs.length, success, failed: pLogs.length - success, errorRate: pLogs.length ? ((pLogs.length - success) / pLogs.length) * 100 : 0, avgTime };
  });

  const openAlerts = alerts.filter(a => a.status === 'open');
  const criticalAlerts = openAlerts.filter(a => a.severity === 'critical');

  return { logs, alerts, loading, providers, providerStats, openAlerts, criticalAlerts, acknowledgeAlert, resolveAlert, reload: load };
}

// ── Hook: useFileIngestion ────────────────────────────────────────────────────

export function useFileIngestion() {
  const [jobs, setJobs] = useState<IngestionJob[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('file_ingestion_jobs').select('*').order('created_at', { ascending: false }).limit(100);
    setJobs((data ?? []) as IngestionJob[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const createJob = async (payload: Partial<IngestionJob>): Promise<IngestionJob> => {
    const { data, error: err } = await supabase.from('file_ingestion_jobs').insert({
      ...payload,
      status: 'pending',
      upload_started_at: new Date().toISOString(),
    }).select().single();
    if (err) throw err;
    await load();
    return data as IngestionJob;
  };

  const updateJob = async (id: string, payload: Partial<IngestionJob>) => {
    const { error: err } = await supabase.from('file_ingestion_jobs').update(payload).eq('job_id', id);
    if (err) throw err;
    setJobs(prev => prev.map(j => j.job_id === id ? { ...j, ...payload } : j));
  };

  const cancelJob = async (id: string) => {
    await updateJob(id, { status: 'cancelled' });
  };

  const stats = {
    total: jobs.length,
    completed: jobs.filter(j => j.status === 'completed').length,
    processing: jobs.filter(j => j.status === 'processing' || j.status === 'validating').length,
    failed: jobs.filter(j => j.status === 'failed').length,
    totalRows: jobs.reduce((s, j) => s + (j.row_count_total ?? 0), 0),
    validRows: jobs.reduce((s, j) => s + j.row_count_valid, 0),
  };

  return { jobs, loading, stats, createJob, updateJob, cancelJob, reload: load };
}
