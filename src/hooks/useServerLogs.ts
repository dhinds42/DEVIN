import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

export type LogSeverity = 'debug' | 'info' | 'warning' | 'error' | 'critical';

export interface ServerLog {
  log_id:               string;
  module_name:          string;
  event_name:           string;
  severity:             LogSeverity;
  message:              string;
  metadata_json:        Record<string, unknown>;
  user_id:              string | null;
  organization_id:      string | null;
  tenant_id:            string | null;
  related_entity_type:  string | null;
  related_entity_id:    string | null;
  request_id:           string | null;
  ip_address:           string | null;
  user_agent:           string | null;
  environment:          string;
  archived_status:      boolean;
  archived_at:          string | null;
  created_at:           string;
}

export interface ServerLogFilters {
  module_name?:          string;
  severity?:             LogSeverity;
  from?:                 string;
  to?:                   string;
  user_id?:              string;
  environment?:          string;
  related_entity_type?:  string;
  archived_status?:      boolean;
}

// Preset "views" that map to filter configurations
export type LogView =
  | 'all'
  | 'critical_errors'
  | 'api_failures'
  | 'ai_failures'
  | 'security_events'
  | 'billing_events'
  | 'benchmark_failures'
  | 'workflow_failures';

export const LOG_VIEW_FILTERS: Record<LogView, Partial<ServerLogFilters & { module_names?: string[]; severities?: LogSeverity[] }>> = {
  all:                  {},
  critical_errors:      { severities: ['error', 'critical'] },
  api_failures:         { module_names: ['API Integration', 'API Key Vault'], severities: ['error', 'critical', 'warning'] },
  ai_failures:          { module_names: ['AI Agent'], severities: ['error', 'critical', 'warning'] },
  security_events:      { module_names: ['Security', 'RBAC', 'Auth'] },
  billing_events:       { module_names: ['Stripe Billing'] },
  benchmark_failures:   { module_names: ['Benchmark Import', 'File Ingestion'], severities: ['error', 'critical', 'warning'] },
  workflow_failures:    { module_names: ['Workflow Engine'], severities: ['error', 'critical', 'warning'] },
};

export const LOG_VIEW_LABELS: Record<LogView, string> = {
  all:                  'All Events',
  critical_errors:      'Critical Errors',
  api_failures:         'API Failures',
  ai_failures:          'AI Failures',
  security_events:      'Security Events',
  billing_events:       'Billing Events',
  benchmark_failures:   'Benchmark Failures',
  workflow_failures:    'Workflow Failures',
};

export const ALL_MODULES = [
  'Auth', 'RBAC', 'Security', 'API Integration', 'API Key Vault',
  'Benchmark Import', 'File Ingestion', 'AI Agent', 'Report Engine',
  'Workflow Engine', 'Stripe Billing', 'Supabase', 'NocoBase',
  'Dashboard', 'Scoring Engine',
] as const;

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useServerLogs(filters: ServerLogFilters = {}, limit = 500) {
  const [logs, setLogs] = useState<ServerLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('server_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (filters.module_name)    q = q.eq('module_name', filters.module_name);
    if (filters.severity)       q = q.eq('severity', filters.severity);
    if (filters.user_id)        q = q.eq('user_id', filters.user_id);
    if (filters.environment)    q = q.eq('environment', filters.environment);
    if (filters.related_entity_type) q = q.eq('related_entity_type', filters.related_entity_type);
    if (filters.archived_status !== undefined) q = q.eq('archived_status', filters.archived_status);
    if (filters.from)           q = q.gte('created_at', filters.from);
    if (filters.to)             q = q.lte('created_at', filters.to);

    const { data, error: err } = await q;
    if (err) {
      setError(err.message);
    } else {
      setLogs((data ?? []) as ServerLog[]);
      setError(null);
    }
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filters), limit]);

  useEffect(() => { fetch(); }, [fetch]);

  const archive = useCallback(async (logId: string) => {
    await supabase
      .from('server_logs')
      .update({ archived_status: true, archived_at: new Date().toISOString() })
      .eq('log_id', logId);
    await fetch();
  }, [fetch]);

  const stats = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const bySeverity: Record<LogSeverity, number> = { debug: 0, info: 0, warning: 0, error: 0, critical: 0 };
    const byModule: Record<string, number> = {};
    let errorsToday = 0;
    let criticalToday = 0;

    for (const l of logs) {
      bySeverity[l.severity] = (bySeverity[l.severity] ?? 0) + 1;
      byModule[l.module_name] = (byModule[l.module_name] ?? 0) + 1;
      if (new Date(l.created_at) >= todayStart) {
        if (l.severity === 'error' || l.severity === 'critical') errorsToday++;
        if (l.severity === 'critical') criticalToday++;
      }
    }

    return {
      total: logs.length,
      bySeverity,
      byModule: Object.entries(byModule).sort((a, b) => b[1] - a[1]).map(([module, count]) => ({ module, count })),
      errorsToday,
      criticalToday,
      failedApi:        logs.filter(l => l.module_name === 'API Integration' && l.severity === 'error').length,
      failedAi:         logs.filter(l => l.module_name === 'AI Agent' && l.severity === 'error').length,
      failedReports:    logs.filter(l => l.module_name === 'Report Engine' && l.severity === 'error').length,
      unauthorizedAccess: logs.filter(l => l.event_name?.toLowerCase().includes('unauthorized')).length,
      paymentFailures:  logs.filter(l => l.module_name === 'Stripe Billing' && l.severity === 'error').length,
    };
  }, [logs]);

  return { logs, loading, error, stats, archive, refetch: fetch };
}

// ── View-filtered hook (applies preset filter on top of base filters) ──────────

export function useServerLogsView(view: LogView, baseFilters: ServerLogFilters = {}, limit = 500) {
  const preset = LOG_VIEW_FILTERS[view];

  const combinedFilters: ServerLogFilters = {
    ...baseFilters,
    ...(preset.module_names ? { module_name: preset.module_names[0] } : {}),
    ...(preset.severities ? { severity: preset.severities[0] } : {}),
  };

  return useServerLogs(combinedFilters, limit);
}
