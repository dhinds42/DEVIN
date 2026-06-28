export type QuestionType =
  | 'text'
  | 'number'
  | 'percentage'
  | 'currency'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'boolean'
  | 'slider'
  | 'textarea';

export type FieldValue = string | number | boolean | string[] | null | undefined;
export type SectionData = Record<string, FieldValue>;
export type FormData = Record<string, SectionData>;

export interface ShowIfRule {
  field: string;
  operator: 'eq' | 'neq' | 'includes' | 'gt' | 'lt';
  value: FieldValue;
}

export interface IntakeQuestion {
  id: string;
  label: string;
  type: QuestionType;
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  showIf?: ShowIfRule;
}

export interface IntakeSection {
  key: string;
  title: string;
  description: string;
  questions: IntakeQuestion[];
}

export function shouldShowQuestion(q: IntakeQuestion, data: SectionData): boolean {
  if (!q.showIf) return true;
  const { field, operator, value } = q.showIf;
  const fieldVal = data[field];
  switch (operator) {
    case 'eq': return fieldVal === value;
    case 'neq': return fieldVal !== value;
    case 'includes': return Array.isArray(fieldVal) && fieldVal.includes(value as string);
    case 'gt': return typeof fieldVal === 'number' && fieldVal > (value as number);
    case 'lt': return typeof fieldVal === 'number' && fieldVal < (value as number);
    default: return true;
  }
}

export function isSectionComplete(section: IntakeSection, data: SectionData): boolean {
  return section.questions
    .filter(q => q.required && shouldShowQuestion(q, data))
    .every(q => {
      const v = data[q.id];
      if (v === undefined || v === null || v === '') return false;
      if (Array.isArray(v) && v.length === 0) return false;
      return true;
    });
}

export const TRANSPORTATION_MODES = [
  { value: 'trucking',              label: 'Trucking (OTR / Regional)' },
  { value: 'logistics',             label: 'Logistics & 3PL' },
  { value: 'freight_brokerage',     label: 'Freight Brokerage' },
  { value: 'warehousing',           label: 'Warehousing & Distribution' },
  { value: 'nemt',                  label: 'NEMT (Non-Emergency Medical)' },
  { value: 'last_mile',             label: 'Last-Mile Delivery' },
  { value: 'courier',               label: 'Courier & Messenger' },
  { value: 'public_transit',        label: 'Public Transit' },
  { value: 'school_transportation', label: 'School Transportation' },
  { value: 'passenger',             label: 'Passenger Transportation' },
  { value: 'rail',                  label: 'Rail' },
  { value: 'maritime',              label: 'Maritime & Inland Waterways' },
  { value: 'port_operations',       label: 'Port Operations' },
  { value: 'aviation',              label: 'Aviation & Air Cargo' },
  { value: 'pipeline',              label: 'Pipeline' },
  { value: 'intermodal',            label: 'Intermodal' },
  { value: 'drayage',               label: 'Drayage' },
  { value: 'specialized',           label: 'Specialized Transport' },
  { value: 'hazmat',                label: 'Hazmat' },
  { value: 'reefer',                label: 'Refrigerated / Reefer' },
  { value: 'bulk',                  label: 'Bulk Carrier' },
  { value: 'heavy_haul',            label: 'Heavy Haul & Oversize' },
  { value: 'emerging',              label: 'Emerging Transportation Mode' },
];

const STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY',
  'LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND',
  'OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
].map(s => ({ value: s, label: s }));

const REVENUE_RANGES = [
  { value: 'under_500k', label: 'Under $500K' },
  { value: '500k_1m', label: '$500K – $1M' },
  { value: '1m_5m', label: '$1M – $5M' },
  { value: '5m_10m', label: '$5M – $10M' },
  { value: '10m_25m', label: '$10M – $25M' },
  { value: '25m_50m', label: '$25M – $50M' },
  { value: '50m_100m', label: '$50M – $100M' },
  { value: 'over_100m', label: 'Over $100M' },
];

