import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { debug } from '../utils/debug';
import { createDebugHook } from '../utils/createDebugHook';
import { logServerEvent } from '../utils/serverLogger';
import type { RealtimeChannel } from '@supabase/supabase-js';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: string;
  table_name: string;
  record_id: string | null;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  old_data_json: Record<string, unknown> | null;
  new_data_json: Record<string, unknown> | null;
  changed_fields: string[] | null;
  user_id: string | null;
  user_role: string | null;
  entity_type: string | null;
  created_at: string;
}

export interface AuditFilters {
  table_name?: string;
  action?: string;
  user_id?: string;
  from?: string;
  to?: string;
}

export interface AuditStats {
  total_events: number;
  events_today: number;
  events_week: number;
  insert_count: number;
  update_count: number;
  delete_count: number;
  unique_users: number;
  tables_audited: number;
}

export interface VersionHistoryEntry {
  id: string;
  table_name: string;
  record_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  change_summary: string | null;
  changed_by: string | null;
  changed_by_role: string | null;
  previous_data_json: Record<string, unknown> | null;
  new_data_json: Record<string, unknown> | null;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}

export interface VersionStats {
  total_versions: number;
  unique_records: number;
  tables_tracked: number;
  versions_today: number;
}

export type RealtimeStatus = 'connecting' | 'connected' | 'unavailable' | 'error';

// Stable empty filters object reused across renders
export const EMPTY_FILTERS: AuditFilters = {};

// ── Module-level debug hooks ──────────────────────────────────────────────────

const auditDebug   = createDebugHook('AuditLogs');
const versionDebug = createDebugHook('VersionHistory');

// ── Debug utility ─────────────────────────────────────────────────────────────

export function debugSupabaseChannels(): void {
  const channels = supabase.getChannels();
  if (channels.length === 0) {
    debug.log('Supabase', 'No active realtime channels');
    return;
  }
  debug.group('Supabase', `Active realtime channels (${channels.length})`);
  channels.forEach((ch: RealtimeChannel) => {
    debug.log('Supabase', `  • ${ch.topic} — state: ${(ch as unknown as { state: string }).state ?? 'unknown'}`);
  });
  debug.groupEnd();
}

// ── useAuditLogs ──────────────────────────────────────────────────────────────

