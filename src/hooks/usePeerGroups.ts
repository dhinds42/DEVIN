import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface PeerGroup {
  peer_group_id: string;
  peer_group_name: string;
  transportation_mode: string;
  submode: string | null;
  fleet_size_min: number | null;
  fleet_size_max: number | null;
  revenue_min: number | null;
  revenue_max: number | null;
  geography: string | null;
  service_type: string | null;
  description: string | null;
  member_count: number;
  active_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface PeerGroupRule {
  rule_id: string;
  peer_group_id: string;
  rule_name: string;
  field_name: string;
  operator: string;
  rule_value: string;
  priority: number;
  active_status: boolean;
  created_at: string;
}

export interface PeerGroupMapping {
  mapping_id: string;
  company_id: string;
  peer_group_id: string;
  confidence_score: number;
  assigned_by: string;
  assigned_at: string;
  is_primary: boolean;
  notes: string | null;
  peer_group?: PeerGroup;
}

export interface PeerGroupBenchmark {
  id: string;
  peer_group_id: string;
  scoring_domain: string;
  metric_key: string | null;
  p25_value: number | null;
  p50_value: number | null;
  p75_value: number | null;
  p90_value: number | null;
  mean_value: number | null;
  std_dev: number | null;
  sample_size: number;
  effective_date: string | null;
  source: string | null;
}

export interface PeerAssignmentRun {
  run_id: string;
  triggered_by: string;
  scope: string;
  scope_value: string | null;
  orgs_evaluated: number;
  orgs_assigned: number;
  assignments_made: number;
  status: 'running' | 'completed' | 'failed';
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface PeerComparisonResult {
  id: string;
  org_id: string;
  peer_group_id: string;
  scoring_domain: string;
  metric_key: string | null;
  org_value: number | null;
  peer_p25: number | null;
  peer_p50: number | null;
  peer_p75: number | null;
  peer_p90: number | null;
  peer_mean: number | null;
  percentile_rank: number | null;
  vs_median: number | null;
  vs_median_pct: number | null;
  performance_tier: 'top_quartile' | 'above_median' | 'below_median' | 'bottom_quartile' | 'no_data' | null;
  computed_at: string;
}

export interface PeerEngineSummary {
  peer_group_id: string;
  peer_group_name: string;
  transportation_mode: string;
  submode: string | null;
  service_type: string | null;
  geography: string | null;
  fleet_size_min: number | null;
  fleet_size_max: number | null;
  member_count: number;
  active_status: boolean;
  rule_count: number;
  benchmark_count: number;
  comparison_count: number;
  avg_percentile_rank: number | null;
  created_at: string;
}

export interface PeerEngineStats {
  total_groups: number;
  active_groups: number;
  total_mappings: number;
  total_comparisons: number;
  total_assignment_runs: number;
  modes_covered: number;
  top_quartile_count: number;
  bottom_quartile_count: number;
}

export function usePeerGroups() {
  const [groups, setGroups] = useState<PeerGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('peer_groups')
      .select('*')
      .order('transportation_mode')
      .order('peer_group_name');
    setGroups((data ?? []) as PeerGroup[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<PeerGroup>) => {
    setSaving(true);
    const { error } = await supabase.from('peer_groups').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<PeerGroup>) => {
    setSaving(true);
    const { error } = await supabase
      .from('peer_groups')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('peer_group_id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const deactivate = useCallback(async (id: string) => {
    await supabase.from('peer_groups').update({ active_status: false }).eq('peer_group_id', id);
    await load();
  }, [load]);

  return { groups, loading, saving, create, update, deactivate, refresh: load };
}

export function usePeerGroupRules(peerGroupId: string | null) {
  const [rules, setRules] = useState<PeerGroupRule[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!peerGroupId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('peer_group_rules')
      .select('*')
      .eq('peer_group_id', peerGroupId)
      .order('priority');
    setRules((data ?? []) as PeerGroupRule[]);
    setLoading(false);
  }, [peerGroupId]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<PeerGroupRule>) => {
    const { error } = await supabase.from('peer_group_rules').insert(payload);
    if (!error) await load();
    return { error };
  }, [load]);

  const remove = useCallback(async (ruleId: string) => {
    await supabase.from('peer_group_rules').delete().eq('rule_id', ruleId);
    await load();
  }, [load]);

  const toggle = useCallback(async (ruleId: string, active: boolean) => {
    await supabase.from('peer_group_rules').update({ active_status: active }).eq('rule_id', ruleId);
    await load();
  }, [load]);

  return { rules, loading, create, remove, toggle, refresh: load };
}

export function usePeerGroupMappings(companyId: string | null) {
  const [mappings, setMappings] = useState<PeerGroupMapping[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!companyId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('peer_group_mappings')
      .select('*, peer_group:peer_groups(*)')
      .eq('company_id', companyId)
      .order('is_primary', { ascending: false })
      .order('confidence_score', { ascending: false });
    setMappings((data ?? []) as PeerGroupMapping[]);
    setLoading(false);
  }, [companyId]);

  useEffect(() => { load(); }, [load]);

  const assign = useCallback(async (payload: {
    company_id: string;
    peer_group_id: string;
    confidence_score?: number;
    assigned_by?: string;
    is_primary?: boolean;
    notes?: string;
  }) => {
    const { error } = await supabase
      .from('peer_group_mappings')
      .upsert({ ...payload, assigned_at: new Date().toISOString() }, { onConflict: 'company_id,peer_group_id' });
    if (!error) await load();
    return { error };
  }, [load]);

  const remove = useCallback(async (mappingId: string) => {
    await supabase.from('peer_group_mappings').delete().eq('mapping_id', mappingId);
    await load();
  }, [load]);

  return { mappings, loading, assign, remove, refresh: load };
}

