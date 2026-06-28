import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logServerEvent } from '../utils/serverLogger';

export interface StagingRecord {
  id: string;
  upload_id: string | null;
  source_id: string | null;
  source_name: string;
  report_name: string;
  report_year: number | null;
  transportation_mode: string | null;
  metric_name: string;
  metric_description: string | null;
  metric_category: string | null;
  extracted_value: string | null;
  value_raw: string | null;
  value_numeric: number | null;
  unit: string | null;
  industry_segment: string | null;
  geography: string | null;
  percentile_label: string | null;
  reporting_period: string | null;
  period_label: string | null;
  page_number: number | null;
  table_number: number | null;
  confidence_score: number | null;
  extraction_method: string | null;
  data_quality_score: number | null;
  quality_issues: string[] | null;
  review_status: 'pending' | 'approved' | 'rejected' | 'needs_review' | null;
  missing_required_fields?: string[];
  staging_status: 'pending' | 'approved' | 'rejected' | 'imported' | 'skipped' | 'sent_back';
  rejection_reason: string | null;
  review_notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  // Assignment columns
  category_id: string | null;
  indicator_id: string | null;
  peer_group_id: string | null;
  promoted_metric_id: string | null;
  promoted_history_id: string | null;
  send_back_reason: string | null;
  promoted_at: string | null;
  benchmark_history_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StagingCategory {
  id: string;
  category_name: string | null;
  name: string | null;
  category_description: string | null;
  is_core: boolean | null;
  color_hex: string | null;
}

export interface StagingIndicator {
  id: string;
  indicator_name: string;
  indicator_code: string;
  unit: string | null;
  transportation_mode: string | null;
  scoring_domain: string | null;
  benchmark_category: string | null;
}

export interface StagingPeerGroup {
  peer_group_id: string;
  peer_group_name: string;
  transportation_mode: string;
  geography: string | null;
  service_type: string | null;
  fleet_size_min: number | null;
  fleet_size_max: number | null;
}

export interface PromoteAssignment {
  metric_name?: string;
  metric_description?: string;
  extracted_value?: string;
  unit?: string;
  transportation_mode?: string;
  category_id?: string | null;
  indicator_id?: string | null;
  peer_group_id?: string | null;
}

export interface PipelineStep {
  id: string;
  upload_id: string | null;
  step_number: number;
  step_name: string;
  step_status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  started_at: string | null;
  completed_at: string | null;
  duration_ms: number | null;
  records_in: number | null;
  records_out: number | null;
  error_message: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface RejectedImport {
  id: string;
  upload_id: string | null;
  staging_id: string | null;
  source_name: string;
  report_name: string | null;
  metric_name: string | null;
  value_raw: string | null;
  rejection_reason: string;
  rejected_by: string | null;
  quality_issues: string[] | null;
  original_data: Record<string, unknown> | null;
  created_at: string;
}

// ── Lookup hooks ──────────────────────────────────────────────────────────────

export function useStagingLookups() {
  const [categories, setCategories] = useState<StagingCategory[]>([]);
  const [indicators, setIndicators] = useState<StagingIndicator[]>([]);
  const [peerGroups, setPeerGroups] = useState<StagingPeerGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [catRes, indRes, pgRes] = await Promise.all([
        supabase.from('benchmark_categories').select('id, category_name, name, category_description, is_core, color_hex').order('category_name'),
        supabase.from('indicator_dictionary').select('id, indicator_name, indicator_code, unit, transportation_mode, scoring_domain, benchmark_category').eq('status', 'active').order('indicator_name'),
        supabase.from('peer_groups').select('peer_group_id, peer_group_name, transportation_mode, geography, service_type, fleet_size_min, fleet_size_max').eq('active_status', true).order('peer_group_name'),
      ]);
      setCategories((catRes.data ?? []) as StagingCategory[]);
      setIndicators((indRes.data ?? []) as StagingIndicator[]);
      setPeerGroups((pgRes.data ?? []) as StagingPeerGroup[]);
      setLoading(false);
    }
    load();
  }, []);

  return { categories, indicators, peerGroups, loading };
}

// ── Approval Queue hook ───────────────────────────────────────────────────────

