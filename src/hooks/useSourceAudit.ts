import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface SourceAuditEntry {
  source_audit_id: string;
  source_name: string;
  dataset_name: string;
  mode: string | null;
  submode: string | null;
  owner: string | null;
  website_url: string | null;
  api_url: string | null;
  access_method: string | null;
  api_available: boolean;
  auth_required: boolean;
  refresh_frequency: string | null;
  update_frequency: string | null;   // alias for refresh_frequency (MODULE 9)
  last_checked: string | null;
  last_reviewed: string | null;      // alias for last_checked (MODULE 9)
  historical_depth: string | null;
  geography: string | null;
  kpi_domain: string | null;
  grain: string | null;
  schema_stability: string | null;
  reliability_score: number | null;
  tbhi_priority_score: number | null;
  benchmark_source_id: string | null;
  api_integration_id: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export type SourceAuditInsert = Omit<SourceAuditEntry, 'source_audit_id' | 'created_at' | 'updated_at'>;

export interface SourceAuditFilters {
  search?: string;
  mode?: string;
  kpi_domain?: string;
  api_available?: boolean;
  status?: string;
}

export function useSourceAudit(filters: SourceAuditFilters = {}) {
  const [entries, setEntries] = useState<SourceAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let q = supabase
        .from('source_audit_catalog')
        .select('*')
        .order('tbhi_priority_score', { ascending: false, nullsFirst: false });

      if (filters.mode) q = q.eq('mode', filters.mode);
      if (filters.kpi_domain) q = q.eq('kpi_domain', filters.kpi_domain);
      if (filters.api_available != null) q = q.eq('api_available', filters.api_available);
      if (filters.status) q = q.eq('status', filters.status);

      const { data, error: err } = await q;
      if (err) throw err;

      let rows = (data ?? []) as SourceAuditEntry[];
      if (filters.search) {
        const s = filters.search.toLowerCase();
        rows = rows.filter(r =>
          r.source_name.toLowerCase().includes(s) ||
          r.dataset_name.toLowerCase().includes(s) ||
          (r.owner ?? '').toLowerCase().includes(s) ||
          (r.kpi_domain ?? '').toLowerCase().includes(s)
        );
      }
      setEntries(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [filters.search, filters.mode, filters.kpi_domain, filters.api_available, filters.status]);

  useEffect(() => { load(); }, [load]);

  const create = async (payload: Partial<SourceAuditInsert>): Promise<SourceAuditEntry> => {
    const { data, error: err } = await supabase
      .from('source_audit_catalog')
      .insert(payload)
      .select()
      .single();
    if (err) throw err;
    await load();
    return data as SourceAuditEntry;
  };

  const update = async (id: string, payload: Partial<SourceAuditInsert>): Promise<void> => {
    const { error: err } = await supabase
      .from('source_audit_catalog')
      .update(payload)
      .eq('source_audit_id', id);
    if (err) throw err;
    await load();
  };

  const remove = async (id: string): Promise<void> => {
    const { error: err } = await supabase
      .from('source_audit_catalog')
      .delete()
      .eq('source_audit_id', id);
    if (err) throw err;
    setEntries(prev => prev.filter(e => e.source_audit_id !== id));
  };

  const markChecked = async (id: string): Promise<void> => {
    const today = new Date().toISOString().split('T')[0];
    await update(id, { last_checked: today, last_reviewed: today } as Partial<SourceAuditInsert>);
  };

  // Derived stats
  const stats = {
    total: entries.length,
    apiEnabled: entries.filter(e => e.api_available).length,
    active: entries.filter(e => e.status === 'active').length,
    underReview: entries.filter(e => e.status === 'under_review').length,
    avgReliability: entries.length
      ? Math.round((entries.reduce((s, e) => s + (e.reliability_score ?? 0), 0) / entries.length) * 10) / 10
      : 0,
    avgPriority: entries.length
      ? Math.round((entries.reduce((s, e) => s + (e.tbhi_priority_score ?? 0), 0) / entries.length) * 10) / 10
      : 0,
    needsCheck: entries.filter(e => {
      const dateStr = e.last_reviewed ?? e.last_checked;
      if (!dateStr) return true;
      const daysSince = (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
      return daysSince > 30;
    }).length,
  };

  return { entries, loading, error, stats, create, update, remove, markChecked, reload: load };
}
