import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export const SOURCE_GROUPS = [
  'ATRI Research Reports',
  'ExxonMobil Land Fuels White Paper',
  'Transportation Data Sources Master Reference',
  'Fuel Benchmark Source References',
  'Production UX / QA Checklists',
  'Software Validation / Senior Development Checklists',
] as const;

export const SOURCE_CATEGORIES = [
  'Operational Costs','Driver Detention','Diesel Technician Shortage',
  'Driver Demographics','Truck Parking','Cargo Theft','Insurance Cost Risk',
  'Crash Prediction','Crash Accountability','Driver Health','Driver-Facing Cameras',
  'Renewable Diesel','EV Readiness','Fuel Benchmarking','Emissions Benchmarking',
  'Safety Research','Workforce Research','Strategic Risk',
] as const;

export interface SourceLibraryEntry {
  source_library_id: string;
  source_name: string;
  source_group: string;
  publisher: string | null;
  source_type: string | null;
  transportation_mode: string | null;
  benchmark_category: string | null;
  file_type: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
  source_year: number | null;
  update_frequency: string | null;
  extraction_priority: number;
  confidence_score: number;
  active_status: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SourceFileRegistryEntry {
  file_id: string;
  source_library_id: string | null;
  file_name: string;
  file_type: string | null;
  report_title: string | null;
  report_year: number | null;
  publisher: string | null;
  transportation_mode: string | null;
  source_category: string | null;
  storage_path: string | null;
  extraction_template_id: string | null;
  review_status: string;
  uploaded_at: string;
  source_library?: { source_name: string } | null;
}

// ── Source Library ────────────────────────────────────────────────────────────

export function useSourceLibrary() {
  const [entries, setEntries] = useState<SourceLibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('source_library')
      .select('*')
      .order('source_group')
      .order('source_name');
    setEntries((data ?? []) as SourceLibraryEntry[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<SourceLibraryEntry>) => {
    setSaving(true);
    const { error } = await supabase.from('source_library').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<SourceLibraryEntry>) => {
    setSaving(true);
    const { error } = await supabase
      .from('source_library')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('source_library_id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const toggleActive = useCallback(async (id: string, active: boolean) => {
    await supabase.from('source_library').update({ active_status: active }).eq('source_library_id', id);
    await load();
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await supabase.from('source_library').delete().eq('source_library_id', id);
    await load();
  }, [load]);

  const stats = {
    total: entries.length,
    active: entries.filter(e => e.active_status).length,
    byGroup: SOURCE_GROUPS.map(g => ({ group: g, count: entries.filter(e => e.source_group === g).length })),
    byCategory: SOURCE_CATEGORIES.map(c => ({ category: c, count: entries.filter(e => e.benchmark_category === c).length })).filter(c => c.count > 0),
  };

  return { entries, loading, saving, stats, create, update, toggleActive, remove, refresh: load };
}

// ── Source File Registry ──────────────────────────────────────────────────────

export function useSourceFileRegistry() {
  const [files, setFiles] = useState<SourceFileRegistryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('source_file_registry')
      .select('*, source_library(source_name)')
      .order('uploaded_at', { ascending: false });
    setFiles((data ?? []) as SourceFileRegistryEntry[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<SourceFileRegistryEntry>) => {
    setSaving(true);
    const { error } = await supabase.from('source_file_registry').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const updateStatus = useCallback(async (id: string, status: string) => {
    await supabase.from('source_file_registry').update({ review_status: status, updated_at: new Date().toISOString() }).eq('file_id', id);
    await load();
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await supabase.from('source_file_registry').delete().eq('file_id', id);
    await load();
  }, [load]);

  const stats = {
    total: files.length,
    pending: files.filter(f => f.review_status === 'pending').length,
    in_review: files.filter(f => f.review_status === 'in_review').length,
    approved: files.filter(f => f.review_status === 'approved').length,
    extracted: files.filter(f => f.review_status === 'extracted').length,
    rejected: files.filter(f => f.review_status === 'rejected').length,
  };

  return { files, loading, saving, stats, create, updateStatus, remove, refresh: load };
}
