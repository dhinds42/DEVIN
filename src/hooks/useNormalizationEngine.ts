import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RawDataRecord {
  raw_data_id: string;
  source_id: string | null;
  entity_id: string | null;
  entity_name: string | null;
  transportation_mode: string;
  submode: string | null;
  kpi_name: string;
  raw_value: number | null;
  numerator: number | null;
  denominator: number | null;
  exposure_value: number | null;
  period_start: string | null;
  period_end: string | null;
  source_name: string | null;
  peer_group_id: string | null;
  directionality: 'higher_is_better' | 'lower_is_better' | 'target_value' | 'neutral';
  weight: number;
  missing_flag: boolean;
  status: 'pending' | 'processing' | 'normalized' | 'failed' | 'rejected';
  batch_id: string | null;
  import_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NormalizedValue {
  normalized_value_id: string;
  raw_data_id: string | null;
  indicator_id: string | null;
  entity_id: string | null;
  transportation_mode: string;
  submode: string | null;
  period_end: string | null;
  raw_value: number | null;
  exposure_rate: number | null;
  winsor_low: number | null;
  winsor_high: number | null;
  winsorized_rate: number | null;
  peer_mean: number | null;
  peer_standard_deviation: number | null;
  z_score: number | null;
  percentile_rank: number | null;
  score_0_100: number | null;
  missing_penalty: number;
  final_kpi_score: number | null;
  z_flag: boolean;
  low_sample_flag: boolean;
  rolling_3m: number | null;
  rolling_6m: number | null;
  rolling_12m: number | null;
  domain: string | null;
  normalization_method: string;
  peer_group_id: string | null;
  run_id: string | null;
  created_at: string;
}

export interface NormalizationRun {
  run_id: string;
  entity_id: string | null;
  entity_name: string | null;
  transportation_mode: string | null;
  peer_group_id: string | null;
  period_start: string | null;
  period_end: string | null;
  records_ingested: number;
  records_normalized: number;
  records_failed: number;
  records_flagged: number;
  methods_used: string[];
  status: 'pending' | 'running' | 'completed' | 'failed';
  error_log: Record<string, unknown> | null;
  triggered_by: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface DomainRollup {
  domain: string;
  score: number;
  record_count: number;
  flagged_count: number;
  avg_percentile: number | null;
}

export interface CategoryScore {
  id: string;
  run_id: string;
  entity_id: string | null;
  entity_name: string | null;
  transportation_mode: string | null;
  peer_group_id: string | null;
  category: string;
  kpi_count: number;
  weighted_score: number | null;
  avg_percentile: number | null;
  avg_z_score: number | null;
  flagged_kpi_count: number;
  missing_kpi_count: number;
  period_end: string | null;
  created_at: string;
}

export interface PeerRanking {
  id: string;
  run_id: string;
  entity_id: string | null;
  entity_name: string | null;
  transportation_mode: string | null;
  peer_group_id: string | null;
  kpi_name: string;
  domain: string | null;
  peer_rank: number | null;
  peer_count: number | null;
  percentile_rank: number | null;
  raw_value: number | null;
  peer_mean: number | null;
  peer_median: number | null;
  above_peer_mean: boolean | null;
  period_end: string | null;
  created_at: string;
}

export interface VarianceScore {
  id: string;
  run_id: string;
  entity_id: string | null;
  entity_name: string | null;
  transportation_mode: string | null;
  kpi_name: string;
  domain: string | null;
  benchmark_value: number | null;
  actual_value: number | null;
  variance_abs: number | null;
  variance_pct: number | null;
  variance_score: number | null;
  direction: 'above' | 'below' | 'on_target' | null;
  period_end: string | null;
  created_at: string;
}

export interface MethodRun {
  id: string;
  run_id: string;
  method: string;
  records_in: number;
  records_out: number;
  records_skipped: number;
  avg_score_before: number | null;
  avg_score_after: number | null;
  duration_ms: number | null;
  notes: string | null;
  created_at: string;
}

export const NORMALIZATION_METHODS: Record<string, { label: string; color: string; description: string }> = {
  percentile:          { label: 'Percentile Ranking',   color: 'text-cyan-400',    description: 'Percent of peer group this entity outperforms (adjusted for directionality)' },
  peer_group_ranking:  { label: 'Peer Group Ranking',   color: 'text-blue-400',    description: 'Rank within peer group — 1 = best; includes peer mean and median' },
  z_score:             { label: 'Z-Score',              color: 'text-emerald-400', description: 'Standard deviations from peer mean — centers at 50, ±2σ = ±25 pts' },
  winsorized_z:        { label: 'Winsorization',        color: 'text-violet-400',  description: 'Clamps outliers to P5–P95 fences before z-score computation' },
  exposure_rate:       { label: 'Exposure-Based Rates', color: 'text-amber-400',   description: 'Divides numerator by denominator or raw_value by exposure (miles, vehicles, drivers)' },
  rolling_avg:         { label: 'Rolling Averages',     color: 'text-orange-400',  description: 'Smooths KPI scores over 3m, 6m, and 12m windows to dampen volatility' },
  missing_penalty:     { label: 'Missing Penalty',      color: 'text-red-400',     description: 'Applies −10 pt deduction and sets base score of 40 for absent KPIs' },
};

// ── Raw Data hook ─────────────────────────────────────────────────────────────

export function useRawDataIngestion(filters?: {
  entityId?: string;
  status?: string;
  limit?: number;
}) {
  const [records, setRecords] = useState<RawDataRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('raw_data_ingestion')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(filters?.limit ?? 200);

    if (filters?.entityId) q = q.eq('entity_id', filters.entityId);
    if (filters?.status) q = q.eq('status', filters.status);

    const { data } = await q;
    setRecords((data ?? []) as RawDataRecord[]);
    setLoading(false);
  }, [filters?.entityId, filters?.status, filters?.limit]);

  useEffect(() => { load(); }, [load]);

  const ingest = useCallback(async (records: Partial<RawDataRecord>[]) => {
    setSaving(true);
    const { data, error } = await supabase.functions.invoke('normalization-engine/ingest', {
      body: { records },
    });
    setSaving(false);
    if (!error) await load();
    return { data, error };
  }, [load]);

  const insertDirect = useCallback(async (payload: Partial<RawDataRecord>[]) => {
    setSaving(true);
    const { error } = await supabase.from('raw_data_ingestion').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const stats = {
    total: records.length,
    pending: records.filter(r => r.status === 'pending').length,
    normalized: records.filter(r => r.status === 'normalized').length,
    failed: records.filter(r => r.status === 'failed').length,
  };

  return { records, loading, saving, ingest, insertDirect, refresh: load, stats };
}

// ── Normalized Values hook ────────────────────────────────────────────────────

export function useNormalizedValues(filters?: {
  entityId?: string;
  domain?: string;
  runId?: string;
  limit?: number;
}) {
  const [values, setValues] = useState<NormalizedValue[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('normalized_indicator_values')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(filters?.limit ?? 200);

    if (filters?.entityId) q = q.eq('entity_id', filters.entityId);
    if (filters?.domain) q = q.eq('domain', filters.domain);
    if (filters?.runId) q = q.eq('run_id', filters.runId);

    const { data } = await q;
    setValues((data ?? []) as NormalizedValue[]);
    setLoading(false);
  }, [filters?.entityId, filters?.domain, filters?.runId, filters?.limit]);

  useEffect(() => { load(); }, [load]);

  const domainRollup: DomainRollup[] = (() => {
    const byDomain: Record<string, NormalizedValue[]> = {};
    for (const v of values) {
      const d = v.domain ?? 'unknown';
      byDomain[d] = byDomain[d] ?? [];
      byDomain[d].push(v);
    }
    return Object.entries(byDomain).map(([domain, rows]) => {
      const scores = rows.map(r => r.final_kpi_score).filter((s): s is number => s != null);
      const pcts = rows.map(r => r.percentile_rank).filter((p): p is number => p != null);
      return {
        domain,
        score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 100) / 100 : 0,
        record_count: rows.length,
        flagged_count: rows.filter(r => r.z_flag).length,
        avg_percentile: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 100) / 100 : null,
      };
    }).sort((a, b) => b.score - a.score);
  })();

  return { values, loading, domainRollup, refresh: load };
}

