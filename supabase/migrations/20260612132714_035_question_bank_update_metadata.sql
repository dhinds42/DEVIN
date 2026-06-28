-- ═══════════════════════════════════════════════════════════════════════════════
-- MIGRATION 035 — Full Question Bank: update existing + seed new sections
-- ═══════════════════════════════════════════════════════════════════════════════

-- ─── Update existing 12-section questions with new fields ────────────────────
UPDATE question_bank SET
  assessment_type = 'health_check',
  transportation_mode = 'all',
  scoring_enabled = (scoring_weight > 0),
  related_document_type = CASE
    WHEN category = 'financial_health'  THEN 'financial_statement'
    WHEN category = 'safety'            THEN 'safety_report'
    WHEN category = 'compliance'        THEN 'compliance_certificate'
    WHEN category = 'fleet_management'  THEN 'maintenance_record'
    WHEN category = 'workforce'         THEN 'hr_policy'
    WHEN category = 'technology'        THEN NULL
    ELSE NULL
  END
WHERE assessment_type = 'health_check';

-- ─── SECTION 1: Company Profile — add subcategory + metadata ─────────────────
UPDATE question_bank SET subcategory='identity',   related_metric='company_age'     WHERE id='b1000000-0001-0000-0000-000000000003';
UPDATE question_bank SET subcategory='identity',   related_metric='headcount'        WHERE id='b1000000-0001-0000-0000-000000000006';
UPDATE question_bank SET subcategory='identity'                                       WHERE id IN ('b1000000-0001-0000-0000-000000000001','b1000000-0001-0000-0000-000000000002','b1000000-0001-0000-0000-000000000004','b1000000-0001-0000-0000-000000000005');
UPDATE question_bank SET subcategory='revenue',    related_metric='annual_revenue'   WHERE id='b1000000-0001-0000-0000-000000000007';
UPDATE question_bank SET subcategory='operations', related_metric='service_area'     WHERE id='b1000000-0001-0000-0000-000000000008';
UPDATE question_bank SET subcategory='regulatory'                                     WHERE id IN ('b1000000-0001-0000-0000-000000000009','b1000000-0001-0000-0000-000000000010');

-- ─── SECTION 2: Financial Health — subcategory + related_metric ───────────────
UPDATE question_bank SET subcategory='profitability', related_metric='net_profit_margin'    WHERE id='b1000000-0002-0000-0000-000000000001';
UPDATE question_bank SET subcategory='profitability', related_metric='operating_ratio'      WHERE id='b1000000-0002-0000-0000-000000000002';
UPDATE question_bank SET subcategory='profitability', related_metric='profitable_3yr'       WHERE id='b1000000-0002-0000-0000-000000000003';
UPDATE question_bank SET subcategory='liquidity',     related_metric='line_of_credit'       WHERE id='b1000000-0002-0000-0000-000000000004';
UPDATE question_bank SET subcategory='liquidity',     related_metric='credit_limit'         WHERE id='b1000000-0002-0000-0000-000000000005';
UPDATE question_bank SET subcategory='liquidity',     related_metric='days_sales_outstanding' WHERE id='b1000000-0002-0000-0000-000000000006';
UPDATE question_bank SET subcategory='management',    related_metric='has_cfo'              WHERE id='b1000000-0002-0000-0000-000000000007';
UPDATE question_bank SET subcategory='cost_structure',related_metric='fuel_pct_revenue'     WHERE id='b1000000-0002-0000-0000-000000000008';
UPDATE question_bank SET subcategory='debt',          related_metric='debt_comfort'         WHERE id='b1000000-0002-0000-0000-000000000009';

-- ─── SECTION 3: Operations ────────────────────────────────────────────────────
UPDATE question_bank SET subcategory='throughput',  related_metric='avg_trips_per_week'   WHERE id='b1000000-0003-0000-0000-000000000001';
UPDATE question_bank SET subcategory='service_quality', related_metric='on_time_rate'     WHERE id='b1000000-0003-0000-0000-000000000002';
UPDATE question_bank SET subcategory='efficiency',  related_metric='capacity_utilization' WHERE id='b1000000-0003-0000-0000-000000000003';
UPDATE question_bank SET subcategory='technology',  related_metric='uses_tms'             WHERE id='b1000000-0003-0000-0000-000000000004';
UPDATE question_bank SET subcategory='technology'                                          WHERE id='b1000000-0003-0000-0000-000000000005';
UPDATE question_bank SET subcategory='revenue',     related_metric='avg_load_revenue'     WHERE id='b1000000-0003-0000-0000-000000000006';
UPDATE question_bank SET subcategory='scheduling'                                          WHERE id='b1000000-0003-0000-0000-000000000007';
UPDATE question_bank SET subcategory='challenges'                                          WHERE id='b1000000-0003-0000-0000-000000000008';

