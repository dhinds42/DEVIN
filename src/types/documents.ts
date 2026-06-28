// Document Upload Center — supplementary types
// (extends the base Document type from types/index.ts)

export type DocumentCategory =
  | 'financial'
  | 'operations'
  | 'fleet'
  | 'safety'
  | 'compliance'
  | 'workforce'
  | 'technology'
  | 'customer'
  | 'growth'
  | 'strategy'
  | 'leadership'
  | 'business_resilience'
  | 'other';

export type ReviewStatus = 'pending' | 'under_review' | 'approved' | 'rejected';
export type AIStatus = 'pending' | 'processing' | 'complete' | 'failed';

export type DocumentType =
  | 'financial_statement'
  | 'ytd_income_statement'
  | 'tax_returns'
  | 'accounts_receivable_aging'
  | 'accounts_payable_aging'
  | 'bank_statements'
  | 'balance_sheet'
  | 'cash_flow_statement'
  | 'fuel_cost_summary'
  | 'credit_facility_docs'
  | 'customer_revenue_breakdown'
  | 'payroll_summary'
  | 'factoring_agreement'
  | 'budget_forecast'
  | 'safety_report'
  | 'fmcsa_sms_report'
  | 'accident_register'
  | 'driver_qualification_files'
  | 'drug_testing_program'
  | 'safety_management_system'
  | 'osha_300_log'
  | 'hos_compliance_report'
  | 'safety_training_records'
  | 'cargo_claim_register'
  | 'insurance_loss_runs'
  | 'safety_meeting_records'
  | 'compliance_certificate'
  | 'eld_compliance_docs'
  | 'ifta_filings'
  | 'dot_audit_report'
  | 'special_permits'
  | 'ucr_registration'
  | 'boc3_filing'
  | 'general_liability_cert'
  | 'workers_comp_cert'
  | 'outstanding_violations'
  | 'operating_licenses_summary'
  | 'insurance_policy'
  | 'fleet_record'
  | 'fleet_inventory'
  | 'vehicle_registrations'
  | 'pm_program_docs'
  | 'maintenance_records'
  | 'telematics_report'
  | 'dot_inspection_reports'
  | 'fleet_lease_agreements'
  | 'owner_operator_agreements'
  | 'fleet_insurance_certificates'
  | 'fuel_efficiency_report'
  | 'employment_record'
  | 'org_chart'
  | 'full_org_chart'
  | 'driver_roster'
  | 'hr_policy_manual'
  | 'driver_turnover_report'
  | 'driver_comp_schedule'
  | 'benefits_summary'
  | 'driver_training_checklist'
  | 'leadership_bios'
  | 'sop_manual'
  | 'otd_performance_report'
  | 'trip_volume_summary'
  | 'tms_overview'
  | 'rate_confirmation_samples'
  | 'customer_contracts'
  | 'capacity_utilization_report'
  | 'operating_authority'
  | 'dispatch_activity_report'
  | 'route_performance_report'
  | 'equipment_downtime_report'
  | 'tech_systems_inventory'
  | 'eld_device_list'
  | 'telematics_system_overview'
  | 'accounting_system_sample'
  | 'cybersecurity_policy'
  | 'data_backup_procedures'
  | 'portal_app_overview'
  | 'contract'
  | 'customer_list_revenue'
  | 'customer_satisfaction_data'
  | 'sla_templates'
  | 'customer_churn_analysis'
  | 'customer_complaint_log'
  | 'carrier_scorecards'
  | 'customer_claims_register'
  | 'strategic_plan'
  | 'revenue_projection'
  | 'capex_plan'
  | 'market_expansion_analysis'
  | 'acquisition_pipeline'
  | 'budget_vs_actual'
  | 'business_continuity_plan'
  | 'succession_plan'
  | 'company_overview'
  | 'corporate_governance'
  | 'awards_certifications'
  | 'risk_register'
  | 'partnership_agreements'
  | 'executive_team_bios'
  | 'board_advisory_docs'
  | 'ownership_equity_structure'
  | 'culture_values_docs'
  | 'employee_engagement_survey'
  | 'management_incentive_plan'
  | 'business_continuity_plan_full'
  | 'cyber_incident_response'
  | 'enterprise_risk_register'
  | 'insurance_coverage_summary'
  | 'key_man_succession_docs'
  | 'disaster_recovery_plan'
  | 'fuel_hedging_policy'
  | 'revenue_concentration_analysis'
  | 'force_majeure_log'
  | 'other';

