export type UserRole = 'client' | 'consultant' | 'admin';

export type TransportationMode =
  | 'trucking'
  | 'logistics'
  | 'freight_brokerage'
  | 'warehousing'
  | 'nemt'
  | 'last_mile_delivery'
  | 'transit'
  | 'school_transportation'
  | 'rail'
  | 'maritime'
  | 'aviation';

export const TRANSPORTATION_MODE_LABELS: Record<TransportationMode, string> = {
  trucking: 'Trucking',
  logistics: 'Logistics',
  freight_brokerage: 'Freight Brokerage',
  warehousing: 'Warehousing',
  nemt: 'NEMT',
  last_mile_delivery: 'Last Mile Delivery',
  transit: 'Transit',
  school_transportation: 'School Transportation',
  rail: 'Rail',
  maritime: 'Maritime',
  aviation: 'Aviation',
};

export type AssessmentStatus = 'draft' | 'in_progress' | 'completed' | 'reviewed';

export type AssessmentCategory =
  | 'operations'
  | 'financial_performance'
  | 'fleet_management'
  | 'compliance'
  | 'safety'
  | 'workforce'
  | 'technology'
  | 'customer_performance'
  | 'profitability'
  | 'leadership'
  | 'growth_readiness'
  | 'business_resilience';

export const ASSESSMENT_CATEGORY_LABELS: Record<AssessmentCategory, string> = {
  operations: 'Operations',
  financial_performance: 'Financial Performance',
  fleet_management: 'Fleet Management',
  compliance: 'Compliance',
  safety: 'Safety',
  workforce: 'Workforce',
  technology: 'Technology',
  customer_performance: 'Customer Performance',
  profitability: 'Profitability',
  leadership: 'Leadership',
  growth_readiness: 'Growth Readiness',
  business_resilience: 'Business Resilience',
};

export const ASSESSMENT_CATEGORIES: AssessmentCategory[] = [
  'operations',
  'financial_performance',
  'fleet_management',
  'compliance',
  'safety',
  'workforce',
  'technology',
  'customer_performance',
  'profitability',
  'leadership',
  'growth_readiness',
  'business_resilience',
];

export type FindingType = 'strength' | 'weakness' | 'opportunity' | 'threat' | 'observation';
export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type Priority = 'urgent' | 'high' | 'medium' | 'low';
export type Grade = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F';
export type HealthLabel = 'Excellent' | 'Strong' | 'Good' | 'Fair' | 'Moderate' | 'At Risk' | 'Weak' | 'Critical';
export type SubscriptionTier = 'starter' | 'professional' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded' | 'disputed';
export type EffortLevel = 'quick_win' | 'moderate' | 'significant' | 'transformational';
export type BenchmarkLabel = 'excellent' | 'strong' | 'good' | 'fair' | 'moderate' | 'at_risk' | 'weak' | 'critical';
export type AnalysisType = 'full_report' | 'category_deep_dive' | 'benchmark_comparison' | 'trend_analysis' | 'risk_assessment' | 'recommendation_generation' | 'executive_summary';
export type DocumentType = 'financial_statement' | 'safety_report' | 'compliance_certificate' | 'insurance_policy' | 'fleet_record' | 'employment_record' | 'contract' | 'other';

// Scoring Utilities