-- ─── SECTION 4: Fleet Management ─────────────────────────────────────────────
UPDATE question_bank SET subcategory='fleet_size',  related_metric='total_fleet_size'     WHERE id='b1000000-0004-0000-0000-000000000001';
UPDATE question_bank SET subcategory='fleet_age',   related_metric='avg_vehicle_age'      WHERE id='b1000000-0004-0000-0000-000000000002';
UPDATE question_bank SET subcategory='ownership'                                           WHERE id='b1000000-0004-0000-0000-000000000003';
UPDATE question_bank SET subcategory='maintenance', related_metric='has_pm_program'       WHERE id='b1000000-0004-0000-0000-000000000004';
UPDATE question_bank SET subcategory='telematics',  related_metric='has_telematics'       WHERE id='b1000000-0004-0000-0000-000000000005';
UPDATE question_bank SET subcategory='technology',  related_metric='has_fleet_mgmt_system' WHERE id IN ('b1000000-0004-0000-0000-000000000006','b1000000-0004-0000-0000-000000000007');
UPDATE question_bank SET subcategory='maintenance', related_metric='maintenance_cost_per_unit' WHERE id='b1000000-0004-0000-0000-000000000008';
UPDATE question_bank SET subcategory='compliance',  related_metric='compliance_pct'       WHERE id='b1000000-0004-0000-0000-000000000009';

-- ─── SECTION 5: Safety ────────────────────────────────────────────────────────
UPDATE question_bank SET subcategory='regulatory',  related_metric='fmcsa_rating',        related_document_type='safety_rating'    WHERE id='b1000000-0005-0000-0000-000000000001';
UPDATE question_bank SET subcategory='incidents',   related_metric='accidents_12mo',       related_document_type='accident_report'  WHERE id='b1000000-0005-0000-0000-000000000002';
UPDATE question_bank SET subcategory='incidents',   related_metric='violations_12mo',      related_document_type='violation_report' WHERE id='b1000000-0005-0000-0000-000000000003';
UPDATE question_bank SET subcategory='management',  related_metric='has_safety_director'                                            WHERE id='b1000000-0005-0000-0000-000000000004';
UPDATE question_bank SET subcategory='programs',    related_metric='has_drug_testing',     related_document_type='drug_testing_policy' WHERE id='b1000000-0005-0000-0000-000000000005';
UPDATE question_bank SET subcategory='programs',    related_metric='has_sms'                                                        WHERE id='b1000000-0005-0000-0000-000000000006';
UPDATE question_bank SET subcategory='compliance',  related_metric='hos_compliance_rate'                                            WHERE id='b1000000-0005-0000-0000-000000000007';
UPDATE question_bank SET subcategory='cargo',       related_metric='cargo_claim_rate'                                               WHERE id='b1000000-0005-0000-0000-000000000008';
UPDATE question_bank SET subcategory='culture',     related_metric='safety_culture'                                                 WHERE id='b1000000-0005-0000-0000-000000000009';

-- ─── SECTION 6: Compliance ────────────────────────────────────────────────────
UPDATE question_bank SET subcategory='filings',    related_metric='filings_current',      related_document_type='compliance_certificate' WHERE id='b1000000-0006-0000-0000-000000000001';
UPDATE question_bank SET subcategory='eld',        related_metric='eld_compliant',        related_document_type='eld_compliance_report'  WHERE id='b1000000-0006-0000-0000-000000000002';
UPDATE question_bank SET subcategory='tax',        related_metric='ifta_compliant'                                                       WHERE id='b1000000-0006-0000-0000-000000000003';
UPDATE question_bank SET subcategory='permits'                                                                                            WHERE id='b1000000-0006-0000-0000-000000000004';
UPDATE question_bank SET subcategory='citations',  related_metric='outstanding_citations'                                                WHERE id='b1000000-0006-0000-0000-000000000005';
UPDATE question_bank SET subcategory='audits',     related_metric='last_dot_audit',       related_document_type='dot_audit_report'      WHERE id='b1000000-0006-0000-0000-000000000006';
UPDATE question_bank SET subcategory='management'                                                                                         WHERE id='b1000000-0006-0000-0000-000000000007';
UPDATE question_bank SET subcategory='insurance',  related_metric='insurance_adequate',   related_document_type='insurance_certificate'  WHERE id='b1000000-0006-0000-0000-000000000008';

