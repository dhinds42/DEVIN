import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { validateUpload, secureStoragePath } from '../lib/uploadSecurity';
import type {
  Assessment, Document, Finding, Subscription, Payment, TBHIScore,
} from '../types';
import { useAuth } from '../contexts/AuthContext';

interface ClientPortalData {
  assessments: Assessment[];
  documents: Document[];
  findings: Finding[];
  subscription: Subscription | null;
  payments: Payment[];
  overallScore: TBHIScore | null;
  categoryScores: TBHIScore[];
  loading: boolean;
  uploadDocument: (file: File, docType: string, assessmentId?: string) => Promise<void>;
  updateProfile: (data: { first_name: string; last_name: string }) => Promise<void>;
  refetch: () => void;
}

export function useClientPortalData(): ClientPortalData {
  const { profile } = useAuth();
  const orgId = profile?.organization_id;

  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [overallScore, setOverallScore] = useState<TBHIScore | null>(null);
  const [categoryScores, setCategoryScores] = useState<TBHIScore[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!orgId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const [
      assessmentsRes,
      documentsRes,
      findingsRes,
      subscriptionRes,
      paymentsRes,
      scoresRes,
    ] = await Promise.all([
      supabase
        .from('assessments')
        .select('*')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false }),
      supabase
        .from('documents')
        .select('*')
        .eq('organization_id', orgId)
        .neq('status', 'deleted')
        .order('created_at', { ascending: false }),
      supabase
        .from('findings')
        .select('*')
        .eq('organization_id', orgId)
        .eq('status', 'active')
        .order('created_at', { ascending: false }),
      supabase
        .from('subscriptions')
        .select('*')
        .eq('organization_id', orgId)
        .in('status', ['active', 'trialing'])
        .maybeSingle(),
      supabase
        .from('payments')
        .select('*')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('tbhi_scores')
        .select('id,organization_id,assessment_id,category,score,grade,label,weight,weighted_score,percentile_rank,benchmark_p50,benchmark_p75,previous_score,score_change,score_direction,is_overall,calculation_details,status,created_at,updated_at')
        .eq('organization_id', orgId)
        .eq('status', 'active')
        .order('created_at', { ascending: false }),
    ]);

    if (assessmentsRes.data) setAssessments(assessmentsRes.data as Assessment[]);
    if (documentsRes.data) setDocuments(documentsRes.data as Document[]);
    if (findingsRes.data) setFindings(findingsRes.data as Finding[]);
    if (subscriptionRes.data) setSubscription(subscriptionRes.data as Subscription);
    if (paymentsRes.data) setPayments(paymentsRes.data as Payment[]);

    if (scoresRes.data) {
      const all = scoresRes.data as TBHIScore[];
      setOverallScore(all.find(s => s.is_overall) ?? null);
      setCategoryScores(all.filter(s => !s.is_overall));
    }

    setLoading(false);
  }, [orgId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const uploadDocument = async (file: File, docType: string, assessmentId?: string) => {
    if (!orgId || !profile) throw new Error('Not authenticated');

    const validation = validateUpload(file, 'document');
    if (!validation.valid) throw new Error(validation.error);

    const userId = profile.user_id as string;
    const path = secureStoragePath(orgId, userId, file.type);

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(path, file, { contentType: file.type });
    if (uploadError) throw uploadError;

    const { error: dbError } = await supabase.from('documents').insert({
      organization_id: orgId,
      assessment_id: assessmentId ?? null,
      uploaded_by: profile.id,
      document_type: docType,
      category: 'other',
      file_name: file.name,
      file_path: path,
      file_size: file.size,
      mime_type: file.type,
      storage_bucket: 'documents',
      status: 'active',
      review_status: 'pending',
      ai_status: 'pending',
      version_number: 1,
      tags: [],
    });

    if (dbError) {
      // Orphan cleanup: storage succeeded but DB failed
      await supabase.storage.from('documents').remove([path]);
      throw dbError;
    }

    await fetchAll();
  };

  const updateProfile = async (data: { first_name: string; last_name: string }) => {
    if (!profile) throw new Error('Not authenticated');
    const { error } = await supabase
      .from('profiles')
      .update(data)
      .eq('id', profile.id);
    if (error) throw error;
  };

  return {
    assessments,
    documents,
    findings,
    subscription,
    payments,
    overallScore,
    categoryScores,
    loading,
    uploadDocument,
    updateProfile,
    refetch: fetchAll,
  };
}
