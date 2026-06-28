-- Phase 8: Scoring Engine Population
-- Normalize all formula_library entries with proper expressions, threshold arrays,
-- and complete parameters. Seed formula_weights and risk_rules.

-- ── 1. Update existing formulas with normalized parameters ───────────────────

-- Financial Health group (category: financial_health)
UPDATE formula_library SET
  name = 'Operating Ratio',
  description = 'Operating expenses as a percentage of revenue. Lower is better.',
  expression = '(operating_expenses / revenue) * 100',
  parameters = '{
    "inputs": [
      {"key":"operating_expenses","label":"Total Operating Expenses ($)","unit":"$","type":"number"},
      {"key":"revenue","label":"Total Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 92.0,
    "benchmark_p25": 87.0,
    "benchmark_p75": 96.0,
    "thresholds": [
      {"max":82,"score":100},{"max":87,"score":90},{"max":92,"score":75},
      {"max":96,"score":55},{"max":100,"score":35},{"max":110,"score":15},{"max":999,"score":5}
    ]
  }'::jsonb
WHERE slug = 'operating_ratio';

UPDATE formula_library SET
  name = 'Net Profit Margin',
  description = 'Net income as a percentage of total revenue.',
  expression = '(net_income / revenue) * 100',
  parameters = '{
    "inputs": [
      {"key":"net_income","label":"Net Income ($)","unit":"$","type":"number"},
      {"key":"revenue","label":"Total Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 5.2,
    "benchmark_p25": 2.0,
    "benchmark_p75": 8.5,
    "thresholds": [
      {"min":12,"score":100},{"min":8,"score":90},{"min":5,"score":75},
      {"min":2,"score":55},{"min":0,"score":35},{"min":-999,"score":10}
    ]
  }'::jsonb
WHERE slug = 'net_profit_margin';

UPDATE formula_library SET
  name = 'EBITDA Margin',
  description = 'Earnings before interest, taxes, depreciation, and amortization as % of revenue.',
  expression = '(ebitda / revenue) * 100',
  parameters = '{
    "inputs": [
      {"key":"ebitda","label":"EBITDA ($)","unit":"$","type":"number"},
      {"key":"revenue","label":"Total Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 9.5,
    "benchmark_p25": 5.0,
    "benchmark_p75": 14.0,
    "thresholds": [
      {"min":15,"score":100},{"min":10,"score":85},{"min":7,"score":70},
      {"min":4,"score":50},{"min":0,"score":25},{"min":-999,"score":5}
    ]
  }'::jsonb
WHERE slug = 'ebitda_margin';

UPDATE formula_library SET
  name = 'Current Ratio',
  description = 'Ratio of current assets to current liabilities. Measures short-term liquidity.',
  expression = 'current_assets / current_liabilities',
  parameters = '{
    "inputs": [
      {"key":"current_assets","label":"Current Assets ($)","unit":"$","type":"number"},
      {"key":"current_liabilities","label":"Current Liabilities ($)","unit":"$","type":"number"}
    ],
    "output_unit": "x",
    "higher_is_better": true,
    "benchmark_p50": 1.4,
    "benchmark_p25": 1.1,
    "benchmark_p75": 1.9,
    "thresholds": [
      {"min":2.0,"score":100},{"min":1.5,"score":85},{"min":1.2,"score":65},
      {"min":1.0,"score":45},{"min":0.75,"score":25},{"min":0,"score":10}
    ]
  }'::jsonb
WHERE slug = 'current_ratio';

UPDATE formula_library SET
  name = 'Days Sales Outstanding (DSO)',
  description = 'Average days to collect payment after a sale.',
  expression = '(accounts_receivable / revenue) * 365',
  parameters = '{
    "inputs": [
      {"key":"accounts_receivable","label":"Accounts Receivable ($)","unit":"$","type":"number"},
      {"key":"revenue","label":"Annual Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "days",
    "higher_is_better": false,
    "benchmark_p50": 38,
    "benchmark_p25": 28,
    "benchmark_p75": 52,
    "thresholds": [
      {"max":20,"score":100},{"max":28,"score":85},{"max":38,"score":70},
      {"max":50,"score":50},{"max":65,"score":30},{"max":999,"score":10}
    ]
  }'::jsonb
WHERE slug = 'days_sales_outstanding';

UPDATE formula_library SET
  name = 'Debt-to-Equity Ratio',
  description = 'Total debt divided by shareholders equity. Measures financial leverage.',
  expression = 'total_debt / total_equity',
  parameters = '{
    "inputs": [
      {"key":"total_debt","label":"Total Debt ($)","unit":"$","type":"number"},
      {"key":"total_equity","label":"Total Equity ($)","unit":"$","type":"number"}
    ],
    "output_unit": "x",
    "higher_is_better": false,
    "benchmark_p50": 1.8,
    "benchmark_p25": 0.8,
    "benchmark_p75": 3.2,
    "thresholds": [
      {"max":0.5,"score":100},{"max":1.0,"score":85},{"max":1.8,"score":70},
      {"max":2.5,"score":50},{"max":4.0,"score":25},{"max":999,"score":10}
    ]
  }'::jsonb
WHERE slug = 'debt_to_equity';

-- Financial Health (custom formulas — normalize parameters)
UPDATE formula_library SET
  name = 'Cost Per Mile',
  description = 'Total operating cost divided by total miles driven. Key efficiency metric.',
  parameters = '{
    "inputs": [
      {"key":"total_operating_cost","label":"Total Operating Cost ($)","unit":"$","type":"number"},
      {"key":"total_miles","label":"Total Miles Driven","unit":"miles","type":"number"}
    ],
    "output_unit": "$/mile",
    "higher_is_better": false,
    "benchmark_p50": 2.10,
    "benchmark_p25": 1.75,
    "benchmark_p75": 2.55,
    "thresholds": [
      {"max":1.60,"score":100},{"max":1.80,"score":90},{"max":2.10,"score":75},
      {"max":2.40,"score":55},{"max":2.80,"score":35},{"max":3.50,"score":15},{"max":999,"score":5}
    ]
  }'::jsonb
WHERE slug = 'cost_per_mile';

UPDATE formula_library SET
  name = 'Fuel Cost as % of Revenue',
  description = 'Total fuel cost as a percentage of total revenue.',
  parameters = '{
    "inputs": [
      {"key":"total_fuel_cost","label":"Total Fuel Cost ($)","unit":"$","type":"number"},
      {"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 25.0,
    "benchmark_p25": 19.0,
    "benchmark_p75": 30.0,
    "thresholds": [
      {"max":16,"score":100},{"max":20,"score":85},{"max":25,"score":70},
      {"max":30,"score":50},{"max":35,"score":25},{"max":100,"score":5}
    ]
  }'::jsonb
WHERE slug = 'fuel_cost_pct';

UPDATE formula_library SET
  name = 'Revenue Per Vehicle',
  description = 'Annual revenue divided by total power units in the fleet.',
  parameters = '{
    "inputs": [
      {"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"},
      {"key":"total_vehicles","label":"Total Power Units","unit":"units","type":"number"}
    ],
    "output_unit": "$/vehicle",
    "higher_is_better": true,
    "benchmark_p50": 185000,
    "benchmark_p25": 130000,
    "benchmark_p75": 250000,
    "thresholds": [
      {"min":280000,"score":100},{"min":220000,"score":85},{"min":165000,"score":70},
      {"min":120000,"score":50},{"min":80000,"score":30},{"min":0,"score":10}
    ]
  }'::jsonb
WHERE slug = 'revenue_per_vehicle';

-- ── 2. Seed new formulas for all required groups ───────────────────────────────

INSERT INTO formula_library (name, slug, description, formula_type, expression, parameters, category, applies_to_all_modes, version, is_active)
VALUES

-- ─── FINANCIAL (additional) ──────────────────────────────────────────────────
(
  'Revenue Per Mile',
  'revenue_per_mile_fin',
  'Total revenue divided by total loaded miles. Indicates rate capture efficiency.',
  'custom',
  'total_revenue / total_loaded_miles',
  '{
    "inputs": [
      {"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"},
      {"key":"total_loaded_miles","label":"Total Loaded Miles","unit":"miles","type":"number"}
    ],
    "output_unit": "$/mile",
    "higher_is_better": true,
    "benchmark_p50": 2.45,
    "benchmark_p25": 2.05,
    "benchmark_p75": 2.95,
    "thresholds": [
      {"min":3.20,"score":100},{"min":2.70,"score":85},{"min":2.30,"score":70},
      {"min":1.90,"score":50},{"min":1.50,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'financial_health', true, '1.0', true
),
(
  'Working Capital Ratio',
  'working_capital_ratio',
  'Current assets minus current liabilities divided by total assets.',
  'custom',
  '(current_assets - current_liabilities) / total_assets',
  '{
    "inputs": [
      {"key":"current_assets","label":"Current Assets ($)","unit":"$","type":"number"},
      {"key":"current_liabilities","label":"Current Liabilities ($)","unit":"$","type":"number"},
      {"key":"total_assets","label":"Total Assets ($)","unit":"$","type":"number"}
    ],
    "output_unit": "ratio",
    "higher_is_better": true,
    "benchmark_p50": 0.12,
    "benchmark_p25": 0.05,
    "benchmark_p75": 0.22,
    "thresholds": [
      {"min":0.25,"score":100},{"min":0.15,"score":80},{"min":0.10,"score":60},
      {"min":0.05,"score":40},{"min":0,"score":20},{"min":-999,"score":5}
    ]
  }'::jsonb,
  'financial_health', true, '1.0', true
),
(
  'Interest Coverage Ratio',
  'interest_coverage_ratio',
  'EBIT divided by interest expense. Measures ability to service debt.',
  'custom',
  'ebit / interest_expense',
  '{
    "inputs": [
      {"key":"ebit","label":"EBIT ($)","unit":"$","type":"number"},
      {"key":"interest_expense","label":"Interest Expense ($)","unit":"$","type":"number"}
    ],
    "output_unit": "x",
    "higher_is_better": true,
    "benchmark_p50": 4.5,
    "benchmark_p25": 2.0,
    "benchmark_p75": 8.0,
    "thresholds": [
      {"min":8,"score":100},{"min":5,"score":85},{"min":3,"score":65},
      {"min":1.5,"score":40},{"min":0,"score":15},{"min":-999,"score":5}
    ]
  }'::jsonb,
  'financial_health', true, '1.0', true
),
(
  'Accounts Payable Days',
  'accounts_payable_days',
  'Average days to pay suppliers. Affects cash flow management.',
  'custom',
  '(accounts_payable / cogs) * 365',
  '{
    "inputs": [
      {"key":"accounts_payable","label":"Accounts Payable ($)","unit":"$","type":"number"},
      {"key":"cogs","label":"Cost of Goods Sold / Operating Costs ($)","unit":"$","type":"number"}
    ],
    "output_unit": "days",
    "higher_is_better": true,
    "benchmark_p50": 32,
    "benchmark_p25": 20,
    "benchmark_p75": 45,
    "thresholds": [
      {"min":45,"score":100},{"min":35,"score":80},{"min":25,"score":60},
      {"min":15,"score":40},{"min":0,"score":20}
    ]
  }'::jsonb,
  'financial_health', true, '1.0', true
),

