import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logReportEvent } from '../utils/serverLogger';

export interface ReportRow {
  id: string;
  assessment_id: string;
  organization_id: string;
  title: string | null;
  report_type: string;
  transportation_mode: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  template_id: string | null;
  report_data: Record<string, unknown> | null;
}

export interface ReportTemplate {
  id: string;
  organization_id: string;
  name: string;
  report_type: string;
  description: string | null;
  config: {
    custom_focus?: string;
    custom_header?: string;
    sections_to_include?: string[];
    include_benchmarks?: boolean;
    include_action_plan?: boolean;
  };
  is_default: boolean;
  created_at: string;
}

export interface AssessmentOption {
  id: string;
  organization_id: string;
  transportation_mode: string | null;
  overall_score: number | null;
  status: string;
  created_at: string;
  organization_name: string | null;
}

export function useReportingCenter(organizationId: string | null) {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [assessments, setAssessments] = useState<AssessmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!organizationId) { setLoading(false); return; }
    setLoading(true);
    const [rRes, tRes, aRes] = await Promise.all([
      supabase
        .from('reports')
        .select('id,assessment_id,organization_id,title,report_type,transportation_mode,status,created_at,updated_at,approved_at,template_id')
        .eq('organization_id', organizationId)
        .in('report_type', ['health_check','benchmark_report','compliance','safety','financial','fleet'])
        .order('created_at', { ascending: false }),
      supabase
        .from('report_templates')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false }),
      supabase
        .from('assessments')
        .select('id,organization_id,transportation_mode,overall_score,status,created_at,organizations(name)')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false }),
    ]);
    setReports((rRes.data ?? []) as ReportRow[]);
    setTemplates((tRes.data ?? []) as ReportTemplate[]);
    setAssessments(
      ((aRes.data ?? []) as Record<string, unknown>[]).map(a => ({
        id: a.id as string,
        organization_id: a.organization_id as string,
        transportation_mode: a.transportation_mode as string | null,
        overall_score: a.overall_score as number | null,
        status: a.status as string,
        created_at: a.created_at as string,
        organization_name: (a.organizations as Record<string, unknown> | null)?.name as string | null,
      }))
    );
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { load(); }, [load]);

  const generateReport = useCallback(async (
    assessmentId: string,
    reportType: string,
    templateId?: string,
  ): Promise<{ success: boolean; reportId?: string; error?: string }> => {
    setGenerating(true);
    setError(null);
    logReportEvent('report_generation_started', 'info', `Report generation started: ${reportType}`, {
      metadata: { assessmentId, reportType, hasTemplate: !!templateId },
      organization_id: organizationId ?? undefined,
    });

    let templateConfig: Record<string, unknown> | undefined;
    if (templateId) {
      const t = templates.find(t => t.id === templateId);
      if (t) templateConfig = t.config;
    }

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('report-generator', {
        body: { assessmentId, reportType, templateConfig },
      });
      if (fnErr) throw fnErr;
      if (!data?.success) throw new Error(data?.error ?? 'Generation failed');
      logReportEvent('report_generation_completed', 'info', `Report generated: ${reportType}`, {
        metadata: { assessmentId, reportType, reportId: data.reportId },
        organization_id: organizationId ?? undefined,
      });
      await load();
      return { success: true, reportId: data.reportId };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      logReportEvent('report_generation_failed', 'error', `Report generation failed: ${msg}`, {
        metadata: { assessmentId, reportType, hasTemplate: !!templateId },
        organization_id: organizationId ?? undefined,
      });
      return { success: false, error: msg };
    } finally {
      setGenerating(false);
    }
  }, [templates, load]);

  const saveTemplate = useCallback(async (
    template: Omit<ReportTemplate, 'id' | 'created_at'>
  ): Promise<{ success: boolean; error?: string }> => {
    const { error } = await supabase.from('report_templates').insert(template);
    if (error) return { success: false, error: error.message };
    await load();
    return { success: true };
  }, [load]);

  const updateTemplate = useCallback(async (
    id: string,
    updates: Partial<Omit<ReportTemplate, 'id' | 'created_at'>>
  ): Promise<{ success: boolean; error?: string }> => {
    const { error } = await supabase.from('report_templates').update(updates).eq('id', id);
    if (error) return { success: false, error: error.message };
    await load();
    return { success: true };
  }, [load]);

  const deleteTemplate = useCallback(async (id: string): Promise<{ success: boolean; error?: string }> => {
    const { error } = await supabase.from('report_templates').delete().eq('id', id);
    if (error) return { success: false, error: error.message };
    await load();
    return { success: true };
  }, [load]);

  const approveReport = useCallback(async (reportId: string): Promise<void> => {
    await supabase.from('reports').update({ status: 'approved', approved_at: new Date().toISOString() }).eq('id', reportId);
    await load();
  }, [load]);

  const deleteReport = useCallback(async (reportId: string): Promise<void> => {
    await supabase.from('reports').delete().eq('id', reportId);
    await load();
  }, [load]);

  return {
    reports, templates, assessments,
    loading, generating, error,
    generateReport, saveTemplate, updateTemplate, deleteTemplate,
    approveReport, deleteReport, refresh: load,
  };
}

export function useReportDetail(reportId: string | null) {
  const [report, setReport] = useState<ReportRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!reportId) { setLoading(false); return; }
    supabase
      .from('reports')
      .select('*')
      .eq('id', reportId)
      .single()
      .then(({ data }) => {
        setReport(data as ReportRow | null);
        setLoading(false);
      });
  }, [reportId]);

  return { report, loading };
}
