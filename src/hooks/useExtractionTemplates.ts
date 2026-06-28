import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface ExtractionTemplate {
  template_id: string;
  template_name: string;
  source_group: string | null;
  source_name: string | null;
  report_type: string | null;
  file_type: string | null;
  expected_metrics_json: Record<string, unknown> | null;
  extraction_rules_json: Record<string, unknown> | null;
  required_fields_json: Record<string, unknown> | null;
  output_schema_json: Record<string, unknown> | null;
  confidence_threshold: number;
  active_status: boolean;
  version: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function useExtractionTemplates() {
  const [templates, setTemplates] = useState<ExtractionTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('extraction_templates')
      .select('*')
      .order('source_group')
      .order('template_name');
    setTemplates((data ?? []) as ExtractionTemplate[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<ExtractionTemplate>) => {
    setSaving(true);
    const { error } = await supabase.from('extraction_templates').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const update = useCallback(async (id: string, payload: Partial<ExtractionTemplate>) => {
    setSaving(true);
    const { error } = await supabase
      .from('extraction_templates')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('template_id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const toggleActive = useCallback(async (id: string, active: boolean) => {
    await supabase.from('extraction_templates').update({ active_status: active }).eq('template_id', id);
    await load();
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await supabase.from('extraction_templates').delete().eq('template_id', id);
    await load();
  }, [load]);

  const stats = {
    total: templates.length,
    active: templates.filter(t => t.active_status).length,
    byGroup: Array.from(new Set(templates.map(t => t.source_group).filter(Boolean))).map(g => ({
      group: g!,
      count: templates.filter(t => t.source_group === g).length,
    })),
    byFileType: Array.from(new Set(templates.map(t => t.file_type).filter(Boolean))).map(ft => ({
      fileType: ft!,
      count: templates.filter(t => t.file_type === ft).length,
    })),
    avgConfidence: templates.length
      ? Math.round(templates.reduce((s, t) => s + t.confidence_threshold, 0) / templates.length * 10) / 10
      : 0,
  };

  return { templates, loading, saving, stats, create, update, toggleActive, remove, refresh: load };
}