export interface DocRecord {
  id: string;
  organization_id: string;
  assessment_id?: string | null;
  uploaded_by: string;
  document_type: DocumentType;
  category: DocumentCategory;
  file_name: string;
  file_path: string;
  file_size?: number | null;
  mime_type?: string | null;
  description?: string | null;
  tags: string[];
  storage_bucket: string;
  status: 'active' | 'archived' | 'deleted' | 'quarantined';
  review_status: ReviewStatus;
  ai_status: AIStatus;
  version_number: number;
  parent_document_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocVersion {
  id: string;
  document_id: string;
  version_number: number;
  file_name: string;
  file_path: string;
  file_size?: number | null;
  mime_type?: string | null;
  uploaded_by: string;
  notes?: string | null;
  created_at: string;
}

export const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  financial: 'Financial',
  operations: 'Operations',
  fleet: 'Fleet',
  safety: 'Safety',
  compliance: 'Compliance',
  workforce: 'Workforce',
  technology: 'Technology',
  customer: 'Customer',
  growth: 'Growth',
  strategy: 'Strategy',
  leadership: 'Leadership',
  business_resilience: 'Business Resilience',
  other: 'Other',
};

export const CATEGORY_COLORS: Record<DocumentCategory, string> = {
  financial: 'bg-emerald-100 text-emerald-800',
  operations: 'bg-blue-100 text-blue-800',
  fleet: 'bg-orange-100 text-orange-800',
  safety: 'bg-red-100 text-red-800',
  compliance: 'bg-amber-100 text-amber-800',
  workforce: 'bg-yellow-100 text-yellow-800',
  technology: 'bg-cyan-100 text-cyan-800',
  customer: 'bg-teal-100 text-teal-800',
  growth: 'bg-lime-100 text-lime-800',
  strategy: 'bg-fuchsia-100 text-fuchsia-800',
  leadership: 'bg-sky-100 text-sky-800',
  business_resilience: 'bg-rose-100 text-rose-800',
  other: 'bg-navy-100 text-navy-700',
};

export const CATEGORY_DOT: Record<DocumentCategory, string> = {
  financial: 'bg-emerald-500',
  operations: 'bg-blue-500',
  fleet: 'bg-orange-500',
  safety: 'bg-red-500',
  compliance: 'bg-amber-500',
  workforce: 'bg-yellow-500',
  technology: 'bg-cyan-500',
  customer: 'bg-teal-500',
  growth: 'bg-lime-500',
  strategy: 'bg-fuchsia-500',
  leadership: 'bg-sky-500',
  business_resilience: 'bg-rose-500',
  other: 'bg-navy-400',
};

export const REVIEW_STYLES: Record<ReviewStatus, string> = {
  pending: 'bg-navy-100 text-navy-600',
  under_review: 'bg-warning-100 text-warning-800',
  approved: 'bg-success-100 text-success-700',
  rejected: 'bg-error-100 text-error-700',
};