-- ─── SECTION 7: Workforce ─────────────────────────────────────────────────────
UPDATE question_bank SET subcategory='headcount',  related_metric='driver_count'                                           WHERE id='b1000000-0007-0000-0000-000000000001';
UPDATE question_bank SET subcategory='retention',  related_metric='driver_turnover_rate'                                   WHERE id='b1000000-0007-0000-0000-000000000002';
UPDATE question_bank SET subcategory='retention',  related_metric='avg_driver_tenure'                                      WHERE id='b1000000-0007-0000-0000-000000000003';
UPDATE question_bank SET subcategory='shortage',   related_metric='driver_shortage_impact'                                 WHERE id='b1000000-0007-0000-0000-000000000004';
UPDATE question_bank SET subcategory='compensation', related_metric='comp_structure'                                       WHERE id='b1000000-0007-0000-0000-000000000005';
UPDATE question_bank SET subcategory='benefits',   related_metric='offers_benefits',      related_document_type='benefits_summary' WHERE id='b1000000-0007-0000-0000-000000000006';
UPDATE question_bank SET subcategory='training',   related_metric='has_training_program', related_document_type='training_manual'  WHERE id='b1000000-0007-0000-0000-000000000007';
UPDATE question_bank SET subcategory='recruiting', related_metric='avg_time_to_hire'                                       WHERE id='b1000000-0007-0000-0000-000000000008';
UPDATE question_bank SET subcategory='engagement', related_metric='employee_satisfaction'                                  WHERE id='b1000000-0007-0000-0000-000000000009';

-- ─── SECTION 8: Technology ────────────────────────────────────────────────────
UPDATE question_bank SET subcategory='tms',         related_metric='has_tms'              WHERE id='b1000000-0008-0000-0000-000000000001';
UPDATE question_bank SET subcategory='erp',         related_metric='has_erp'              WHERE id='b1000000-0008-0000-0000-000000000002';
UPDATE question_bank SET subcategory='customer_facing', related_metric='has_customer_portal' WHERE id='b1000000-0008-0000-0000-000000000003';
UPDATE question_bank SET subcategory='mobile',      related_metric='has_driver_app'       WHERE id='b1000000-0008-0000-0000-000000000004';
UPDATE question_bank SET subcategory='billing',     related_metric='has_electronic_invoicing' WHERE id='b1000000-0008-0000-0000-000000000005';
UPDATE question_bank SET subcategory='fuel'                                                WHERE id='b1000000-0008-0000-0000-000000000006';
UPDATE question_bank SET subcategory='documents'                                           WHERE id='b1000000-0008-0000-0000-000000000007';
UPDATE question_bank SET subcategory='automation',  related_metric='automation_level'     WHERE id='b1000000-0008-0000-0000-000000000008';
UPDATE question_bank SET subcategory='analytics',   related_metric='data_analytics'       WHERE id='b1000000-0008-0000-0000-000000000009';
UPDATE question_bank SET subcategory='investment'                                          WHERE id='b1000000-0008-0000-0000-000000000010';

-- ─── SECTION 9: Customer Performance ─────────────────────────────────────────
UPDATE question_bank SET subcategory='base',        related_metric='active_customer_count'    WHERE id='b1000000-0009-0000-0000-000000000001';
UPDATE question_bank SET subcategory='concentration', related_metric='top3_customer_pct'     WHERE id='b1000000-0009-0000-0000-000000000002';
UPDATE question_bank SET subcategory='retention',   related_metric='customer_retention_rate'  WHERE id='b1000000-0009-0000-0000-000000000003';
UPDATE question_bank SET subcategory='contracts',   related_metric='has_formal_slas',          related_document_type='service_agreement' WHERE id='b1000000-0009-0000-0000-000000000004';
UPDATE question_bank SET subcategory='service',     related_metric='avg_complaint_resolution_days' WHERE id='b1000000-0009-0000-0000-000000000005';
UPDATE question_bank SET subcategory='satisfaction', related_metric='nps'                    WHERE id='b1000000-0009-0000-0000-000000000006';
UPDATE question_bank SET subcategory='contracts',   related_metric='avg_contract_length'      WHERE id='b1000000-0009-0000-0000-000000000007';

