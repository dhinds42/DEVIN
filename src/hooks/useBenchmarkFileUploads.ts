import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { validateUpload, secureBenchmarkPath } from '../lib/uploadSecurity';

export interface BenchmarkFileUpload {
  id: string;
  source_id: string | null;
  source_name: string;
  report_name: string;
  report_year: number | null;
  transportation_mode: string | null;
  file_type: 'pdf' | 'xlsx' | 'xls' | 'csv' | 'docx' | 'json' | 'xml';
  file_url: string | null;
  storage_bucket: string;
  storage_path: string;
  upload_status: 'pending' | 'uploading' | 'uploaded' | 'failed';
  extraction_status: 'pending' | 'processing' | 'extracted' | 'failed' | 'skipped';
  review_status: 'pending' | 'in_review' | 'approved' | 'rejected';
  uploaded_by: string | null;
  uploaded_at: string;
  notes: string | null;
  file_size_bytes: number | null;
  extraction_error: string | null;
  extracted_records: number | null;
  archived_at: string | null;
  archived_by: string | null;
  audit_flag: boolean;
  audit_note: string | null;
  created_at: string;
  updated_at: string;
}

export type FileUploadInsert = {
  source_name: string;
  report_name: string;
  source_id?: string | null;
  report_year?: number | null;
  transportation_mode?: string | null;
  file_type: BenchmarkFileUpload['file_type'];
  storage_bucket: string;
  storage_path: string;
  file_size_bytes?: number | null;
  uploaded_by?: string | null;
  notes?: string | null;
};

// MODULE 4 bucket routing rules
export const MODULE4_BUCKETS = [
  { id: 'benchmark-source-files',  label: 'Benchmark Source Files',  description: 'Primary uploads from internal/consultant sources' },
  { id: 'extracted-benchmark-data', label: 'Extracted Benchmark Data', description: 'Processed extraction output from pipeline' },
  { id: 'benchmark-archives',      label: 'Benchmark Archives',       description: 'Archived historical source files' },
  { id: 'rejected-imports',        label: 'Rejected Imports',         description: 'Files that failed review or quality checks' },
  { id: 'source-audit-files',      label: 'Source Audit Files',       description: 'Files flagged for compliance or audit review' },
] as const;

export type Module4Bucket = typeof MODULE4_BUCKETS[number]['id'];

function resolveBucket(uploadedBy: string | null): Module4Bucket {
  if (uploadedBy === 'client') return 'benchmark-source-files';
  return 'benchmark-source-files';
}

