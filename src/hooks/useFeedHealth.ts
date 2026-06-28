import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ────────────────────────────────────────────────────────────────────

export type FeedType = 'real_time' | 'near_real_time' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual' | 'manual_upload';
export type RefreshStatus = 'healthy' | 'degraded' | 'stale' | 'failed' | 'never_run' | 'paused';
export type SchemaChangeRisk = 'low' | 'medium' | 'high' | 'unknown';

export interface FeedSource {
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
  // Feed classification
  feed_type: FeedType | null;
  real_time_enabled: boolean;
  batch_enabled: boolean;
  source_reliability_score: number | null;
  schema_change_risk: SchemaChangeRisk;
  refresh_status: RefreshStatus;
  last_successful_sync: string | null;
  last_failed_sync: string | null;
  failure_count: number;
  consecutive_failures: number;
  avg_sync_duration_ms: number | null;
  records_last_sync: number | null;
  priority_tier: number;
  health_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedSyncLog {
  sync_id: string;
  source_id: string;
  sync_started_at: string;
  sync_ended_at: string | null;
  duration_ms: number | null;
  status: 'success' | 'partial' | 'failed' | 'timeout' | 'skipped';
  records_synced: number;
  records_failed: number;
  error_code: string | null;
  error_message: string | null;
  triggered_by: string;
  feed_type: string | null;
  notes: string | null;
  created_at: string;
}

export interface FeedHealthFilters {
  feedType?: FeedType;
  refreshStatus?: RefreshStatus;
  realTimeOnly?: boolean;
  failedOnly?: boolean;
  priorityTier?: number;
}

// ── Hook: useFeedHealth ──────────────────────────────────────────────────────

export function useFeedHealth(filters: FeedHealthFilters = {}) {
  const [sources, setSources] = useState<FeedSource[]>([]);
  const [syncLogs, setSyncLogs] = useState<FeedSyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let q = supabase
        .from('data_source_catalog')
        .select('*')
        .order('priority_tier', { ascending: true })
        .order('source_name');

      if (filters.feedType)      q = q.eq('feed_type', filters.feedType);
      if (filters.refreshStatus) q = q.eq('refresh_status', filters.refreshStatus);
      if (filters.realTimeOnly)  q = q.eq('real_time_enabled', true);
      if (filters.failedOnly)    q = q.eq('refresh_status', 'failed');
      if (filters.priorityTier)  q = q.eq('priority_tier', filters.priorityTier);

      const { data: sourceData, error: srcErr } = await q;
      if (srcErr) throw srcErr;

      const { data: logData, error: logErr } = await supabase
        .from('feed_sync_log')
        .select('*')
        .order('sync_started_at', { ascending: false })
        .limit(300);
      if (logErr) throw logErr;

      setSources((sourceData ?? []) as FeedSource[]);
      setSyncLogs((logData ?? []) as FeedSyncLog[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [filters.feedType, filters.refreshStatus, filters.realTimeOnly, filters.failedOnly, filters.priorityTier]);

  useEffect(() => { load(); }, [load]);

  // Update a source's health fields
  const updateHealth = async (id: string, payload: Partial<FeedSource>): Promise<void> => {
    const { error: err } = await supabase
      .from('data_source_catalog')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (err) throw err;
    setSources(prev => prev.map(s => s.id === id ? { ...s, ...payload } : s));
  };

  // Log a sync event
  const logSync = async (payload: Partial<FeedSyncLog>): Promise<void> => {
    const { error: err } = await supabase.from('feed_sync_log').insert(payload);
    if (err) throw err;
    // Update source health fields based on outcome
    if (payload.source_id) {
      const isSuccess = payload.status === 'success' || payload.status === 'partial';
      await updateHealth(payload.source_id, {
        refresh_status: isSuccess ? 'healthy' : 'failed',
        last_successful_sync: isSuccess ? new Date().toISOString() : undefined,
        last_failed_sync: !isSuccess ? new Date().toISOString() : undefined,
        consecutive_failures: isSuccess ? 0 : undefined,
      });
    }
    await load();
  };

  const markPaused = async (id: string): Promise<void> => {
    await updateHealth(id, { refresh_status: 'paused' });
  };

  const markHealthy = async (id: string): Promise<void> => {
    await updateHealth(id, { refresh_status: 'healthy', consecutive_failures: 0, failure_count: 0 });
  };

  // ── Derived stats ───────────────────────────────────────────────────────────

  const activeSources = sources.filter(s => s.status === 'active');

  const stats = {
    total:            activeSources.length,
    healthy:          activeSources.filter(s => s.refresh_status === 'healthy').length,
    degraded:         activeSources.filter(s => s.refresh_status === 'degraded').length,
    stale:            activeSources.filter(s => s.refresh_status === 'stale').length,
    failed:           activeSources.filter(s => s.refresh_status === 'failed').length,
    neverRun:         activeSources.filter(s => s.refresh_status === 'never_run').length,
    paused:           activeSources.filter(s => s.refresh_status === 'paused').length,
    realTime:         activeSources.filter(s => s.real_time_enabled).length,
    batchEnabled:     activeSources.filter(s => s.batch_enabled).length,
    highPriority:     activeSources.filter(s => s.priority_tier <= 2).length,
    avgReliability:   activeSources.length
      ? Math.round((activeSources.reduce((s, r) => s + (r.source_reliability_score ?? 0), 0) / activeSources.length) * 10) / 10
      : 0,
  };

  // Stale = active, healthy/degraded, but last_successful_sync > expected window
  const staleByFeedType = (src: FeedSource): boolean => {
    if (!src.last_successful_sync) return false;
    const hours = (Date.now() - new Date(src.last_successful_sync).getTime()) / 3600000;
    const limits: Partial<Record<FeedType, number>> = {
      real_time: 1, near_real_time: 4, daily: 28, weekly: 180,
      monthly: 750, quarterly: 2200, annual: 9000,
    };
    return hours > (limits[src.feed_type ?? 'monthly'] ?? 750);
  };

  const staleSources = activeSources.filter(s =>
    s.refresh_status !== 'failed' && staleByFeedType(s)
  );

  const recentFailures = syncLogs.filter(l => l.status === 'failed' || l.status === 'timeout');
  const recentSuccesses = syncLogs.filter(l => l.status === 'success');

  const issueSourceIds = new Set([
    ...activeSources.filter(s => s.refresh_status === 'failed').map(s => s.id),
    ...activeSources.filter(s => s.consecutive_failures >= 2).map(s => s.id),
    ...staleSources.filter(s => s.priority_tier <= 2).map(s => s.id),
  ]);

  const highPriorityIssues = activeSources.filter(s =>
    s.priority_tier <= 2 && issueSourceIds.has(s.id)
  );

  return {
    sources, activeSources, syncLogs, loading, error,
    stats, staleSources, recentFailures, recentSuccesses, highPriorityIssues,
    updateHealth, logSync, markPaused, markHealthy, reload: load,
  };
}
