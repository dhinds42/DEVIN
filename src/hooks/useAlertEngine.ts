import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

// ── Types ────────────────────────────────────────────────────────────────────

export interface AlertThreshold {
  threshold_id: string;
  transportation_mode: string | null;
  submode: string | null;
  kpi_name: string;
  kpi_domain: string | null;
  warning_threshold: number | null;
  critical_threshold: number | null;
  percent_drop_limit: number | null;
  persistence_periods: number;
  hysteresis_enabled: boolean;
  hysteresis_value: number | null;
  z_score_warning: number | null;
  z_score_critical: number | null;
  stale_data_days: number | null;
  missing_data_flag: boolean;
  active_status: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnomalyLog {
  anomaly_id: string;
  timestamp: string;
  source_table: string;
  field_name: string;
  entity_id: string | null;
  entity_name: string | null;
  indicator_id: string | null;
  assessment_id: string | null;
  transportation_mode: string | null;
  old_flag: string | null;
  new_flag: string | null;
  old_value: number | null;
  new_value: number | null;
  z_score: number | null;
  percent_change: number | null;
  threshold_id: string | null;
  severity: 'info' | 'warning' | 'critical' | 'fatal';
  anomaly_type: string;
  review_status: 'open' | 'acknowledged' | 'resolved' | 'false_positive';
  reviewed_by: string | null;
  reviewed_at: string | null;
  notes: string | null;
  notified: boolean;
  report_flagged: boolean;
  dashboard_flagged: boolean;
  created_at: string;
}

export interface AnomalyFilters {
  severity?: string;
  review_status?: string;
  anomaly_type?: string;
  transportation_mode?: string;
  entity_id?: string;
  from?: string;
  to?: string;
}

// ── Alert Thresholds hook ────────────────────────────────────────────────────

export function useAlertThresholds() {
  const { profile } = useAuth();
  const [thresholds, setThresholds] = useState<AlertThreshold[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('alert_thresholds')
      .select('*')
      .order('transportation_mode', { nullsFirst: true })
      .order('kpi_name');
    if (err) setError(err.message);
    else setThresholds((data ?? []) as AlertThreshold[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async (payload: Partial<AlertThreshold>): Promise<AlertThreshold> => {
    const { data, error: err } = await supabase
      .from('alert_thresholds')
      .insert({ ...payload, created_by: profile?.id })
      .select().single();
    if (err) throw err;
    await load();
    return data as AlertThreshold;
  };

  const update = async (id: string, payload: Partial<AlertThreshold>): Promise<void> => {
    const { error: err } = await supabase
      .from('alert_thresholds').update(payload).eq('threshold_id', id);
    if (err) throw err;
    await load();
  };

  const toggle = async (id: string, active: boolean): Promise<void> => {
    await update(id, { active_status: active });
  };

  const remove = async (id: string): Promise<void> => {
    const { error: err } = await supabase
      .from('alert_thresholds').delete().eq('threshold_id', id);
    if (err) throw err;
    setThresholds(prev => prev.filter(t => t.threshold_id !== id));
  };

  const stats = {
    total: thresholds.length,
    active: thresholds.filter(t => t.active_status).length,
    global: thresholds.filter(t => !t.transportation_mode).length,
    modeSpecific: thresholds.filter(t => !!t.transportation_mode).length,
    domains: [...new Set(thresholds.map(t => t.kpi_domain).filter(Boolean))].length,
  };

  return { thresholds, loading, error, stats, create, update, toggle, remove, reload: load };
}

// ── Anomaly Logs hook ────────────────────────────────────────────────────────

export function useAnomalyLogs(filters: AnomalyFilters = {}) {
  const [logs, setLogs] = useState<AnomalyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let q = supabase
        .from('anomaly_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(500);

      if (filters.severity)          q = q.eq('severity', filters.severity);
      if (filters.review_status)     q = q.eq('review_status', filters.review_status);
      if (filters.anomaly_type)      q = q.eq('anomaly_type', filters.anomaly_type);
      if (filters.transportation_mode) q = q.eq('transportation_mode', filters.transportation_mode);
      if (filters.entity_id)         q = q.eq('entity_id', filters.entity_id);
      if (filters.from)              q = q.gte('timestamp', filters.from);
      if (filters.to)                q = q.lte('timestamp', filters.to);

      const { data, error: err } = await q;
      if (err) throw err;
      setLogs((data ?? []) as AnomalyLog[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [
    filters.severity, filters.review_status, filters.anomaly_type,
    filters.transportation_mode, filters.entity_id, filters.from, filters.to,
  ]);

  useEffect(() => { load(); }, [load]);

  const acknowledge = async (id: string): Promise<void> => {
    const { error: err } = await supabase
      .from('anomaly_logs')
      .update({ review_status: 'acknowledged' })
      .eq('anomaly_id', id);
    if (err) throw err;
    setLogs(prev => prev.map(l => l.anomaly_id === id ? { ...l, review_status: 'acknowledged' } : l));
  };

  const resolve = async (id: string, notes?: string): Promise<void> => {
    const { error: err } = await supabase
      .from('anomaly_logs')
      .update({ review_status: 'resolved', notes: notes ?? null, reviewed_at: new Date().toISOString() })
      .eq('anomaly_id', id);
    if (err) throw err;
    setLogs(prev => prev.map(l => l.anomaly_id === id ? { ...l, review_status: 'resolved', notes: notes ?? null } : l));
  };

  const markFalsePositive = async (id: string): Promise<void> => {
    const { error: err } = await supabase
      .from('anomaly_logs')
      .update({ review_status: 'false_positive', reviewed_at: new Date().toISOString() })
      .eq('anomaly_id', id);
    if (err) throw err;
    setLogs(prev => prev.map(l => l.anomaly_id === id ? { ...l, review_status: 'false_positive' } : l));
  };

  const flagForReport = async (id: string): Promise<void> => {
    const { error: err } = await supabase
      .from('anomaly_logs').update({ report_flagged: true }).eq('anomaly_id', id);
    if (err) throw err;
    setLogs(prev => prev.map(l => l.anomaly_id === id ? { ...l, report_flagged: true } : l));
  };

  // Derive open anomaly counts for dashboard integration
  const openCritical = logs.filter(l => l.severity === 'critical' && l.review_status === 'open').length;
  const openWarnings = logs.filter(l => l.severity === 'warning'  && l.review_status === 'open').length;
  const dashboardFlags = logs.filter(l => l.dashboard_flagged && l.review_status === 'open').length;

  const byType = logs.reduce<Record<string, number>>((acc, l) => {
    acc[l.anomaly_type] = (acc[l.anomaly_type] ?? 0) + 1;
    return acc;
  }, {});

  const bySeverity = {
    fatal:    logs.filter(l => l.severity === 'fatal').length,
    critical: logs.filter(l => l.severity === 'critical').length,
    warning:  logs.filter(l => l.severity === 'warning').length,
    info:     logs.filter(l => l.severity === 'info').length,
  };

  return {
    logs, loading, error,
    openCritical, openWarnings, dashboardFlags,
    byType, bySeverity,
    acknowledge, resolve, markFalsePositive, flagForReport,
    reload: load,
  };
}

// ── Seed anomaly helper (for engine-driven detection) ────────────────────────

export async function seedAnomaly(payload: Partial<AnomalyLog>): Promise<void> {
  await supabase.from('anomaly_logs').insert(payload);
}