export function usePeerGroupBenchmarks(peerGroupId: string | null) {
  const [benchmarks, setBenchmarks] = useState<PeerGroupBenchmark[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!peerGroupId) { setLoading(false); return; }
    setLoading(true);
    supabase
      .from('peer_group_benchmarks')
      .select('*')
      .eq('peer_group_id', peerGroupId)
      .order('scoring_domain')
      .then(({ data }) => {
        setBenchmarks((data ?? []) as PeerGroupBenchmark[]);
        setLoading(false);
      });
  }, [peerGroupId]);

  return { benchmarks, loading };
}

// ── M11 Assignment Engine hook ────────────────────────────────────────────────

export function usePeerAssignmentEngine() {
  const [runs, setRuns] = useState<PeerAssignmentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('peer_assignment_runs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(50);
    setRuns((data ?? []) as PeerAssignmentRun[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const runBatch = useCallback(async (): Promise<{ success: boolean; result?: Record<string, unknown>; error?: string }> => {
    setRunning(true);
    try {
      const { data, error } = await supabase.rpc('run_peer_assignment_batch', { p_triggered_by: 'admin' });
      if (error) throw error;
      await load();
      return { success: true, result: data as Record<string, unknown> };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      setRunning(false);
    }
  }, [load]);

  const runForOrg = useCallback(async (orgId: string): Promise<{ success: boolean; result?: Record<string, unknown>; error?: string }> => {
    setRunning(true);
    try {
      const { data, error } = await supabase.rpc('assign_single_org', { p_org_id: orgId, p_triggered_by: 'admin' });
      if (error) throw error;
      await load();
      return { success: true, result: data as Record<string, unknown> };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      setRunning(false);
    }
  }, [load]);

  const runStats = {
    total: runs.length,
    completed: runs.filter(r => r.status === 'completed').length,
    failed: runs.filter(r => r.status === 'failed').length,
    totalAssigned: runs.reduce((s, r) => s + r.assignments_made, 0),
    totalOrgs: runs.reduce((s, r) => s + r.orgs_evaluated, 0),
  };

  return { runs, loading, running, runBatch, runForOrg, runStats, refresh: load };
}

// ── M11 Peer Comparison hook ──────────────────────────────────────────────────

export function usePeerComparisons(peerGroupId?: string | null) {
  const [results, setResults] = useState<PeerComparisonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('peer_comparison_results')
      .select('*')
      .order('scoring_domain')
      .limit(500);
    if (peerGroupId) q = q.eq('peer_group_id', peerGroupId);
    const { data } = await q;
    setResults((data ?? []) as PeerComparisonResult[]);
    setLoading(false);
  }, [peerGroupId]);

  useEffect(() => { load(); }, [load]);

  const compareOrg = useCallback(async (orgId: string, groupId: string): Promise<{ success: boolean; count?: number; error?: string }> => {
    setComputing(true);
    try {
      const { data, error } = await supabase.rpc('compare_org_to_peers', {
        p_org_id: orgId,
        p_peer_group_id: groupId,
      });
      if (error) throw error;
      await load();
      return { success: true, count: data as number };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      setComputing(false);
    }
  }, [load]);

  const refreshPercentiles = useCallback(async (groupId: string): Promise<{ success: boolean; count?: number; error?: string }> => {
    setComputing(true);
    try {
      const { data, error } = await supabase.rpc('compute_peer_percentile_rankings', { p_peer_group_id: groupId });
      if (error) throw error;
      await load();
      return { success: true, count: data as number };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      setComputing(false);
    }
  }, [load]);

  return { results, loading, computing, compareOrg, refreshPercentiles, refresh: load };
}

// ── M11 Engine Summary hook ───────────────────────────────────────────────────

export function usePeerEngineSummary() {
  const [summary, setSummary] = useState<PeerEngineSummary[]>([]);
  const [stats, setStats] = useState<PeerEngineStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [sumRes, statsRes] = await Promise.all([
      supabase.from('peer_engine_summary').select('*').order('member_count', { ascending: false }),
      supabase.rpc('get_peer_engine_stats'),
    ]);
    setSummary((sumRes.data ?? []) as PeerEngineSummary[]);
    setStats((statsRes.data as PeerEngineStats) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { summary, stats, loading, refresh: load };
}

