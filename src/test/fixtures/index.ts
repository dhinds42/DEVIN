import type { FormData } from '../../pages/assessment/intakeDefinitions';

export const ORG_ID_A = 'aaaaaaaa-0000-0000-0000-000000000001';
export const ORG_ID_B = 'bbbbbbbb-0000-0000-0000-000000000002';
export const USER_ID_A = 'uuuuuuuu-0000-0000-0000-000000000001';
export const USER_ID_B = 'uuuuuuuu-0000-0000-0000-000000000002';
export const PROFILE_ID_A = 'pppppppp-0000-0000-0000-000000000001';
export const PRODUCT_ID = 'dddddddd-0000-0000-0000-000000000001';
export const PAYMENT_INTENT_ID = 'eeeeeeee-0000-0000-0000-000000000001';
export const ASSESSMENT_ID = 'ffffffff-0000-0000-0000-000000000001';

export const mockProfile = {
  id: PROFILE_ID_A,
  user_id: USER_ID_A,
  organization_id: ORG_ID_A,
  role: 'client',
  email: 'client@example.com',
  first_name: 'Test',
  last_name: 'User',
  organization_name: 'Acme Trucking',
};

export const mockStaffProfile = {
  ...mockProfile,
  id: 'pppppppp-0000-0000-0000-000000000002',
  user_id: USER_ID_B,
  role: 'consultant',
  email: 'staff@example.com',
};

export const mockProduct = {
  id: PRODUCT_ID,
  name: 'TBHI Starter Assessment',
  slug: 'starter',
  product_type: 'one_time',
  billing_type: 'one_time',
  amount_cents: 99900,
  currency: 'usd',
  is_active: true,
  stripe_price_id: null,
};

export const mockPaymentIntent = {
  id: PAYMENT_INTENT_ID,
  organization_id: ORG_ID_A,
  profile_id: PROFILE_ID_A,
  product_id: PRODUCT_ID,
  amount_cents: 99900,
  currency: 'usd',
  status: 'pending' as const,
  metadata: { product_name: 'TBHI Starter Assessment', organization_name: 'Acme Trucking' },
  assessment_id: null,
  portal_unlocked_at: null,
  consultant_notified_at: null,
  stripe_checkout_session_id: null,
  stripe_customer_id: null,
  stripe_payment_intent_id: null,
  error_message: null,
  created_at: new Date().toISOString(),
};

// A complete FormData with all fields answered perfectly to produce ~100 score
export const perfectFormData: FormData = {
  financial_health: {
    net_profit_margin: 15,
    operating_ratio: 80,
    profitable_3yr: true,
    line_of_credit: true,
    has_cfo: true,
    debt_comfort: 'debt_free',
  },
  operations: {
    on_time_rate: 99,
    capacity_utilization: 85,
    uses_tms: true,
    operating_hours: '24_7',
    avg_load_revenue: 4000,
    biggest_ops_challenge: 'technology',
  },
  fleet_management: {
    avg_vehicle_age: 2,
    has_pm_program: true,
    has_telematics: true,
    has_fleet_mgmt_system: true,
    compliance_pct: 99,
  },
  safety: {
    fmcsa_rating: 'satisfactory',
    accidents_12mo: 0,
    violations_12mo: 0,
    has_safety_director: true,
    has_drug_testing: true,
    safety_culture: 10,
  },
  compliance: {
    filings_current: true,
    eld_compliant: true,
    outstanding_citations: false,
    insurance_adequate: true,
    last_dot_audit: 'satisfactory',
  },
  workforce: {
    driver_turnover_rate: 10,
    avg_driver_tenure: 8,
    offers_benefits: true,
    has_training_program: true,
    employee_satisfaction: 9,
  },
  technology: {
    has_tms: true,
    has_erp: true,
    has_customer_portal: true,
    has_driver_app: true,
    has_electronic_invoicing: true,
    automation_level: 'highly',
    data_analytics: 'advanced',
  },
  customer_performance: {
    top3_customer_pct: 15,
    customer_retention_rate: 97,
    has_formal_slas: true,
    avg_contract_length: 'over_3yr',
    nps: 80,
  },
  growth_readiness: {
    capital_available: true,
    has_strategic_plan: true,
    has_scalable_processes: true,
    expansion_plans: true,
  },
  leadership: {
    leadership_avg_tenure: 10,
    industry_experience: 20,
    has_org_chart: true,
    has_performance_reviews: true,
    has_succession_plan: true,
    decision_speed: 'proactive',
    vision_clarity: 9,
  },
  business_resilience: {
    has_bcp: true,
    has_cybersecurity: true,
    has_data_backup: true,
    customer_concentration_risk: false,
    key_person_dependency: 'low',
    operating_reserves_months: 8,
  },
};