-- ─── SECTION 10: Growth Readiness ────────────────────────────────────────────
UPDATE question_bank SET subcategory='expansion',   related_metric='expansion_plans'       WHERE id='b1000000-0010-0000-0000-000000000001';
UPDATE question_bank SET subcategory='expansion'                                            WHERE id='b1000000-0010-0000-0000-000000000002';
UPDATE question_bank SET subcategory='capital',     related_metric='capital_available'     WHERE id='b1000000-0010-0000-0000-000000000003';
UPDATE question_bank SET subcategory='strategy',    related_metric='has_strategic_plan',   related_document_type='strategic_plan' WHERE id='b1000000-0010-0000-0000-000000000004';
UPDATE question_bank SET subcategory='scalability', related_metric='has_scalable_processes' WHERE id='b1000000-0010-0000-0000-000000000005';
UPDATE question_bank SET subcategory='targets',     related_metric='target_growth_rate'    WHERE id='b1000000-0010-0000-0000-000000000006';
UPDATE question_bank SET subcategory='strategy',    related_metric='ma_interest'           WHERE id='b1000000-0010-0000-0000-000000000007';
UPDATE question_bank SET subcategory='barriers'                                             WHERE id='b1000000-0010-0000-0000-000000000008';

-- ─── SECTION 11: Leadership ───────────────────────────────────────────────────
UPDATE question_bank SET subcategory='tenure',      related_metric='leadership_avg_tenure'   WHERE id='b1000000-0011-0000-0000-000000000001';
UPDATE question_bank SET subcategory='experience',  related_metric='industry_experience'     WHERE id='b1000000-0011-0000-0000-000000000002';
UPDATE question_bank SET subcategory='structure',   related_metric='has_org_chart',           related_document_type='org_chart'        WHERE id='b1000000-0011-0000-0000-000000000003';
UPDATE question_bank SET subcategory='performance'                                            WHERE id='b1000000-0011-0000-0000-000000000004';
UPDATE question_bank SET subcategory='succession',  related_metric='has_succession_plan',    related_document_type='succession_plan'  WHERE id='b1000000-0011-0000-0000-000000000005';
UPDATE question_bank SET subcategory='governance'                                             WHERE id='b1000000-0011-0000-0000-000000000006';
UPDATE question_bank SET subcategory='style',       related_metric='decision_speed'          WHERE id='b1000000-0011-0000-0000-000000000007';
UPDATE question_bank SET subcategory='vision',      related_metric='vision_clarity'          WHERE id='b1000000-0011-0000-0000-000000000008';
UPDATE question_bank SET subcategory='development'                                            WHERE id='b1000000-0011-0000-0000-000000000009';

-- ─── SECTION 12: Business Resilience ─────────────────────────────────────────
UPDATE question_bank SET subcategory='continuity',  related_metric='has_bcp',                related_document_type='business_continuity_plan' WHERE id='b1000000-0012-0000-0000-000000000001';
UPDATE question_bank SET subcategory='cyber',       related_metric='has_cybersecurity',      related_document_type='cybersecurity_policy'     WHERE id='b1000000-0012-0000-0000-000000000002';
UPDATE question_bank SET subcategory='data'                                                   WHERE id='b1000000-0012-0000-0000-000000000003';
UPDATE question_bank SET subcategory='fuel_risk'                                              WHERE id='b1000000-0012-0000-0000-000000000004';
UPDATE question_bank SET subcategory='concentration', related_metric='customer_concentration_risk' WHERE id='b1000000-0012-0000-0000-000000000005';
UPDATE question_bank SET subcategory='dependencies', related_metric='key_person_dependency'  WHERE id='b1000000-0012-0000-0000-000000000006';
UPDATE question_bank SET subcategory='reserves',    related_metric='operating_reserves_months' WHERE id='b1000000-0012-0000-0000-000000000007';
UPDATE question_bank SET subcategory='emergency',   related_metric='has_emergency_response_plan' WHERE id='b1000000-0012-0000-0000-000000000008';
UPDATE question_bank SET subcategory='preparedness', related_metric='disruption_preparedness' WHERE id='b1000000-0012-0000-0000-000000000009';
