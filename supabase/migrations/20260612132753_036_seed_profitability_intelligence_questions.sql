-- ═══════════════════════════════════════════════════════════════════════════════
-- MIGRATION 036 — Seed Section 13: Profitability Intelligence
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT INTO question_bank (
  id, section_id, question_text, question_type, category, subcategory,
  applies_to_all_modes, options, validation, help_text,
  scoring_weight, sort_order, is_active,
  assessment_type, transportation_mode, scoring_enabled,
  related_metric, related_document_type
) VALUES

-- Revenue per driver
('b1000000-0013-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000013',
 'Annual Revenue per Driver ($)', 'currency', 'profitability_intelligence', 'revenue_per_unit',
 true, NULL, '{"required":true,"min":0,"placeholder":"e.g. 175000"}',
 'Total annual revenue ÷ total driver count. Industry median: $150K–$200K.',
 0.20, 1, true, 'health_check', 'all', true, 'revenue_per_driver', 'financial_statement'),

-- Revenue per truck/unit
('b1000000-0013-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000013',
 'Annual Revenue per Truck / Power Unit ($)', 'currency', 'profitability_intelligence', 'revenue_per_unit',
 true, NULL, '{"required":true,"min":0,"placeholder":"e.g. 195000"}',
 'Total annual revenue ÷ total fleet units. Benchmark: >$180K is considered healthy.',
 0.20, 2, true, 'health_check', 'all', true, 'revenue_per_truck', 'financial_statement'),

-- Cost per mile
('b1000000-0013-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000013',
 'Fully Loaded Cost Per Mile ($)', 'number', 'profitability_intelligence', 'cost_structure',
 true, NULL, '{"required":true,"min":0,"max":10,"step":0.01,"placeholder":"e.g. 2.10"}',
 'All operating costs ÷ total miles driven. Industry average: $1.80–$2.50 per mile.',
 0.20, 3, true, 'health_check', 'all', true, 'cost_per_mile', 'financial_statement'),

-- EBITDA margin
('b1000000-0013-0000-0000-000000000004', 'a1000000-0000-0000-0000-000000000013',
 'EBITDA Margin (%)', 'percentage', 'profitability_intelligence', 'profitability',
 true, NULL, '{"min":-50,"max":100,"placeholder":"e.g. 12"}',
 'Earnings before interest, taxes, depreciation, and amortization as % of revenue.',
 0.15, 4, true, 'health_check', 'all', true, 'ebitda_margin', 'financial_statement'),

-- Accounts receivable aging
('b1000000-0013-0000-0000-000000000005', 'a1000000-0000-0000-0000-000000000013',
 'What percentage of your receivables are over 60 days old?', 'percentage', 'profitability_intelligence', 'cash_flow',
 true, NULL, '{"required":true,"min":0,"max":100}',
 'Aging receivables reduce cash flow. Best-in-class is under 5%.',
 0.10, 5, true, 'health_check', 'all', true, 'ar_over_60_days', 'accounts_receivable_aging'),

-- Invoice accuracy rate
('b1000000-0013-0000-0000-000000000006', 'a1000000-0000-0000-0000-000000000013',
 'Invoice Accuracy Rate (%)', 'percentage', 'profitability_intelligence', 'billing',
 true, NULL, '{"min":0,"max":100,"placeholder":"e.g. 97"}',
 'Percentage of invoices issued without errors or disputes. Target: >98%.',
 0.10, 6, true, 'health_check', 'all', true, 'invoice_accuracy_rate', NULL),

-- Spot vs contract revenue mix
('b1000000-0013-0000-0000-000000000007', 'a1000000-0000-0000-0000-000000000013',
 'Contract Revenue as % of Total Revenue', 'percentage', 'profitability_intelligence', 'revenue_mix',
 true, NULL, '{"min":0,"max":100,"placeholder":"e.g. 65"}',
 'Higher contract % = more predictable revenue. Benchmark: 60–80% contract preferred.',
 0.10, 7, true, 'health_check', 'all', true, 'contract_revenue_pct', NULL),

-- Factoring usage
('b1000000-0013-0000-0000-000000000008', 'a1000000-0000-0000-0000-000000000013',
 'Do you use invoice factoring or freight factoring?', 'boolean', 'profitability_intelligence', 'cash_flow',
 true, NULL, '{"required":true}',
 'Factoring provides immediate cash but reduces margin. Frequent use may signal cash flow stress.',
 0.05, 8, true, 'health_check', 'all', true, 'uses_factoring', NULL),

-- Average days to invoice
('b1000000-0013-0000-0000-000000000009', 'a1000000-0000-0000-0000-000000000013',
 'Average Days from Delivery to Invoice Sent', 'number', 'profitability_intelligence', 'billing',
 true, NULL, '{"min":0,"max":90,"placeholder":"e.g. 2"}',
 'Faster invoicing accelerates cash flow. Best practice: same-day to 24 hours.',
 0.05, 9, true, 'health_check', 'all', true, 'days_to_invoice', NULL),

-- Revenue growth trend
('b1000000-0013-0000-0000-000000000010', 'a1000000-0000-0000-0000-000000000013',
 'Revenue Trend Over the Last 3 Years', 'radio', 'profitability_intelligence', 'growth_trend',
 true,
 '[{"value":"strong_growth","label":"Strong growth (>15% per year)"},{"value":"moderate_growth","label":"Moderate growth (5–15% per year)"},{"value":"flat","label":"Flat (0–5%)"},{"value":"declining","label":"Declining (<0%)"}]',
 '{"required":true}',
 'Revenue trajectory indicates business health momentum.',
 0.10, 10, true, 'health_check', 'all', true, 'revenue_growth_trend', 'financial_statement'),

-- Back-haul fill rate
('b1000000-0013-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000013',
 'Back-Haul / Return Load Fill Rate (%)', 'percentage', 'profitability_intelligence', 'asset_utilization',
 true, NULL, '{"min":0,"max":100,"placeholder":"e.g. 72"}',
 'Percentage of return trips that carry revenue-generating loads. Higher = better asset utilization.',
 0.10, 11, true, 'health_check', 'all', true, 'backhaul_fill_rate', NULL),

-- Seasonal revenue volatility
('b1000000-0013-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000013',
 'How would you describe your seasonal revenue variation?', 'radio', 'profitability_intelligence', 'revenue_stability',
 true,
 '[{"value":"minimal","label":"Minimal — revenue is consistent year-round"},{"value":"moderate","label":"Moderate — some seasonal swings (10–25%)"},{"value":"high","label":"High — significant peaks and valleys (>25%)"},{"value":"extreme","label":"Extreme — heavily seasonal operation"}]',
 NULL, NULL,
 0.05, 12, true, 'health_check', 'all', true, 'revenue_seasonality', NULL)

ON CONFLICT (id) DO NOTHING;
