import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { buildCacheKey, fetchWithCache, invalidateTable } from '../lib/queryCache';

// ─── Shared types ─────────────────────────────────────────────────────────────

export interface TransportationMode { id: string; name: string; code: string; description: string | null; is_active: boolean; }
export interface QuestionSection {
  id: string; name: string; description: string | null; sort_order: number;
  icon: string | null; is_required: boolean; applies_to_all_modes: boolean;
  assessment_type: string; category: string | null;
  transportation_mode_id: string | null;
}
export interface Question {
  id: string;
  question_text: string;
  question_type: string;
  category: string | null;
  subcategory: string | null;
  section_id: string | null;
  options: unknown;
  validation: unknown;
  conditional_logic_json: unknown;
  help_text: string | null;
  scoring_weight: number;
  sort_order: number;
  applies_to_all_modes: boolean;
  transportation_mode_id: string | null;
  assessment_type: string;
  transportation_mode: string;
  scoring_enabled: boolean;
  related_metric: string | null;
  related_document_type: string | null;
  document_required: string | null;
  ai_analysis_enabled: boolean;
  is_benchmark_linked: boolean;
  benchmark_metric_key: string | null;
  is_required: boolean;
  is_active: boolean;
}
export interface AssessmentAnswer { id: string; assessment_id: string; question_id: string; answer_value: string | null; answer_json: unknown; score: number | null; }
export interface DocumentRequirement {
  id: string;
  name: string;
  description: string | null;
  document_type: string;
  document_category: string;
  assessment_type: string;
  transportation_mode: string;
  is_required: boolean;
  is_active: boolean;
  sort_order: number;
  deadline_days: number | null;
  instructions: string | null;
  accepted_formats: string[] | null;
  max_size_mb: number;
  applies_to_all_modes: boolean;
  transportation_mode_id: string | null;
  review_frequency: string | null;
  ai_extraction_enabled: boolean;
  benchmark_enabled: boolean;
  scoring_enabled: boolean;
  version_tracking_enabled: boolean;
  related_metric: string | null;
}
export interface FormulaLibrary { id: string; name: string; slug: string; description: string | null; formula_type: string; expression: string | null; parameters: unknown; category: string | null; applies_to_all_modes: boolean; transportation_mode_id: string | null; version: string; }
export interface FormulaWeight { id: string; formula_id: string; category: string; weight: number; transportation_mode_id: string | null; }
export interface RiskRule { id: string; name: string; description: string | null; rule_type: string; category: string | null; conditions: unknown; risk_level: string; action: string; applies_to_all_modes: boolean; transportation_mode_id: string | null; }
export interface RecommendationEntry { id: string; title: string; body: string; category: string | null; severity: string; action_items: string[] | null; regulatory_references: string[] | null; estimated_impact: string | null; applies_to_all_modes: boolean; transportation_mode_id: string | null; }
export interface ModeRequirement { id: string; transportation_mode_id: string; requirement_type: string; name: string; description: string | null; regulatory_body: string | null; regulation_reference: string | null; is_mandatory: boolean; renewal_period_days: number | null; }
export interface ComplianceChecklist { id: string; name: string; description: string | null; checklist_type: string; items: unknown; version: string; effective_date: string | null; applies_to_all_modes: boolean; transportation_mode_id: string | null; }
export interface DashboardWidget { id: string; name: string; widget_type: string; data_source: string; query_config: unknown; display_config: unknown; default_size: string; refresh_seconds: number; roles: string[]; }
export interface DashboardLayout { id: string; name: string; role: string; layout: unknown; is_default: boolean; transportation_mode_id: string | null; }
export interface NotificationTemplate { id: string; name: string; slug: string; event_type: string; channels: string[]; subject_template: string | null; body_template: string; variables: unknown; roles: string[]; }
export interface SystemSetting { id: string; key: string; value: unknown; description: string | null; category: string; is_public: boolean; }
export interface FeatureFlag { id: string; key: string; name: string; is_enabled: boolean; description: string | null; category: string; roles: string[]; metadata: Record<string, unknown>; }
export interface ModuleSetting { id: string; module: string; key: string; value: unknown; description: string | null; }
export interface PromptEntry { id: string; name: string; content: string; category: string | null; model: string | null; is_active: boolean; }
export interface ReportTemplate {
  id: string;
  name: string;
  description: string | null;
  template_type: string | null;
  report_type: string;
  transportation_mode_id: string | null;
  is_active: boolean;
  is_system: boolean;
  is_default: boolean;
  display_order: number;
  icon: string | null;
  color: string | null;
  config: Record<string, unknown>;
  organization_id: string | null;
  created_at: string;
  updated_at: string;
}
export interface ReportSection {
  id: string;
  template_id: string;
  title: string;
  content: string | null;
  section_type: string;
  sort_order: number;
  is_required: boolean;
  config: Record<string, unknown>;
}