// ── Normalization Runs hook ───────────────────────────────────────────────────

export function useNormalizationRuns(limit = 50) {
  const [runs, setRuns] = useState<NormalizationRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('normalization_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    setRuns((data ?? []) as NormalizationRun[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  const runNormalization = useCallback(async (options: {
    entityId?: string;
    peerGroupId?: string;
    periodEnd?: string;
    batchId?: string;
  }): Promise<{ success: boolean; run_id?: string; error?: string; result?: Record<string, unknown> }> => {
    setRunning(true);
    try {
      const { data, error } = await supabase.rpc('run_normalization_engine', {
        p_entity_id:     options.entityId     ?? null,
        p_peer_group_id: options.peerGroupId  ?? null,
        p_period_end:    options.periodEnd    ?? null,
        p_batch_id:      options.batchId      ?? null,
        p_run_by:        'admin',
      });
      if (error) throw error;
      await load();
      return { success: true, run_id: (data as Record<string, unknown>)?.run_id as string, result: data as Record<string, unknown> };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { success: false, error: msg };
    } finally {
      setRunning(false);
    }
  }, [load]);

  const latestRun = runs[0] ?? null;

  const runStats = {
    total: runs.length,
    completed: runs.filter(r => r.status === 'completed').length,
    failed: runs.filter(r => r.status === 'failed').length,
    totalNormalized: runs.reduce((acc, r) => acc + r.records_normalized, 0),
    totalFlagged: runs.reduce((acc, r) => acc + r.records_flagged, 0),
  };

  return { runs, loading, running, runNormalization, latestRun, runStats, refresh: load };
}