export function useAuditLogs(filters: AuditFilters = EMPTY_FILTERS, limit = 100) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('connecting');

  const filtersKey = JSON.stringify(filters);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const fetch = useCallback(async () => {
    const f = filtersRef.current;
    setLoading(true);
    try {
      const data = await auditDebug.wrap('Fetch Audit Logs', async () => {
        let q = supabase
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (f.table_name) q = q.eq('table_name', f.table_name);
        if (f.action)     q = q.eq('action', f.action);
        if (f.user_id)    q = q.eq('user_id', f.user_id);
        if (f.from)       q = q.gte('created_at', f.from);
        if (f.to)         q = q.lte('created_at', f.to);

        const { data, error: err } = await q;
        if (err) throw err;
        return (data ?? []) as AuditLog[];
      });

      debug.log('AuditLogs', `Fetch success — ${data.length} records`);
      setError(null);
      setLogs(data);
    } catch (err: unknown) {
      const raw = (err as { message?: string; code?: string }).message ?? String(err);
      const msg = (err as { code?: string }).code === '42501'
        ? 'Permission denied — you do not have access to audit logs'
        : raw;
      debug.error('AuditLogs', 'Fetch error:', msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, limit]);

  useEffect(() => { fetch(); }, [fetch]);

  // Fallback polling
  useEffect(() => {
    const id = setInterval(() => {
      if (realtimeStatus !== 'connected') {
        debug.log('AuditLogs', `Polling fallback — realtime status: ${realtimeStatus}`);
        fetch();
      }
    }, 60_000);
    return () => clearInterval(id);
  }, [fetch, realtimeStatus]);

  // Realtime subscription
  useEffect(() => {
    const timer = auditDebug.startSubscriptionTimer('Subscribe Audit Logs');

    const channel = supabase
      .channel('audit_logs_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        (payload) => {
          const newLog = payload.new as AuditLog;
          debug.group('AuditLogs', 'Realtime event received: INSERT');
          debug.log('AuditLogs', `Table: ${newLog.table_name}`);
          debug.log('AuditLogs', `Record ID: ${newLog.record_id ?? 'n/a'}`);
          debug.log('AuditLogs', `Changed fields: ${newLog.changed_fields?.join(', ') ?? 'none'}`);
          debug.groupEnd();

          const f = filtersRef.current;
          if (f.table_name && newLog.table_name !== f.table_name) return;
          if (f.action     && newLog.action     !== f.action)     return;
          if (f.user_id    && newLog.user_id    !== f.user_id)    return;
          setLogs(prev => [newLog, ...prev].slice(0, limit));
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'audit_logs' },
        (payload) => {
          const updated = payload.new as AuditLog;
          debug.group('AuditLogs', 'Realtime event received: UPDATE');
          debug.log('AuditLogs', `Record ID: ${updated.record_id ?? 'n/a'}`);
          debug.groupEnd();
          setLogs(prev => prev.map(l => l.id === updated.id ? updated : l));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'audit_logs' },
        (payload) => {
          const deleted = payload.old as { id: string };
          debug.group('AuditLogs', 'Realtime event received: DELETE');
          debug.log('AuditLogs', `Deleted log ID: ${deleted.id}`);
          debug.groupEnd();
          setLogs(prev => prev.filter(l => l.id !== deleted.id));
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          timer.markConnected();
          setRealtimeStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          timer.markError(err);
          void logServerEvent({
            module_name: 'AuditLogs',
            event_name:  'realtime_subscription_failed',
            severity:    'warning',
            message:     `Audit logs realtime subscription failed: ${err?.message ?? status}`,
            metadata:    { channel: 'audit_logs_realtime', status },
          });
          setRealtimeStatus('error');
        } else if (status === 'CLOSED') {
          debug.log('AuditLogs', 'Realtime channel closed — falling back to polling');
          setRealtimeStatus('unavailable');
        }
      });

    return () => {
      debug.log('AuditLogs', 'Unsubscribing realtime channel: audit_logs_realtime');
      supabase.removeChannel(channel);
    };
  }, [filtersKey, limit]);

  return { logs, loading, error, realtimeStatus, refetch: fetch };
}

// ── useAuditStats ─────────────────────────────────────────────────────────────