// Worst-case FormData to produce very low scores
export const worstFormData: FormData = {
  financial_health: {
    net_profit_margin: -10,
    operating_ratio: 115,
    profitable_3yr: false,
    line_of_credit: false,
    has_cfo: false,
    debt_comfort: 'concerning',
  },
  operations: {
    on_time_rate: 70,
    capacity_utilization: 40,
    uses_tms: false,
    operating_hours: 'weekdays_standard',
    avg_load_revenue: 500,
    biggest_ops_challenge: 'cash_flow',
  },
  fleet_management: {
    avg_vehicle_age: 15,
    has_pm_program: false,
    has_telematics: false,
    has_fleet_mgmt_system: false,
    compliance_pct: 70,
  },
  safety: {
    fmcsa_rating: 'unsatisfactory',
    accidents_12mo: 15,
    violations_12mo: 25,
    has_safety_director: false,
    has_drug_testing: false,
    safety_culture: 1,
  },
  compliance: {
    filings_current: false,
    eld_compliant: false,
    outstanding_citations: true,
    insurance_adequate: false,
    last_dot_audit: 'unsatisfactory',
  },
  workforce: {
    driver_turnover_rate: 150,
    avg_driver_tenure: 0.5,
    offers_benefits: false,
    has_training_program: false,
    employee_satisfaction: 2,
  },
  technology: {
    has_tms: false,
    has_erp: false,
    has_customer_portal: false,
    has_driver_app: false,
    has_electronic_invoicing: false,
    automation_level: 'manual',
    data_analytics: 'none',
  },
  customer_performance: {
    top3_customer_pct: 90,
    customer_retention_rate: 60,
    has_formal_slas: false,
    avg_contract_length: 'spot',
    nps: -20,
  },
  growth_readiness: {
    capital_available: false,
    has_strategic_plan: false,
    has_scalable_processes: false,
    expansion_plans: false,
  },
  leadership: {
    leadership_avg_tenure: 0.5,
    industry_experience: 1,
    has_org_chart: false,
    has_performance_reviews: false,
    has_succession_plan: false,
    decision_speed: 'reactive',
    vision_clarity: 1,
  },
  business_resilience: {
    has_bcp: false,
    has_cybersecurity: false,
    has_data_backup: false,
    customer_concentration_risk: true,
    key_person_dependency: 'high',
    operating_reserves_months: 0.5,
  },
};

export const emptyFormData: FormData = {};

// Stripe webhook event fixtures
export const stripeCheckoutCompletedEvent = {
  id: 'evt_test_001',
  type: 'checkout.session.completed',
  data: {
    object: {
      id: 'cs_test_001',
      object: 'checkout.session',
      payment_intent: 'pi_test_001',
      customer: 'cus_test_001',
      subscription: null,
      invoice: null,
      metadata: {
        payment_intent_db_id: PAYMENT_INTENT_ID,
        organization_id: ORG_ID_A,
        product_name: 'TBHI Starter Assessment',
        organization_name: 'Acme Trucking',
      },
    },
  },
};

export const stripeSubscriptionDeletedEvent = {
  id: 'evt_test_002',
  type: 'customer.subscription.deleted',
  data: {
    object: {
      id: 'sub_test_001',
      object: 'subscription',
      customer: 'cus_test_001',
      status: 'canceled',
    },
  },
};

export const stripeInvoiceFailedEvent = {
  id: 'evt_test_003',
  type: 'invoice.payment_failed',
  data: {
    object: {
      id: 'in_test_001',
      object: 'invoice',
      customer: 'cus_test_001',
      subscription: 'sub_test_001',
      amount_due: 99900,
      currency: 'usd',
    },
  },
};

export const stripePaymentIntentFailedEvent = {
  id: 'evt_test_004',
  type: 'payment_intent.payment_failed',
  data: {
    object: {
      id: 'pi_test_001',
      object: 'payment_intent',
      amount: 99900,
      currency: 'usd',
      customer: 'cus_test_001',
      last_payment_error: { message: 'Your card was declined.' },
    },
  },
};

// Helper to make a mock File object
export function makeFile(
  name: string,
  type: string,
  sizeBytes: number = 1024,
): File {
  const content = new Uint8Array(sizeBytes);
  return new File([content], name, { type });
}
