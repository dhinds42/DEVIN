import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logBenchmarkEvent } from '../utils/serverLogger';

export interface ApprovalRecord {
  staging_id: string;
  file_id: string | null;
  source_id: string | null;
  source_display_name: string | null;
  source_name: string;
  report_name: string;
  report_year: number | null;
  metric_name: string;
  metric_definition: string | null;
  benchmark_value: string | null;
  value_numeric: number | null;
  unit: string | null;
  transportation_mode: string | null;
  industry_segment: string | null;
  geography: string | null;
  reporting_period: string | null;
  page_number: number | null;
  table_reference: number | null;
  confidence_score: number | null;
  data_quality_score: number | null;
  extraction_method: string | null;
  quality_issues: string[] | null;
  staging_status: 'pending' | 'approved' | 'rejected' | 'imported' | 'sent_back';
  review_status: 'pending' | 'needs_review' | 'approved' | 'rejected' | null;
  rejection_reason: string | null;
  send_back_reason: string | null;
  review_notes: string | null;
  notes: string | null;
  // assignments
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  indicator_id: string | null;
  indicator_name: string | null;
  indicator_code: string | null;
  peer_group_id: string | null;
  peer_group_name: string | null;
  // promotion results
  promoted_metric_id: string | null;
  promoted_history_id: string | null;
  promoted_indicator_id: string | null;
  promoted_norm_value_id: string | null;
  promoted_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  // edit tracking
  definition_edited: string | null;
  value_edited: string | null;
  value_numeric_edited: number | null;
  category_assigned: string | null;
  mode_assigned: string | null;
  created_at: string;
  updated_at: string;
}

export interface EditableFields {
  metric_name?: string;
  definition_edited?: string;
  value_edited?: string;
  value_numeric_edited?: number | null;
  unit?: string;
  mode_assigned?: string;
  category_id?: string | null;
  indicator_id?: string | null;
  peer_group_id?: string | null;
  notes?: string;
}

export interface ApprovalStats {
  total: number;
  pending: number;
  needs_review: number;
  approved: number;
  rejected: number;
  sent_back: number;
  imported: number;
  avg_confidence: number | null;
}

export interface PromotionResult {
  metric_id: string;
  history_id: string;
  indicator_id: string;
  norm_value_id: string | null;
}

export interface ApprovalLogEntry {
  id: string;
  staging_id: string;
  action: 'approved' | 'rejected' | 'sent_back' | 'edited' | 'assigned';
  previous_status: string | null;
  new_status: string | null;
  changed_fields: Record<string, unknown> | null;
  performed_by: string;
  reason: string | null;
  promoted_to: PromotionResult | null;
  performed_at: string;
}

export interface LookupCategory {
  id: string;
  category_name: string | null;
  name: string | null;
  color_hex: string | null;
}

export interface LookupIndicator {
  id: string;
  indicator_name: string;
  indicator_code: string;
  unit: string | null;
  transportation_mode: string | null;
}

export interface LookupPeerGroup {
  peer_group_id: string;
  peer_group_name: string;
  transportation_mode: string;
}

