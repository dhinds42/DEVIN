import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// ── MODULE 6 canonical types ──────────────────────────────────────────────────

export interface StagingRecord {
  staging_id: string;
  file_id: string;
  source_id: string | null;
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
  table_reference: string | null;
  confidence_score: number;
  data_quality_score: number;
  extraction_method: string;
  quality_issues: string[] | null;
  staging_status: 'pending' | 'approved' | 'rejected' | 'imported';
  review_status: 'pending' | 'needs_review' | 'approved' | 'rejected';
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  source_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface StagingStats {
  total: number;
  pending: number;
  needs_review: number;
  approved: number;
  rejected: number;
  imported: number;
  avg_confidence: number;
  avg_quality: number;
  high_conf: number;
}

export interface EditableFields {
  metric_name?: string;
  metric_definition?: string;
  benchmark_value?: string;
  unit?: string;
  transportation_mode?: string;
  industry_segment?: string;
  geography?: string;
  reporting_period?: string;
  page_number?: number | null;
  table_reference?: string;
  review_notes?: string;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useBenchmarkImportStaging() {
  const [records, setRecords] = useState<StagingRecord[]>([]);
  const [stats, setStats] = useState<StagingStats>({
    total: 0, pending: 0, needs_review: 0, approved: 0,
    rejected: 0, imported: 0, avg_confidence: 0, avg_quality: 0, high_conf: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [{ data: rows, error: rowErr }, { data: statsData }] = await Promise.all([
      supabase
        .from('benchmark_import_staging_m6')
        .select('*')
        .order('confidence_score', { ascending: false }),
      supabase.rpc('get_staging_stats'),
    ]);

    if (rowErr) setError(rowErr.message);
    else setRecords((rows ?? []) as StagingRecord[]);

    if (statsData && statsData[0]) {
      const s = statsData[0];
      setStats({
        total:          Number(s.total ?? 0),
        pending:        Number(s.pending ?? 0),
        needs_review:   Number(s.needs_review ?? 0),
        approved:       Number(s.approved ?? 0),
        rejected:       Number(s.rejected ?? 0),
        imported:       Number(s.imported ?? 0),
        avg_confidence: Number(s.avg_confidence ?? 0),
        avg_quality:    Number(s.avg_quality ?? 0),
        high_conf:      Number(s.high_conf ?? 0),
      });
    }

    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const patch = async (stagingId: string, updates: Record<string, unknown>) => {
    const { error: err } = await supabase
      .from('benchmark_import_staging')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', stagingId);
    if (err) throw err;
    setRecords(prev => prev.map(r =>
      r.staging_id === stagingId ? { ...r, ...(updates as Partial<StagingRecord>) } : r
    ));
  };

  const approve = async (stagingId: string, approvedBy = 'admin') =>
    patch(stagingId, {
      staging_status: 'approved',
      review_status: 'approved',
      approved_by: approvedBy,
      approved_at: new Date().toISOString(),
    });

  const reject = async (stagingId: string, reason?: string) =>
    patch(stagingId, {
      staging_status: 'rejected',
      review_status: 'rejected',
      rejection_reason: reason ?? null,
      reviewed_at: new Date().toISOString(),
    });

  const edit = async (stagingId: string, fields: EditableFields) => {
    const updates: Record<string, unknown> = { ...fields };
    // Keep legacy column aliases in sync
    if (fields.metric_definition !== undefined) updates.metric_description = fields.metric_definition;
    if (fields.benchmark_value !== undefined) updates.extracted_value = fields.benchmark_value;
    return patch(stagingId, updates);
  };

  const batchApprove = async (ids: string[]) => {
    const now = new Date().toISOString();
    const { error: err } = await supabase
      .from('benchmark_import_staging')
      .update({ staging_status: 'approved', review_status: 'approved', approved_by: 'admin', approved_at: now, updated_at: now })
      .in('id', ids);
    if (!err) {
      setRecords(prev => prev.map(r =>
        ids.includes(r.staging_id)
          ? { ...r, staging_status: 'approved', review_status: 'approved', approved_by: 'admin', approved_at: now }
          : r
      ));
      await load();
    }
    return !err;
  };

  const batchReject = async (ids: string[], reason?: string) => {
    const now = new Date().toISOString();
    const { error: err } = await supabase
      .from('benchmark_import_staging')
      .update({ staging_status: 'rejected', review_status: 'rejected', rejection_reason: reason ?? null, reviewed_at: now, updated_at: now })
      .in('id', ids);
    if (!err) {
      setRecords(prev => prev.map(r =>
        ids.includes(r.staging_id)
          ? { ...r, staging_status: 'rejected', review_status: 'rejected' }
          : r
      ));
      await load();
    }
    return !err;
  };

  // Promote approved records to benchmark_history
  const importApproved = async (ids?: string[]): Promise<{ imported: number; errors: string[] }> => {
    const toImport = ids
      ? records.filter(r => ids.includes(r.staging_id) && r.staging_status === 'approved')
      : records.filter(r => r.staging_status === 'approved');

    if (toImport.length === 0) return { imported: 0, errors: [] };

    const errors: string[] = [];
    let imported = 0;

    const batchSize = 50;
    for (let i = 0; i < toImport.length; i += batchSize) {
      const batch = toImport.slice(i, i + batchSize).map(r => ({
        source_name:        r.source_name,
        report_name:        r.report_name,
        report_year:        r.report_year,
        metric_name:        r.metric_name,
        metric_description: r.metric_definition,
        benchmark_value:    r.benchmark_value ?? r.value_numeric?.toString(),
        unit:               r.unit,
        transportation_mode: r.transportation_mode,
        industry_segment:   r.industry_segment,
        geography:          r.geography,
        reporting_period:   r.reporting_period,
        confidence_score:   r.confidence_score,
        extraction_method:  r.extraction_method,
        source_id:          r.source_id,
        page_number:        r.page_number,
        data_quality_score: r.data_quality_score,
      }));

      const { error: insertErr } = await supabase.from('benchmark_history').insert(batch);
      if (insertErr) {
        errors.push(insertErr.message);
        continue;
      }

      // Mark as imported
      const batchIds = toImport.slice(i, i + batchSize).map(r => r.staging_id);
      await supabase
        .from('benchmark_import_staging')
        .update({ staging_status: 'imported', updated_at: new Date().toISOString() })
        .in('id', batchIds);

      imported += batch.length;
    }

    await load();
    return { imported, errors };
  };

  const grouped = useMemo(() => {
    const bySource: Record<string, StagingRecord[]> = {};
    records.forEach(r => {
      bySource[r.source_name] = bySource[r.source_name] ?? [];
      bySource[r.source_name].push(r);
    });
    return bySource;
  }, [records]);

  return {
    records, stats, loading, error, grouped,
    approve, reject, edit, batchApprove, batchReject, importApproved,
    reload: load,
  };
}