export function useAuditStats() {
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const data = await auditDebug.wrap('Fetch Audit Stats', async () => {
        const { data, error: err } = await supabase.rpc('get_audit_stats');
        if (err) throw err;
        return data as AuditStats ?? null;
      });
      setError(null);
      setStats(data);
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message ?? String(err);
      debug.error('AuditLogs', 'get_audit_stats RPC error:', msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { stats, loading, error, refetch: fetch };
}

// ── useVersionHistory ─────────────────────────────────────────────────────────

export function useVersionHistory(tableName?: string, recordId?: string, limit = 50) {
  const [versions, setVersions] = useState<VersionHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('connecting');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const data = await versionDebug.wrap('Fetch Version History', async () => {
        let q = supabase
          .from('version_history')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);

        if (tableName) q = q.eq('table_name', tableName);
        if (recordId)  q = q.eq('record_id', recordId);

        const { data, error: err } = await q;
        if (err) throw err;
        return (data ?? []) as VersionHistoryEntry[];
      });

      debug.log('VersionHistory', `Fetch success — ${data.length} records`);
      setError(null);
      setVersions(data);
    } catch (err: unknown) {
      const raw = (err as { message?: string; code?: string }).message ?? String(err);
      const msg = (err as { code?: string }).code === '42501'
        ? 'Permission denied — you do not have access to version history'
        : raw;
      debug.error('VersionHistory', 'Fetch error:', msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [tableName, recordId, limit]);

  useEffect(() => { fetch(); }, [fetch]);

  // Fallback polling
  useEffect(() => {
    const id = setInterval(() => {
      if (realtimeStatus !== 'connected') {
        debug.log('VersionHistory', `Polling fallback — realtime status: ${realtimeStatus}`);
        fetch();
      }
    }, 60_000);
    return () => clearInterval(id);
  }, [fetch, realtimeStatus]);

  // Realtime subscription
  useEffect(() => {
    const timer = versionDebug.startSubscriptionTimer('Subscribe Version History');

    const channel = supabase
      .channel('version_history_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'version_history' },
        (payload) => {
          const entry = payload.new as VersionHistoryEntry;
          debug.group('VersionHistory', 'Realtime event received: INSERT');
          debug.log('VersionHistory', `Entity type: ${entry.entity_type ?? entry.table_name}`);
          debug.log('VersionHistory', `Entity ID: ${entry.entity_id ?? entry.record_id}`);
          debug.log('VersionHistory', `Version: v${entry.version_number}`);
          debug.log('VersionHistory', `Changed by role: ${entry.changed_by_role ?? 'system'}`);
          debug.groupEnd();

          if (tableName && entry.table_name !== tableName) return;
          if (recordId  && entry.record_id  !== recordId)  return;
          setVersions(prev => [entry, ...prev].slice(0, limit));
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'version_history' },
        (payload) => {
          const updated = payload.new as VersionHistoryEntry;
          debug.group('VersionHistory', 'Realtime event received: UPDATE');
          debug.log('VersionHistory', `Entity type: ${updated.entity_type ?? updated.table_name}`);
          debug.log('VersionHistory', `Entity ID: ${updated.entity_id ?? updated.record_id}`);
          debug.groupEnd();

          if (tableName && updated.table_name !== tableName) return;
          if (recordId  && updated.record_id  !== recordId)  return;
          setVersions(prev => prev.map(v => v.id === updated.id ? updated : v));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'version_history' },
        (payload) => {
          const deleted = payload.old as { id: string };
          debug.group('VersionHistory', 'Realtime event received: DELETE');
          debug.log('VersionHistory', `Deleted version ID: ${deleted.id}`);
          debug.groupEnd();
          setVersions(prev => prev.filter(v => v.id !== deleted.id));
        }
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          timer.markConnected();
          setRealtimeStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          timer.markError(err);
          void logServerEvent({
            module_name: 'VersionHistory',
            event_name:  'realtime_subscription_failed',
            severity:    'warning',
            message:     `Version history realtime subscription failed: ${err?.message ?? status}`,
            metadata:    { channel: 'version_history_realtime', status },
          });
          setRealtimeStatus('error');
        } else if (status === 'CLOSED') {
          debug.log('VersionHistory', 'Realtime channel closed — falling back to polling');
          setRealtimeStatus('unavailable');
        }
      });

    return () => {
      debug.log('VersionHistory', 'Unsubscribing realtime channel: version_history_realtime');
      supabase.removeChannel(channel);
    };
  }, [tableName, recordId, limit]);

  return { versions, loading, error, realtimeStatus, refetch: fetch };
}

// ── useVersionStats ───────────────────────────────────────────────────────────

export function useVersionStats() {
  const [stats, setStats] = useState<VersionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const data = await versionDebug.wrap('Fetch Version Stats', async () => {
        const { data, error: err } = await supabase.rpc('get_version_stats');
        if (err) throw err;
        return data as VersionStats ?? null;
      });
      setError(null);
      setStats(data);
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message ?? String(err);
      debug.error('VersionHistory', 'get_version_stats RPC error:', msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { stats, loading, error, refetch: fetch };
}

// ── useAuditTables ────────────────────────────────────────────────────────────

export function useAuditTables() {
  const [tables, setTables] = useState<string[]>([]);

  useEffect(() => {
    auditDebug.wrap('Fetch Audit Tables', async () => {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('table_name')
        .limit(500);
      if (error) throw error;
      const rows = (data ?? []) as { table_name: string }[];
      const unique = [...new Set(rows.map(r => r.table_name))].sort();
      debug.log('AuditLogs', `Distinct tables loaded: ${unique.join(', ')}`);
      setTables(unique);
      return unique;
    }).catch((err: unknown) => {
      debug.error('AuditLogs', 'useAuditTables error:', (err as { message?: string }).message ?? String(err));
    });
  }, []);

  return tables;
}