// ─── New supplemental interfaces ──────────────────────────────────────────────
export interface UploadedDocument {
  id: string; organization_id: string | null; assessment_id: string | null;
  requirement_id: string | null; profile_id: string | null; file_name: string;
  file_path: string; file_size_bytes: number | null; mime_type: string | null;
  status: string; rejection_reason: string | null; reviewed_at: string | null;
  expires_at: string | null; metadata: unknown; created_at: string;
}
export interface DataSourceCatalogEntry {
  id: string; name: string; description: string | null; source_type: string;
  provider: string | null; endpoint_url: string | null; auth_type: string | null;
  update_frequency: string | null; data_categories: string[]; transportation_modes: string[];
  coverage_regions: string[]; is_active: boolean; is_verified: boolean;
  last_synced_at: string | null; record_count: number | null; quality_score: number | null;
  metadata: unknown;
}
export interface IndicatorEntry {
  id: string; code: string; name: string; description: string | null; unit: string | null;
  data_type: string; category: string | null; subcategory: string | null;
  formula: string | null; higher_is_better: boolean; benchmark_available: boolean;
  transportation_modes: string[]; applies_to_all_modes: boolean;
  regulatory_references: string[]; tags: string[]; is_active: boolean; sort_order: number;
}
export interface IndicatorValue {
  id: string; indicator_id: string; assessment_id: string | null;
  organization_id: string | null; period_start: string | null; period_end: string | null;
  value: number | null; text_value: string | null; benchmark_value: number | null;
  benchmark_source: string | null; variance_pct: number | null; notes: string | null; source: string | null;
}
export interface PaymentProduct {
  id: string; stripe_price_id: string | null; name: string; description: string | null;
  price_cents: number; currency: string; billing_cycle: string | null; tier: string | null;
  features: unknown; limits: unknown; is_active: boolean; is_featured: boolean; sort_order: number;
}
export interface BenchmarkMetric {
  id: string; source_id: string | null; category_id: string | null; name: string;
  value: number | null; unit: string | null; period: string | null; region: string | null;
  transportation_mode: string | null; percentile_25: number | null; percentile_50: number | null;
  percentile_75: number | null; percentile_90: number | null; created_at: string;
}

// ─── Generic fetch factory ─────────────────────────────────────────────────────

// TTL constants — reference/config data changes rarely; user data changes frequently
const TTL_STATIC = 5 * 60_000;  // 5 min for reference tables (modes, questions, weights)
const TTL_CONFIG = 2 * 60_000;  // 2 min for config tables (settings, flags)

function useTableData<T>(
  table: string,
  filters?: Record<string, unknown>,
  order?: string,
  ttlMs = TTL_STATIC,
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filtersKey = JSON.stringify(filters ?? {});

  const fetch = useCallback(async () => {
    setLoading(true);
    const cacheKey = buildCacheKey(table, { ...filters, _order: order });
    try {
      const rows = await fetchWithCache<T[]>(cacheKey, async () => {
        let q = supabase.from(table).select('*');
        if (filters) Object.entries(filters).forEach(([k, v]) => { q = q.eq(k, v) as typeof q; });
        if (order) q = q.order(order) as typeof q;
        const { data: result, error: err } = await q;
        if (err) throw new Error(err.message);
        return (result ?? []) as T[];
      }, ttlMs);
      setData(rows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fetch failed');
    }
    setLoading(false);
  }, [table, filtersKey, order]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetch(); }, [fetch]);
  return { data, loading, error, refetch: fetch };
}

// ─── Engine hooks ──────────────────────────────────────────────────────────────

export function useTransportationModes() {
  return useTableData<TransportationMode>('transportation_modes', { is_active: true }, 'name');
}

export function useQuestionnaireSections(modeId?: string) {
  const [sections, setSections] = useState<QuestionSection[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('questionnaire_sections').select('*').eq('is_active', true).order('sort_order');
    setSections((data ?? []).filter((s: QuestionSection) => s.applies_to_all_modes || s.transportation_mode_id === modeId) as QuestionSection[]);
    setLoading(false);
  }, [modeId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { sections, loading, refetch: fetch };
}

export function useQuestionBank(modeId?: string, sectionId?: string) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('question_bank').select('*').eq('is_active', true).order('sort_order').limit(500);
    if (sectionId) q = q.eq('section_id', sectionId) as typeof q;
    const { data } = await q;
    setQuestions((data ?? []).filter((item: Question) => item.applies_to_all_modes || item.transportation_mode_id === modeId) as Question[]);
    setLoading(false);
  }, [modeId, sectionId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { questions, loading, refetch: fetch };
}