export function useBenchmarkApprovalQueue() {
  const [records, setRecords]       = useState<ApprovalRecord[]>([]);
  const [auditLog, setAuditLog]     = useState<ApprovalLogEntry[]>([]);
  const [stats, setStats]           = useState<ApprovalStats | null>(null);
  const [categories, setCategories] = useState<LookupCategory[]>([]);
  const [indicators, setIndicators] = useState<LookupIndicator[]>([]);
  const [peerGroups, setPeerGroups] = useState<LookupPeerGroup[]>([]);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);

  const loadLookups = useCallback(async () => {
    const [catRes, indRes, pgRes] = await Promise.all([
      supabase.from('benchmark_categories').select('id, category_name, name, color_hex').order('category_name'),
      supabase.from('indicator_dictionary').select('id, indicator_name, indicator_code, unit, transportation_mode').eq('status', 'active').order('indicator_name'),
      supabase.from('peer_groups').select('peer_group_id, peer_group_name, transportation_mode').eq('active_status', true).order('peer_group_name'),
    ]);
    setCategories((catRes.data ?? []) as LookupCategory[]);
    setIndicators((indRes.data ?? []) as LookupIndicator[]);
    setPeerGroups((pgRes.data ?? []) as LookupPeerGroup[]);
  }, []);

  const loadStats = useCallback(async () => {
    const { data } = await supabase.rpc('get_approval_queue_stats');
    if (data && data[0]) setStats(data[0] as ApprovalStats);
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('benchmark_approval_queue_view')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(2000);
    setRecords((data ?? []) as ApprovalRecord[]);
    setLoading(false);
  }, []);

  const loadAuditLog = useCallback(async () => {
    const { data } = await supabase
      .from('benchmark_approval_log')
      .select('*')
      .order('performed_at', { ascending: false })
      .limit(200);
    setAuditLog((data ?? []) as ApprovalLogEntry[]);
  }, []);

  useEffect(() => {
    Promise.all([loadRecords(), loadStats(), loadLookups(), loadAuditLog()]);
  }, [loadRecords, loadStats, loadLookups, loadAuditLog]);

  const editRecord = useCallback(async (stagingId: string, fields: EditableFields) => {
    setSaving(true);
    const prev = records.find(r => r.staging_id === stagingId);
    const { error } = await supabase
      .from('benchmark_import_staging')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', stagingId);
    if (error) { setSaving(false); throw error; }

    await supabase.from('benchmark_approval_log').insert({
      staging_id:    stagingId,
      action:        'edited',
      previous_status: prev?.staging_status ?? null,
      new_status:    prev?.staging_status ?? null,
      changed_fields: fields as Record<string, unknown>,
      performed_by:  'admin',
    });

    setRecords(prev => prev.map(r => r.staging_id === stagingId ? { ...r, ...fields } : r));
    await loadStats();
    setSaving(false);
  }, [records, loadStats]);

  const approveRecord = useCallback(async (
    stagingId: string,
    overrides?: { categoryId?: string; indicatorId?: string; peerGroupId?: string }
  ): Promise<PromotionResult | null> => {
    setSaving(true);
    const { data, error } = await supabase.rpc('promote_staging_record', {
      p_staging_id:    stagingId,
      p_category_id:   overrides?.categoryId   ?? null,
      p_indicator_id:  overrides?.indicatorId  ?? null,
      p_peer_group_id: overrides?.peerGroupId  ?? null,
      p_approved_by:   'admin',
    });
    setSaving(false);
    if (error) throw error;
    const result = data as PromotionResult;
    logBenchmarkEvent('benchmark_approved', 'info', `Benchmark record approved`, {
      metadata: { stagingId, categoryId: overrides?.categoryId, indicatorId: overrides?.indicatorId },
    });
    setRecords(prev => prev.map(r =>
      r.staging_id === stagingId
        ? { ...r, staging_status: 'imported', review_status: 'approved', promoted_at: new Date().toISOString(), ...result }
        : r
    ));
    await loadStats();
    await loadAuditLog();
    return result;
  }, [loadStats, loadAuditLog]);

  const rejectRecord = useCallback(async (stagingId: string, reason: string) => {
    setSaving(true);
    const now = new Date().toISOString();
    const prev = records.find(r => r.staging_id === stagingId);
    await supabase.from('benchmark_import_staging').update({
      staging_status:   'rejected',
      review_status:    'rejected',
      rejection_reason: reason,
      reviewed_by:      'admin',
      reviewed_at:      now,
      updated_at:       now,
    }).eq('id', stagingId);

    await supabase.from('benchmark_approval_log').insert({
      staging_id: stagingId, action: 'rejected',
      previous_status: prev?.staging_status ?? null, new_status: 'rejected',
      performed_by: 'admin', reason,
    });

    logBenchmarkEvent('benchmark_rejected', 'info', `Benchmark record rejected: ${reason}`, {
      metadata: { stagingId, reason },
    });
    setRecords(prev => prev.map(r =>
      r.staging_id === stagingId
        ? { ...r, staging_status: 'rejected', review_status: 'rejected', rejection_reason: reason }
        : r
    ));
    await loadStats();
    await loadAuditLog();
    setSaving(false);
  }, [records, loadStats, loadAuditLog]);

  const sendBack = useCallback(async (stagingId: string, reason: string) => {
    setSaving(true);
    const now = new Date().toISOString();
    const prev = records.find(r => r.staging_id === stagingId);
    await supabase.from('benchmark_import_staging').update({
      staging_status:  'sent_back',
      review_status:   'needs_review',
      send_back_reason: reason || 'Sent back for review',
      updated_at:      now,
    }).eq('id', stagingId);

    await supabase.from('benchmark_approval_log').insert({
      staging_id: stagingId, action: 'sent_back',
      previous_status: prev?.staging_status ?? null, new_status: 'sent_back',
      performed_by: 'admin', reason,
    });

    setRecords(prev => prev.map(r =>
      r.staging_id === stagingId
        ? { ...r, staging_status: 'sent_back', review_status: 'needs_review', send_back_reason: reason }
        : r
    ));
    await loadStats();
    await loadAuditLog();
    setSaving(false);
  }, [records, loadStats, loadAuditLog]);

  const batchApprove = useCallback(async (stagingIds: string[]): Promise<{ promoted: number; failed: number }> => {
    setSaving(true);
    const { data, error } = await supabase.rpc('batch_promote_staging_records', {
      p_staging_ids: stagingIds,
      p_approved_by: 'admin',
    });
    setSaving(false);
    if (error) throw error;
    const result = data as { promoted: number; failed: number };
    await Promise.all([loadRecords(), loadStats(), loadAuditLog()]);
    return result;
  }, [loadRecords, loadStats, loadAuditLog]);

  const batchReject = useCallback(async (stagingIds: string[], reason = 'Batch rejected') => {
    setSaving(true);
    const now = new Date().toISOString();
    await supabase.from('benchmark_import_staging')
      .update({ staging_status: 'rejected', review_status: 'rejected', rejection_reason: reason, reviewed_by: 'admin', reviewed_at: now, updated_at: now })
      .in('id', stagingIds);
    setRecords(prev => prev.map(r =>
      stagingIds.includes(r.staging_id)
        ? { ...r, staging_status: 'rejected', review_status: 'rejected', rejection_reason: reason }
        : r
    ));
    await loadStats();
    setSaving(false);
  }, [loadStats]);

  const refresh = useCallback(() =>
    Promise.all([loadRecords(), loadStats(), loadAuditLog()])
  , [loadRecords, loadStats, loadAuditLog]);

  // Derived sets
  const queue    = records.filter(r => r.staging_status === 'pending' || r.staging_status === 'approved' || r.staging_status === 'sent_back');
  const promoted = records.filter(r => r.staging_status === 'imported');
  const rejected = records.filter(r => r.staging_status === 'rejected');

  return {
    records, queue, promoted, rejected, auditLog,
    stats, categories, indicators, peerGroups,
    loading, saving,
    editRecord, approveRecord, rejectRecord, sendBack,
    batchApprove, batchReject,
    refresh,
  };
}
