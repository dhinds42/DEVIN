import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { validateUpload, secureStoragePath } from '../lib/uploadSecurity';
import type { DocumentCategory, ReviewStatus, AIStatus, DocRecord, DocVersion, DocumentType } from '../types/documents';

interface UseDocumentsReturn {
  docs: DocRecord[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
  uploadFiles: (files: FileList | File[], meta: UploadMeta) => Promise<void>;
  downloadDoc: (doc: DocRecord) => Promise<void>;
  archiveDoc: (id: string) => Promise<void>;
  updateReviewStatus: (id: string, status: ReviewStatus) => Promise<void>;
  loadVersions: (documentId: string) => Promise<DocVersion[]>;
  uploadVersion: (doc: DocRecord, file: File, notes: string) => Promise<void>;
  refetch: () => void;
}

export interface UploadMeta {
  category: DocumentCategory;
  document_type: DocumentType;
  description?: string;
  tags?: string[];
  assessment_id?: string;
}

export function useDocuments(categoryFilter?: DocumentCategory): UseDocumentsReturn {
  const { profile } = useAuth();
  const orgId = profile?.organization_id;
  const userId = profile?.user_id as string | undefined;

  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDocs = useCallback(async () => {
    if (!orgId) { setLoading(false); return; }
    setLoading(true);
    let query = supabase
      .from('documents')
      .select('*')
      .eq('organization_id', orgId)
      .neq('status', 'deleted')
      .order('created_at', { ascending: false });

    if (categoryFilter) query = query.eq('category', categoryFilter);

    const { data, error: err } = await query;
    if (err) setError(err.message);
    else setDocs((data as DocRecord[]) || []);
    setLoading(false);
  }, [orgId, categoryFilter]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const uploadFiles = useCallback(async (files: FileList | File[], meta: UploadMeta) => {
    if (!orgId || !profile || !userId) throw new Error('Not authenticated');
    setUploading(true);
    setError(null);

    const fileArray = Array.from(files);
    try {
      for (const file of fileArray) {
        const validation = validateUpload(file, 'document');
        if (!validation.valid) throw new Error(validation.error);

        const docId = crypto.randomUUID();
        const path = secureStoragePath(orgId, userId, file.type);

        const { error: storageErr } = await supabase.storage
          .from('documents')
          .upload(path, file, { contentType: file.type });
        if (storageErr) throw storageErr;

        const { error: dbErr } = await supabase.from('documents').insert({
          id: docId,
          organization_id: orgId,
          assessment_id: meta.assessment_id ?? null,
          uploaded_by: profile.id,
          document_type: meta.document_type,
          category: meta.category,
          file_name: file.name,
          file_path: path,
          file_size: file.size,
          mime_type: file.type,
          description: meta.description ?? null,
          tags: meta.tags ?? [],
          storage_bucket: 'documents',
          status: 'active',
          review_status: 'pending',
          ai_status: 'pending',
          version_number: 1,
        });

        if (dbErr) {
          // Orphan cleanup: storage upload succeeded but DB failed — remove the file
          await supabase.storage.from('documents').remove([path]);
          throw dbErr;
        }
      }
      await fetchDocs();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setError(msg);
      throw err;
    } finally {
      setUploading(false);
    }
  }, [orgId, userId, profile, fetchDocs]);

  const downloadDoc = useCallback(async (doc: DocRecord) => {
    const { data, error: err } = await supabase.storage
      .from('documents')
      .createSignedUrl(doc.file_path, 300);
    if (err || !data?.signedUrl) throw err ?? new Error('Could not generate download URL');
    const a = document.createElement('a');
    a.href = data.signedUrl;
    a.download = doc.file_name;
    a.click();
  }, []);

  const getPreviewUrl = useCallback(async (filePath: string): Promise<string> => {
    const { data, error: err } = await supabase.storage
      .from('documents')
      .createSignedUrl(filePath, 300);
    if (err || !data?.signedUrl) throw err ?? new Error('Could not generate preview URL');
    return data.signedUrl;
  }, []);

  const archiveDoc = useCallback(async (id: string) => {
    const { error: err } = await supabase
      .from('documents')
      .update({ status: 'archived' })
      .eq('id', id);
    if (err) throw err;
    setDocs(prev => prev.filter(d => d.id !== id));
  }, []);

  const updateReviewStatus = useCallback(async (id: string, status: ReviewStatus) => {
    const { error: err } = await supabase
      .from('documents')
      .update({ review_status: status })
      .eq('id', id);
    if (err) throw err;
    setDocs(prev => prev.map(d => d.id === id ? { ...d, review_status: status } : d));
  }, []);

  const loadVersions = useCallback(async (documentId: string): Promise<DocVersion[]> => {
    const { data, error: err } = await supabase
      .from('document_versions')
      .select('*')
      .eq('document_id', documentId)
      .order('version_number', { ascending: false });
    if (err) throw err;
    return (data as DocVersion[]) || [];
  }, []);

  const uploadVersion = useCallback(async (doc: DocRecord, file: File, notes: string) => {
    if (!orgId || !profile || !userId) throw new Error('Not authenticated');

    const validation = validateUpload(file, 'document');
    if (!validation.valid) throw new Error(validation.error);

    setUploading(true);
    try {
      const newVersion = doc.version_number + 1;
      const path = secureStoragePath(orgId, userId, file.type);

      const { error: storageErr } = await supabase.storage
        .from('documents')
        .upload(path, file, { contentType: file.type });
      if (storageErr) throw storageErr;

      // Save old version to document_versions
      await supabase.from('document_versions').insert({
        document_id: doc.id,
        version_number: doc.version_number,
        file_name: doc.file_name,
        file_path: doc.file_path,
        file_size: doc.file_size,
        mime_type: doc.mime_type,
        uploaded_by: profile.id,
        notes: notes || `Version ${doc.version_number}`,
      });

      // Update main document record
      const { error: dbErr } = await supabase.from('documents').update({
        file_name: file.name,
        file_path: path,
        file_size: file.size,
        mime_type: file.type,
        version_number: newVersion,
        review_status: 'pending',
        ai_status: 'pending',
      }).eq('id', doc.id);

      if (dbErr) {
        await supabase.storage.from('documents').remove([path]);
        throw dbErr;
      }

      await fetchDocs();
    } finally {
      setUploading(false);
    }
  }, [orgId, userId, profile, fetchDocs]);

  return {
    docs,
    loading,
    uploading,
    error,
    uploadFiles,
    downloadDoc,
    archiveDoc,
    updateReviewStatus,
    loadVersions,
    uploadVersion,
    refetch: fetchDocs,
    // @ts-expect-error — internal helper exposed for PreviewModal
    getPreviewUrl,
  };
}

export type { DocRecord, DocVersion };