export function useBenchmarkFileUploads() {
  const [uploads, setUploads] = useState<BenchmarkFileUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('benchmark_file_uploads')
      .select('*')
      .order('uploaded_at', { ascending: false });
    if (err) setError(err.message);
    else setUploads((data ?? []) as BenchmarkFileUpload[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const uploadFile = async (
    file: File,
    meta: Omit<FileUploadInsert, 'storage_bucket' | 'storage_path' | 'file_size_bytes' | 'file_type'>
  ): Promise<BenchmarkFileUpload> => {
    setUploading(true);
    setError(null);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'bin';
    const fileType = normalizeFileType(ext);
    const bucket = resolveBucket(meta.uploaded_by ?? null);

    // Validate MIME type and size before uploading
    const sizeCategory = ['csv', 'xlsx', 'xls'].includes(ext) ? 'spreadsheet' : 'report';
    const validation = validateUpload(file, sizeCategory);
    if (!validation.valid) {
      setUploading(false);
      throw new Error(validation.error);
    }

    const storagePath = secureBenchmarkPath(
      meta.source_name,
      meta.report_year ?? 'unknown',
      file.type,
    );

    const { data: row, error: insertErr } = await supabase
      .from('benchmark_file_uploads')
      .insert({
        ...meta,
        file_type: fileType,
        storage_bucket: bucket,
        storage_path: storagePath,
        file_size_bytes: file.size,
        upload_status: 'uploading',
        extraction_status: 'pending',
        review_status: 'pending',
      })
      .select()
      .single();

    if (insertErr) {
      setUploading(false);
      throw insertErr;
    }

    const { error: storageErr } = await supabase.storage
      .from(bucket)
      .upload(storagePath, file, { upsert: false });

    if (storageErr) {
      await supabase
        .from('benchmark_file_uploads')
        .update({ upload_status: 'failed', extraction_error: storageErr.message })
        .eq('id', row.id);
      setUploading(false);
      await load();
      throw storageErr;
    }

    const { data: urlData } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, 300);

    await supabase
      .from('benchmark_file_uploads')
      .update({ upload_status: 'uploaded', file_url: urlData?.signedUrl ?? null })
      .eq('id', row.id);

    setUploading(false);
    await load();
    return { ...row, upload_status: 'uploaded' } as BenchmarkFileUpload;
  };

  const updateStatus = async (
    id: string,
    patch: Partial<Pick<BenchmarkFileUpload,
      'extraction_status' | 'review_status' | 'upload_status' | 'notes' |
      'extraction_error' | 'extracted_records' | 'audit_flag' | 'audit_note' |
      'archived_at' | 'archived_by' | 'storage_bucket'
    >>
  ) => {
    const { error: err } = await supabase
      .from('benchmark_file_uploads')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (err) throw err;
    setUploads(prev => prev.map(u => u.id === id ? { ...u, ...patch } : u));
  };

  const triggerExtraction = async (id: string) => {
    await updateStatus(id, { extraction_status: 'processing' });
    try {
      await supabase.functions.invoke('extract-benchmark-file', { body: { upload_id: id } });
    } catch {
      // Status updated by edge function on completion/failure
    }
    await load();
  };

  const approve = (id: string) => updateStatus(id, { review_status: 'approved' });

  const reject = async (id: string, reason?: string) => {
    const upload = uploads.find(u => u.id === id);
    if (!upload) return;

    // Move file to rejected-imports bucket
    const newPath = upload.storage_path;
    const copyResult = await supabase.storage
      .from('rejected-imports')
      .copy(newPath, newPath).catch(() => null);

    if (copyResult && !copyResult.error) {
      await supabase.storage.from(upload.storage_bucket).remove([upload.storage_path]);
      await updateStatus(id, {
        review_status: 'rejected',
        notes: reason,
        storage_bucket: 'rejected-imports',
      });
    } else {
      await updateStatus(id, { review_status: 'rejected', notes: reason });
    }
  };

  const archive = async (id: string, archivedBy?: string) => {
    const upload = uploads.find(u => u.id === id);
    if (!upload) return;

    const newPath = upload.storage_path;
    const copyResult = await supabase.storage
      .from('benchmark-archives')
      .copy(newPath, newPath).catch(() => null);

    if (copyResult && !copyResult.error) {
      await supabase.storage.from(upload.storage_bucket).remove([upload.storage_path]);
    }

    await updateStatus(id, {
      storage_bucket: 'benchmark-archives',
      archived_at: new Date().toISOString(),
      archived_by: archivedBy ?? 'admin',
    });
  };

  const flagForAudit = async (id: string, note?: string) => {
    const upload = uploads.find(u => u.id === id);
    if (!upload) return;

    const copyResult = await supabase.storage
      .from('source-audit-files')
      .copy(upload.storage_path, upload.storage_path).catch(() => null);

    if (copyResult && !copyResult.error) {
      await supabase.storage.from(upload.storage_bucket).remove([upload.storage_path]);
    }

    await updateStatus(id, {
      audit_flag: true,
      audit_note: note ?? null,
      storage_bucket: 'source-audit-files',
    });
  };

  const clearAuditFlag = (id: string) => updateStatus(id, { audit_flag: false, audit_note: null });

  const remove = async (id: string) => {
    const upload = uploads.find(u => u.id === id);
    if (!upload) return;
    await supabase.storage.from(upload.storage_bucket).remove([upload.storage_path]);
    await supabase.from('benchmark_file_uploads').delete().eq('id', id);
    setUploads(prev => prev.filter(u => u.id !== id));
  };

  const stats = {
    total: uploads.length,
    uploaded: uploads.filter(u => u.upload_status === 'uploaded').length,
    extractionPending: uploads.filter(u => u.extraction_status === 'pending').length,
    extracted: uploads.filter(u => u.extraction_status === 'extracted').length,
    failed: uploads.filter(u => u.extraction_status === 'failed' || u.upload_status === 'failed').length,
    awaitingReview: uploads.filter(u => u.review_status === 'pending' || u.review_status === 'in_review').length,
    approved: uploads.filter(u => u.review_status === 'approved').length,
    archived: uploads.filter(u => u.storage_bucket === 'benchmark-archives').length,
    flagged: uploads.filter(u => u.audit_flag).length,
  };

  return {
    uploads, loading, uploading, error, stats,
    uploadFile, updateStatus, triggerExtraction,
    approve, reject, archive, flagForAudit, clearAuditFlag,
    remove, reload: load,
  };
}

function normalizeFileType(ext: string): BenchmarkFileUpload['file_type'] {
  const map: Record<string, BenchmarkFileUpload['file_type']> = {
    pdf: 'pdf', xlsx: 'xlsx', xls: 'xls', csv: 'csv',
    docx: 'docx', doc: 'docx', json: 'json', xml: 'xml',
  };
  return map[ext] ?? 'pdf';
}
