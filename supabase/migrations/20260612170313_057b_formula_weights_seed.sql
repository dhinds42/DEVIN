-- Phase 8: Seed formula_weights table
-- Maps each formula to its category and proportional weight within that category
-- Category totals: Financial Health=10, Operations=10, Fleet=10, Safety=10,
-- Compliance=10, Workforce=10, Technology=8, Customer Performance=8,
-- Growth Readiness=8, Profitability Intelligence=8, Leadership=5, Business Resilience=3

-- Clear existing weights to avoid duplicates
DELETE FROM formula_weights WHERE formula_id IN (
  SELECT id FROM formula_library WHERE is_active = true
);

-- ── FINANCIAL HEALTH (category weight = 10) ──────────────────────────────────
-- 7 formulas: operating_ratio(2.5), net_profit_margin(1.5), ebitda_margin(1.5),
--   current_ratio(1), debt_to_equity(1), working_capital_ratio(1), interest_coverage_ratio(0.5),
--   cost_per_mile(0.5), revenue_per_mile_fin(0.5), revenue_per_vehicle(0.5)

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 2.5, true FROM formula_library WHERE slug = 'operating_ratio' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 1.5, true FROM formula_library WHERE slug = 'net_profit_margin' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 1.5, true FROM formula_library WHERE slug = 'ebitda_margin' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 1.0, true FROM formula_library WHERE slug = 'current_ratio' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 1.0, true FROM formula_library WHERE slug = 'debt_to_equity' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'working_capital_ratio' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'interest_coverage_ratio' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'cost_per_mile' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'revenue_per_mile_fin' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'revenue_per_vehicle' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'days_sales_outstanding' AND is_active = true;

-- accounts_payable_days mapped to financial_health too
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'financial_health', 0.5, true FROM formula_library WHERE slug = 'accounts_payable_days' AND is_active = true;

-- ── OPERATIONS (category weight = 10) ─────────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'operations', 3.0, true FROM formula_library WHERE slug = 'otd_rate' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'operations', 2.5, true FROM formula_library WHERE slug = 'load_factor_pct' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'operations', 2.0, true FROM formula_library WHERE slug = 'miles_per_truck_week' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'operations', 1.5, true FROM formula_library WHERE slug = 'dispatch_efficiency_rate' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'operations', 1.0, true FROM formula_library WHERE slug = 'empty_mile_pct' AND is_active = true
  ON CONFLICT DO NOTHING;

-- ── FLEET MANAGEMENT (category weight = 10) ───────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fleet_management', 2.5, true FROM formula_library WHERE slug = 'maintenance_cpm' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fleet_management', 2.5, true FROM formula_library WHERE slug = 'pm_compliance_rate_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fleet_management', 2.0, true FROM formula_library WHERE slug = 'fleet_downtime_pct_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fleet_management', 1.5, true FROM formula_library WHERE slug = 'fleet_avg_age' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fleet_management', 1.5, true FROM formula_library WHERE slug = 'fleet_mpg' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fleet_management', 0.5, true FROM formula_library WHERE slug = 'fuel_cost_pct' AND is_active = true;

-- ── SAFETY (category weight = 10) ─────────────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'safety', 3.0, true FROM formula_library WHERE slug = 'accident_rate_mm' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'safety', 3.0, true FROM formula_library WHERE slug = 'fmcsa_sms_pct' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'safety', 2.0, true FROM formula_library WHERE slug = 'driver_oos_rate_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'safety', 2.0, true FROM formula_library WHERE slug = 'vehicle_oos_rate_calc' AND is_active = true;

-- ── COMPLIANCE (category weight = 10) ─────────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'compliance', 4.0, true FROM formula_library WHERE slug = 'compliance_completion_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'compliance', 3.5, true FROM formula_library WHERE slug = 'hos_violation_rate_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'compliance', 2.5, true FROM formula_library WHERE slug = 'ifta_compliance_calc' AND is_active = true;

-- ── WORKFORCE (category weight = 10) ──────────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'workforce', 3.0, true FROM formula_library WHERE slug = 'driver_turnover_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'workforce', 2.5, true FROM formula_library WHERE slug = 'seat_fill_rate_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'workforce', 2.5, true FROM formula_library WHERE slug = 'training_completion_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'workforce', 2.0, true FROM formula_library WHERE slug = 'driver_cpm' AND is_active = true;

-- ── TECHNOLOGY (category weight = 8) ──────────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'technology', 3.0, true FROM formula_library WHERE slug = 'tech_adoption_index' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'technology', 2.5, true FROM formula_library WHERE slug = 'eld_compliance_rate' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'technology', 2.5, true FROM formula_library WHERE slug = 'process_automation_rate_calc' AND is_active = true;

-- ── CUSTOMER PERFORMANCE (category weight = 8) ───────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'customer_performance', 3.5, true FROM formula_library WHERE slug = 'customer_retention_rate' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'customer_performance', 3.0, true FROM formula_library WHERE slug = 'customer_concentration_risk' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'customer_performance', 1.5, true FROM formula_library WHERE slug = 'nps_calc' AND is_active = true;

-- ── GROWTH READINESS (category weight = 8) ───────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'growth_readiness', 4.5, true FROM formula_library WHERE slug = 'revenue_growth_rate_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'growth_readiness', 3.5, true FROM formula_library WHERE slug = 'capacity_expansion_score' AND is_active = true;

-- ── PROFITABILITY INTELLIGENCE (category weight = 8) ─────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'profitability_intelligence', 3.0, true FROM formula_library WHERE slug = 'rate_pressure_index_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'profitability_intelligence', 2.5, true FROM formula_library WHERE slug = 'fuel_pressure_index_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'profitability_intelligence', 2.5, true FROM formula_library WHERE slug = 'freight_velocity_index_calc' AND is_active = true;

-- ── LEADERSHIP (category weight = 5) ──────────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'leadership', 3.0, true FROM formula_library WHERE slug = 'leadership_depth_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'leadership', 2.0, true FROM formula_library WHERE slug = 'mgmt_experience_index' AND is_active = true;

-- ── BUSINESS RESILIENCE (category weight = 3) ────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'business_resilience', 3.0, true FROM formula_library WHERE slug = 'bcp_readiness_calc' AND is_active = true;

-- ── BENCHMARK (cross-category, weight = informational) ───────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'benchmark', 1.0, true FROM formula_library WHERE slug = 'benchmark_variance_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'benchmark', 1.0, true FROM formula_library WHERE slug = 'percentile_ranking_calc' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'benchmark', 1.0, true FROM formula_library WHERE slug = 'peer_comparison_index' AND is_active = true;

-- ── COMPOSITE (cross-category, no weight) ────────────────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'composite', 1.0, true FROM formula_library WHERE slug = 'tbhi_composite' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'composite', 1.0, true FROM formula_library WHERE slug = 'risk_adjusted_tbhi' AND is_active = true;

INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'composite', 1.0, true FROM formula_library WHERE slug = 'mode_score' AND is_active = true;
