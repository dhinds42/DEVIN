import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface APIKey {
  id: string;
  source_id: string | null;
  source_name: string | null;
  provider_name: string;
  auth_type: string;
  base_url: string | null;
  api_version: string | null;
  api_key_location: string;
  key_parameter_name: string;
  environment: string;
  status: string;
  last_tested: string | null;
  last_test_status: string | null;
  expiration_date: string | null;
  daily_limit: number | null;
  monthly_limit: number | null;
  usage_limit: number | null;
  usage_count: number;
  current_daily_usage: number;
  current_monthly_usage: number;
  rotation_interval_days: number | null;
  last_rotated_at: string | null;
  key_hint: string | null;      // last 4 chars of key — safe to display
  secret_name: string | null;
  notes: string | null;
  tags: string[] | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface APISchedule {
  id: string;
  api_key_id: string | null;
  schedule_name: string | null;
  cron_expression: string;
  endpoint_path: string | null;
  http_method: string;
  enabled: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  last_run_status: string | null;
  failure_count: number;
  success_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ── Vault helpers (all key writes go through the edge function) ───────────────

async function callVault(operation: string, params: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('key-vault', {
    body: { operation, ...params },
  });
  if (error) throw new Error(error.message ?? 'Vault error');
  return data as { success: boolean; keyId?: string; status?: string; message?: string; durationMs?: number };
}

// ── Main hook — reads from api_key_manager_safe (no encrypted key) ────────────

export function useAPIKeyManager() {
  const [keys, setKeys] = useState<APIKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('api_key_manager_safe')
      .select('*')
      .order('provider_name')
      .order('source_name');
    if (err) setError(err.message);
    else setKeys((data ?? []) as APIKey[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Create: metadata row first, then encrypt key via edge function
  const create = useCallback(async (
    payload: Omit<Partial<APIKey>, 'id' | 'created_at' | 'updated_at'>,
    plainKey: string,
  ) => {
    setSaving(true);
    setError(null);
    try {
      await callVault('create', { plainKey, payload });
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create key';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [load]);

  // Update metadata only (no key value change)
  const update = useCallback(async (id: string, payload: Partial<APIKey>) => {
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from('api_key_manager')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (err) { setError(err.message); throw err; }
    setKeys(prev => prev.map(k => k.id === id ? { ...k, ...payload } : k));
  }, []);

  // Rotate: provide new plain key, edge function re-encrypts
  const rotate = useCallback(async (id: string, newPlainKey: string) => {
    setSaving(true);
    try {
      await callVault('rotate', { keyId: id, plainKey: newPlainKey });
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Rotation failed';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [load]);

  // Test: edge function decrypts & makes real HTTP probe
  const testKey = useCallback(async (id: string): Promise<{ status: string; message: string; durationMs: number }> => {
    const result = await callVault('test', { keyId: id });
    await load();
    return {
      status: result.status ?? 'fail',
      message: result.message ?? 'Test complete',
      durationMs: result.durationMs ?? 0,
    };
  }, [load]);

  // Revoke
  const revoke = useCallback(async (id: string) => {
    await callVault('revoke', { keyId: id });
    setKeys(prev => prev.map(k => k.id === id ? { ...k, status: 'revoked' } : k));
  }, []);

  const stats = {
    total: keys.length,
    active: keys.filter(k => k.status === 'active').length,
    revoked: keys.filter(k => k.status === 'revoked' || k.status === 'expired').length,
    rotationDue: keys.filter(k => {
      if (!k.rotation_interval_days || !k.last_rotated_at) return false;
      const due = new Date(k.last_rotated_at).getTime() + k.rotation_interval_days * 86400000;
      return due <= Date.now() + 14 * 86400000;
    }).length,
    testFailed: keys.filter(k => k.last_test_status === 'fail').length,
    expiringSoon: keys.filter(k => {
      if (!k.expiration_date || k.status !== 'active') return false;
      const days = Math.ceil((new Date(k.expiration_date).getTime() - Date.now()) / 86400000);
      return days >= 0 && days <= 30;
    }).length,
  };

  return { keys, loading, saving, error, stats, create, update, rotate, testKey, revoke, reload: load };
}

export function useAPISchedules() {
  const [schedules, setSchedules] = useState<APISchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('api_schedules')
      .select('*')
      .order('schedule_name');
    setSchedules((data ?? []) as APISchedule[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async (payload: Partial<APISchedule>) => {
    setSaving(true);
    const { error: err } = await supabase.from('api_schedules').insert(payload);
    setSaving(false);
    if (err) throw err;
    await load();
  };

  const update = async (id: string, payload: Partial<APISchedule>) => {
    setSaving(true);
    const { error: err } = await supabase.from('api_schedules').update(payload).eq('id', id);
    setSaving(false);
    if (err) throw err;
    setSchedules(prev => prev.map(s => s.id === id ? { ...s, ...payload } : s));
  };

  const remove = async (id: string) => {
    await supabase.from('api_schedules').delete().eq('id', id);
    setSchedules(prev => prev.filter(s => s.id !== id));
  };

  const toggle = (id: string, enabled: boolean) => update(id, { enabled });

  return { schedules, loading, saving, create, update, remove, toggle, reload: load };
}