export function useAssessmentAnswers(assessmentId: string) {
  const [answers, setAnswers] = useState<Record<string, AssessmentAnswer>>({});
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    if (!assessmentId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase.from('assessment_answers').select('*').eq('assessment_id', assessmentId);
    const map: Record<string, AssessmentAnswer> = {};
    (data ?? []).forEach((a: AssessmentAnswer) => { map[a.question_id] = a; });
    setAnswers(map);
    setLoading(false);
  }, [assessmentId]);
  useEffect(() => { fetch(); }, [fetch]);

  const saveAnswer = async (questionId: string, value: string, scoreVal?: number) => {
    await supabase.from('assessment_answers').upsert(
      { assessment_id: assessmentId, question_id: questionId, answer_value: value, score: scoreVal },
      { onConflict: 'assessment_id,question_id' }
    );
    invalidateTable('assessment_answers');
    await fetch();
  };
  return { answers, loading, saveAnswer, refetch: fetch };
}

export function useDocumentRequirements(modeId?: string) {
  const [requirements, setRequirements] = useState<DocumentRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('document_requirements').select('*').eq('is_active', true).order('sort_order');
    setRequirements((data ?? []).filter((r: DocumentRequirement) => r.applies_to_all_modes || r.transportation_mode_id === modeId) as DocumentRequirement[]);
    setLoading(false);
  }, [modeId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { requirements, loading, refetch: fetch };
}

export function useFormulaLibrary(modeId?: string) {
  const [formulas, setFormulas] = useState<FormulaLibrary[]>([]);
  const [weights, setWeights] = useState<FormulaWeight[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const [fRes, wRes] = await Promise.all([
      supabase.from('formula_library').select('*').eq('is_active', true),
      supabase.from('formula_weights').select('*').eq('is_active', true),
    ]);
    setFormulas(((fRes.data ?? []) as FormulaLibrary[]).filter(f => f.applies_to_all_modes || f.transportation_mode_id === modeId));
    setWeights((wRes.data ?? []) as FormulaWeight[]);
    setLoading(false);
  }, [modeId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { formulas, weights, loading, refetch: fetch };
}

export function useRiskRules(modeId?: string) {
  const [rules, setRules] = useState<RiskRule[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('risk_rules').select('*').eq('is_active', true);
    setRules(((data ?? []) as RiskRule[]).filter(r => r.applies_to_all_modes || r.transportation_mode_id === modeId));
    setLoading(false);
  }, [modeId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { rules, loading, refetch: fetch };
}

export function useRecommendationLibrary(_modeId?: string) {
  return useTableData<RecommendationEntry>('recommendation_library', { is_active: true }, 'severity');
}

export function useModeRequirements(modeId?: string) {
  const [requirements, setRequirements] = useState<ModeRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!modeId) { setLoading(false); return; }
    setLoading(true);
    supabase.from('mode_requirements').select('*').eq('transportation_mode_id', modeId).eq('is_active', true).then(({ data }) => {
      setRequirements((data ?? []) as ModeRequirement[]);
      setLoading(false);
    });
  }, [modeId]);
  return { requirements, loading };
}

export function useComplianceChecklists(modeId?: string) {
  const [checklists, setChecklists] = useState<ComplianceChecklist[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('compliance_checklists').select('*').eq('is_active', true);
    setChecklists(((data ?? []) as ComplianceChecklist[]).filter(c => c.applies_to_all_modes || c.transportation_mode_id === modeId));
    setLoading(false);
  }, [modeId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { checklists, loading, refetch: fetch };
}

export function useDashboardWidgets(role?: string) {
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [layouts, setLayouts] = useState<DashboardLayout[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const [wRes, lRes] = await Promise.all([
      supabase.from('dashboard_widgets').select('*').eq('is_active', true),
      supabase.from('dashboard_layouts').select('*').eq('is_active', true),
    ]);
    setWidgets(((wRes.data ?? []) as DashboardWidget[]).filter(w => !role || w.roles.includes(role)));
    setLayouts(((lRes.data ?? []) as DashboardLayout[]).filter(l => !role || l.role === role));
    setLoading(false);
  }, [role]);
  useEffect(() => { fetch(); }, [fetch]);
  return { widgets, layouts, loading, refetch: fetch };
}

export function useNotificationTemplates() {
  return useTableData<NotificationTemplate>('notification_templates', { is_active: true }, 'event_type', TTL_CONFIG);
}

