-- ================================================================
-- 042: Seed formula_library (15 KPI formulas) + risk_rules
-- ================================================================

-- 1. Seed 15 KPI formulas into formula_library
INSERT INTO formula_library (id, name, slug, description, formula_type, expression, parameters, category, applies_to_all_modes, version, is_active)
VALUES
  (
    'c1000000-0000-0000-0000-000000000002',
    'Cost Per Mile',
    'cost_per_mile',
    'Total operating cost divided by total miles driven. Lower is better.',
    'custom',
    'total_operating_cost / total_miles',
    '{"inputs":[{"key":"total_operating_cost","label":"Total Operating Cost ($)","unit":"$","type":"number"},{"key":"total_miles","label":"Total Miles Driven","unit":"miles","type":"number"}],"output_unit":"$/mile","higher_is_better":false,"benchmark_p50":2.10,"thresholds":[{"max":1.80,"score":100},{"max":2.10,"score":85},{"max":2.40,"score":70},{"max":2.80,"score":50},{"max":3.50,"score":30},{"max":999,"score":10}]}'::jsonb,
    'financial_health', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000003',
    'Revenue Per Vehicle',
    'revenue_per_vehicle',
    'Total gross revenue divided by number of revenue-generating vehicles in the fleet.',
    'custom',
    'total_revenue / total_vehicles',
    '{"inputs":[{"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"},{"key":"total_vehicles","label":"Total Vehicles","unit":"units","type":"number"}],"output_unit":"$/vehicle","higher_is_better":true,"benchmark_p50":185000,"thresholds":[{"min":250000,"score":100},{"min":185000,"score":85},{"min":140000,"score":70},{"min":100000,"score":50},{"min":60000,"score":30},{"min":0,"score":10}]}'::jsonb,
    'financial_health', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000004',
    'Maintenance Cost %',
    'maintenance_cost_pct',
    'Total maintenance and repair costs as a percentage of total revenue. Lower is better.',
    'custom',
    '(total_maintenance_cost / total_revenue) * 100',
    '{"inputs":[{"key":"total_maintenance_cost","label":"Total Maintenance Cost ($)","unit":"$","type":"number"},{"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":8.5,"thresholds":[{"max":6,"score":100},{"max":8.5,"score":85},{"max":11,"score":70},{"max":14,"score":50},{"max":18,"score":30},{"max":100,"score":10}]}'::jsonb,
    'fleet_management', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000005',
    'Fuel Cost %',
    'fuel_cost_pct',
    'Total fuel expenditure as a percentage of total revenue. Lower is better.',
    'custom',
    '(total_fuel_cost / total_revenue) * 100',
    '{"inputs":[{"key":"total_fuel_cost","label":"Total Fuel Cost ($)","unit":"$","type":"number"},{"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":25,"thresholds":[{"max":18,"score":100},{"max":22,"score":85},{"max":26,"score":70},{"max":30,"score":50},{"max":35,"score":30},{"max":100,"score":10}]}'::jsonb,
    'financial_health', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000006',
    'Driver Turnover Rate',
    'driver_turnover',
    'Number of drivers who left in the past 12 months divided by average driver headcount.',
    'custom',
    '(drivers_departed / avg_driver_headcount) * 100',
    '{"inputs":[{"key":"drivers_departed","label":"Drivers Departed (12 mo)","unit":"drivers","type":"number"},{"key":"avg_driver_headcount","label":"Average Driver Headcount","unit":"drivers","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":65,"thresholds":[{"max":25,"score":100},{"max":45,"score":85},{"max":65,"score":70},{"max":90,"score":50},{"max":120,"score":25},{"max":999,"score":5}]}'::jsonb,
    'workforce', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000007',
    'Vehicle Utilization',
    'vehicle_utilization',
    'Percentage of available fleet hours that are actively generating revenue.',
    'custom',
    '(revenue_hours / available_hours) * 100',
    '{"inputs":[{"key":"revenue_hours","label":"Revenue Hours","unit":"hours","type":"number"},{"key":"available_hours","label":"Available Hours","unit":"hours","type":"number"}],"output_unit":"%","higher_is_better":true,"benchmark_p50":72,"thresholds":[{"min":85,"score":100},{"min":75,"score":85},{"min":65,"score":70},{"min":55,"score":50},{"min":45,"score":30},{"min":0,"score":10}]}'::jsonb,
    'operations', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000008',
    'On-Time Performance',
    'on_time_performance',
    'Percentage of deliveries completed on or before the committed delivery window.',
    'custom',
    '(on_time_deliveries / total_deliveries) * 100',
    '{"inputs":[{"key":"on_time_deliveries","label":"On-Time Deliveries","unit":"deliveries","type":"number"},{"key":"total_deliveries","label":"Total Deliveries","unit":"deliveries","type":"number"}],"output_unit":"%","higher_is_better":true,"benchmark_p50":94,"thresholds":[{"min":98,"score":100},{"min":95,"score":85},{"min":92,"score":70},{"min":88,"score":50},{"min":83,"score":30},{"min":0,"score":10}]}'::jsonb,
    'customer_performance', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000009',
    'Empty Mile %',
    'empty_mile_pct',
    'Percentage of total miles driven without a paying load. Lower is better.',
    'custom',
    '(empty_miles / total_miles) * 100',
    '{"inputs":[{"key":"empty_miles","label":"Empty Miles","unit":"miles","type":"number"},{"key":"total_miles","label":"Total Miles","unit":"miles","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":28,"thresholds":[{"max":15,"score":100},{"max":20,"score":85},{"max":28,"score":70},{"max":35,"score":50},{"max":42,"score":30},{"max":100,"score":10}]}'::jsonb,
    'operations', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000010',
    'Downtime %',
    'downtime_pct',
    'Percentage of scheduled operating hours lost to unplanned vehicle downtime.',
    'custom',
    '(unplanned_downtime_hours / scheduled_hours) * 100',
    '{"inputs":[{"key":"unplanned_downtime_hours","label":"Unplanned Downtime Hours","unit":"hours","type":"number"},{"key":"scheduled_hours","label":"Scheduled Operating Hours","unit":"hours","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":7,"thresholds":[{"max":3,"score":100},{"max":5,"score":85},{"max":8,"score":70},{"max":12,"score":50},{"max":17,"score":25},{"max":100,"score":5}]}'::jsonb,
    'fleet_management', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000011',
    'Customer Concentration',
    'customer_concentration',
    'Revenue share of the top 3 customers. Higher concentration = higher risk.',
    'custom',
    '(top_3_customer_revenue / total_revenue) * 100',
    '{"inputs":[{"key":"top_3_customer_revenue","label":"Top 3 Customer Revenue ($)","unit":"$","type":"number"},{"key":"total_revenue","label":"Total Revenue ($)","unit":"$","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":45,"thresholds":[{"max":20,"score":100},{"max":35,"score":85},{"max":50,"score":65},{"max":65,"score":40},{"max":80,"score":20},{"max":100,"score":5}]}'::jsonb,
    'customer_performance', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000012',
    'Compliance Completion',
    'compliance_completion',
    'Percentage of all required regulatory filings, certifications, and audits that are current.',
    'custom',
    '(completed_requirements / total_requirements) * 100',
    '{"inputs":[{"key":"completed_requirements","label":"Completed Requirements","unit":"items","type":"number"},{"key":"total_requirements","label":"Total Required Items","unit":"items","type":"number"}],"output_unit":"%","higher_is_better":true,"benchmark_p50":90,"thresholds":[{"min":98,"score":100},{"min":95,"score":85},{"min":90,"score":70},{"min":85,"score":50},{"min":80,"score":30},{"min":0,"score":10}]}'::jsonb,
    'compliance', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000013',
    'Benchmark Variance %',
    'benchmark_variance_pct',
    'How far a KPI score deviates from the industry benchmark median, expressed as a signed percentage.',
    'custom',
    '((actual_value - benchmark_value) / benchmark_value) * 100',
    '{"inputs":[{"key":"actual_value","label":"Actual KPI Value","unit":"","type":"number"},{"key":"benchmark_value","label":"Benchmark Median Value","unit":"","type":"number"}],"output_unit":"%","higher_is_better":null,"benchmark_p50":0}'::jsonb,
    'profitability_intelligence', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000014',
    'Freight Velocity Index',
    'freight_velocity_index',
    'Composite index: revenue miles per truck per day. Measures asset turn speed.',
    'composite',
    '(revenue_miles / trucks) / operating_days',
    '{"inputs":[{"key":"revenue_miles","label":"Revenue Miles (period)","unit":"miles","type":"number"},{"key":"trucks","label":"Revenue Trucks","unit":"units","type":"number"},{"key":"operating_days","label":"Operating Days","unit":"days","type":"number"}],"output_unit":"miles/truck/day","higher_is_better":true,"benchmark_p50":380,"thresholds":[{"min":480,"score":100},{"min":420,"score":85},{"min":360,"score":70},{"min":300,"score":50},{"min":240,"score":30},{"min":0,"score":10}]}'::jsonb,
    'profitability_intelligence', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000015',
    'Rate Pressure Index',
    'rate_pressure_index',
    'Measures rate erosion by comparing current average rate per mile to prior period.',
    'custom',
    '((current_rpm - prior_rpm) / prior_rpm) * 100',
    '{"inputs":[{"key":"current_rpm","label":"Current Rate Per Mile ($)","unit":"$/mile","type":"number"},{"key":"prior_rpm","label":"Prior Period Rate Per Mile ($)","unit":"$/mile","type":"number"}],"output_unit":"%","higher_is_better":true,"benchmark_p50":-2,"thresholds":[{"min":5,"score":100},{"min":2,"score":85},{"min":0,"score":70},{"min":-3,"score":50},{"min":-6,"score":30},{"min":-100,"score":10}]}'::jsonb,
    'profitability_intelligence', true, '1.0', true
  ),
  (
    'c1000000-0000-0000-0000-000000000016',
    'Fuel Pressure Index',
    'fuel_pressure_index',
    'Fuel cost per mile relative to rolling 90-day diesel average. Measures fuel exposure vs market.',
    'custom',
    '(fuel_cost_per_mile / avg_diesel_price) * 100',
    '{"inputs":[{"key":"fuel_cost_per_mile","label":"Fuel Cost Per Mile ($)","unit":"$/mile","type":"number"},{"key":"avg_diesel_price","label":"90-Day Avg Diesel Price ($/gal)","unit":"$/gal","type":"number"}],"output_unit":"%","higher_is_better":false,"benchmark_p50":100}'::jsonb,
    'profitability_intelligence', true, '1.0', true
  )
