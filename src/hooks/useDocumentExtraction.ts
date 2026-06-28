import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface ExtractionDocument {
  id: string;
  file_name: string;
  file_path: string;
  mime_type: string | null;
  category: string;
  ai_status: 'pending' | 'processing' | 'complete' | 'failed';
  extraction_metrics_count: number | null;
  last_extraction_job_id: string | null;
  created_at: string;
  organization_id: string | null;
}

export interface ExtractionJob {
  id: string;
  document_id: string | null;
  status: string;
  records_imported: number;
  records_skipped: number;
  records_attempted: number;
  ai_confidence_avg: number | null;
  ai_model_used: string | null;
  ai_extracted_data: Record<string, unknown> | null;
  processing_time_ms: number | null;
  warning_messages: string[] | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
  requires_approval: boolean;
  approved_at: string | null;
}

export interface ExtractResult {
  success: boolean;
  jobId?: string;
  metricsInserted?: number;
  metricsSkipped?: number;
  warnings?: string[];
  documentTitle?: string;
  transportationMode?: string;
  reportingYear?: number;
  tokens?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  durationMs?: number;
  error?: string;
}

export function useDocumentExtraction() {
  const [documents, setDocuments] = useState<ExtractionDocument[]>([]);
  const [jobs, setJobs] = useState<ExtractionJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: docs, error: docsErr }, { data: jobsData, error: jobsErr }] = await Promise.all([
        supabase
          .from('documents')
          .select('id, file_name, file_path, mime_type, category, ai_status, extraction_metrics_count, last_extraction_job_id, created_at, organization_id')
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('benchmark_import_jobs')
          .select('id, document_id, status, records_imported, records_skipped, records_attempted, ai_confidence_avg, ai_model_used, ai_extracted_data, processing_time_ms, warning_messages, error_message, created_at, completed_at, requires_approval, approved_at')
          .not('document_id', 'is', null)
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      if (docsErr) throw docsErr;
      if (jobsErr) throw jobsErr;

      setDocuments((docs ?? []) as ExtractionDocument[]);
      setJobs((jobsData ?? []) as ExtractionJob[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const extractDocument = useCallback(async (documentId: string): Promise<ExtractResult> => {
    setProcessingIds(prev => new Set(prev).add(documentId));
    // Optimistically mark as processing in UI
    setDocuments(prev => prev.map(d =>
      d.id === documentId ? { ...d, ai_status: 'processing' } : d,
    ));

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('document-extractor', {
        body: { documentId },
      });

      if (fnErr) throw fnErr;
      const result = data as ExtractResult;

      // Refresh data after extraction
      await load();
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setDocuments(prev => prev.map(d =>
        d.id === documentId ? { ...d, ai_status: 'failed' } : d,
      ));
      return { success: false, error: message };
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(documentId);
        return next;
      });
    }
  }, [load]);

  const approveJob = useCallback(async (jobId: string): Promise<void> => {
    const { error: err } = await supabase
      .from('benchmark_import_jobs')
      .update({ approved_at: new Date().toISOString(), status: 'completed' })
      .eq('id', jobId);
    if (err) throw err;

    // Publish related metrics
    const job = jobs.find(j => j.id === jobId);
    if (job?.document_id) {
      const { data: docMetrics } = await supabase
        .from('benchmark_metrics')
        .select('id')
        .eq('source_reference', job.ai_extracted_data?.source_reference as string ?? '')
        .eq('is_published', false);

      if (docMetrics && docMetrics.length > 0) {
        await supabase
          .from('benchmark_metrics')
          .update({ is_published: true, published_at: new Date().toISOString(), status: 'active' })
          .in('id', docMetrics.map(m => m.id));
      }
    }

    await load();
  }, [jobs, load]);

  const jobForDocument = useCallback((docId: string): ExtractionJob | undefined => {
    return jobs.find(j => j.document_id === docId);
  }, [jobs]);

  return {
    documents,
    jobs,
    loading,
    error,
    processingIds,
    extractDocument,
    approveJob,
    jobForDocument,
    refresh: load,
  };
}