export function useSystemSettings() {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [moduleSettings, setModuleSettings] = useState<ModuleSetting[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const [sRes, fRes, mRes] = await Promise.all([
      supabase.from('system_settings').select('*').order('category'),
      supabase.from('feature_flags').select('*').order('key'),
      supabase.from('module_settings').select('*').order('module'),
    ]);
    if (sRes.data) setSettings(sRes.data as SystemSetting[]);
    if (fRes.data) setFlags(fRes.data as FeatureFlag[]);
    if (mRes.data) setModuleSettings(mRes.data as ModuleSetting[]);
    setLoading(false);
  }, []);
  useEffect(() => { fetch(); }, [fetch]);

  const updateSetting = async (key: string, value: unknown) => {
    await supabase.from('system_settings').upsert({ key, value }, { onConflict: 'key' });
    await fetch();
  };
  const toggleFlag = async (key: string, enabled: boolean) => {
    await supabase.from('feature_flags').update({ is_enabled: enabled }).eq('key', key);
    setFlags(prev => prev.map(f => f.key === key ? { ...f, is_enabled: enabled } : f));
  };
  return { settings, flags, moduleSettings, loading, updateSetting, toggleFlag, refetch: fetch };
}

export function usePromptLibrary() {
  return useTableData<PromptEntry>('ai_prompt_library', { is_active: true }, 'category', TTL_STATIC);
}

export function useReportTemplates() {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [sections, setSections] = useState<ReportSection[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const [tRes, sRes] = await Promise.all([
      supabase.from('report_templates').select('*').eq('is_active', true).order('display_order'),
      supabase.from('report_template_sections').select('*').order('sort_order'),
    ]);
    if (tRes.data) setTemplates(tRes.data as ReportTemplate[]);
    if (sRes.data) setSections(sRes.data as ReportSection[]);
    setLoading(false);
  }, []);
  useEffect(() => { fetch(); }, [fetch]);
  return { templates, sections, loading, refetch: fetch };
}

// ─── Supplemental engine hooks ────────────────────────────────────────────────

export function useUploadedDocuments(assessmentId?: string, organizationId?: string) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('uploaded_documents').select('*').order('created_at', { ascending: false });
    if (assessmentId) q = q.eq('assessment_id', assessmentId) as typeof q;
    if (organizationId) q = q.eq('organization_id', organizationId) as typeof q;
    const { data } = await q;
    setDocuments((data ?? []) as UploadedDocument[]);
    setLoading(false);
  }, [assessmentId, organizationId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { documents, loading, refetch: fetch };
}

export function useDataSourceCatalog() {
  return useTableData<DataSourceCatalogEntry>('data_source_catalog', { is_active: true }, 'name');
}

export function useIndicatorDictionary(modeId?: string) {
  const [indicators, setIndicators] = useState<IndicatorEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('indicator_dictionary').select('*').eq('is_active', true).order('sort_order');
    setIndicators(((data ?? []) as IndicatorEntry[]).filter(i =>
      i.applies_to_all_modes || !modeId || i.transportation_modes.includes(modeId)
    ));
    setLoading(false);
  }, [modeId]);
  useEffect(() => { fetch(); }, [fetch]);
  return { indicators, loading, refetch: fetch };
}

export function useIndicatorValues(indicatorId?: string, assessmentId?: string) {
  const [values, setValues] = useState<IndicatorValue[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('indicator_values').select('*').order('period_start', { ascending: false });
    if (indicatorId) q = q.eq('indicator_id', indicatorId) as typeof q;
    if (assessmentId) q = q.eq('assessment_id', assessmentId) as typeof q;
    const { data } = await q;
    setValues((data ?? []) as IndicatorValue[]);
    setLoading(false);
  }, [indicatorId, assessmentId]);
  useEffect(() => { fetch(); }, [fetch]);

  const saveValue = async (payload: Partial<IndicatorValue>) => {
    await supabase.from('indicator_values').upsert(payload);
    await fetch();
  };
  return { values, loading, saveValue, refetch: fetch };
}

export function usePaymentProducts() {
  return useTableData<PaymentProduct>('payment_products', { is_active: true }, 'sort_order');
}

export function useBenchmarkMetrics(transportationMode?: string) {
  const [metrics, setMetrics] = useState<BenchmarkMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const fetch = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('benchmark_metrics').select('*').order('name');
    if (transportationMode) q = q.eq('transportation_mode', transportationMode) as typeof q;
    const { data } = await q;
    setMetrics((data ?? []) as BenchmarkMetric[]);
    setLoading(false);
  }, [transportationMode]);
  useEffect(() => { fetch(); }, [fetch]);
  return { metrics, loading, refetch: fetch };
}
