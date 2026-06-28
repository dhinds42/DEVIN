-- Phase 13: Billing & Payment Engine Population
-- 1. Deactivate duplicate "Enterprise Health Check" row (no stripe IDs, no tier)
UPDATE billing_products
SET is_active = false, updated_at = now()
WHERE slug = 'enterprise-health-check'
  AND tier IS NULL
  AND stripe_product_id IS NULL;

-- 2. Update Starter TBHI Health Check
UPDATE billing_products SET
  product_name      = 'Starter TBHI™ Health Check',
  description       = 'Your entry point into the TBHI™ framework. Get your baseline score, identify your top risks, and walk away with a clear 30-day action plan.',
  tier              = 'starter',
  billing_type      = 'one_time',
  is_featured       = false,
  highlight_badge   = NULL,
  assessment_limit  = 1,
  monitoring_months = NULL,
  sort_order        = 1,
  stripe_product_id = 'prod_starter_tbhi',
  stripe_price_id   = 'price_starter_tbhi',
  included_features = '[
    {"label": "TBHI Score (0–100 composite)",       "included": true,  "highlight": true},
    {"label": "Full 8-category assessment",         "included": true,  "highlight": false},
    {"label": "Executive summary report",           "included": true,  "highlight": false},
    {"label": "Industry benchmark comparison",      "included": true,  "highlight": false},
    {"label": "Top 3 priority action items",        "included": true,  "highlight": false},
    {"label": "30-day action plan",                 "included": true,  "highlight": false},
    {"label": "Client portal access (30 days)",     "included": true,  "highlight": false},
    {"label": "PDF report download",                "included": true,  "highlight": false},
    {"label": "Deep-dive financial profitability",  "included": false, "highlight": false},
    {"label": "Consultant review call",             "included": false, "highlight": false},
    {"label": "Monthly monitoring & alerts",        "included": false, "highlight": false}
  ]'::jsonb,
  updated_at = now()
WHERE slug = 'starter-health-check';

-- 3. Update Professional TBHI Health Check
UPDATE billing_products SET
  product_name      = 'Professional TBHI™ Health Check',
  description       = 'The most comprehensive single-engagement diagnostic. Uncover your exact profit leaks, benchmark against top performers, and get a 90-day roadmap with consultant review.',
  tier              = 'professional',
  billing_type      = 'one_time',
  is_featured       = true,
  highlight_badge   = 'Most Popular',
  assessment_limit  = 1,
  monitoring_months = NULL,
  sort_order        = 2,
  stripe_product_id = 'prod_professional_tbhi',
  stripe_price_id   = 'price_professional_tbhi',
  included_features = '[
    {"label": "TBHI Score (0–100 composite)",          "included": true,  "highlight": true},
    {"label": "Full 8-category deep-dive analysis",    "included": true,  "highlight": true},
    {"label": "Executive benchmark report",            "included": true,  "highlight": false},
    {"label": "National industry percentile ranking",  "included": true,  "highlight": true},
    {"label": "Top 10 priority recommendations",       "included": true,  "highlight": false},
    {"label": "90-day strategic roadmap",              "included": true,  "highlight": false},
    {"label": "Client portal access (90 days)",        "included": true,  "highlight": false},
    {"label": "Financial profitability analysis",      "included": true,  "highlight": true},
    {"label": "Profit leak identification",            "included": true,  "highlight": false},
    {"label": "1-hour consultant review call",         "included": true,  "highlight": true},
    {"label": "Monthly monitoring & alerts",           "included": false, "highlight": false},
    {"label": "Dedicated account manager",             "included": false, "highlight": false}
  ]'::jsonb,
  updated_at = now()
WHERE slug = 'professional-health-check';

