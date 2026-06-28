import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ExtractionRecord {
  id: string;
  upload_id: string;
  source_id: string | null;
  source_name: string;
  report_name: string;
  report_year: number | null;
  transportation_mode: string | null;
  metric_name: string;
  metric_description: string | null;
  metric_category: string | null;
  // MODULE 5 output fields
  extracted_value: string | null;
  value_raw: string | null;
  value_numeric: number | null;
  unit: string | null;
  industry_segment: string | null;
  geography: string | null;
  reporting_period: string | null;
  period_label: string | null;
  page_number: number | null;
  table_number: number | null;
  table_reference: string | null;
  percentile_label: string | null;
  confidence_score: number;
  data_quality_score: number;
  extraction_method: string;
  quality_issues: string[] | null;
  staging_status: 'pending' | 'approved' | 'rejected' | 'imported';
  review_status: 'pending' | 'needs_review' | 'approved' | 'rejected';
  rejection_reason: string | null;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  source_type: string | null;
  detected_mode: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExtractionSummary {
  upload_id: string;
  source_name: string;
  report_name: string;
  report_year: number | null;
  transportation_mode: string | null;
  file_type: string;
  file_size_bytes: number | null;
  storage_bucket: string;
  upload_status: string;
  extraction_status: string;
  file_review_status: string;
  extracted_records: number | null;
  uploaded_at: string;
  updated_at: string;
  total_staged: number;
  approved_count: number;
  rejected_count: number;
  pending_count: number;
  needs_review_count: number;
  avg_confidence: number | null;
  avg_quality_score: number | null;
}

// MODULE 5 required output fields
export interface ExtractionOutputRecord {
  source_name: string;
  report_name: string;
  report_year: number | null;
  metric_name: string;
  metric_definition: string | null;
  benchmark_value: string | null;
  unit: string | null;
  transportation_mode: string | null;
  industry_segment: string | null;
  geography: string | null;
  reporting_period: string | null;
  page_number: number | null;
  table_reference: string | null;
  confidence_score: number;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useBenchmarkExtractionEngine() {
  const [summaries, setSummaries] = useState<ExtractionSummary[]>([]);
  const [records, setRecords] = useState<ExtractionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSummaries = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('benchmark_extraction_summary')
      .select('*')
      .order('uploaded_at', { ascending: false });
    if (err) setError(err.message);
    else setSummaries((data ?? []) as ExtractionSummary[]);
    setLoading(false);
  }, []);

  const loadRecords = useCallback(async (uploadId?: string) => {
    setLoadingRecords(true);
    let query = supabase
      .from('benchmark_import_staging')
      .select('*')
      .order('confidence_score', { ascending: false });
    if (uploadId) query = query.eq('upload_id', uploadId);
    const { data, error: err } = await query;
    if (!err) setRecords((data ?? []) as ExtractionRecord[]);
    setLoadingRecords(false);
  }, []);

  useEffect(() => {
    loadSummaries();
    loadRecords();
  }, [loadSummaries, loadRecords]);

  const triggerExtraction = async (uploadId: string): Promise<{ staged_records: number; extraction_mode: string } | null> => {
    try {
      const { data, error: err } = await supabase.functions.invoke('extract-benchmark-file', {
        body: { upload_id: uploadId },
      });
      if (err) throw new Error(err.message);
      await loadSummaries();
      await loadRecords();
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Extraction failed');
      return null;
    }
  };

  const approveRecord = async (id: string, approvedBy = 'admin') => {
    const { error: err } = await supabase
      .from('benchmark_import_staging')
      .update({
        staging_status: 'approved',
        review_status: 'approved',
        approved_by: approvedBy,
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (!err) {
      setRecords(prev => prev.map(r => r.id === id
        ? { ...r, staging_status: 'approved', review_status: 'approved', approved_by: approvedBy, approved_at: new Date().toISOString() }
        : r));
      await loadSummaries();
    }
    return !err;
  };

  const rejectRecord = async (id: string, reason?: string) => {
    const { error: err } = await supabase
      .from('benchmark_import_staging')
      .update({
        staging_status: 'rejected',
        review_status: 'rejected',
        rejection_reason: reason ?? null,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (!err) {
      setRecords(prev => prev.map(r => r.id === id
        ? { ...r, staging_status: 'rejected', review_status: 'rejected', rejection_reason: reason ?? null }
        : r));
      await loadSummaries();
    }
    return !err;
  };

  const batchApprove = async (ids: string[]) => {
    const now = new Date().toISOString();
    const { error: err } = await supabase
      .from('benchmark_import_staging')
      .update({ staging_status: 'approved', review_status: 'approved', approved_by: 'admin', approved_at: now, updated_at: now })
      .in('id', ids);
    if (!err) {
      setRecords(prev => prev.map(r => ids.includes(r.id)
        ? { ...r, staging_status: 'approved', review_status: 'approved' }
        : r));
      await loadSummaries();
    }
    return !err;
  };

  const updateNote = async (id: string, note: string) => {
    await supabase
      .from('benchmark_import_staging')
      .update({ review_notes: note, updated_at: new Date().toISOString() })
      .eq('id', id);
    setRecords(prev => prev.map(r => r.id === id ? { ...r, review_notes: note } : r));
  };

  // Export records for a given uploadId (or all approved) as MODULE 5 JSON
  const buildExportJSON = useCallback((uploadId?: string, onlyApproved = true): ExtractionOutputRecord[] => {
    const source = uploadId ? records.filter(r => r.upload_id === uploadId) : records;
    const filtered = onlyApproved ? source.filter(r => r.staging_status === 'approved' || r.staging_status === 'pending') : source;
    return filtered.map(r => ({
      source_name: r.source_name,
      report_name: r.report_name,
      report_year: r.report_year,
      metric_name: r.metric_name,
      metric_definition: r.metric_description,
      benchmark_value: r.extracted_value ?? r.value_raw,
      unit: r.unit,
      transportation_mode: r.transportation_mode,
      industry_segment: r.industry_segment,
      geography: r.geography,
      reporting_period: r.reporting_period ?? r.period_label,
      page_number: r.page_number,
      table_reference: r.table_reference ?? (r.table_number != null ? `Table ${r.table_number}` : null),
      confidence_score: r.confidence_score,
    }));
  }, [records]);

  const stats = useMemo(() => ({
    totalJobs: summaries.length,
    totalRecords: records.length,
    extracted: summaries.filter(s => s.extraction_status === 'extracted').length,
    pending: summaries.filter(s => s.extraction_status === 'pending').length,
    failed: summaries.filter(s => s.extraction_status === 'failed').length,
    approved: records.filter(r => r.staging_status === 'approved').length,
    needsReview: records.filter(r => r.review_status === 'needs_review').length,
    avgConfidence: records.length > 0
      ? Math.round((records.reduce((s, r) => s + r.confidence_score, 0) / records.length) * 100)
      : 0,
    avgQuality: records.length > 0
      ? Math.round(records.reduce((s, r) => s + r.data_quality_score, 0) / records.length)
      : 0,
  }), [summaries, records]);

  return {
    summaries, records, loading, loadingRecords, error, stats,
    triggerExtraction, approveRecord, rejectRecord, batchApprove,
    updateNote, buildExportJSON,
    reload: () => { loadSummaries(); loadRecords(); },
    reloadRecords: loadRecords,
  };
}