// ── Composite hook for the engine page ───────────────────────────────────────

export function useNormalizationEngine(entityId?: string) {
  const raw = useRawDataIngestion({ entityId, limit: 100 });
  const normalized = useNormalizedValues({ entityId, limit: 100 });
  const runHistory = useNormalizationRuns(20);

  const refreshAll = useCallback(() => {
    raw.refresh();
    normalized.refresh();
    runHistory.refresh();
  }, [raw, normalized, runHistory]);

  return { raw, normalized, runHistory, refreshAll };
}

// ── M10 Category Scores hook ──────────────────────────────────────────────────

export function useCategoryScores(runId?: string | null) {
  const [scores, setScores] = useState<CategoryScore[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('normalization_category_scores')
      .select('*')
      .order('weighted_score', { ascending: false, nullsFirst: false })
      .limit(200);
    if (runId) q = q.eq('run_id', runId);
    const { data } = await q;
    setScores((data ?? []) as CategoryScore[]);
    setLoading(false);
  }, [runId]);

  useEffect(() => { load(); }, [load]);

  return { scores, loading, refresh: load };
}

// ── M10 Peer Rankings hook ────────────────────────────────────────────────────

export function usePeerRankings(runId?: string | null, entityId?: string) {
  const [rankings, setRankings] = useState<PeerRanking[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('normalization_peer_rankings')
      .select('*')
      .order('peer_rank', { ascending: true, nullsFirst: false })
      .limit(500);
    if (runId) q = q.eq('run_id', runId);
    if (entityId) q = q.eq('entity_id', entityId);
    const { data } = await q;
    setRankings((data ?? []) as PeerRanking[]);
    setLoading(false);
  }, [runId, entityId]);

  useEffect(() => { load(); }, [load]);

  return { rankings, loading, refresh: load };
}

// ── M10 Variance Scores hook ──────────────────────────────────────────────────

export function useVarianceScores(runId?: string | null) {
  const [variances, setVariances] = useState<VarianceScore[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('normalization_variance_scores')
      .select('*')
      .order('variance_score', { ascending: true, nullsFirst: false })
      .limit(500);
    if (runId) q = q.eq('run_id', runId);
    const { data } = await q;
    setVariances((data ?? []) as VarianceScore[]);
    setLoading(false);
  }, [runId]);

  useEffect(() => { load(); }, [load]);

  return { variances, loading, refresh: load };
}