export const INTAKE_SECTIONS: IntakeSection[] = [
  // ─── 1. Company Profile ────────────────────────────────────────────────────
  {
    key: 'company_profile',
    title: 'Company Profile',
    description: 'Basic information about your transportation company.',
    questions: [
      { id: 'company_name', label: 'Legal Company Name', type: 'text', required: true, placeholder: 'e.g. Apex Freight Solutions LLC' },
      { id: 'transportation_mode', label: 'Primary Transportation Mode', type: 'select', required: true, options: TRANSPORTATION_MODES },
      { id: 'year_founded', label: 'Year Founded', type: 'number', required: true, min: 1900, max: 2026, placeholder: 'e.g. 2008' },
      { id: 'hq_state', label: 'Headquarters State', type: 'select', required: true, options: STATES },
      { id: 'business_structure', label: 'Business Structure', type: 'radio', required: true, options: [
        { value: 'sole_prop', label: 'Sole Proprietorship' },
        { value: 'partnership', label: 'Partnership' },
        { value: 'llc', label: 'LLC' },
        { value: 'corporation', label: 'Corporation' },
        { value: 's_corp', label: 'S-Corp' },
      ]},
      { id: 'employee_count', label: 'Total Employees (including drivers)', type: 'number', required: true, min: 1, placeholder: 'e.g. 45' },
      { id: 'annual_revenue_range', label: 'Annual Gross Revenue Range', type: 'radio', required: true, options: REVENUE_RANGES },
      { id: 'service_area', label: 'Primary Service Area', type: 'radio', required: true, options: [
        { value: 'local', label: 'Local (within 100 mi)' },
        { value: 'regional', label: 'Regional (100–500 mi)' },
        { value: 'national', label: 'National' },
        { value: 'international', label: 'International' },
      ]},
      { id: 'dot_number', label: 'USDOT Number', type: 'text', placeholder: 'e.g. 1234567', hint: 'Leave blank if not applicable' },
      { id: 'mc_number', label: 'MC Number', type: 'text', placeholder: 'e.g. MC-987654', hint: 'Leave blank if not applicable' },
      { id: 'about', label: 'Brief Company Description', type: 'textarea', placeholder: 'Describe your primary services, customers, and what makes your operation unique...', hint: 'This helps us tailor your assessment' },
    ],
  },

  // ─── 2. Financial Health ───────────────────────────────────────────────────
  {
    key: 'financial_health',
    title: 'Financial Health',
    description: 'Key financial metrics that reflect your company\'s fiscal strength.',
    questions: [
      { id: 'net_profit_margin', label: 'Net Profit Margin (%)', type: 'percentage', required: true, min: -100, max: 100, hint: 'Net income ÷ total revenue × 100' },
      { id: 'operating_ratio', label: 'Operating Ratio (%)', type: 'percentage', required: true, min: 0, max: 200, hint: 'Operating expenses ÷ operating revenue × 100' },
      { id: 'profitable_3yr', label: 'Have you been profitable in each of the last 3 years?', type: 'boolean', required: true },
      { id: 'line_of_credit', label: 'Do you have a business line of credit?', type: 'boolean', required: true },
      { id: 'credit_limit', label: 'Line of Credit Limit ($)', type: 'currency', showIf: { field: 'line_of_credit', operator: 'eq', value: true }, placeholder: 'e.g. 250000' },
      { id: 'days_sales_outstanding', label: 'Average Days Sales Outstanding (DSO)', type: 'number', min: 0, max: 365, placeholder: 'e.g. 32', hint: 'Average days to collect receivables' },
      { id: 'has_cfo', label: 'Do you have a CFO, Controller, or dedicated financial manager?', type: 'boolean', required: true },
      { id: 'fuel_pct_revenue', label: 'Fuel Cost as % of Revenue', type: 'percentage', min: 0, max: 100, hint: 'Industry average: 25–35%' },
      { id: 'debt_comfort', label: 'How would you describe your current debt load?', type: 'radio', options: [
        { value: 'debt_free', label: 'Debt-free' },
        { value: 'manageable', label: 'Manageable' },
        { value: 'elevated', label: 'Elevated but sustainable' },
        { value: 'concerning', label: 'Concerning' },
      ]},
    ],
  },

  // ─── 3. Operations ─────────────────────────────────────────────────────────
  {
    key: 'operations',
    title: 'Operations',
    description: 'Day-to-day operational performance and efficiency.',
    questions: [
      { id: 'avg_trips_per_week', label: 'Average Loads / Trips per Week', type: 'number', required: true, min: 0, placeholder: 'e.g. 120' },
      { id: 'on_time_rate', label: 'On-Time Delivery Rate (%)', type: 'percentage', required: true, min: 0, max: 100 },
      { id: 'capacity_utilization', label: 'Current Capacity Utilization (%)', type: 'slider', required: true, min: 0, max: 100, hint: 'How much of your fleet/labor capacity is currently in use?' },
      { id: 'uses_tms', label: 'Do you use a Transportation Management System (TMS)?', type: 'boolean', required: true },
      { id: 'tms_name', label: 'Which TMS do you use?', type: 'text', placeholder: 'e.g. McLeod, MercuryGate, Samsara', showIf: { field: 'uses_tms', operator: 'eq', value: true } },
      { id: 'avg_load_revenue', label: 'Average Revenue per Load / Trip ($)', type: 'currency', placeholder: 'e.g. 1800' },
      { id: 'operating_hours', label: 'Operating Hours', type: 'radio', required: true, options: [
        { value: '24_7', label: '24 / 7' },
        { value: 'weekdays_extended', label: 'Weekdays (extended)' },
        { value: 'weekdays_standard', label: 'Weekdays (standard)' },
        { value: 'variable', label: 'Variable / on-demand' },
      ]},
      { id: 'biggest_ops_challenge', label: 'Biggest operational challenge right now', type: 'select', options: [
        { value: 'driver_shortage', label: 'Driver Shortage' },
        { value: 'fuel_costs', label: 'Fuel Costs' },
        { value: 'capacity', label: 'Capacity / Equipment' },
        { value: 'cash_flow', label: 'Cash Flow' },
        { value: 'technology', label: 'Technology Gaps' },
        { value: 'compliance', label: 'Compliance / Regulatory' },
        { value: 'customer_demands', label: 'Customer Demands' },
        { value: 'other', label: 'Other' },
      ]},
    ],
  },

  // ─── 4. Fleet Management ──────────────────────────────────────────────────
  {
    key: 'fleet_management',
    title: 'Fleet Management',
    description: 'Fleet size, condition, maintenance practices, and technology.',
    questions: [
      { id: 'total_fleet_size', label: 'Total Fleet Size (power units)', type: 'number', required: true, min: 1, placeholder: 'e.g. 24' },
      { id: 'avg_vehicle_age', label: 'Average Vehicle Age (years)', type: 'number', required: true, min: 0, max: 50, placeholder: 'e.g. 4' },
      { id: 'fleet_ownership', label: 'Fleet Ownership Model', type: 'radio', required: true, options: [
        { value: 'owned', label: 'Primarily Owned' },
        { value: 'leased', label: 'Primarily Leased' },
        { value: 'owner_ops', label: 'Owner-Operators' },
        { value: 'mixed', label: 'Mixed Model' },
      ]},
      { id: 'has_pm_program', label: 'Do you have a formal preventive maintenance program?', type: 'boolean', required: true },
      { id: 'has_telematics', label: 'GPS / Telematics installed on all vehicles?', type: 'boolean', required: true },
      { id: 'has_fleet_mgmt_system', label: 'Do you use a fleet management software system?', type: 'boolean' },
      { id: 'fleet_system_name', label: 'Which fleet management system?', type: 'text', placeholder: 'e.g. Samsara, Verizon Connect, Geotab', showIf: { field: 'has_fleet_mgmt_system', operator: 'eq', value: true } },
      { id: 'avg_maintenance_cost_per_unit', label: 'Annual Maintenance Cost per Vehicle ($)', type: 'currency', placeholder: 'e.g. 12000', hint: 'Include parts, labor, and unplanned repairs' },
      { id: 'compliance_pct', label: 'Fleet Compliance Rate (%)', type: 'percentage', min: 0, max: 100, hint: 'Percentage of vehicles current on all inspections & registrations' },
    ],
  },

  // ─── 5. Safety ────────────────────────────────────────────────────────────
  {
    key: 'safety',
    title: 'Safety',
    description: 'Safety culture, programs, and regulatory performance.',
    questions: [
      { id: 'fmcsa_rating', label: 'FMCSA Safety Rating', type: 'radio', required: true, options: [
        { value: 'satisfactory', label: 'Satisfactory' },
        { value: 'conditional', label: 'Conditional' },
        { value: 'unsatisfactory', label: 'Unsatisfactory' },
        { value: 'not_rated', label: 'Not Rated / N/A' },
      ]},
      { id: 'accidents_12mo', label: 'DOT Recordable Accidents in Last 12 Months', type: 'number', required: true, min: 0, placeholder: 'e.g. 2' },
      { id: 'violations_12mo', label: 'DOT Violations in Last 12 Months', type: 'number', required: true, min: 0, placeholder: 'e.g. 5' },
      { id: 'has_safety_director', label: 'Do you have a dedicated Safety Director or Manager?', type: 'boolean', required: true },
      { id: 'has_drug_testing', label: 'Is a DOT drug & alcohol testing program in place?', type: 'boolean', required: true },
      { id: 'has_sms', label: 'Do you have a formal Safety Management System (SMS)?', type: 'boolean' },
      { id: 'hos_compliance_rate', label: 'HOS Compliance Rate (%)', type: 'percentage', min: 0, max: 100, hint: 'Estimated hours-of-service violation-free rate' },
      { id: 'cargo_claim_rate', label: 'Cargo Loss / Damage Claim Rate (%)', type: 'percentage', min: 0, max: 100, hint: 'Claims as % of total loads' },
      { id: 'safety_culture', label: 'How would you rate your overall safety culture?', type: 'slider', required: true, min: 1, max: 10, hint: '1 = reactive, 10 = proactive & embedded' },
    ],
  },

  // ─── 6. Compliance ────────────────────────────────────────────────────────
  {
    key: 'compliance',
    title: 'Compliance',
    description: 'Regulatory filings, licensing, and compliance program maturity.',
    questions: [
      { id: 'filings_current', label: 'Are all regulatory filings and licenses current?', type: 'boolean', required: true },
      { id: 'eld_compliant', label: 'Is your fleet fully ELD mandate compliant?', type: 'boolean', required: true },
      { id: 'ifta_compliant', label: 'IFTA reporting current (if applicable)?', type: 'radio', options: [
        { value: 'yes', label: 'Yes, current' },
        { value: 'not_applicable', label: 'Not applicable' },
        { value: 'no', label: 'No / behind' },
      ]},
      { id: 'has_permit_process', label: 'Do you have a documented permit management process?', type: 'boolean' },
      { id: 'outstanding_citations', label: 'Any outstanding citations or penalties?', type: 'boolean', required: true },
      { id: 'last_dot_audit', label: 'Last DOT Compliance Review / Audit Result', type: 'radio', options: [
        { value: 'satisfactory', label: 'Satisfactory' },
        { value: 'conditional', label: 'Conditional' },
        { value: 'unsatisfactory', label: 'Unsatisfactory' },
        { value: 'never_audited', label: 'Never audited' },
        { value: 'na', label: 'Not applicable' },
      ]},
      { id: 'has_compliance_officer', label: 'Is there a designated compliance officer or team?', type: 'boolean' },
      { id: 'insurance_adequate', label: 'Has your insurance coverage been reviewed for adequacy in the last 12 months?', type: 'boolean', required: true },
    ],
  },

  // ─── 7. Workforce ─────────────────────────────────────────────────────────
  {
    key: 'workforce',
    title: 'Workforce',
    description: 'Staffing, retention, training, and workforce development.',
    questions: [
      { id: 'driver_count', label: 'Total Driver Count', type: 'number', required: true, min: 0, placeholder: 'e.g. 18' },
      { id: 'driver_turnover_rate', label: 'Annual Driver Turnover Rate (%)', type: 'percentage', required: true, min: 0, max: 200, hint: 'Industry average for truckload: ~90%' },
      { id: 'avg_driver_tenure', label: 'Average Driver Tenure (years)', type: 'number', required: true, min: 0, max: 40, placeholder: 'e.g. 3.5' },
      { id: 'driver_shortage_impact', label: 'Is driver shortage currently impacting your operations?', type: 'boolean', required: true },
      { id: 'comp_structure', label: 'Primary Driver Compensation Structure', type: 'radio', required: true, options: [
        { value: 'per_mile', label: 'Per Mile' },
        { value: 'hourly', label: 'Hourly' },
        { value: 'salary', label: 'Salary' },
        { value: 'percentage', label: '% of Load Revenue' },
        { value: 'mixed', label: 'Mixed' },
      ]},
      { id: 'offers_benefits', label: 'Do you offer health benefits to drivers?', type: 'boolean', required: true },
      { id: 'has_training_program', label: 'Is there a formal onboarding / training program for new hires?', type: 'boolean', required: true },
      { id: 'avg_time_to_hire', label: 'Average Time to Hire a Driver (days)', type: 'number', min: 0, max: 365, placeholder: 'e.g. 21' },
      { id: 'employee_satisfaction', label: 'Estimated Employee Satisfaction Score (1–10)', type: 'slider', min: 1, max: 10, hint: '1 = very low, 10 = excellent' },
    ],
  },

  // ─── 8. Technology ────────────────────────────────────────────────────────
  {
    key: 'technology',
    title: 'Technology',
    description: 'Systems, automation, and data capabilities across your operation.',
    questions: [
      { id: 'has_tms', label: 'Transportation Management System (TMS) in use?', type: 'boolean', required: true },
      { id: 'has_erp', label: 'ERP or back-office accounting system in use?', type: 'boolean', required: true },
      { id: 'has_customer_portal', label: 'Customer self-service portal or tracking?', type: 'boolean' },
      { id: 'has_driver_app', label: 'Mobile app for drivers (dispatch, POD, HOS)?', type: 'boolean' },
      { id: 'has_electronic_invoicing', label: 'Electronic invoicing and billing?', type: 'boolean' },
      { id: 'has_fuel_mgmt', label: 'Fuel management / fuel card program?', type: 'boolean' },
      { id: 'has_doc_mgmt', label: 'Document management system?', type: 'boolean' },
      { id: 'automation_level', label: 'Overall Automation Level', type: 'radio', required: true, options: [
        { value: 'manual', label: 'Mostly Manual' },
        { value: 'partial', label: 'Partially Automated' },
        { value: 'semi', label: 'Semi-Automated' },
        { value: 'highly', label: 'Highly Automated' },
      ]},
      { id: 'data_analytics', label: 'Data Analytics Capability', type: 'radio', options: [
        { value: 'none', label: 'None / spreadsheets only' },
        { value: 'basic', label: 'Basic reporting' },
        { value: 'intermediate', label: 'Dashboards & KPIs' },
        { value: 'advanced', label: 'Predictive / BI tools' },
      ]},
      { id: 'tech_investment_appetite', label: 'Willingness to Invest in Technology (next 12 months)', type: 'radio', options: [
        { value: 'none', label: 'No budget allocated' },
        { value: 'low', label: 'Minor upgrades only' },
        { value: 'moderate', label: 'Moderate investment' },
        { value: 'significant', label: 'Significant investment planned' },
      ]},
    ],
  },

  // ─── 9. Customer Performance ──────────────────────────────────────────────
  {
    key: 'customer_performance',
    title: 'Customer Performance',
    description: 'Customer base, satisfaction, retention, and service quality.',
    questions: [
      { id: 'active_customer_count', label: 'Number of Active Customers', type: 'number', required: true, min: 1, placeholder: 'e.g. 32' },
      { id: 'top3_customer_pct', label: 'Top 3 Customers as % of Total Revenue', type: 'percentage', required: true, min: 0, max: 100, hint: 'Concentration risk indicator — ideal is below 40%' },
      { id: 'customer_retention_rate', label: 'Annual Customer Retention Rate (%)', type: 'percentage', required: true, min: 0, max: 100 },
      { id: 'has_formal_slas', label: 'Do you have formal Service Level Agreements (SLAs) with customers?', type: 'boolean', required: true },
      { id: 'avg_complaint_resolution_days', label: 'Average Days to Resolve Customer Complaints', type: 'number', min: 0, max: 90, placeholder: 'e.g. 3' },
      { id: 'nps', label: 'Net Promoter Score (NPS), if tracked', type: 'number', min: -100, max: 100, placeholder: 'e.g. 42', hint: 'Leave blank if not measured' },
      { id: 'avg_contract_length', label: 'Average Contract / Relationship Length', type: 'radio', options: [
        { value: 'spot', label: 'Spot / transactional only' },
        { value: 'under_1yr', label: 'Under 1 year' },
        { value: '1_3yr', label: '1–3 years' },
        { value: 'over_3yr', label: 'Over 3 years' },
        { value: 'mixed', label: 'Mixed' },
      ]},
    ],
  },

  // ─── 10. Growth Readiness ─────────────────────────────────────────────────
  {
    key: 'growth_readiness',
    title: 'Growth Readiness',
    description: 'Capacity, capital, and strategic preparedness for expansion.',
    questions: [
      { id: 'expansion_plans', label: 'Do you have active expansion plans in the next 12 months?', type: 'boolean', required: true },
      { id: 'expansion_type', label: 'Planned expansion type', type: 'multiselect', showIf: { field: 'expansion_plans', operator: 'eq', value: true }, options: [
        { value: 'new_lanes', label: 'New lanes / routes' },
        { value: 'new_equipment', label: 'New equipment' },
        { value: 'new_services', label: 'New service lines' },
        { value: 'new_markets', label: 'New geographic markets' },
        { value: 'acquisition', label: 'Acquisition / M&A' },
        { value: 'headcount', label: 'Headcount growth' },
      ]},
      { id: 'capital_available', label: 'Is capital available to fund growth?', type: 'boolean', required: true },
      { id: 'has_strategic_plan', label: 'Is there a documented strategic plan?', type: 'boolean', required: true },
      { id: 'has_scalable_processes', label: 'Are your core processes scalable without major rework?', type: 'boolean', required: true },
      { id: 'target_growth_rate', label: 'Target Revenue Growth Rate (% per year)', type: 'percentage', min: -50, max: 500, placeholder: 'e.g. 20' },
      { id: 'ma_interest', label: 'M&A Interest', type: 'radio', options: [
        { value: 'buyer', label: 'Interested as a buyer' },
        { value: 'seller', label: 'Open to selling' },
        { value: 'both', label: 'Both' },
        { value: 'neither', label: 'Neither currently' },
      ]},
      { id: 'growth_barriers', label: 'Top barriers to growth (select all that apply)', type: 'multiselect', options: [
        { value: 'capital', label: 'Capital / Financing' },
        { value: 'drivers', label: 'Driver Shortage' },
        { value: 'equipment', label: 'Equipment Availability' },
        { value: 'technology', label: 'Technology Limitations' },
        { value: 'processes', label: 'Internal Processes' },
        { value: 'market', label: 'Market / Competition' },
        { value: 'regulatory', label: 'Regulatory Burden' },
      ]},
    ],
  },

  // ─── 11. Leadership ───────────────────────────────────────────────────────
  {
    key: 'leadership',
    title: 'Leadership',
    description: 'Leadership team strength, culture, and organizational alignment.',
    questions: [
      { id: 'leadership_avg_tenure', label: 'Average Leadership Team Tenure at Company (years)', type: 'number', required: true, min: 0, max: 50, placeholder: 'e.g. 6' },
      { id: 'industry_experience', label: 'Leadership Team Average Industry Experience (years)', type: 'number', required: true, min: 0, max: 50, placeholder: 'e.g. 14' },
      { id: 'has_org_chart', label: 'Is there a documented, current org chart?', type: 'boolean', required: true },
      { id: 'has_performance_reviews', label: 'Is there a formal performance review process?', type: 'boolean', required: true },
      { id: 'has_succession_plan', label: 'Is succession planning in place for key leadership roles?', type: 'boolean', required: true },
      { id: 'has_board', label: 'Do you have a board of directors or advisory board?', type: 'boolean' },
      { id: 'decision_speed', label: 'How would you characterize leadership decision-making?', type: 'radio', required: true, options: [
        { value: 'reactive', label: 'Reactive — we respond to problems' },
        { value: 'balanced', label: 'Balanced — mix of reactive and proactive' },
        { value: 'proactive', label: 'Proactive — we anticipate and plan' },
      ]},
      { id: 'vision_clarity', label: 'Clarity of Strategic Vision (1–10)', type: 'slider', required: true, min: 1, max: 10, hint: '1 = unclear / undefined, 10 = crystal clear and communicated' },
      { id: 'has_leadership_development', label: 'Is there a leadership development or mentoring program?', type: 'boolean' },
    ],
  },

  // ─── 12. Business Resilience ──────────────────────────────────────────────
  {
    key: 'business_resilience',
    title: 'Business Resilience',
    description: 'Risk management, continuity planning, and organizational durability.',
    questions: [
      { id: 'has_bcp', label: 'Is there a documented Business Continuity Plan (BCP)?', type: 'boolean', required: true },
      { id: 'has_cybersecurity', label: 'Is a cybersecurity program in place?', type: 'boolean', required: true },
      { id: 'has_data_backup', label: 'Are data backup and recovery procedures in place?', type: 'boolean', required: true },
      { id: 'has_fuel_hedging', label: 'Do you use a fuel hedging or cost mitigation strategy?', type: 'boolean' },
      { id: 'customer_concentration_risk', label: 'Does any single customer represent >30% of revenue?', type: 'boolean', required: true },
      { id: 'key_person_dependency', label: 'Key Person Dependency Risk', type: 'radio', required: true, options: [
        { value: 'low', label: 'Low — distributed across team' },
        { value: 'medium', label: 'Medium — 2–3 critical people' },
        { value: 'high', label: 'High — 1–2 irreplaceable people' },
      ]},
      { id: 'operating_reserves_months', label: 'Operating Cash Reserves (months of runway)', type: 'number', required: true, min: 0, max: 60, placeholder: 'e.g. 3', hint: 'How many months could you operate without new revenue?' },
      { id: 'has_emergency_response_plan', label: 'Is there an emergency response plan for incidents?', type: 'boolean' },
      { id: 'disruption_preparedness', label: 'Overall Disruption Preparedness (1–10)', type: 'slider', required: true, min: 1, max: 10, hint: '1 = not prepared, 10 = fully documented and tested plans' },
    ],
  },
];
