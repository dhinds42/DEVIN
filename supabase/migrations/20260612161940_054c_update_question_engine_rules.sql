
-- ─── Update existing questions with engine rules ──────────────────────────────
-- Financial Health — benchmark linkages + document requirements
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'operating_ratio', ai_analysis_enabled = true
  WHERE category = 'financial_health' AND question_text ILIKE '%operating ratio%';

UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'net_profit_margin', ai_analysis_enabled = true
  WHERE category = 'financial_health' AND question_text ILIKE '%net profit%';

UPDATE question_bank SET document_required = 'income_statement', is_benchmark_linked = true, benchmark_metric_key = 'annual_revenue'
  WHERE category = 'financial_health' AND question_text ILIKE '%annual revenue%';

UPDATE question_bank SET document_required = 'balance_sheet', is_benchmark_linked = true
  WHERE category = 'financial_health' AND question_text ILIKE '%debt%';

UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'current_ratio'
  WHERE category = 'financial_health' AND question_text ILIKE '%current ratio%';

-- Fleet Management — benchmark linkages
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'cost_per_mile', ai_analysis_enabled = true
  WHERE category = 'fleet_management' AND question_text ILIKE '%cost per mile%';

UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'fleet_utilization_pct'
  WHERE category = 'fleet_management' AND question_text ILIKE '%utilization%';

UPDATE question_bank SET document_required = 'vehicle_maintenance_log', is_benchmark_linked = true
  WHERE category = 'fleet_management' AND question_text ILIKE '%maintenance%';

-- Safety — benchmark linkages + AI flags
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'accident_rate_per_million_miles', ai_analysis_enabled = true
  WHERE category = 'safety' AND question_text ILIKE '%accident rate%';

UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'preventable_accident_rate', ai_analysis_enabled = true
  WHERE category = 'safety' AND question_text ILIKE '%preventable%';

UPDATE question_bank SET document_required = 'safety_program', is_benchmark_linked = false
  WHERE category = 'safety' AND question_text ILIKE '%safety program%';

-- Operations — benchmark linkages
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'on_time_delivery_pct', ai_analysis_enabled = true
  WHERE category = 'operations' AND question_text ILIKE '%on-time%' OR (category = 'operations' AND question_text ILIKE '%on time%');

UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'driver_turnover_pct', ai_analysis_enabled = true
  WHERE category = 'workforce' AND question_text ILIKE '%turnover%';

-- Compliance — document requirements
UPDATE question_bank SET document_required = 'ifta_records', is_required = true
  WHERE category = 'compliance' AND question_text ILIKE '%IFTA%';

UPDATE question_bank SET document_required = 'dot_inspection_report', is_required = true
  WHERE category = 'compliance' AND question_text ILIKE '%DOT%' AND document_required IS NULL;

-- Technology — benchmark flags
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'tms_adoption', ai_analysis_enabled = true
  WHERE category = 'technology' AND question_text ILIKE '%TMS%' OR (category = 'technology' AND question_text ILIKE '%transportation management%');

-- Customer Performance
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'customer_retention_pct', ai_analysis_enabled = true
  WHERE category = 'customer_performance' AND question_text ILIKE '%retention%';

-- Profitability Intelligence
UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'revenue_per_truck_per_week', ai_analysis_enabled = true
  WHERE category = 'profitability_intelligence' AND question_text ILIKE '%revenue per truck%' OR
        (category = 'profitability_intelligence' AND question_text ILIKE '%per truck%');

UPDATE question_bank SET is_benchmark_linked = true, benchmark_metric_key = 'ebitda_margin', ai_analysis_enabled = true
  WHERE category = 'profitability_intelligence' AND question_text ILIKE '%EBITDA%';

-- ─── Mark critical questions as required ─────────────────────────────────────
UPDATE question_bank SET is_required = true
  WHERE category IN ('financial_health', 'safety', 'compliance')
    AND scoring_weight >= 2.0
    AND is_required = false;

-- ─── Set assessment_type on questions ─────────────────────────────────────────
UPDATE question_bank SET assessment_type = 'company_assessment'
  WHERE assessment_type IS NULL OR assessment_type = '';

UPDATE question_bank SET assessment_type = 'all'
  WHERE assessment_type = 'company_assessment';