export function useApprovalQueue() {
  const [records, setRecords] = useState<StagingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('benchmark_import_staging')
      .select('*')
      .in('staging_status', ['pending', 'approved', 'rejected', 'imported', 'sent_back'])
      .order('created_at', { ascending: false })
      .limit(1000);
    setRecords((data ?? []) as StagingRecord[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateRecord = useCallback(async (id: string, patch: Partial<StagingRecord>) => {
    setSaving(true);
    const { error } = await supabase
      .from('benchmark_import_staging')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (error) throw error;
    setRecords(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
  }, []);

  const assignFields = useCallback(async (id: string, assignment: Partial<PromoteAssignment>) => {
    await updateRecord(id, assignment as Partial<StagingRecord>);
  }, [updateRecord]);

  // Full promote: staging → benchmark_metrics + benchmark_history
  const promoteRecord = useCallback(async (id: string, assignment: PromoteAssignment): Promise<{ metricId: string; historyId: string } | null> => {
    const record = records.find(r => r.id === id);
    if (!record) return null;

    setSaving(true);
    try {
      const now = new Date().toISOString();

      // Apply any last-minute assignment overrides to the record
      const finalMetricName = assignment.metric_name ?? record.metric_name;
      const finalValue = assignment.extracted_value ?? record.extracted_value ?? record.value_raw;
      const finalValueNum = parseFloat(String(finalValue ?? '').replace(/[,$%]/g, '')) || record.value_numeric;
      const finalUnit = assignment.unit ?? record.unit;
      const finalMode = assignment.transportation_mode ?? record.transportation_mode;
      const finalCategoryId = assignment.category_id ?? record.category_id;
      const finalDescription = assignment.metric_description ?? record.metric_description;
      const reportYear = record.report_year ?? new Date().getFullYear();

      // 1. Create benchmark_metrics record
      const metricKey = finalMetricName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 80);
      const { data: metricRow, error: metricErr } = await supabase
        .from('benchmark_metrics')
        .insert({
          metric_name: finalMetricName,
          metric_key: `${metricKey}_${Date.now()}`,
          metric_description: finalDescription ?? null,
          unit: finalUnit,
          transportation_mode: finalMode,
          industry_segment: record.industry_segment,
          benchmark_value: finalValueNum,
          reporting_year: reportYear,
          source_id: record.source_id,
          category_id: finalCategoryId,
          confidence_score: (record.confidence_score ?? 0.5) * 100,
          source_reference: record.report_name,
          is_published: true,
          published_at: now,
          status: 'active',
          data_type: 'numeric',
        })
        .select('id')
        .single();

      if (metricErr || !metricRow) throw new Error(metricErr?.message ?? 'Failed to create benchmark_metrics record');

      // 2. Create benchmark_history record
      const { data: historyRow, error: historyErr } = await supabase
        .from('benchmark_history')
        .insert({
          metric_id: metricRow.id,
          source_id: record.source_id,
          period_year: reportYear,
          percentile_50: finalValueNum,
          mean_value: finalValueNum,
          confidence_score: (record.confidence_score ?? 0.5) * 100,
          status: 'active',
          notes: `Promoted from file ingestion. Source: ${record.report_name} (${record.extraction_method}). Page: ${record.page_number ?? 'N/A'}. Table: ${record.table_number ?? 'N/A'}.`,
          version_number: 1,
          is_current: true,
        })
        .select('id')
        .single();

      if (historyErr || !historyRow) throw new Error(historyErr?.message ?? 'Failed to create benchmark_history record');

      // 3. Update staging record to imported
      await supabase.from('benchmark_import_staging').update({
        staging_status: 'imported',
        review_status: 'approved',
        approved_by: 'admin',
        approved_at: now,
        promoted_metric_id: metricRow.id,
        promoted_history_id: historyRow.id,
        promoted_at: now,
        benchmark_history_id: historyRow.id,
        category_id: finalCategoryId,
        indicator_id: assignment.indicator_id ?? record.indicator_id,
        peer_group_id: assignment.peer_group_id ?? record.peer_group_id,
        updated_at: now,
      }).eq('id', id);

      setRecords(prev => prev.map(r => r.id === id
        ? { ...r, staging_status: 'imported', review_status: 'approved', promoted_metric_id: metricRow.id, promoted_history_id: historyRow.id, promoted_at: now }
        : r
      ));

      return { metricId: metricRow.id, historyId: historyRow.id };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      void logServerEvent({
        module_name: 'Benchmark',
        event_name:  'benchmark_import_failed',
        severity:    'error',
        message:     `Benchmark import promotion failed: ${msg}`,
        metadata:    { stagingId: id, metricName: records.find(r => r.id === id)?.metric_name },
      });
      throw err;
    } finally {
      setSaving(false);
    }
  }, [records]);

  // Reject: archive the record with reason
  const rejectRecord = useCallback(async (id: string, reason: string, reviewedBy = 'admin') => {
    const record = records.find(r => r.id === id);
    setSaving(true);
    const now = new Date().toISOString();
    await supabase.from('benchmark_import_staging').update({
      staging_status: 'rejected',
      review_status: 'rejected',
      rejection_reason: reason,
      reviewed_by: reviewedBy,
      reviewed_at: now,
      updated_at: now,
    }).eq('id', id);
    if (record) {
      await supabase.from('rejected_imports').insert({
        upload_id: record.upload_id,
        staging_id: id,
        source_name: record.source_name,
        report_name: record.report_name,
        metric_name: record.metric_name,
        value_raw: record.value_raw,
        rejection_reason: reason,
        rejected_by: reviewedBy,
        quality_issues: record.quality_issues,
        original_data: record as unknown as Record<string, unknown>,
      });
    }
    setSaving(false);
    setRecords(prev => prev.map(r => r.id === id
      ? { ...r, staging_status: 'rejected', review_status: 'rejected', rejection_reason: reason }
      : r
    ));
  }, [records]);

  // Send back for re-extraction
  const sendBackToExtraction = useCallback(async (id: string, reason = '') => {
    const now = new Date().toISOString();
    await supabase.from('benchmark_import_staging').update({
      staging_status: 'sent_back',
      review_status: null,
      send_back_reason: reason || 'Sent back for re-extraction',
      updated_at: now,
    }).eq('id', id);
    setRecords(prev => prev.map(r => r.id === id
      ? { ...r, staging_status: 'sent_back', send_back_reason: reason }
      : r
    ));
  }, []);

  // Batch promote
  const batchPromote = useCallback(async (ids: string[], assignments: Partial<PromoteAssignment> = {}) => {
    setSaving(true);
    const results: Array<{ id: string; success: boolean; error?: string }> = [];
    for (const id of ids) {
      try {
        await promoteRecord(id, assignments);
        results.push({ id, success: true });
      } catch (err) {
        results.push({ id, success: false, error: err instanceof Error ? err.message : String(err) });
      }
    }
    setSaving(false);
    return results;
  }, [promoteRecord]);

  const queue = records.filter(r => r.staging_status === 'pending' || r.staging_status === 'approved');
  const promoted = records.filter(r => r.staging_status === 'imported');
  const archived = records.filter(r => r.staging_status === 'rejected' || r.staging_status === 'sent_back');

  const stats = {
    total: records.length,
    inQueue: queue.length,
    needsReview: queue.filter(r => r.review_status === 'needs_review').length,
    readyToApprove: queue.filter(r => r.review_status !== 'needs_review').length,
    promoted: promoted.length,
    rejected: records.filter(r => r.staging_status === 'rejected').length,
    sentBack: records.filter(r => r.staging_status === 'sent_back').length,
  };

  return { records, queue, promoted, archived, loading, saving, stats, load, updateRecord, assignFields, promoteRecord, rejectRecord, sendBackToExtraction, batchPromote };
}

// ── Legacy useStagingRecords ──────────────────────────────────────────────────

export function useStagingRecords(uploadId?: string) {
  const [records, setRecords] = useState<StagingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('benchmark_import_staging')
      .select('*')
      .order('created_at', { ascending: false });
    if (uploadId) query = query.eq('upload_id', uploadId);
    const { data } = await query;
    setRecords((data ?? []) as StagingRecord[]);
    setLoading(false);
  }, [uploadId]);

  useEffect(() => { load(); }, [load]);

  const updateRecord = async (id: string, patch: Partial<StagingRecord>) => {
    setSaving(true);
    const { error } = await supabase
      .from('benchmark_import_staging')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    setSaving(false);
    if (error) throw error;
    setRecords(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
  };

  const approveRecord = async (id: string, reviewedBy = 'admin') => {
    const now = new Date().toISOString();
    await updateRecord(id, {
      staging_status: 'approved',
      review_status: 'approved',
      reviewed_by: reviewedBy,
      reviewed_at: now,
      approved_by: reviewedBy,
      approved_at: now,
    });
  };

  const rejectRecord = async (id: string, reason: string, reviewedBy = 'admin') => {
    const record = records.find(r => r.id === id);
    setSaving(true);
    await supabase.from('benchmark_import_staging').update({
      staging_status: 'rejected',
      review_status: 'rejected',
      rejection_reason: reason,
      reviewed_by: reviewedBy,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (record) {
      await supabase.from('rejected_imports').insert({
        upload_id: record.upload_id,
        staging_id: id,
        source_name: record.source_name,
        report_name: record.report_name,
        metric_name: record.metric_name,
        value_raw: record.value_raw,
        rejection_reason: reason,
        rejected_by: reviewedBy,
        quality_issues: record.quality_issues,
        original_data: record as unknown as Record<string, unknown>,
      });
    }
    setSaving(false);
    setRecords(prev => prev.map(r => r.id === id
      ? { ...r, staging_status: 'rejected', rejection_reason: reason }
      : r
    ));
  };

  const bulkApprove = async (ids: string[]) => {
    setSaving(true);
    const now = new Date().toISOString();
    for (const id of ids) {
      await supabase.from('benchmark_import_staging').update({
        staging_status: 'approved',
        review_status: 'approved',
        reviewed_by: 'admin',
        reviewed_at: now,
        approved_by: 'admin',
        approved_at: now,
        updated_at: now,
      }).eq('id', id);
    }
    setSaving(false);
    setRecords(prev => prev.map(r => ids.includes(r.id)
      ? { ...r, staging_status: 'approved', review_status: 'approved', reviewed_by: 'admin', reviewed_at: now, approved_by: 'admin', approved_at: now }
      : r
    ));
  };

  const promoteToHistory = async (id: string, metricId: string, sourceId: string): Promise<string | null> => {
    const record = records.find(r => r.id === id);
    if (!record || record.staging_status !== 'approved') return null;
    setSaving(true);
    const { data: historyRow, error } = await supabase
      .from('benchmark_history')
      .insert({
        metric_id: metricId,
        source_id: sourceId,
        period_year: record.report_year ?? new Date().getFullYear(),
        mean_value: record.value_numeric,
        percentile_50: record.value_numeric,
        confidence_score: record.confidence_score,
        notes: `Imported from ${record.report_name}. Method: ${record.extraction_method}.`,
        status: 'draft',
        version_number: 1,
        is_current: true,
      })
      .select('id')
      .single();
    if (!error && historyRow) {
      await supabase.from('benchmark_import_staging').update({
        staging_status: 'imported',
        benchmark_history_id: historyRow.id,
        updated_at: new Date().toISOString(),
      }).eq('id', id);
      setRecords(prev => prev.map(r => r.id === id
        ? { ...r, staging_status: 'imported', benchmark_history_id: historyRow.id }
        : r
      ));
    }
    setSaving(false);
    return historyRow?.id ?? null;
  };

  const stats = {
    total: records.length,
    pending: records.filter(r => r.staging_status === 'pending' && r.review_status !== 'needs_review').length,
    needsReview: records.filter(r => r.review_status === 'needs_review').length,
    approved: records.filter(r => r.staging_status === 'approved').length,
    rejected: records.filter(r => r.staging_status === 'rejected').length,
    imported: records.filter(r => r.staging_status === 'imported').length,
    highQuality: records.filter(r => (r.data_quality_score ?? 0) >= 70).length,
    lowQuality: records.filter(r => (r.data_quality_score ?? 100) < 70).length,
    avgQuality: records.length > 0
      ? Math.round(records.reduce((s, r) => s + (r.data_quality_score ?? 0), 0) / records.length)
      : 0,
  };

  return { records, loading, saving, stats, approveRecord, rejectRecord, bulkApprove, promoteToHistory, updateRecord, reload: load };
}

export function usePipelineRunLog(uploadId?: string) {
  const [steps, setSteps] = useState<PipelineStep[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('pipeline_run_log')
      .select('*')
      .order('step_number');
    if (uploadId) query = query.eq('upload_id', uploadId);
    const { data } = await query;
    setSteps((data ?? []) as PipelineStep[]);
    setLoading(false);
  }, [uploadId]);

  useEffect(() => { load(); }, [load]);

  return { steps, loading, reload: load };
}

export function useRejectedImports() {
  const [rejected, setRejected] = useState<RejectedImport[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('rejected_imports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    setRejected((data ?? []) as RejectedImport[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { rejected, loading, reload: load };
}
