import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logApiEvent } from '../utils/serverLogger';

export interface TestResult {
  id: string;
  api_id: string | null;
  source_name: string;
  test_date: string;
  test_status: 'passed' | 'failed' | 'timeout' | 'error';
  response_time_ms: number | null;
  records_returned: number | null;
  sample_response_json: unknown | null;
  error_message: string | null;
  tested_by: string | null;
  created_at: string;
}

export interface UsageTracking {
  id: string;
  api_id: string | null;
  source_name: string;
  request_count: number;
  daily_count: number;
  monthly_count: number;
  cost_estimate: number | null;
  records_imported: number;
  rate_limit_remaining: number | null;
  usage_date: string;
  created_at: string;
  updated_at: string;
}

export interface APIErrorLog {
  id: string;
  api_id: string | null;
  source_name: string;
  error_type: string;
  error_message: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  retry_count: number;
  resolved_status: 'open' | 'resolved' | 'suppressed';
  created_at: string;
  resolved_at: string | null;
}

export interface RunTestPayload {
  api_key_id: string;
  endpoint_path?: string;
  http_method?: string;
  request_body?: unknown;
  request_params?: Record<string, string>;
}

export interface RunTestResult {
  test_id: string | null;
  source_name: string;
  provider_name: string;
  test_status: string;
  http_status_code: number | null;
  response_time_ms: number | null;
  records_returned: number | null;
  sample_response: unknown;
  error_message: string | null;
  tested_at: string;
}

export function useTestResults() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('api_test_results')
      .select('*')
      .order('test_date', { ascending: false })
      .limit(200);
    if (err) setError(err.message);
    else setResults((data ?? []) as TestResult[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const runTest = async (payload: RunTestPayload): Promise<RunTestResult> => {
    setRunning(true);
    logApiEvent('api_test_started', 'info', `API test started`, {
      metadata: { api_key_id: payload.api_key_id, endpoint_path: payload.endpoint_path },
    });
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('api-test-runner', {
        body: payload,
      });
      if (fnErr) {
        logApiEvent('api_test_failure', 'error', `API test failed: ${fnErr.message}`, {
          metadata: { api_key_id: payload.api_key_id, endpoint_path: payload.endpoint_path },
        });
        throw fnErr;
      }
      const result = data as RunTestResult;
      if (result.test_status !== 'passed') {
        logApiEvent('api_test_failure', 'warning', `API test did not pass: ${result.error_message ?? result.test_status}`, {
          metadata: { source_name: result.source_name, http_status: result.http_status_code, response_time_ms: result.response_time_ms },
        });
      } else {
        logApiEvent('api_test_success', 'info', `API test passed for ${result.source_name}`, {
          metadata: { response_time_ms: result.response_time_ms, records_returned: result.records_returned },
        });
      }
      await load();
      return result;
    } finally {
      setRunning(false);
    }
  };

  const stats = {
    total: results.length,
    passed: results.filter(r => r.test_status === 'passed').length,
    failed: results.filter(r => r.test_status !== 'passed').length,
    avgResponseMs: results.filter(r => r.response_time_ms != null).length > 0
      ? Math.round(
          results.filter(r => r.response_time_ms != null)
            .reduce((s, r) => s + r.response_time_ms!, 0) /
          results.filter(r => r.response_time_ms != null).length
        )
      : null,
  };

  return { results, loading, running, error, stats, runTest, reload: load };
}

export function useUsageTracking() {
  const [usage, setUsage] = useState<UsageTracking[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('api_usage_tracking')
      .select('*')
      .order('usage_date', { ascending: false })
      .order('source_name');
    setUsage((data ?? []) as UsageTracking[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const upsert = async (payload: Partial<UsageTracking>) => {
    const { error: err } = await supabase.from('api_usage_tracking').upsert(payload);
    if (err) throw err;
    await load();
  };

  const totalCost = usage.reduce((s, u) => s + (u.cost_estimate ?? 0), 0);
  const totalRequests = usage.reduce((s, u) => s + u.request_count, 0);

  return { usage, loading, totalCost, totalRequests, upsert, reload: load };
}

export function useAPIErrorLog() {
  const [errors, setErrors] = useState<APIErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('api_error_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    setErrors((data ?? []) as APIErrorLog[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const resolve = async (id: string) => {
    setSaving(true);
    const { error: err } = await supabase
      .from('api_error_log')
      .update({ resolved_status: 'resolved', resolved_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (err) throw err;
    setErrors(prev => prev.map(e => e.id === id ? { ...e, resolved_status: 'resolved' as const, resolved_at: new Date().toISOString() } : e));
  };

  const suppress = async (id: string) => {
    setSaving(true);
    const { error: err } = await supabase
      .from('api_error_log')
      .update({ resolved_status: 'suppressed' })
      .eq('id', id);
    setSaving(false);
    if (err) throw err;
    setErrors(prev => prev.map(e => e.id === id ? { ...e, resolved_status: 'suppressed' as const } : e));
  };

  const stats = {
    open: errors.filter(e => e.resolved_status === 'open').length,
    critical: errors.filter(e => e.severity === 'critical' && e.resolved_status === 'open').length,
    resolved: errors.filter(e => e.resolved_status === 'resolved').length,
  };

  return { errors, loading, saving, stats, resolve, suppress, reload: load };
}

export function useAPIAlerts(keys: { id: string; source_name: string | null; expiration_date: string | null; last_tested: string | null; status: string }[]) {
  const expiringKeys = keys.filter(k => {
    if (!k.expiration_date || k.status !== 'active') return false;
    const daysLeft = (new Date(k.expiration_date).getTime() - Date.now()) / 86400000;
    return daysLeft <= 30;
  }).map(k => {
    const daysLeft = Math.round((new Date(k.expiration_date!).getTime() - Date.now()) / 86400000);
    return { ...k, daysLeft };
  }).sort((a, b) => a.daysLeft - b.daysLeft);

  const staleAPIs = keys.filter(k => {
    if (k.status !== 'active') return false;
    if (!k.last_tested) return true;
    return (Date.now() - new Date(k.last_tested).getTime()) > 24 * 3600 * 1000;
  });

  return { expiringKeys, staleAPIs };
}