ON CONFLICT (id) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  expression  = EXCLUDED.expression,
  parameters  = EXCLUDED.parameters,
  category    = EXCLUDED.category,
  is_active   = EXCLUDED.is_active;

-- ================================================================
-- 2. Seed risk_rules (using valid hex UUIDs)
-- ================================================================
INSERT INTO risk_rules (id, name, description, rule_type, category, conditions, risk_level, action, applies_to_all_modes, is_active)
VALUES
  ('ca000001-0001-0000-0000-000000000001', 'Critical Operating Ratio', 'Operating ratio above 105% signals the carrier is losing money on operations', 'threshold', 'financial_health', '{"field":"operating_ratio","operator":"gt","value":105}'::jsonb, 'critical', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000002', 'High Operating Ratio', 'Operating ratio 97-105% indicates squeezed margins', 'range', 'financial_health', '{"field":"operating_ratio","operator":"between","min":97,"max":105}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000003', 'Negative Net Margin', 'Net profit margin below 0% means the business is unprofitable', 'threshold', 'financial_health', '{"field":"net_profit_margin","operator":"lt","value":0}'::jsonb, 'critical', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000004', 'High Fuel Cost Exposure', 'Fuel costs exceeding 30% of revenue signal significant margin risk', 'threshold', 'financial_health', '{"field":"fuel_cost_pct","operator":"gt","value":30}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000005', 'Excessive Maintenance Cost', 'Maintenance costs above 14% of revenue indicate aging fleet or deferred maintenance', 'threshold', 'fleet_management', '{"field":"maintenance_cost_pct","operator":"gt","value":14}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000006', 'Low On-Time Performance', 'On-time delivery below 90% risks customer loss and SLA penalties', 'threshold', 'operations', '{"field":"on_time_performance","operator":"lt","value":90}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000007', 'Critical On-Time Performance', 'On-time delivery below 80% is a business-threatening service failure', 'threshold', 'operations', '{"field":"on_time_performance","operator":"lt","value":80}'::jsonb, 'critical', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000008', 'High Empty Mile Rate', 'Empty miles above 35% indicate poor load planning and network inefficiency', 'threshold', 'operations', '{"field":"empty_mile_pct","operator":"gt","value":35}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000009', 'Excessive Vehicle Downtime', 'Unplanned downtime above 12% signals fleet reliability problems', 'threshold', 'fleet_management', '{"field":"downtime_pct","operator":"gt","value":12}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-00000000000a', 'Low Vehicle Utilization', 'Fleet utilization below 55% indicates overcapacity or demand decline', 'threshold', 'operations', '{"field":"vehicle_utilization","operator":"lt","value":55}'::jsonb, 'medium', 'flag', true, true),
  ('ca000001-0001-0000-0000-00000000000b', 'FMCSA Unsatisfactory Rating', 'Unsatisfactory FMCSA safety rating is the most severe regulatory risk', 'boolean', 'safety', '{"field":"fmcsa_rating","operator":"eq","value":"unsatisfactory"}'::jsonb, 'critical', 'block', true, true),
  ('ca000001-0001-0000-0000-00000000000c', 'FMCSA Conditional Rating', 'Conditional rating indicates known safety deficiencies requiring remediation', 'boolean', 'safety', '{"field":"fmcsa_rating","operator":"eq","value":"conditional"}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-00000000000d', 'High Accident Rate', 'More than 6 preventable accidents per 12 months signals systemic safety failure', 'threshold', 'safety', '{"field":"accidents_12mo","operator":"gt","value":6}'::jsonb, 'critical', 'alert', true, true),
  ('ca000001-0001-0000-0000-00000000000e', 'High Violation Count', 'More than 10 violations in 12 months indicates compliance culture gaps', 'threshold', 'safety', '{"field":"violations_12mo","operator":"gt","value":10}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-00000000000f', 'Non-ELD Compliant', 'Operating without ELD compliance is a federal violation', 'boolean', 'compliance', '{"field":"eld_compliant","operator":"eq","value":false}'::jsonb, 'critical', 'block', true, true),
  ('ca000001-0001-0000-0000-000000000010', 'Filings Not Current', 'Outstanding regulatory filings create immediate compliance liability', 'boolean', 'compliance', '{"field":"filings_current","operator":"eq","value":false}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000011', 'Low Compliance Completion', 'Compliance completion below 85% leaves the carrier exposed to violations', 'threshold', 'compliance', '{"field":"compliance_completion","operator":"lt","value":85}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000012', 'Critical Driver Turnover', 'Driver turnover above 100% annually creates operational instability', 'threshold', 'workforce', '{"field":"driver_turnover","operator":"gt","value":100}'::jsonb, 'critical', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000013', 'High Driver Turnover', 'Driver turnover above 70% signals workforce retention problems', 'threshold', 'workforce', '{"field":"driver_turnover","operator":"gt","value":70}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000014', 'Critical Customer Concentration', 'Top 3 customers represent more than 70% of revenue — existential concentration risk', 'threshold', 'customer_performance', '{"field":"customer_concentration","operator":"gt","value":70}'::jsonb, 'critical', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000015', 'High Customer Concentration', 'Top 3 customers represent more than 50% of revenue — significant concentration risk', 'threshold', 'customer_performance', '{"field":"customer_concentration","operator":"gt","value":50}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000016', 'Low Customer Retention', 'Customer retention rate below 80% signals service quality or relationship issues', 'threshold', 'customer_performance', '{"field":"customer_retention_rate","operator":"lt","value":80}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000017', 'Severe Rate Pressure', 'Rate per mile declining more than 6% indicates pricing power erosion', 'threshold', 'profitability_intelligence', '{"field":"rate_pressure_index","operator":"lt","value":-6}'::jsonb, 'high', 'alert', true, true),
  ('ca000001-0001-0000-0000-000000000018', 'Low Freight Velocity', 'Freight velocity below 300 miles/truck/day signals asset underutilization', 'threshold', 'profitability_intelligence', '{"field":"freight_velocity_index","operator":"lt","value":300}'::jsonb, 'medium', 'flag', true, true),
  ('ca000001-0001-0000-0000-000000000019', 'Negative Benchmark Variance', 'KPI more than 15% below industry benchmark median warrants immediate review', 'threshold', 'profitability_intelligence', '{"field":"benchmark_variance_pct","operator":"lt","value":-15}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-00000000001a', 'No Business Continuity Plan', 'Operating without a documented BCP is a critical resilience gap', 'boolean', 'business_resilience', '{"field":"has_bcp","operator":"eq","value":false}'::jsonb, 'medium', 'flag', true, true),
  ('ca000001-0001-0000-0000-00000000001b', 'No Cyber Security Controls', 'Absence of cybersecurity measures exposes company to ransomware and data breach', 'boolean', 'business_resilience', '{"field":"has_cybersecurity","operator":"eq","value":false}'::jsonb, 'high', 'flag', true, true),
  ('ca000001-0001-0000-0000-00000000001c', 'Low Cash Reserves', 'Less than 1 month operating reserves creates existential liquidity risk', 'threshold', 'business_resilience', '{"field":"operating_reserves_months","operator":"lt","value":1}'::jsonb, 'critical', 'alert', true, true)
ON CONFLICT (id) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  conditions  = EXCLUDED.conditions,
  risk_level  = EXCLUDED.risk_level,
  action      = EXCLUDED.action,
  is_active   = EXCLUDED.is_active;
