import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

export interface TBHITenant {
  tenant_id: string;
  tenant_name: string;
  tenant_slug: string;
  active_status: boolean;
  plan_tier: string | null;
  created_at: string;
  updated_at: string;
}

export interface TBHITenantMember {
  member_id: string;
  tenant_id: string;
  user_id: string;
  tenant_role: string;
  created_at: string;
  tenant?: TBHITenant | null;
}

export interface TBHIEntity {
  entity_id: string;
  tenant_id: string;
  entity_name: string;
  entity_type: string;
  parent_entity_id: string | null;
  metadata: Record<string, unknown> | null;
  active_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface MetricCatalogEntry {
  metric_id: string;
  metric_slug: string;
  metric_name: string;
  metric_group: string | null;
  unit: string | null;
  description: string | null;
  numerator_field: string | null;
  denominator_field: string | null;
  missing_denominator_policy: string;
  fallback_metric_id: string | null;
  is_ratio_metric: boolean;
  active_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaxonomyVersion {
  version_id: string;
  version_label: string;
  taxonomy_mode: string;
  metric_definitions: Record<string, unknown> | null;
  effective_date: string;
  deprecated_date: string | null;
  is_current: boolean;
  notes: string | null;
  created_at: string;
}

export interface ResamplingPolicy {
  policy_id: string;
  metric_slug: string | null;
  resampling_method: string;
  min_coverage_pct: number | null;
  max_gap_days: number | null;
  fallback_method: string | null;
  active_status: boolean;
  notes: string | null;
  created_at: string;
}

export interface DenominatorCheck {
  check_id: string;
  check_name: string;
  check_type: string;
  metric_slug: string | null;
  description: string | null;
  severity: string;
  active_status: boolean;
  created_at: string;
}

export interface RLSValidationRule {
  rule_id: string;
  rule_name: string;
  table_name: string;
  policy_type: string;
  expected_predicate: string | null;
  active_status: boolean;
  last_validated_at: string | null;
  created_at: string;
}

// ── Tenants ──────────────────────────────────────────────────────────────────

export function useTenants() {
  const [tenants, setTenants] = useState<TBHITenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tbhi_tenants').select('*').order('tenant_name');
    setTenants((data ?? []) as TBHITenant[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<TBHITenant>) => {
    setSaving(true);
    const { error } = await supabase.from('tbhi_tenants').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<TBHITenant>) => {
    setSaving(true);
    const { error } = await supabase.from('tbhi_tenants').update({ ...payload, updated_at: new Date().toISOString() }).eq('tenant_id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const stats = {
    total: tenants.length,
    active: tenants.filter(t => t.active_status).length,
    byPlan: Array.from(new Set(tenants.map(t => t.plan_tier).filter(Boolean))).map(p => ({
      plan: p!, count: tenants.filter(t => t.plan_tier === p).length,
    })),
  };

  return { tenants, loading, saving, stats, create, update, refresh: load };
}

// ── Entities ─────────────────────────────────────────────────────────────────

export function useEntities(tenantId?: string) {
  const [entities, setEntities] = useState<TBHIEntity[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('tbhi_entities').select('*').order('entity_name');
    if (tenantId) query = query.eq('tenant_id', tenantId);
    const { data } = await query;
    setEntities((data ?? []) as TBHIEntity[]);
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  return { entities, loading, refresh: load };
}

// ── Metric Catalog ────────────────────────────────────────────────────────────

export function useMetricCatalog() {
  const [metrics, setMetrics] = useState<MetricCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tbhi_metric_catalog').select('*').order('metric_group').order('metric_name');
    setMetrics((data ?? []) as MetricCatalogEntry[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<MetricCatalogEntry>) => {
    setSaving(true);
    const { error } = await supabase.from('tbhi_metric_catalog').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<MetricCatalogEntry>) => {
    setSaving(true);
    const { error } = await supabase.from('tbhi_metric_catalog').update({ ...payload, updated_at: new Date().toISOString() }).eq('metric_id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const byGroup = useMemo(() => {
    const groups: Record<string, MetricCatalogEntry[]> = {};
    metrics.forEach(m => {
      const g = m.metric_group ?? 'Uncategorized';
      if (!groups[g]) groups[g] = [];
      groups[g].push(m);
    });
    return groups;
  }, [metrics]);

  return { metrics, loading, saving, byGroup, create, update, refresh: load };
}

// ── Taxonomy Versions ─────────────────────────────────────────────────────────

export function useTaxonomyVersions() {
  const [versions, setVersions] = useState<TaxonomyVersion[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tbhi_taxonomy_versions').select('*').order('effective_date', { ascending: false });
    setVersions((data ?? []) as TaxonomyVersion[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const current = versions.find(v => v.is_current);

  return { versions, current, loading, refresh: load };
}

// ── Resampling Policies ───────────────────────────────────────────────────────

export function useResamplingPolicies() {
  const [policies, setPolicies] = useState<ResamplingPolicy[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tbhi_resampling_policies').select('*').eq('active_status', true).order('metric_slug');
    setPolicies((data ?? []) as ResamplingPolicy[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { policies, loading, refresh: load };
}

// ── Denominator Checks ────────────────────────────────────────────────────────

export function useDenominatorChecks() {
  const [checks, setChecks] = useState<DenominatorCheck[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tbhi_denominator_checks').select('*').eq('active_status', true).order('check_name');
    setChecks((data ?? []) as DenominatorCheck[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const bySeverity = {
    critical: checks.filter(c => c.severity === 'critical').length,
    warning: checks.filter(c => c.severity === 'warning').length,
    info: checks.filter(c => c.severity === 'info').length,
  };

  return { checks, loading, bySeverity, refresh: load };
}

// ── RLS Validation Rules ──────────────────────────────────────────────────────

export function useRLSValidationRules() {
  const [rules, setRules] = useState<RLSValidationRule[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tbhi_rls_validation_rules').select('*').eq('active_status', true).order('table_name');
    setRules((data ?? []) as RLSValidationRule[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const byTable = useMemo(() => {
    const tables: Record<string, RLSValidationRule[]> = {};
    rules.forEach(r => {
      if (!tables[r.table_name]) tables[r.table_name] = [];
      tables[r.table_name].push(r);
    });
    return tables;
  }, [rules]);

  return { rules, loading, byTable, refresh: load };
}
