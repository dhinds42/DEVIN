import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface ObservabilityEvent {
  event_id: string;
  event_type: string;
  severity: string;
  source_module: string | null;
  message: string;
  metadata: Record<string, unknown> | null;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
}

export interface SystemPerformanceMetric {
  metric_id: string;
  metric_name: string;
  metric_value: number;
  unit: string | null;
  threshold_value: number | null;
  threshold_met: boolean | null;
  recorded_at: string;
  metadata: Record<string, unknown> | null;
}

export interface ValidationResult {
  validation_id: string;
  validation_group: string;
  rule_name: string;
  pass_fail: string;
  details: string | null;
  row_count_checked: number | null;
  row_count_passed: number | null;
  validated_at: string;
}

export interface PerformanceThreshold {
  threshold_id: string;
  metric_name: string;
  warning_threshold: number | null;
  critical_threshold: number | null;
  unit: string | null;
  comparison_direction: string;
  active_status: boolean;
}

export function useObservabilityEvents(limit = 100) {
  const [events, setEvents] = useState<ObservabilityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('observability_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    setEvents((data ?? []) as ObservabilityEvent[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  const resolve = useCallback(async (id: string) => {
    await supabase.from('observability_events').update({ resolved: true, resolved_at: new Date().toISOString() }).eq('event_id', id);
    await load();
  }, [load]);

  const bySeverity = {
    critical: events.filter(e => e.severity === 'critical' && !e.resolved).length,
    warning: events.filter(e => e.severity === 'warning' && !e.resolved).length,
    info: events.filter(e => e.severity === 'info' && !e.resolved).length,
  };

  return { events, loading, bySeverity, resolve, refresh: load };
}

export function useSystemMetrics(limit = 200) {
  const [metrics, setMetrics] = useState<SystemPerformanceMetric[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('system_performance_metrics')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(limit);
    setMetrics((data ?? []) as SystemPerformanceMetric[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  return { metrics, loading, refresh: load };
}

export function useValidationResults() {
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('validation_results')
      .select('*')
      .order('validated_at', { ascending: false });
    setResults((data ?? []) as ValidationResult[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const byGroup = Array.from(new Set(results.map(r => r.validation_group))).map(group => ({
    group,
    total: results.filter(r => r.validation_group === group).length,
    pass: results.filter(r => r.validation_group === group && r.pass_fail === 'pass').length,
    fail: results.filter(r => r.validation_group === group && r.pass_fail === 'fail').length,
  }));

  const overall = {
    total: results.length,
    pass: results.filter(r => r.pass_fail === 'pass').length,
    fail: results.filter(r => r.pass_fail === 'fail').length,
    passRate: results.length ? Math.round((results.filter(r => r.pass_fail === 'pass').length / results.length) * 100) : 0,
  };

  return { results, loading, byGroup, overall, refresh: load };
}

export function usePerformanceThresholds() {
  const [thresholds, setThresholds] = useState<PerformanceThreshold[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('performance_thresholds')
      .select('*')
      .eq('active_status', true)
      .order('metric_name');
    setThresholds((data ?? []) as PerformanceThreshold[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { thresholds, loading, refresh: load };
}
