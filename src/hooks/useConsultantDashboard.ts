import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface DashboardStats {
  activeAssessments: number;
  pendingReviews: number;
  newIntakes: number;
  criticalFindings: number;
  reportsReady: number;
  avgScore: number | null;
  missingDocOrgs: number;
}

export interface IntakeRow {
  id: string;
  transportation_mode: string;
  completed_sections: string[];
  submitted_at: string;
  organization_id: string;
  org_name: string;
  section_count: number;
}

export interface AssessmentRow {
  id: string;
  transportation_mode: string;
  status: string;
  overall_score: number | null;
  created_at: string;
  completed_at: string | null;
  organization_id: string;
  org_name: string;
}

export interface FindingRow {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  assessment_id: string;
  organization_id: string;
  org_name: string;
  transportation_mode: string;
  created_at: string;
}

export interface ReportRow {
  id: string;
  report_type: string;
  status: string;
  assessment_id: string;
  organization_id: string;
  org_name: string;
  transportation_mode: string;
  created_at: string;
  approved_at: string | null;
  notes: string | null;
}

export interface MissingDocOrg {
  organization_id: string;
  org_name: string;
  assessment_id: string;
  transportation_mode: string;
  missing_types: string[];
  uploaded_count: number;
}

const REQUIRED_DOC_TYPES = ['financial_statement', 'safety_report', 'compliance_certificate', 'insurance_policy'];

interface UseConsultantDashboard {
  stats: DashboardStats;
  recentIntakes: IntakeRow[];
  pendingReviews: AssessmentRow[];
  inProgressAssessments: AssessmentRow[];
  aiFindings: FindingRow[];
  reportsReady: ReportRow[];
  completedAssessments: AssessmentRow[];
  missingDocOrgs: MissingDocOrg[];
  loading: boolean;
  refetch: () => void;
  triggerAIAnalysis: (assessmentId: string, orgId: string) => Promise<void>;
  generateReport: (assessmentId: string, orgId: string, reportType?: string) => Promise<void>;
  approveReport: (reportId: string) => Promise<void>;
  markReviewed: (assessmentId: string) => Promise<void>;
}