-- 4. Update Premium TBHI Diagnostic
UPDATE billing_products SET
  product_name      = 'Premium TBHI™ Diagnostic',
  description       = 'The gold standard TBHI engagement. National & regional benchmarking, unlimited recommendations, 12-month strategic roadmap, profit leak identification, and a dedicated senior consultant.',
  tier              = 'enterprise',
  billing_type      = 'one_time',
  is_featured       = false,
  highlight_badge   = 'Most Comprehensive',
  assessment_limit  = 3,
  monitoring_months = NULL,
  sort_order        = 3,
  stripe_product_id = 'prod_premium_tbhi',
  stripe_price_id   = 'price_premium_tbhi',
  included_features = '[
    {"label": "TBHI Score (0–100 composite)",             "included": true, "highlight": true},
    {"label": "Full 8-category deep-dive analysis",       "included": true, "highlight": true},
    {"label": "National & regional benchmarking",         "included": true, "highlight": true},
    {"label": "Unlimited priority recommendations",       "included": true, "highlight": false},
    {"label": "12-month strategic roadmap",               "included": true, "highlight": true},
    {"label": "Client portal access (12 months)",         "included": true, "highlight": false},
    {"label": "Financial profitability analysis",         "included": true, "highlight": false},
    {"label": "Profit leak identification & quantification", "included": true, "highlight": true},
    {"label": "3 consultant review calls",                "included": true, "highlight": true},
    {"label": "Custom KPI dashboard",                     "included": true, "highlight": false},
    {"label": "Dedicated account manager",                "included": true, "highlight": true},
    {"label": "Up to 3 assessments included",             "included": true, "highlight": false}
  ]'::jsonb,
  updated_at = now()
WHERE slug = 'premium-health-check';

-- 5. Update Monthly Monitoring
UPDATE billing_products SET
  product_name      = 'Monthly Monitoring',
  description       = 'Never fall behind industry peers again. Continuous TBHI score tracking, monthly benchmark updates, automated alerts, and a dedicated account manager keep your performance on track.',
  tier              = 'monitoring',
  billing_type      = 'monthly',
  is_featured       = false,
  highlight_badge   = NULL,
  assessment_limit  = NULL,
  monitoring_months = 12,
  sort_order        = 4,
  stripe_product_id = 'prod_monitoring_tbhi',
  stripe_price_id   = 'price_monitoring_tbhi',
  included_features = '[
    {"label": "Continuous TBHI score tracking",          "included": true, "highlight": true},
    {"label": "Monthly benchmark updates",               "included": true, "highlight": true},
    {"label": "Automated performance alert system",      "included": true, "highlight": false},
    {"label": "Monthly executive performance report",    "included": true, "highlight": false},
    {"label": "Industry position tracking",              "included": true, "highlight": false},
    {"label": "Consultant check-in call (monthly)",      "included": true, "highlight": false},
    {"label": "Unlimited client portal access",          "included": true, "highlight": false},
    {"label": "API integration data feeds",              "included": true, "highlight": false},
    {"label": "Annual comprehensive diagnostic",         "included": true, "highlight": true},
    {"label": "Team access (up to 3 users)",             "included": true, "highlight": false},
    {"label": "Dedicated account manager",               "included": true, "highlight": false},
    {"label": "Unlimited team member access",            "included": false, "highlight": false}
  ]'::jsonb,
  updated_at = now()
WHERE slug = 'monthly-monitoring';

-- 6. Insert Enterprise Monitoring (new product)
INSERT INTO billing_products (
  name, slug, product_name, product_type, billing_type,
  stripe_product_id, stripe_price_id,
  amount_cents, currency, billing_interval,
  description, tier, is_active, is_featured,
  highlight_badge, assessment_limit, monitoring_months,
  sort_order,
  features,
  included_features
) VALUES (
  'Enterprise Monitoring',
  'enterprise-monitoring',
  'Enterprise Monitoring',
  'subscription',
  'monthly',
  'prod_enterprise_monitoring_tbhi',
  'price_enterprise_monitoring_tbhi',
  99700,
  'usd',
  'month',
  'For multi-location carriers and freight companies that need enterprise-grade intelligence. Unlimited team access, white-label reporting, weekly briefings, and a dedicated senior consultant.',
  'enterprise',
  true,
  false,
  'Enterprise',
  NULL,
  12,
  5,
  '[]'::jsonb,
  '[
    {"label": "Everything in Monthly Monitoring",         "included": true, "highlight": true},
    {"label": "Unlimited team member access",             "included": true, "highlight": true},
    {"label": "White-label report branding",              "included": true, "highlight": true},
    {"label": "Weekly executive briefings",               "included": true, "highlight": false},
    {"label": "Custom KPI tracking & automated alerts",   "included": true, "highlight": false},
    {"label": "Multi-location benchmarking",              "included": true, "highlight": true},
    {"label": "API data integration setup",               "included": true, "highlight": false},
    {"label": "Quarterly strategic deep-dives",           "included": true, "highlight": true},
    {"label": "Dedicated senior consultant",              "included": true, "highlight": true},
    {"label": "Custom workflow automation",               "included": true, "highlight": false},
    {"label": "Priority support (4-hour response)",       "included": true, "highlight": false},
    {"label": "Annual savings guarantee program",         "included": true, "highlight": true}
  ]'::jsonb
);