-- ─── OPERATIONAL ─────────────────────────────────────────────────────────────
(
  'On-Time Delivery Rate',
  'otd_rate',
  'Percentage of loads delivered on time as committed to the customer.',
  'custom',
  '(on_time_deliveries / total_deliveries) * 100',
  '{
    "inputs": [
      {"key":"on_time_deliveries","label":"On-Time Deliveries","unit":"loads","type":"number"},
      {"key":"total_deliveries","label":"Total Deliveries","unit":"loads","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 94.5,
    "benchmark_p25": 91.0,
    "benchmark_p75": 97.5,
    "thresholds": [
      {"min":98,"score":100},{"min":96,"score":90},{"min":94,"score":75},
      {"min":90,"score":55},{"min":85,"score":35},{"min":0,"score":10}
    ]
  }'::jsonb,
  'operations', true, '1.0', true
),
(
  'Empty Mile Percentage',
  'empty_mile_pct',
  'Percentage of total miles driven without revenue-generating cargo.',
  'custom',
  '(empty_miles / total_miles) * 100',
  '{
    "inputs": [
      {"key":"empty_miles","label":"Empty Miles","unit":"miles","type":"number"},
      {"key":"total_miles","label":"Total Miles","unit":"miles","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 16.5,
    "benchmark_p25": 11.0,
    "benchmark_p75": 23.0,
    "thresholds": [
      {"max":8,"score":100},{"max":12,"score":85},{"max":16,"score":70},
      {"max":22,"score":50},{"max":28,"score":30},{"max":100,"score":10}
    ]
  }'::jsonb,
  'operations', true, '1.0', true
),
(
  'Load Factor (Capacity Utilization)',
  'load_factor_pct',
  'Average load weight as a percentage of maximum capacity per trip.',
  'custom',
  '(avg_load_weight / max_load_capacity) * 100',
  '{
    "inputs": [
      {"key":"avg_load_weight","label":"Average Load Weight (lbs)","unit":"lbs","type":"number"},
      {"key":"max_load_capacity","label":"Max Load Capacity (lbs)","unit":"lbs","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 78.0,
    "benchmark_p25": 68.0,
    "benchmark_p75": 88.0,
    "thresholds": [
      {"min":90,"score":100},{"min":80,"score":85},{"min":70,"score":65},
      {"min":60,"score":45},{"min":45,"score":25},{"min":0,"score":10}
    ]
  }'::jsonb,
  'operations', true, '1.0', true
),
(
  'Miles Per Truck Per Week',
  'miles_per_truck_week',
  'Average weekly miles per active power unit. Measures driver and equipment productivity.',
  'custom',
  'total_weekly_miles / active_trucks',
  '{
    "inputs": [
      {"key":"total_weekly_miles","label":"Total Weekly Miles","unit":"miles","type":"number"},
      {"key":"active_trucks","label":"Active Trucks","unit":"units","type":"number"}
    ],
    "output_unit": "mi/truck/wk",
    "higher_is_better": true,
    "benchmark_p50": 2250,
    "benchmark_p25": 1800,
    "benchmark_p75": 2700,
    "thresholds": [
      {"min":2800,"score":100},{"min":2400,"score":85},{"min":2000,"score":65},
      {"min":1600,"score":45},{"min":1200,"score":25},{"min":0,"score":10}
    ]
  }'::jsonb,
  'operations', true, '1.0', true
),
(
  'Dispatch Efficiency Rate',
  'dispatch_efficiency_rate',
  'Percentage of dispatch orders fulfilled without rebooking or delay within 4 hours.',
  'custom',
  '(clean_dispatches / total_dispatches) * 100',
  '{
    "inputs": [
      {"key":"clean_dispatches","label":"Clean Dispatches (no rebooking)","unit":"orders","type":"number"},
      {"key":"total_dispatches","label":"Total Dispatches","unit":"orders","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 88.0,
    "benchmark_p25": 82.0,
    "benchmark_p75": 94.0,
    "thresholds": [
      {"min":95,"score":100},{"min":90,"score":85},{"min":85,"score":65},
      {"min":78,"score":45},{"min":70,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'operations', true, '1.0', true
),

-- ─── FLEET ───────────────────────────────────────────────────────────────────
(
  'Fleet Average Age Index',
  'fleet_avg_age',
  'Weighted average age of the fleet in years. Newer fleets score higher.',
  'custom',
  'total_vehicle_years / total_vehicles',
  '{
    "inputs": [
      {"key":"total_vehicle_years","label":"Sum of All Vehicle Ages (years)","unit":"years","type":"number"},
      {"key":"total_vehicles","label":"Total Vehicles","unit":"units","type":"number"}
    ],
    "output_unit": "years",
    "higher_is_better": false,
    "benchmark_p50": 5.8,
    "benchmark_p25": 3.5,
    "benchmark_p75": 8.2,
    "thresholds": [
      {"max":2,"score":100},{"max":4,"score":85},{"max":6,"score":65},
      {"max":8,"score":45},{"max":12,"score":25},{"max":99,"score":10}
    ]
  }'::jsonb,
  'fleet_management', true, '1.0', true
),
(
  'Maintenance Cost Per Mile',
  'maintenance_cpm',
  'Total maintenance and repair costs divided by total miles.',
  'custom',
  'total_maintenance_cost / total_miles',
  '{
    "inputs": [
      {"key":"total_maintenance_cost","label":"Total Maintenance Cost ($)","unit":"$","type":"number"},
      {"key":"total_miles","label":"Total Miles","unit":"miles","type":"number"}
    ],
    "output_unit": "$/mile",
    "higher_is_better": false,
    "benchmark_p50": 0.165,
    "benchmark_p25": 0.12,
    "benchmark_p75": 0.22,
    "thresholds": [
      {"max":0.10,"score":100},{"max":0.13,"score":85},{"max":0.17,"score":70},
      {"max":0.22,"score":50},{"max":0.30,"score":30},{"max":999,"score":5}
    ]
  }'::jsonb,
  'fleet_management', true, '1.0', true
),
(
  'Preventive Maintenance Compliance Rate',
  'pm_compliance_rate_calc',
  'Percentage of scheduled PM intervals completed on time.',
  'custom',
  '(pm_completed_on_time / pm_scheduled) * 100',
  '{
    "inputs": [
      {"key":"pm_completed_on_time","label":"PM Completed On Time","unit":"services","type":"number"},
      {"key":"pm_scheduled","label":"PM Scheduled","unit":"services","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 88.0,
    "benchmark_p25": 78.0,
    "benchmark_p75": 95.0,
    "thresholds": [
      {"min":95,"score":100},{"min":90,"score":85},{"min":83,"score":65},
      {"min":75,"score":45},{"min":65,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'fleet_management', true, '1.0', true
),
(
  'Fleet Downtime Percentage',
  'fleet_downtime_pct_calc',
  'Percentage of fleet out of service at any given time due to maintenance or breakdown.',
  'custom',
  '(out_of_service_units / total_units) * 100',
  '{
    "inputs": [
      {"key":"out_of_service_units","label":"Out-of-Service Units (avg)","unit":"units","type":"number"},
      {"key":"total_units","label":"Total Fleet Units","unit":"units","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 7.5,
    "benchmark_p25": 4.0,
    "benchmark_p75": 12.0,
    "thresholds": [
      {"max":3,"score":100},{"max":5,"score":85},{"max":8,"score":65},
      {"max":12,"score":45},{"max":18,"score":25},{"max":100,"score":5}
    ]
  }'::jsonb,
  'fleet_management', true, '1.0', true
),
(
  'Fleet Fuel Efficiency (MPG)',
  'fleet_mpg',
  'Average miles per gallon across the entire fleet.',
  'custom',
  'total_miles / total_gallons',
  '{
    "inputs": [
      {"key":"total_miles","label":"Total Miles Driven","unit":"miles","type":"number"},
      {"key":"total_gallons","label":"Total Fuel Consumed (gallons)","unit":"gal","type":"number"}
    ],
    "output_unit": "mpg",
    "higher_is_better": true,
    "benchmark_p50": 6.8,
    "benchmark_p25": 6.0,
    "benchmark_p75": 7.5,
    "thresholds": [
      {"min":8.0,"score":100},{"min":7.2,"score":85},{"min":6.5,"score":65},
      {"min":5.8,"score":45},{"min":5.0,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'fleet_management', true, '1.0', true
),

-- ─── SAFETY ──────────────────────────────────────────────────────────────────
(
  'Accident Rate Per Million Miles',
  'accident_rate_mm',
  'Number of DOT-recordable accidents per million miles driven.',
  'custom',
  '(total_accidents / total_miles) * 1000000',
  '{
    "inputs": [
      {"key":"total_accidents","label":"Total DOT-Recordable Accidents","unit":"incidents","type":"number"},
      {"key":"total_miles","label":"Total Miles Driven","unit":"miles","type":"number"}
    ],
    "output_unit": "per MM miles",
    "higher_is_better": false,
    "benchmark_p50": 1.8,
    "benchmark_p25": 0.8,
    "benchmark_p75": 3.2,
    "thresholds": [
      {"max":0.5,"score":100},{"max":1.0,"score":85},{"max":2.0,"score":65},
      {"max":3.5,"score":40},{"max":6.0,"score":20},{"max":999,"score":5}
    ]
  }'::jsonb,
  'safety', true, '1.0', true
),
(
  'FMCSA SMS Percentile',
  'fmcsa_sms_pct',
  'FMCSA Safety Measurement System composite percentile (lower is better, 0=best).',
  'custom',
  'sms_percentile',
  '{
    "inputs": [
      {"key":"sms_percentile","label":"FMCSA SMS Composite Percentile","unit":"%","type":"number"}
    ],
    "output_unit": "percentile",
    "higher_is_better": false,
    "benchmark_p50": 35.0,
    "benchmark_p25": 15.0,
    "benchmark_p75": 60.0,
    "thresholds": [
      {"max":10,"score":100},{"max":20,"score":85},{"max":35,"score":65},
      {"max":55,"score":45},{"max":75,"score":25},{"max":100,"score":5}
    ]
  }'::jsonb,
  'safety', true, '1.0', true
),
(
  'Driver Out-of-Service Rate',
  'driver_oos_rate_calc',
  'Driver OOS citations as a percentage of inspections.',
  'custom',
  '(driver_oos_violations / total_driver_inspections) * 100',
  '{
    "inputs": [
      {"key":"driver_oos_violations","label":"Driver OOS Violations","unit":"violations","type":"number"},
      {"key":"total_driver_inspections","label":"Total Driver Inspections","unit":"inspections","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 5.5,
    "benchmark_p25": 2.5,
    "benchmark_p75": 9.5,
    "thresholds": [
      {"max":2,"score":100},{"max":4,"score":85},{"max":6,"score":65},
      {"max":9,"score":40},{"max":15,"score":20},{"max":100,"score":5}
    ]
  }'::jsonb,
  'safety', true, '1.0', true
),
(
  'Vehicle Out-of-Service Rate',
  'vehicle_oos_rate_calc',
  'Vehicle OOS violations as a percentage of vehicle inspections.',
  'custom',
  '(vehicle_oos_violations / total_vehicle_inspections) * 100',
  '{
    "inputs": [
      {"key":"vehicle_oos_violations","label":"Vehicle OOS Violations","unit":"violations","type":"number"},
      {"key":"total_vehicle_inspections","label":"Total Vehicle Inspections","unit":"inspections","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 12.5,
    "benchmark_p25": 6.0,
    "benchmark_p75": 20.0,
    "thresholds": [
      {"max":5,"score":100},{"max":9,"score":85},{"max":14,"score":65},
      {"max":20,"score":40},{"max":30,"score":20},{"max":100,"score":5}
    ]
  }'::jsonb,
  'safety', true, '1.0', true
),

-- ─── COMPLIANCE ──────────────────────────────────────────────────────────────
(
  'HOS Violation Rate',
  'hos_violation_rate_calc',
  'Hours-of-service violations per 100 driver trips.',
  'custom',
  '(hos_violations / total_trips) * 100',
  '{
    "inputs": [
      {"key":"hos_violations","label":"HOS Violations","unit":"violations","type":"number"},
      {"key":"total_trips","label":"Total Driver Trips","unit":"trips","type":"number"}
    ],
    "output_unit": "per 100 trips",
    "higher_is_better": false,
    "benchmark_p50": 1.2,
    "benchmark_p25": 0.4,
    "benchmark_p75": 2.8,
    "thresholds": [
      {"max":0.25,"score":100},{"max":0.75,"score":85},{"max":1.5,"score":65},
      {"max":3.0,"score":40},{"max":6.0,"score":20},{"max":999,"score":5}
    ]
  }'::jsonb,
  'compliance', true, '1.0', true
),
(
  'IFTA Compliance Score',
  'ifta_compliance_calc',
  'Assessment of IFTA filing completeness and timeliness.',
  'custom',
  '(ifta_filings_on_time / total_ifta_filings) * 100',
  '{
    "inputs": [
      {"key":"ifta_filings_on_time","label":"IFTA Filings On Time","unit":"filings","type":"number"},
      {"key":"total_ifta_filings","label":"Total Required IFTA Filings","unit":"filings","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 95.0,
    "benchmark_p25": 88.0,
    "benchmark_p75": 100.0,
    "thresholds": [
      {"min":100,"score":100},{"min":96,"score":85},{"min":90,"score":65},
      {"min":80,"score":40},{"min":70,"score":20},{"min":0,"score":5}
    ]
  }'::jsonb,
  'compliance', true, '1.0', true
),
(
  'Compliance Completion Rate',
  'compliance_completion_calc',
  'Percentage of required compliance filings and certifications current and complete.',
  'custom',
  '(current_compliance_items / total_required_items) * 100',
  '{
    "inputs": [
      {"key":"current_compliance_items","label":"Current Compliance Items","unit":"items","type":"number"},
      {"key":"total_required_items","label":"Total Required Items","unit":"items","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 92.0,
    "benchmark_p25": 85.0,
    "benchmark_p75": 100.0,
    "thresholds": [
      {"min":100,"score":100},{"min":96,"score":85},{"min":90,"score":65},
      {"min":80,"score":40},{"min":70,"score":20},{"min":0,"score":5}
    ]
  }'::jsonb,
  'compliance', true, '1.0', true
),

-- ─── WORKFORCE ───────────────────────────────────────────────────────────────
(
  'Driver Turnover Rate',
  'driver_turnover_calc',
  'Annualized driver turnover as a percentage of average driver count.',
  'custom',
  '(drivers_departed / avg_driver_count) * 100',
  '{
    "inputs": [
      {"key":"drivers_departed","label":"Drivers Departed (trailing 12 months)","unit":"drivers","type":"number"},
      {"key":"avg_driver_count","label":"Average Driver Count","unit":"drivers","type":"number"}
    ],
    "output_unit": "%/year",
    "higher_is_better": false,
    "benchmark_p50": 72.0,
    "benchmark_p25": 45.0,
    "benchmark_p75": 110.0,
    "thresholds": [
      {"max":25,"score":100},{"max":45,"score":85},{"max":70,"score":65},
      {"max":100,"score":40},{"max":140,"score":20},{"max":999,"score":5}
    ]
  }'::jsonb,
  'workforce', true, '1.0', true
),
(
  'Seat Fill Rate',
  'seat_fill_rate_calc',
  'Percentage of available driver seats filled at any time.',
  'custom',
  '(active_drivers / total_driver_seats) * 100',
  '{
    "inputs": [
      {"key":"active_drivers","label":"Active Drivers","unit":"drivers","type":"number"},
      {"key":"total_driver_seats","label":"Total Approved Driver Seats","unit":"seats","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 88.0,
    "benchmark_p25": 80.0,
    "benchmark_p75": 96.0,
    "thresholds": [
      {"min":97,"score":100},{"min":92,"score":85},{"min":85,"score":65},
      {"min":78,"score":45},{"min":70,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'workforce', true, '1.0', true
),
(
  'Training Completion Rate',
  'training_completion_calc',
  'Percentage of required training modules completed by all drivers on schedule.',
  'custom',
  '(trainings_completed / trainings_required) * 100',
  '{
    "inputs": [
      {"key":"trainings_completed","label":"Training Modules Completed","unit":"completions","type":"number"},
      {"key":"trainings_required","label":"Training Modules Required","unit":"modules","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 84.0,
    "benchmark_p25": 72.0,
    "benchmark_p75": 95.0,
    "thresholds": [
      {"min":95,"score":100},{"min":88,"score":85},{"min":80,"score":65},
      {"min":70,"score":45},{"min":60,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'workforce', true, '1.0', true
),
(
  'Driver Cost Per Mile',
  'driver_cpm',
  'Total driver-related compensation and benefits divided by total miles.',
  'custom',
  'total_driver_cost / total_miles',
  '{
    "inputs": [
      {"key":"total_driver_cost","label":"Total Driver Cost ($, incl. benefits)","unit":"$","type":"number"},
      {"key":"total_miles","label":"Total Miles Driven","unit":"miles","type":"number"}
    ],
    "output_unit": "$/mile",
    "higher_is_better": false,
    "benchmark_p50": 0.68,
    "benchmark_p25": 0.55,
    "benchmark_p75": 0.82,
    "thresholds": [
      {"max":0.50,"score":100},{"max":0.60,"score":85},{"max":0.70,"score":65},
      {"max":0.80,"score":45},{"max":0.95,"score":25},{"max":999,"score":5}
    ]
  }'::jsonb,
  'workforce', true, '1.0', true
),

-- ─── TECHNOLOGY ──────────────────────────────────────────────────────────────
(
  'Technology Adoption Index',
  'tech_adoption_index',
  'Composite score of technology tools adopted: TMS, ELD, telematics, ERP, portal, app.',
  'custom',
  '(tools_adopted / total_tools_assessed) * 100',
  '{
    "inputs": [
      {"key":"tools_adopted","label":"Technology Tools Deployed (out of 6)","unit":"tools","type":"number"},
      {"key":"total_tools_assessed","label":"Total Tools Assessed","unit":"tools","type":"number"}
    ],
    "output_unit": "index",
    "higher_is_better": true,
    "benchmark_p50": 58.0,
    "benchmark_p25": 40.0,
    "benchmark_p75": 80.0,
    "thresholds": [
      {"min":90,"score":100},{"min":75,"score":85},{"min":60,"score":65},
      {"min":45,"score":45},{"min":30,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'technology', true, '1.0', true
),
(
  'Process Automation Rate',
  'process_automation_rate_calc',
  'Percentage of key workflows automated vs. manual.',
  'custom',
  '(automated_processes / total_key_processes) * 100',
  '{
    "inputs": [
      {"key":"automated_processes","label":"Automated Key Processes","unit":"processes","type":"number"},
      {"key":"total_key_processes","label":"Total Key Processes","unit":"processes","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 45.0,
    "benchmark_p25": 28.0,
    "benchmark_p75": 65.0,
    "thresholds": [
      {"min":75,"score":100},{"min":60,"score":85},{"min":45,"score":65},
      {"min":30,"score":45},{"min":15,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'technology', true, '1.0', true
),
(
  'ELD Compliance Rate',
  'eld_compliance_rate',
  'Percentage of eligible drivers with functioning ELD devices and compliant logs.',
  'custom',
  '(eld_compliant_drivers / total_eld_eligible_drivers) * 100',
  '{
    "inputs": [
      {"key":"eld_compliant_drivers","label":"ELD-Compliant Drivers","unit":"drivers","type":"number"},
      {"key":"total_eld_eligible_drivers","label":"Total ELD-Eligible Drivers","unit":"drivers","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 97.0,
    "benchmark_p25": 93.0,
    "benchmark_p75": 100.0,
    "thresholds": [
      {"min":100,"score":100},{"min":98,"score":85},{"min":95,"score":65},
      {"min":90,"score":40},{"min":85,"score":20},{"min":0,"score":5}
    ]
  }'::jsonb,
  'technology', true, '1.0', true
),

-- ─── CUSTOMER PERFORMANCE ────────────────────────────────────────────────────
(
  'Customer Retention Rate',
  'customer_retention_rate',
  'Percentage of customers retained year-over-year.',
  'custom',
  '((customers_end - customers_new) / customers_start) * 100',
  '{
    "inputs": [
      {"key":"customers_end","label":"Customers at End of Period","unit":"customers","type":"number"},
      {"key":"customers_new","label":"New Customers Acquired","unit":"customers","type":"number"},
      {"key":"customers_start","label":"Customers at Start of Period","unit":"customers","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 88.0,
    "benchmark_p25": 80.0,
    "benchmark_p75": 95.0,
    "thresholds": [
      {"min":95,"score":100},{"min":90,"score":85},{"min":85,"score":65},
      {"min":78,"score":45},{"min":70,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'customer_performance', true, '1.0', true
),
(
  'Customer Concentration Risk',
  'customer_concentration_risk',
  'Top 3 customers as a percentage of total revenue. Lower = less concentrated.',
  'custom',
  '(top3_customer_revenue / total_revenue) * 100',
  '{
    "inputs": [
      {"key":"top3_customer_revenue","label":"Top 3 Customer Revenue ($)","unit":"$","type":"number"},
      {"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": false,
    "benchmark_p50": 42.0,
    "benchmark_p25": 25.0,
    "benchmark_p75": 62.0,
    "thresholds": [
      {"max":20,"score":100},{"max":30,"score":85},{"max":45,"score":65},
      {"max":60,"score":40},{"max":80,"score":20},{"max":100,"score":5}
    ]
  }'::jsonb,
  'customer_performance', true, '1.0', true
),
(
  'Net Promoter Score (NPS)',
  'nps_calc',
  'Customer loyalty metric derived from promoters minus detractors.',
  'custom',
  'pct_promoters - pct_detractors',
  '{
    "inputs": [
      {"key":"pct_promoters","label":"% Promoters (score 9–10)","unit":"%","type":"number"},
      {"key":"pct_detractors","label":"% Detractors (score 0–6)","unit":"%","type":"number"}
    ],
    "output_unit": "NPS",
    "higher_is_better": true,
    "benchmark_p50": 38.0,
    "benchmark_p25": 18.0,
    "benchmark_p75": 58.0,
    "thresholds": [
      {"min":70,"score":100},{"min":50,"score":85},{"min":30,"score":65},
      {"min":10,"score":45},{"min":0,"score":30},{"min":-100,"score":10}
    ]
  }'::jsonb,
  'customer_performance', true, '1.0', true
),

-- ─── GROWTH READINESS ────────────────────────────────────────────────────────
(
  'Revenue Growth Rate',
  'revenue_growth_rate_calc',
  'Year-over-year revenue growth as a percentage.',
  'custom',
  '((current_year_revenue - prior_year_revenue) / prior_year_revenue) * 100',
  '{
    "inputs": [
      {"key":"current_year_revenue","label":"Current Year Revenue ($)","unit":"$","type":"number"},
      {"key":"prior_year_revenue","label":"Prior Year Revenue ($)","unit":"$","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": true,
    "benchmark_p50": 8.5,
    "benchmark_p25": 3.0,
    "benchmark_p75": 18.0,
    "thresholds": [
      {"min":20,"score":100},{"min":12,"score":85},{"min":7,"score":65},
      {"min":3,"score":45},{"min":0,"score":25},{"min":-999,"score":5}
    ]
  }'::jsonb,
  'growth_readiness', true, '1.0', true
),
(
  'Capacity Expansion Readiness',
  'capacity_expansion_score',
  'Composite readiness score for fleet and workforce expansion based on capital, processes, and systems.',
  'custom',
  '(capital_score + process_score + systems_score) / 3',
  '{
    "inputs": [
      {"key":"capital_score","label":"Capital Availability Score (0–100)","unit":"score","type":"number"},
      {"key":"process_score","label":"Process Scalability Score (0–100)","unit":"score","type":"number"},
      {"key":"systems_score","label":"Systems Readiness Score (0–100)","unit":"score","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 58.0,
    "benchmark_p25": 40.0,
    "benchmark_p75": 78.0,
    "thresholds": [
      {"min":80,"score":100},{"min":65,"score":85},{"min":50,"score":65},
      {"min":35,"score":45},{"min":20,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'growth_readiness', true, '1.0', true
),

-- ─── LEADERSHIP ──────────────────────────────────────────────────────────────
(
  'Leadership Depth Score',
  'leadership_depth_calc',
  'Composite score measuring leadership bench strength, tenure, and succession planning.',
  'custom',
  '(tenure_score + succession_score + engagement_score) / 3',
  '{
    "inputs": [
      {"key":"tenure_score","label":"Average Leadership Tenure Score (0–100)","unit":"score","type":"number"},
      {"key":"succession_score","label":"Succession Plan Score (0–100)","unit":"score","type":"number"},
      {"key":"engagement_score","label":"Employee Engagement Score (0–100)","unit":"score","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 62.0,
    "benchmark_p25": 45.0,
    "benchmark_p75": 78.0,
    "thresholds": [
      {"min":85,"score":100},{"min":72,"score":85},{"min":58,"score":65},
      {"min":43,"score":45},{"min":28,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'leadership', true, '1.0', true
),
(
  'Management Experience Index',
  'mgmt_experience_index',
  'Average years of industry-specific experience across the senior management team.',
  'custom',
  'total_management_years / management_team_count',
  '{
    "inputs": [
      {"key":"total_management_years","label":"Total Management Industry Years (sum)","unit":"years","type":"number"},
      {"key":"management_team_count","label":"Senior Management Team Size","unit":"people","type":"number"}
    ],
    "output_unit": "avg years",
    "higher_is_better": true,
    "benchmark_p50": 12.5,
    "benchmark_p25": 7.0,
    "benchmark_p75": 18.0,
    "thresholds": [
      {"min":20,"score":100},{"min":15,"score":85},{"min":10,"score":65},
      {"min":7,"score":45},{"min":4,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'leadership', true, '1.0', true
),

-- ─── BENCHMARK SUPPORT ───────────────────────────────────────────────────────
(
  'Benchmark Variance Percentage',
  'benchmark_variance_calc',
  'How far a metric deviates from the industry median benchmark as a percentage.',
  'custom',
  '((carrier_value - benchmark_median) / benchmark_median) * 100',
  '{
    "inputs": [
      {"key":"carrier_value","label":"Carrier Actual Value","unit":"value","type":"number"},
      {"key":"benchmark_median","label":"Industry Median (p50)","unit":"value","type":"number"}
    ],
    "output_unit": "%",
    "higher_is_better": null,
    "benchmark_p50": 0,
    "thresholds": [
      {"min":20,"score":100},{"min":10,"score":85},{"min":5,"score":70},
      {"min":-5,"score":55},{"min":-15,"score":35},{"min":-999,"score":15}
    ]
  }'::jsonb,
  'benchmark', true, '1.0', true
),
(
  'Percentile Ranking',
  'percentile_ranking_calc',
  'Carrier performance expressed as a percentile versus peers in the same mode.',
  'custom',
  '(peers_below / total_peers) * 100',
  '{
    "inputs": [
      {"key":"peers_below","label":"Peers Performing Below This Carrier","unit":"carriers","type":"number"},
      {"key":"total_peers","label":"Total Peer Carriers in Sample","unit":"carriers","type":"number"}
    ],
    "output_unit": "percentile",
    "higher_is_better": true,
    "benchmark_p50": 50,
    "thresholds": [
      {"min":80,"score":100},{"min":65,"score":85},{"min":50,"score":65},
      {"min":35,"score":45},{"min":20,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'benchmark', true, '1.0', true
),
(
  'Peer Comparison Index',
  'peer_comparison_index',
  'Carrier value expressed as an index relative to the peer median (100 = at median).',
  'custom',
  '(carrier_value / peer_median) * 100',
  '{
    "inputs": [
      {"key":"carrier_value","label":"Carrier Metric Value","unit":"value","type":"number"},
      {"key":"peer_median","label":"Peer Median Value","unit":"value","type":"number"}
    ],
    "output_unit": "index",
    "higher_is_better": true,
    "benchmark_p50": 100,
    "thresholds": [
      {"min":130,"score":100},{"min":115,"score":85},{"min":100,"score":65},
      {"min":85,"score":45},{"min":70,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'benchmark', true, '1.0', true
),

-- ─── COMPOSITE SCORING ───────────────────────────────────────────────────────
(
  'TBHI Composite Score',
  'tbhi_composite',
  'Full TBHI score computed from all 12 category weighted scores.',
  'composite',
  '(financial_health * 0.10) + (operations * 0.10) + (fleet_management * 0.10) + (safety * 0.10) + (compliance * 0.10) + (workforce * 0.10) + (technology * 0.08) + (customer_performance * 0.08) + (growth_readiness * 0.08) + (profitability_intelligence * 0.08) + (leadership * 0.05) + (business_resilience * 0.03)',
  '{
    "inputs": [
      {"key":"financial_health","label":"Financial Health Score (0–100)","unit":"score","type":"number"},
      {"key":"operations","label":"Operations Score (0–100)","unit":"score","type":"number"},
      {"key":"fleet_management","label":"Fleet Management Score (0–100)","unit":"score","type":"number"},
      {"key":"safety","label":"Safety Score (0–100)","unit":"score","type":"number"},
      {"key":"compliance","label":"Compliance Score (0–100)","unit":"score","type":"number"},
      {"key":"workforce","label":"Workforce Score (0–100)","unit":"score","type":"number"},
      {"key":"technology","label":"Technology Score (0–100)","unit":"score","type":"number"},
      {"key":"customer_performance","label":"Customer Performance Score (0–100)","unit":"score","type":"number"},
      {"key":"growth_readiness","label":"Growth Readiness Score (0–100)","unit":"score","type":"number"},
      {"key":"profitability_intelligence","label":"Profitability Intelligence Score (0–100)","unit":"score","type":"number"},
      {"key":"leadership","label":"Leadership Score (0–100)","unit":"score","type":"number"},
      {"key":"business_resilience","label":"Business Resilience Score (0–100)","unit":"score","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 68.0,
    "thresholds": [
      {"min":90,"score":100},{"min":80,"score":90},{"min":70,"score":75},
      {"min":60,"score":55},{"min":50,"score":35},{"min":0,"score":15}
    ]
  }'::jsonb,
  'composite', true, '1.0', true
),
(
  'Risk-Adjusted TBHI Score',
  'risk_adjusted_tbhi',
  'TBHI composite score penalized by detected risk flags.',
  'composite',
  'tbhi_score * (1 - (risk_penalty / 100))',
  '{
    "inputs": [
      {"key":"tbhi_score","label":"Base TBHI Score (0–100)","unit":"score","type":"number"},
      {"key":"risk_penalty","label":"Risk Penalty (0–30, summed from risk rules)","unit":"points","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 65.0,
    "thresholds": [
      {"min":85,"score":100},{"min":75,"score":85},{"min":65,"score":65},
      {"min":55,"score":45},{"min":45,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'composite', true, '1.0', true
),
(
  'Transportation Mode Score',
  'mode_score',
  'Score adjusted for the specific operational demands and benchmarks of the transportation mode.',
  'composite',
  'base_score * mode_factor',
  '{
    "inputs": [
      {"key":"base_score","label":"Base TBHI Score (0–100)","unit":"score","type":"number"},
      {"key":"mode_factor","label":"Mode Adjustment Factor (0.85–1.15)","unit":"factor","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 66.0,
    "thresholds": [
      {"min":85,"score":100},{"min":72,"score":85},{"min":60,"score":65},
      {"min":48,"score":45},{"min":35,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'composite', true, '1.0', true
),

-- ─── PROFITABILITY INTELLIGENCE ──────────────────────────────────────────────
(
  'Rate Pressure Index',
  'rate_pressure_index_calc',
  'Measures margin compression from customer rate negotiations relative to cost inflation.',
  'custom',
  '((rate_change_pct - cost_change_pct) / cost_change_pct) * 100',
  '{
    "inputs": [
      {"key":"rate_change_pct","label":"Rate Change YoY (%)","unit":"%","type":"number"},
      {"key":"cost_change_pct","label":"Operating Cost Change YoY (%)","unit":"%","type":"number"}
    ],
    "output_unit": "index",
    "higher_is_better": true,
    "benchmark_p50": 0,
    "thresholds": [
      {"min":10,"score":100},{"min":3,"score":80},{"min":-3,"score":55},
      {"min":-10,"score":35},{"min":-20,"score":15},{"min":-999,"score":5}
    ]
  }'::jsonb,
  'profitability_intelligence', true, '1.0', true
),
(
  'Fuel Pressure Index',
  'fuel_pressure_index_calc',
  'Ratio of fuel cost changes to revenue changes, measuring fuel price pass-through effectiveness.',
  'custom',
  '((fuel_cost_change_pct - fuel_surcharge_recovery_pct) / fuel_cost_change_pct) * 100',
  '{
    "inputs": [
      {"key":"fuel_cost_change_pct","label":"Fuel Cost Change YoY (%)","unit":"%","type":"number"},
      {"key":"fuel_surcharge_recovery_pct","label":"Fuel Surcharge Recovery Rate (%)","unit":"%","type":"number"}
    ],
    "output_unit": "index",
    "higher_is_better": false,
    "benchmark_p50": 15,
    "thresholds": [
      {"max":5,"score":100},{"max":10,"score":85},{"max":20,"score":65},
      {"max":35,"score":40},{"max":50,"score":20},{"max":999,"score":5}
    ]
  }'::jsonb,
  'profitability_intelligence', true, '1.0', true
),
(
  'Freight Velocity Index',
  'freight_velocity_index_calc',
  'Composite of load-to-truck ratio trends, deadhead %, and detention time weighted for profitability impact.',
  'composite',
  '(load_ratio_score * 0.40) + (deadhead_score * 0.35) + (detention_score * 0.25)',
  '{
    "inputs": [
      {"key":"load_ratio_score","label":"Load-to-Truck Ratio Score (0–100)","unit":"score","type":"number"},
      {"key":"deadhead_score","label":"Deadhead Reduction Score (0–100)","unit":"score","type":"number"},
      {"key":"detention_score","label":"Detention Time Score (0–100)","unit":"score","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 62.0,
    "thresholds": [
      {"min":80,"score":100},{"min":68,"score":85},{"min":55,"score":65},
      {"min":42,"score":45},{"min":28,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'profitability_intelligence', true, '1.0', true
),
(
  'Business Continuity Readiness Score',
  'bcp_readiness_calc',
  'Composite score measuring BCP documentation, testing frequency, and recovery time objectives.',
  'composite',
  '(bcp_doc_score * 0.35) + (test_freq_score * 0.35) + (rto_score * 0.30)',
  '{
    "inputs": [
      {"key":"bcp_doc_score","label":"BCP Documentation Score (0–100)","unit":"score","type":"number"},
      {"key":"test_freq_score","label":"BCP Testing Frequency Score (0–100)","unit":"score","type":"number"},
      {"key":"rto_score","label":"Recovery Time Objective Score (0–100)","unit":"score","type":"number"}
    ],
    "output_unit": "score",
    "higher_is_better": true,
    "benchmark_p50": 52.0,
    "thresholds": [
      {"min":80,"score":100},{"min":65,"score":85},{"min":50,"score":65},
      {"min":35,"score":45},{"min":20,"score":25},{"min":0,"score":5}
    ]
  }'::jsonb,
  'business_resilience', true, '1.0', true
)
ON CONFLICT (slug) DO NOTHING;

-- ── 3. Set category on tbhi_score formula ────────────────────────────────────
UPDATE formula_library SET category = 'composite' WHERE slug = 'tbhi_score';

-- ── 4. Normalize duplicate/legacy formula slugs ──────────────────────────────
-- Ensure the canonical new formula slugs don't conflict with legacy ones
UPDATE formula_library SET is_active = false
WHERE slug IN ('fleet_age_index','pm_compliance_rate','telematics_adoption_rate',
               'maintenance_cost_per_mile','empty_mile_pct','load_factor','miles_per_truck_per_week',
               'revenue_per_mile','process_automation_rate','technology_adoption_index',
               'driver_turnover','seat_fill_rate','training_completion_rate','driver_cost_per_mile',
               'accident_rate_per_million_miles','driver_oos_rate','fmcsa_sms_percentile','vehicle_oos_rate',
               'compliance_completion','hos_violation_rate','ifta_compliance_score',
               'customer_concentration','on_time_performance','net_promoter_score','claim_rate',
               'revenue_growth_rate','capacity_expansion_readiness','leadership_depth_score',
               'benchmark_variance_pct','percentile_rank','peer_comparison_score','mode_adjusted_score',
               'downtime_pct','maintenance_cost_pct','vehicle_utilization',
               'rate_pressure_index','fuel_pressure_index','freight_velocity_index','bcp_readiness_score',
               'mode_score_composite','risk_adjusted_tbhi_score','tbhi_score')
  AND slug NOT IN (
    'operating_ratio','net_profit_margin','ebitda_margin','current_ratio',
    'days_sales_outstanding','debt_to_equity','cost_per_mile','fuel_cost_pct','revenue_per_vehicle'
  );