export function useConsultantDashboard(): UseConsultantDashboard {
  const { profile } = useAuth();

  const [stats, setStats] = useState<DashboardStats>({
    activeAssessments: 0, pendingReviews: 0, newIntakes: 0,
    criticalFindings: 0, reportsReady: 0, avgScore: null, missingDocOrgs: 0,
  });
  const [recentIntakes, setRecentIntakes] = useState<IntakeRow[]>([]);
  const [pendingReviews, setPendingReviews] = useState<AssessmentRow[]>([]);
  const [inProgressAssessments, setInProgressAssessments] = useState<AssessmentRow[]>([]);
  const [aiFindings, setAiFindings] = useState<FindingRow[]>([]);
  const [reportsReady, setReportsReady] = useState<ReportRow[]>([]);
  const [completedAssessments, setCompletedAssessments] = useState<AssessmentRow[]>([]);
  const [missingDocOrgs, setMissingDocOrgs] = useState<MissingDocOrg[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!profile) return;
    setLoading(true);

    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();

    const [
      intakesRes,
      assessmentsRes,
      findingsRes,
      reportsRes,
      docsRes,
    ] = await Promise.all([
      supabase
        .from('intake_submissions')
        .select('id, transportation_mode, completed_sections, submitted_at, organization_id, organizations(name)')
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false })
        .limit(25),
      supabase
        .from('assessments')
        .select('id, transportation_mode, status, overall_score, created_at, completed_at, organization_id, organizations(name)')
        .in('status', ['in_progress', 'completed', 'reviewed'])
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('findings')
        .select('id, title, description, category, severity, assessment_id, organization_id, created_at')
        .eq('source', 'ai')
        .eq('status', 'active')
        .in('severity', ['critical', 'high'])
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('reports')
        .select('id, report_type, status, assessment_id, organization_id, created_at, approved_at, notes')
        .in('status', ['ready', 'generating', 'approved'])
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('documents')
        .select('organization_id, document_type, assessment_id')
        .neq('status', 'deleted')
        .neq('status', 'archived'),
    ]);

    // Build org lookup from assessments
    const orgMap = new Map<string, string>();
    const rawAssessments = (assessmentsRes.data ?? []) as Record<string, unknown>[];
    for (const a of rawAssessments) {
      const orgId = a.organization_id as string;
      const orgData = a.organizations as { name?: string } | null;
      if (orgId && orgData?.name) orgMap.set(orgId, orgData.name);
    }

    // Parse intakes
    const intakes: IntakeRow[] = (intakesRes.data ?? []).map((r: Record<string, unknown>) => {
      const orgData = r.organizations as { name?: string } | null;
      const sections = (r.completed_sections as string[]) || [];
      const orgId = r.organization_id as string;
      orgMap.set(orgId, orgData?.name ?? orgId.slice(0, 8));
      return {
        id: r.id as string,
        transportation_mode: r.transportation_mode as string,
        completed_sections: sections,
        submitted_at: r.submitted_at as string,
        organization_id: orgId,
        org_name: orgData?.name ?? 'Unknown Org',
        section_count: sections.length,
      };
    });
    setRecentIntakes(intakes);

    // Parse assessments into groups
    const all: AssessmentRow[] = rawAssessments.map(a => ({
      id: a.id as string,
      transportation_mode: a.transportation_mode as string,
      status: a.status as string,
      overall_score: a.overall_score as number | null,
      created_at: a.created_at as string,
      completed_at: a.completed_at as string | null,
      organization_id: a.organization_id as string,
      org_name: orgMap.get(a.organization_id as string) ?? 'Unknown Org',
    }));

    const pending = all.filter(a => a.status === 'completed');
    const inProgress = all.filter(a => a.status === 'in_progress');
    const completed = all.filter(a => a.status === 'completed' || a.status === 'reviewed');
    setPendingReviews(pending);
    setInProgressAssessments(inProgress);
    setCompletedAssessments(completed);

    // Parse findings — need org name via assessment
    const assessmentOrgMap = new Map(all.map(a => [a.id, { org_name: a.org_name, transportation_mode: a.transportation_mode, organization_id: a.organization_id }]));
    const findings: FindingRow[] = (findingsRes.data ?? []).map((f: Record<string, unknown>) => {
      const aInfo = assessmentOrgMap.get(f.assessment_id as string) ?? { org_name: 'Unknown', transportation_mode: 'trucking', organization_id: '' };
      return {
        id: f.id as string,
        title: f.title as string,
        description: f.description as string,
        category: f.category as string,
        severity: f.severity as string,
        assessment_id: f.assessment_id as string,
        organization_id: aInfo.organization_id,
        org_name: orgMap.get(f.organization_id as string) ?? aInfo.org_name,
        transportation_mode: aInfo.transportation_mode,
        created_at: f.created_at as string,
      };
    });
    setAiFindings(findings);

    // Parse reports
    const reports: ReportRow[] = (reportsRes.data ?? []).map((r: Record<string, unknown>) => {
      const aInfo = assessmentOrgMap.get(r.assessment_id as string) ?? { org_name: 'Unknown', transportation_mode: 'trucking', organization_id: '' };
      return {
        id: r.id as string,
        report_type: r.report_type as string,
        status: r.status as string,
        assessment_id: r.assessment_id as string,
        organization_id: r.organization_id as string,
        org_name: orgMap.get(r.organization_id as string) ?? aInfo.org_name,
        transportation_mode: aInfo.transportation_mode,
        created_at: r.created_at as string,
        approved_at: r.approved_at as string | null,
        notes: r.notes as string | null,
      };
    });
    const ready = reports.filter(r => r.status === 'ready');
    setReportsReady(ready);

    // Compute missing docs per org (for orgs with in_progress assessments)
    const docsByOrg = new Map<string, Set<string>>();
    for (const d of (docsRes.data ?? []) as Record<string, unknown>[]) {
      const orgId = d.organization_id as string;
      if (!docsByOrg.has(orgId)) docsByOrg.set(orgId, new Set());
      docsByOrg.get(orgId)!.add(d.document_type as string);
    }
    const missing: MissingDocOrg[] = inProgress
      .reduce((acc, a) => {
        if (acc.find(x => x.organization_id === a.organization_id)) return acc;
        const uploadedTypes = docsByOrg.get(a.organization_id) ?? new Set();
        const missingTypes = REQUIRED_DOC_TYPES.filter(t => !uploadedTypes.has(t));
        if (missingTypes.length > 0) {
          acc.push({
            organization_id: a.organization_id,
            org_name: a.org_name,
            assessment_id: a.id,
            transportation_mode: a.transportation_mode,
            missing_types: missingTypes,
            uploaded_count: uploadedTypes.size,
          });
        }
        return acc;
      }, [] as MissingDocOrg[]);
    setMissingDocOrgs(missing);

    // Stats
    const completedWithScore = completed.filter(a => a.overall_score !== null);
    const avgScore = completedWithScore.length > 0
      ? Math.round(completedWithScore.reduce((s, a) => s + (a.overall_score ?? 0), 0) / completedWithScore.length)
      : null;

    const newIntakeCount = intakes.filter(i => i.submitted_at > sevenDaysAgo).length;

    setStats({
      activeAssessments: inProgress.length,
      pendingReviews: pending.length,
      newIntakes: newIntakeCount,
      criticalFindings: findings.filter(f => f.severity === 'critical').length,
      reportsReady: ready.length,
      avgScore,
      missingDocOrgs: missing.length,
    });

    setLoading(false);
  }, [profile]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const triggerAIAnalysis = useCallback(async (assessmentId: string, orgId: string) => {
    await supabase.from('ai_analyses').insert({
      assessment_id: assessmentId,
      organization_id: orgId,
      analysis_type: 'full_report',
      model_used: 'gpt-4o',
      input_data: {},
      output_data: {},
      status: 'processing',
    });
    await fetchAll();
  }, [fetchAll]);

  const generateReport = useCallback(async (assessmentId: string, orgId: string, reportType = 'full') => {
    await supabase.from('reports').insert({
      assessment_id: assessmentId,
      organization_id: orgId,
      report_type: reportType,
      status: 'generating',
    });
    await fetchAll();
  }, [fetchAll]);

  const approveReport = useCallback(async (reportId: string) => {
    if (!profile) return;
    await supabase.from('reports').update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: profile.id,
    }).eq('id', reportId);
    await fetchAll();
  }, [profile, fetchAll]);

  const markReviewed = useCallback(async (assessmentId: string) => {
    await supabase.from('assessments').update({ status: 'reviewed' }).eq('id', assessmentId);
    await fetchAll();
  }, [fetchAll]);

  return {
    stats, recentIntakes, pendingReviews, inProgressAssessments,
    aiFindings, reportsReady, completedAssessments, missingDocOrgs,
    loading, refetch: fetchAll,
    triggerAIAnalysis, generateReport, approveReport, markReviewed,
  };
}