export function scoreToGrade(score: number): Grade {
  if (score >= 95) return 'A+';
  if (score >= 88) return 'A';
  if (score >= 80) return 'B+';
  if (score >= 72) return 'B';
  if (score >= 64) return 'C+';
  if (score >= 55) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

export function scoreToLabel(score: number): HealthLabel {
  if (score >= 95) return 'Excellent';
  if (score >= 88) return 'Strong';
  if (score >= 80) return 'Good';
  if (score >= 72) return 'Fair';
  if (score >= 64) return 'Moderate';
  if (score >= 55) return 'At Risk';
  if (score >= 40) return 'Weak';
  return 'Critical';
}

export function scoreToColor(score: number): string {
  if (score >= 80) return 'text-success-600';
  if (score >= 60) return 'text-warning-600';
  return 'text-error-600';
}

export function scoreToBgColor(score: number): string {
  if (score >= 80) return 'bg-success-500';
  if (score >= 60) return 'bg-warning-500';
  return 'bg-error-500';
}

// Database Entity Types

export interface Profile {
  id: string;
  user_id: string;
  email?: string;
  full_name?: string;
  organization_id?: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  avatar_url?: string;
  status: 'active' | 'suspended' | 'deactivated';
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  transportation_modes: TransportationMode[];
  dot_number?: string;
  mc_number?: string;
  subscription_tier: SubscriptionTier;
  subscription_status: 'active' | 'past_due' | 'cancelled' | 'trialing';
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  status: 'active' | 'suspended' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface TransportationModeRecord {
  id: string;
  slug: string;
  name: string;
  description?: string;
  icon_key?: string;
  is_active: boolean;
  sort_order: number;
  status: 'active' | 'inactive' | 'deprecated';
  created_at: string;
  updated_at: string;
}

export interface Assessment {
  id: string;
  organization_id: string;
  consultant_id?: string;
  status: AssessmentStatus;
  transportation_mode: TransportationMode;
  overall_score?: number;
  category_scores: Record<AssessmentCategory, number | null>;
  ai_findings?: unknown[];
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AssessmentQuestion {
  id: string;
  category: AssessmentCategory;
  transportation_mode: TransportationMode;
  question_text: string;
  description?: string;
  weight: number;
  evidence_required: boolean;
  sort_order: number;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface AssessmentResponse {
  id: string;
  assessment_id: string;
  question_id: string;
  response_value: number;
  evidence_url?: string;
  notes?: string;
  status: 'active' | 'flagged' | 'overridden';
  created_at: string;
  updated_at: string;
}

export type SourceType = 'api' | 'research_report' | 'manual_entry' | 'client_data';
export type LicenseType = 'public' | 'commercial' | 'restricted' | 'proprietary' | 'open_source';
export type DataFormat = 'json' | 'csv' | 'xml' | 'pdf' | 'excel' | 'api_response';
export type ImportJobStatus = 'pending' | 'running' | 'completed' | 'partial' | 'failed' | 'cancelled' | 'awaiting_approval';
export type ImportType = 'api_pull' | 'file_upload' | 'manual_entry' | 'scheduled' | 'webhook';

export interface BenchmarkRangeThreshold {
  min?: number;
  max?: number;
  label?: string;
}

export interface BenchmarkSource {
  id: string;
  name: string;
  code: string;
  description?: string;
  api_base_url?: string;
  api_key_env?: string;
  refresh_frequency: string;
  last_synced_at?: string;
  // New columns (migration 010)
  source_type: SourceType;
  license_type: LicenseType;
  update_frequency: string;
  active: boolean;
  contact_name?: string;
  contact_email?: string;
  website_url?: string;
  data_format?: DataFormat;
  notes?: string;
  status: 'active' | 'inactive' | 'error' | 'deprecated';
  created_at: string;
  updated_at: string;
}

export interface BenchmarkCategory {
  id: string;
  transportation_mode_id: string;
  source_id: string;
  category: AssessmentCategory;
  name: string;
  description?: string;
  weight: number;
  sort_order: number;
  // New columns (migration 010)
  category_name: string;
  category_description?: string;
  display_order: number;
  icon_key?: string;
  color_hex?: string;
  is_core: boolean;
  parent_category_id?: string;
  status: 'active' | 'inactive' | 'deprecated';
  created_at: string;
  updated_at: string;
}

export interface BenchmarkMetric {
  id: string;
  benchmark_category_id: string;
  metric_key: string;
  metric_name: string;
  description?: string;
  unit?: string;
  data_type: 'numeric' | 'percentage' | 'ratio' | 'text';
  higher_is_better: boolean;
  sort_order: number;
  // New columns (migration 010)
  source_id?: string;
  category_id?: string;
  metric_description?: string;
  transportation_mode?: TransportationMode | 'all';
  industry_segment?: string;
  benchmark_value?: number;
  healthy_range?: BenchmarkRangeThreshold;
  watch_range?: BenchmarkRangeThreshold;
  high_risk_range?: BenchmarkRangeThreshold;
  reporting_year?: number;
  source_reference?: string;
  confidence_score?: number;
  formula?: string;
  tags?: string[];
  is_published: boolean;
  published_at?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  status: 'active' | 'inactive' | 'deprecated';
  created_at: string;
  updated_at: string;
}

export interface BenchmarkHistory {
  id: string;
  metric_id: string;
  source_id: string;
  period_year: number;
  period_quarter: number;
  percentile_5?: number;
  percentile_10?: number;
  percentile_25: number;
  percentile_50: number;
  percentile_75: number;
  percentile_90: number;
  percentile_95?: number;
  mean_value?: number;
  median_value?: number;
  sample_size?: number;
  notes?: string;
  // New columns (migration 010)
  import_job_id?: string;
  version_number: number;
  is_current: boolean;
  changed_by?: string;
  change_reason?: string;
  previous_values?: Record<string, unknown>;
  approved_by?: string;
  approved_at?: string;
  superseded_by?: string;
  confidence_score?: number;
  status: 'active' | 'draft' | 'deprecated';
  transportation_mode?: string;
  created_at: string;
  updated_at: string;
}

export interface BenchmarkImportJob {
  id: string;
  source_id: string;
  initiated_by?: string;
  organization_id?: string;
  import_type: ImportType;
  source_type: SourceType;
  // File tracking
  file_name?: string;
  file_path?: string;
  file_size_bytes?: number;
  mime_type?: string;
  original_url?: string;
  request_payload?: Record<string, unknown>;
  // Processing counters
  records_attempted: number;
  records_imported: number;
  records_skipped: number;
  records_failed: number;
  records_pending: number;
  processing_time_ms?: number;
  // AI extraction
  ai_model_used?: string;
  ai_prompt_tokens?: number;
  ai_completion_tokens?: number;
  ai_extracted_data?: Record<string, unknown>;
  ai_confidence_avg?: number;
  // Scheduling
  scheduled_at?: string;
  started_at?: string;
  completed_at?: string;
  next_run_at?: string;
  cron_expression?: string;
  // Outcome
  error_message?: string;
  error_details?: Record<string, unknown>;
  warning_messages?: string[];
  log_output?: string;
  checksum?: string;
  // Review
  requires_approval: boolean;
  approved_by?: string;
  approved_at?: string;
  approval_notes?: string;
  status: ImportJobStatus;
  created_at: string;
  updated_at: string;
}

export interface VWImportJobSummary {
  id: string;
  status: ImportJobStatus;
  import_type: ImportType;
  source_type: SourceType;
  file_name?: string;
  records_attempted: number;
  records_imported: number;
  records_skipped: number;
  records_failed: number;
  records_pending: number;
  processing_time_ms?: number;
  ai_confidence_avg?: number;
  requires_approval: boolean;
  approved_at?: string;
  scheduled_at?: string;
  started_at?: string;
  completed_at?: string;
  error_message?: string;
  created_at: string;
  updated_at: string;
  source_name: string;
  source_code: string;
  source_category: SourceType;
  initiated_by_name?: string;
  approved_by_name?: string;
  organization_name?: string;
  success_rate_pct?: number;
  duration_seconds?: number;
}

export interface VWBenchmarkMetricFull {
  metric_id: string;
  metric_key: string;
  metric_name: string;
  metric_description?: string;
  description?: string;
  unit?: string;
  data_type: string;
  higher_is_better: boolean;
  transportation_mode?: string;
  industry_segment?: string;
  benchmark_value?: number;
  healthy_range?: BenchmarkRangeThreshold;
  watch_range?: BenchmarkRangeThreshold;
  high_risk_range?: BenchmarkRangeThreshold;
  reporting_year?: number;
  source_reference?: string;
  confidence_score?: number;
  is_published: boolean;
  metric_status: string;
  metric_created_at: string;
  category_id?: string;
  category_key?: AssessmentCategory;
  category_name?: string;
  category_description?: string;
  category_weight?: number;
  category_status?: string;
  source_id?: string;
  source_name?: string;
  source_code?: string;
  source_type?: SourceType;
  license_type?: LicenseType;
  update_frequency?: string;
  source_active?: boolean;
  source_status?: string;
  latest_year?: number;
  latest_quarter?: number;
  latest_p25?: number;
  latest_p50?: number;
  latest_p75?: number;
  latest_p90?: number;
  latest_sample_size?: number;
  latest_version?: number;
}

export interface BenchmarkRange {
  id: string;
  metric_id: string;
  label: BenchmarkLabel;
  min_value: number;
  max_value: number;
  score_mapping: number;
  color_hex?: string;
  description?: string;
  status: 'active' | 'inactive' | 'deprecated';
  created_at: string;
  updated_at: string;
}

export interface BenchmarkData {
  id: string;
  transportation_mode: TransportationMode;
  category: AssessmentCategory;
  metric_name: string;
  percentile_25: number;
  percentile_50: number;
  percentile_75: number;
  percentile_90: number;
  year: number;
  source: string;
  status: 'active' | 'archived' | 'deprecated';
  created_at: string;
  updated_at: string;
}

export interface ClientMetric {
  id: string;
  assessment_id: string;
  organization_id: string;
  metric_id: string;
  metric_value: number;
  percentile_rank?: number;
  benchmark_p50?: number;
  gap_from_benchmark?: number;
  evidence_url?: string;
  notes?: string;
  reported_period_year?: number;
  reported_period_quarter?: number;
  status: 'active' | 'flagged' | 'verified' | 'overridden';
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  organization_id: string;
  assessment_id?: string;
  uploaded_by: string;
  document_type: DocumentType;
  file_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  description?: string;
  storage_bucket: string;
  status: 'active' | 'archived' | 'deleted' | 'quarantined';
  created_at: string;
  updated_at: string;
}

export interface Finding {
  id: string;
  assessment_id: string;
  organization_id: string;
  category: AssessmentCategory;
  finding_type: FindingType;
  severity: Severity;
  title: string;
  description: string;
  impact?: string;
  evidence?: unknown[];
  metric_id?: string;
  current_value?: number;
  benchmark_value?: number;
  gap_analysis?: string;
  source: 'ai' | 'consultant' | 'system' | 'client';
  confidence_score?: number;
  reviewed_by?: string;
  reviewed_at?: string;
  status: 'active' | 'dismissed' | 'addressed' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface Recommendation {
  id: string;
  finding_id: string;
  assessment_id: string;
  organization_id: string;
  priority: Priority;
  title: string;
  description: string;
  rationale?: string;
  expected_impact?: string;
  effort_level?: EffortLevel;
  estimated_cost_min?: number;
  estimated_cost_max?: number;
  estimated_timeline_days?: number;
  implementation_steps?: unknown[];
  assigned_to?: string;
  due_date?: string;
  progress: number;
  source: 'ai' | 'consultant' | 'system';
  confidence_score?: number;
  status: 'active' | 'in_progress' | 'completed' | 'deferred' | 'cancelled' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface TBHIScore {
  id: string;
  assessment_id: string;
  organization_id: string;
  category?: AssessmentCategory;
  score: number;
  grade: Grade;
  label: HealthLabel;
  weight: number;
  weighted_score: number;
  percentile_rank?: number;
  benchmark_p50?: number;
  benchmark_p75?: number;
  previous_score?: number;
  score_change?: number;
  score_direction?: 'up' | 'down' | 'unchanged';
  is_overall: boolean;
  calculation_details?: Record<string, unknown>;
  status: 'active' | 'recalculating' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface AIAnalysis {
  id: string;
  assessment_id: string;
  organization_id: string;
  analysis_type: AnalysisType;
  model_used: string;
  prompt_template?: string;
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  input_data: Record<string, unknown>;
  output_data: Record<string, unknown>;
  summary?: string;
  key_insights?: unknown[];
  risk_factors?: unknown[];
  opportunities?: unknown[];
  processing_time_ms?: number;
  confidence_score?: number;
  error_message?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  status: 'active' | 'processing' | 'failed' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  organization_id: string;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  stripe_price_id?: string;
  tier: SubscriptionTier;
  billing_cycle: BillingCycle;
  amount_cents: number;
  currency: string;
  trial_start?: string;
  trial_end?: string;
  current_period_start?: string;
  current_period_end?: string;
  cancel_at?: string;
  cancelled_at?: string;
  assessment_limit?: number;
  assessments_used: number;
  features: Record<string, unknown>;
  status: 'active' | 'trialing' | 'past_due' | 'cancelled' | 'paused' | 'expired';
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  organization_id: string;
  subscription_id: string;
  stripe_invoice_id?: string;
  stripe_payment_intent_id?: string;
  amount_cents: number;
  currency: string;
  description?: string;
  payment_method?: string;
  receipt_url?: string;
  invoice_url?: string;
  paid_at?: string;
  refunded_at?: string;
  refund_amount_cents?: number;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export interface APILog {
  id: string;
  organization_id?: string;
  source_code: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  request_headers?: Record<string, unknown>;
  request_body?: unknown;
  response_status?: number;
  response_body?: unknown;
  error_message?: string;
  latency_ms?: number;
  tokens_used?: number;
  cost_cents: number;
  triggered_by?: string;
  is_retry: boolean;
  parent_log_id?: string;
  status: 'active' | 'error' | 'timeout' | 'rate_limited' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  organization_id?: string;
  user_id?: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'IMPORT' | 'PERMISSION_CHANGE';
  table_name: string;
  record_id?: string;
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  changes?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  session_id?: string;
  severity: 'info' | 'warning' | 'critical';
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  assessment_id: string;
  organization_id: string;
  report_type: 'full' | 'summary' | 'category' | 'benchmark';
  pdf_url?: string;
  status: 'generating' | 'ready' | 'failed';
  created_at: string;
  updated_at: string;
}

// View Types

export interface VWCompanyHealth {
  organization_id: string;
  organization_name: string;
  slug: string;
  subscription_tier: SubscriptionTier;
  subscription_status: string;
  latest_assessment_id?: string;
  transportation_mode?: TransportationMode;
  overall_score?: number;
  assessment_status?: AssessmentStatus;
  completed_at?: string;
  overall_grade?: Grade;
  overall_label?: HealthLabel;
  overall_percentile?: number;
  critical_findings_count: number;
  urgent_recommendations_count: number;
  subscription_tier_name?: SubscriptionTier;
  assessments_used?: number;
  assessment_limit?: number;
  active_users_count: number;
  created_at: string;
  updated_at: string;
}

export interface VWBenchmarkComparison {
  client_metric_id: string;
  assessment_id: string;
  organization_id: string;
  organization_name: string;
  transportation_mode: TransportationMode;
  metric_key: string;
  metric_name: string;
  unit?: string;
  higher_is_better: boolean;
  category: AssessmentCategory;
  category_name: string;
  source_name: string;
  source_code: string;
  client_value: number;
  percentile_rank?: number;
  period_year?: number;
  period_quarter?: number;
  benchmark_p25?: number;
  benchmark_p50?: number;
  benchmark_p75?: number;
  benchmark_p90?: number;
  benchmark_mean?: number;
  benchmark_sample_size?: number;
  gap_from_benchmark?: number;
  gap_directional?: number;
  benchmark_label?: BenchmarkLabel;
  score_mapping?: number;
  color_hex?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface VWHighRiskClient {
  organization_id: string;
  organization_name: string;
  slug: string;
  subscription_tier: SubscriptionTier;
  assessment_id: string;
  transportation_mode: TransportationMode;
  overall_score?: number;
  completed_at?: string;
  critical_count: number;
  high_count: number;
  total_findings: number;
  urgent_count: number;
  active_recommendations: number;
  weakest_category?: AssessmentCategory;
  weakest_score?: number;
  previous_score?: number;
  score_trend?: number;
  risk_level: 'unknown' | 'critical' | 'high' | 'moderate' | 'low';
  created_at: string;
}

export interface VWAssessmentSummary {
  assessment_id: string;
  organization_id: string;
  organization_name: string;
  slug: string;
  consultant_id?: string;
  consultant_first_name?: string;
  consultant_last_name?: string;
  transportation_mode: TransportationMode;
  assessment_status: AssessmentStatus;
  overall_score?: number;
  started_at?: string;
  completed_at?: string;
  assessment_created_at: string;
  overall_grade?: Grade;
  overall_label?: HealthLabel;
  overall_percentile?: number;
  benchmark_p50?: number;
  previous_score?: number;
  score_change?: number;
  score_direction?: 'up' | 'down' | 'unchanged';
  category_scores_detail?: Array<{
    category: AssessmentCategory;
    score: number;
    grade: Grade;
    label: HealthLabel;
    percentile_rank?: number;
    benchmark_p50?: number;
    previous_score?: number;
    score_change?: number;
  }>;
  strengths_count: number;
  weaknesses_count: number;
  critical_high_count: number;
  total_findings: number;
  urgent_recs: number;
  active_recs: number;
  completed_recs: number;
  documents_count: number;
  reports_count: number;
  ai_analyses_count: number;
}

export interface HealthScore {
  overall: number;
  categories: Record<AssessmentCategory, number>;
  grade: Grade;
  label: HealthLabel;
}