export const REVIEW_LABELS: Record<ReviewStatus, string> = {
  pending: 'Pending',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const AI_STYLES: Record<AIStatus, string> = {
  pending: 'text-navy-400',
  processing: 'text-warning-500 animate-pulse',
  complete: 'text-success-500',
  failed: 'text-error-500',
};

export const AI_LABELS: Record<AIStatus, string> = {
  pending: 'Queued',
  processing: 'Processing',
  complete: 'Analyzed',
  failed: 'Failed',
};

export const DOC_TYPE_OPTIONS: { value: DocumentType; label: string; category: DocumentCategory }[] = [
  { value: 'financial_statement',   label: 'Financial Statement',       category: 'financial' },
  { value: 'balance_sheet',         label: 'Balance Sheet',             category: 'financial' },
  { value: 'cash_flow_statement',   label: 'Cash Flow Statement',       category: 'financial' },
  { value: 'accounts_receivable_aging', label: 'AR Aging Report',       category: 'financial' },
  { value: 'accounts_payable_aging',    label: 'AP Aging Report',       category: 'financial' },
  { value: 'tax_returns',           label: 'Tax Returns',               category: 'financial' },
  { value: 'bank_statements',       label: 'Bank Statements',           category: 'financial' },
  { value: 'fleet_record',          label: 'Fleet Record',              category: 'fleet' },
  { value: 'fleet_inventory',       label: 'Fleet Inventory',           category: 'fleet' },
  { value: 'maintenance_records',   label: 'Maintenance Records',       category: 'fleet' },
  { value: 'fuel_efficiency_report',label: 'Fuel Efficiency Report',    category: 'fleet' },
  { value: 'safety_report',         label: 'Safety Report',             category: 'safety' },
  { value: 'accident_register',     label: 'Accident Register',         category: 'safety' },
  { value: 'fmcsa_sms_report',      label: 'FMCSA SMS Report',         category: 'safety' },
  { value: 'insurance_loss_runs',   label: 'Insurance Loss Runs',       category: 'safety' },
  { value: 'compliance_certificate',label: 'Compliance Certificate',    category: 'compliance' },
  { value: 'insurance_policy',      label: 'Insurance Policy',          category: 'compliance' },
  { value: 'dot_audit_report',      label: 'DOT Audit Report',          category: 'compliance' },
  { value: 'operating_licenses_summary', label: 'Operating Licenses',  category: 'compliance' },
  { value: 'employment_record',     label: 'Employment Record',         category: 'workforce' },
  { value: 'org_chart',             label: 'Org Chart',                 category: 'workforce' },
  { value: 'driver_roster',         label: 'Driver Roster',             category: 'workforce' },
  { value: 'sop_manual',            label: 'SOP Manual',                category: 'operations' },
  { value: 'dispatch_activity_report', label: 'Dispatch Report',        category: 'operations' },
  { value: 'route_performance_report', label: 'Route Performance',      category: 'operations' },
  { value: 'equipment_downtime_report', label: 'Downtime Report',       category: 'operations' },
  { value: 'tech_systems_inventory',label: 'Tech Inventory',            category: 'technology' },
  { value: 'cybersecurity_policy',  label: 'Cybersecurity Policy',      category: 'technology' },
  { value: 'contract',              label: 'Customer Contract',         category: 'customer' },
  { value: 'customer_list_revenue', label: 'Customer Revenue List',     category: 'customer' },
  { value: 'customer_claims_register', label: 'Claims Register',        category: 'customer' },
  { value: 'strategic_plan',        label: 'Strategic Plan',            category: 'growth' },
  { value: 'revenue_projection',    label: 'Revenue Projection',        category: 'growth' },
  { value: 'executive_team_bios',   label: 'Executive Bios',            category: 'leadership' },
  { value: 'full_org_chart',        label: 'Full Org Chart',            category: 'leadership' },
  { value: 'ownership_equity_structure', label: 'Ownership Structure',  category: 'leadership' },
  { value: 'insurance_coverage_summary', label: 'Insurance Summary',    category: 'business_resilience' },
  { value: 'enterprise_risk_register', label: 'Risk Register',          category: 'business_resilience' },
  { value: 'business_continuity_plan_full', label: 'Business Continuity Plan', category: 'business_resilience' },
  { value: 'cyber_incident_response', label: 'Cyber Incident Response', category: 'business_resilience' },
  { value: 'disaster_recovery_plan', label: 'Disaster Recovery Plan',   category: 'business_resilience' },
  { value: 'other',                 label: 'Other',                     category: 'other' },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}
