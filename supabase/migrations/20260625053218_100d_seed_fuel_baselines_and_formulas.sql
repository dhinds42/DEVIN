-- ── Seed fuel_baselines (ATRI / EPA SmartWay / Argonne GREET basis) ──────────
INSERT INTO fuel_baselines (
  vehicle_class, powertrain_class, fuel_type, route_category, season,
  metric_name, p50_value, p75_value, p80_value, p90_value, unit, source_name, confidence_score, effective_year
) VALUES

-- Class 8 Tractor-Trailer — Diesel Long Haul
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'long_haul', 'annual',
 'fuel_intensity',   0.1580, 0.1720, 0.1780, 0.1950, 'gal/mile', 'ATRI / EPA SmartWay', 9.5, 2023),
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'long_haul', 'annual',
 'energy_intensity', 0.0203, 0.0221, 0.0229, 0.0251, 'MMBtu/mile', 'Argonne GREET', 9.0, 2023),
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'long_haul', 'annual',
 'co2_intensity',    1.608,  1.750,  1.813,  1.988,  'kg CO2/mile', 'EPA MOVES / ATRI', 9.0, 2023),
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'long_haul', 'annual',
 'fuel_cost_per_mile', 0.595, 0.648, 0.671, 0.736, '$/mile', 'ATRI', 9.5, 2023),

-- Class 8 Tractor-Trailer — Regional
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'regional', 'annual',
 'fuel_intensity',   0.1720, 0.1880, 0.1950, 0.2150, 'gal/mile', 'ATRI / EPA SmartWay', 9.0, 2023),
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'regional', 'annual',
 'energy_intensity', 0.0221, 0.0241, 0.0251, 0.0276, 'MMBtu/mile', 'Argonne GREET', 8.5, 2023),
('Class 8 Tractor-Trailer', 'diesel', 'diesel', 'regional', 'annual',
 'co2_intensity',    1.752,  1.914,  1.987,  2.191,  'kg CO2/mile', 'EPA MOVES', 8.5, 2023),

-- Class 6-7 Medium-Duty Truck — Diesel
('Class 6-7 Medium-Duty Truck', 'diesel', 'diesel', 'regional', 'annual',
 'fuel_intensity',   0.1200, 0.1350, 0.1400, 0.1580, 'gal/mile', 'EPA SmartWay', 8.5, 2023),
('Class 6-7 Medium-Duty Truck', 'diesel', 'diesel', 'regional', 'annual',
 'energy_intensity', 0.0154, 0.0173, 0.0180, 0.0203, 'MMBtu/mile', 'Argonne GREET', 8.0, 2023),
('Class 6-7 Medium-Duty Truck', 'diesel', 'diesel', 'regional', 'annual',
 'co2_intensity',    1.222,  1.374,  1.425,  1.609,  'kg CO2/mile', 'EPA MOVES', 8.0, 2023),

-- Class 6-7 Medium-Duty Truck — Local
('Class 6-7 Medium-Duty Truck', 'diesel', 'diesel', 'local', 'annual',
 'fuel_intensity',   0.1300, 0.1480, 0.1550, 0.1750, 'gal/mile', 'EPA SmartWay', 8.0, 2023),
('Class 6-7 Medium-Duty Truck', 'diesel', 'diesel', 'local', 'annual',
 'co2_intensity',    1.325,  1.508,  1.580,  1.784,  'kg CO2/mile', 'EPA MOVES', 8.0, 2023),

-- Cargo Van — Last Mile
('Cargo Van', 'gasoline', 'gasoline', 'local', 'annual',
 'fuel_intensity',   0.0750, 0.0890, 0.0940, 0.1100, 'gal/mile', 'EPA SmartWay', 8.0, 2023),
('Cargo Van', 'gasoline', 'gasoline', 'local', 'annual',
 'co2_intensity',    0.659,  0.782,  0.826,  0.967,  'kg CO2/mile', 'EPA MOVES', 8.0, 2023),

-- Class 8 CNG Tractor
('Class 8 Tractor-Trailer', 'natural_gas', 'cng', 'regional', 'annual',
 'fuel_intensity',   0.1720, 0.1900, 0.1970, 0.2180, 'GGE/mile', 'DOE / Argonne GREET', 8.0, 2023),
('Class 8 Tractor-Trailer', 'natural_gas', 'cng', 'regional', 'annual',
 'co2_intensity',    0.980,  1.082,  1.122,  1.240,  'kg CO2/mile', 'Argonne GREET', 8.0, 2023),

-- Class 8 BEV Truck
('Class 8 Electric Semi', 'electric', 'electricity', 'regional', 'annual',
 'energy_intensity', 0.0062, 0.0075, 0.0081, 0.0098, 'kWh/mile', 'Argonne GREET', 7.5, 2023),
('Class 8 Electric Semi', 'electric', 'electricity', 'regional', 'annual',
 'co2_intensity',    0.250,  0.302,  0.326,  0.395,  'kg CO2/mile', 'EPA eGRID 2022', 7.5, 2023),

-- Transit Bus — Diesel
('Transit Bus', 'diesel', 'diesel', 'urban', 'annual',
 'fuel_intensity',   0.3200, 0.3750, 0.3950, 0.4550, 'gal/mile', 'FTA NTD', 8.5, 2023),
('Transit Bus', 'diesel', 'diesel', 'urban', 'annual',
 'co2_intensity',    3.260,  3.821,  4.025,  4.634,  'kg CO2/mile', 'EPA MOVES', 8.0, 2023),

-- School Bus — Diesel
('School Bus', 'diesel', 'diesel', 'local', 'annual',
 'fuel_intensity',   0.1500, 0.1720, 0.1800, 0.2050, 'gal/mile', 'EPA', 7.5, 2023),
('School Bus', 'diesel', 'diesel', 'local', 'annual',
 'co2_intensity',    1.529,  1.752,  1.835,  2.089,  'kg CO2/mile', 'EPA MOVES', 7.5, 2023);


-- ── Add fuel & emissions formulas to formula_library ─────────────────────────

INSERT INTO formula_library (
  name, slug, category, description, expression, parameters, is_active
) VALUES

('Fuel Intensity',
 'fuel_intensity',
 'fuel_emissions',
 'Total fuel used divided by total miles traveled. Aggregate numerator and denominator before dividing.',
 'total_gallons_used / total_miles_traveled',
 '{
   "inputs": [
     {"key":"total_gallons_used","label":"Total Gallons Used","unit":"gal","type":"number"},
     {"key":"total_miles_traveled","label":"Total Miles Traveled","unit":"miles","type":"number"}
   ],
   "output_unit": "gal/mile",
   "higher_is_better": false,
   "aggregation_rule": "sum_numerator_sum_denominator",
   "benchmark_p50": 0.158,
   "benchmark_p75": 0.178,
   "benchmark_p90": 0.195,
   "thresholds": [
     {"max":0.14,"score":100},{"max":0.16,"score":85},{"max":0.18,"score":70},
     {"max":0.20,"score":50},{"max":0.22,"score":30},{"max":999,"score":10}
   ],
   "modes": ["fuel_only","fuel_co2","fuel_co2_nox_pm"],
   "confidence_labels": {"high":">=90% data coverage","medium":"70-89%","low":"<70%","estimated":"modeled"}
 }'::jsonb, true),

('Energy Intensity',
 'energy_intensity',
 'fuel_emissions',
 'Total energy used (MMBtu) divided by total miles traveled.',
 'total_energy_mmbtu / total_miles_traveled',
 '{
   "inputs": [
     {"key":"total_energy_mmbtu","label":"Total Energy (MMBtu)","unit":"MMBtu","type":"number"},
     {"key":"total_miles_traveled","label":"Total Miles Traveled","unit":"miles","type":"number"}
   ],
   "output_unit": "MMBtu/mile",
   "higher_is_better": false,
   "aggregation_rule": "sum_numerator_sum_denominator",
   "benchmark_p50": 0.0203,
   "benchmark_p75": 0.0229,
   "benchmark_p90": 0.0251,
   "thresholds": [
     {"max":0.018,"score":100},{"max":0.020,"score":85},{"max":0.023,"score":70},
     {"max":0.026,"score":50},{"max":0.030,"score":30},{"max":999,"score":10}
   ],
   "modes": ["fuel_only","fuel_co2","fuel_co2_nox_pm"]
 }'::jsonb, true),

('CO2 Intensity',
 'co2_intensity',
 'fuel_emissions',
 'Total CO2 emissions divided by total miles traveled. Uses emission factors from fuel_emission_factors table.',
 '(total_gallons_used * co2_factor_kg_per_gal) / total_miles_traveled',
 '{
   "inputs": [
     {"key":"total_gallons_used","label":"Total Gallons Used","unit":"gal","type":"number"},
     {"key":"co2_factor_kg_per_gal","label":"CO2 Emission Factor","unit":"kg CO2/gal","type":"factor","default":10.18},
     {"key":"total_miles_traveled","label":"Total Miles Traveled","unit":"miles","type":"number"}
   ],
   "output_unit": "kg CO2/mile",
   "higher_is_better": false,
   "aggregation_rule": "sum_numerator_sum_denominator",
   "benchmark_p50": 1.608,
   "benchmark_p75": 1.813,
   "benchmark_p90": 1.988,
   "thresholds": [
     {"max":1.4,"score":100},{"max":1.6,"score":85},{"max":1.8,"score":70},
     {"max":2.0,"score":50},{"max":2.2,"score":30},{"max":999,"score":10}
   ],
   "modes": ["fuel_co2","fuel_co2_nox_pm"]
 }'::jsonb, true),

('NOx Proxy',
 'nox_proxy',
 'fuel_emissions',
 'Estimated NOx emissions per mile using NOx emission factor multiplied by fuel used.',
 'nox_factor_kg_per_gal * (total_gallons_used / total_miles_traveled)',
 '{
   "inputs": [
     {"key":"nox_factor_kg_per_gal","label":"NOx Emission Factor","unit":"kg NOx/gal","type":"factor","default":0.00162},
     {"key":"total_gallons_used","label":"Total Gallons Used","unit":"gal","type":"number"},
     {"key":"total_miles_traveled","label":"Total Miles Traveled","unit":"miles","type":"number"}
   ],
   "output_unit": "kg NOx/mile",
   "higher_is_better": false,
   "aggregation_rule": "factor_applied_to_intensity",
   "benchmark_p50": 0.000256,
   "benchmark_p75": 0.000305,
   "benchmark_p90": 0.000380,
   "modes": ["fuel_co2_nox_pm"]
 }'::jsonb, true),

('PM Proxy',
 'pm_proxy',
 'fuel_emissions',
 'Estimated PM2.5 emissions per mile using PM emission factor multiplied by fuel used.',
 'pm_factor_kg_per_gal * (total_gallons_used / total_miles_traveled)',
 '{
   "inputs": [
     {"key":"pm_factor_kg_per_gal","label":"PM Emission Factor","unit":"kg PM/gal","type":"factor","default":0.0000320},
     {"key":"total_gallons_used","label":"Total Gallons Used","unit":"gal","type":"number"},
     {"key":"total_miles_traveled","label":"Total Miles Traveled","unit":"miles","type":"number"}
   ],
   "output_unit": "kg PM/mile",
   "higher_is_better": false,
   "aggregation_rule": "factor_applied_to_intensity",
   "benchmark_p50": 0.0000051,
   "benchmark_p75": 0.0000061,
   "benchmark_p90": 0.0000076,
   "modes": ["fuel_co2_nox_pm"]
 }'::jsonb, true),

('Fuel Cost Per Mile',
 'fuel_cost_per_mile',
 'fuel_emissions',
 'Total fuel cost divided by total miles traveled.',
 'total_fuel_cost_usd / total_miles_traveled',
 '{
   "inputs": [
     {"key":"total_fuel_cost_usd","label":"Total Fuel Cost ($)","unit":"$","type":"number"},
     {"key":"total_miles_traveled","label":"Total Miles Traveled","unit":"miles","type":"number"}
   ],
   "output_unit": "$/mile",
   "higher_is_better": false,
   "aggregation_rule": "sum_numerator_sum_denominator",
   "benchmark_p50": 0.595,
   "benchmark_p75": 0.671,
   "benchmark_p90": 0.736,
   "thresholds": [
     {"max":0.50,"score":100},{"max":0.60,"score":85},{"max":0.67,"score":70},
     {"max":0.74,"score":50},{"max":0.82,"score":30},{"max":999,"score":10}
   ],
   "modes": ["fuel_only","fuel_co2","fuel_co2_nox_pm"]
 }'::jsonb, true),

('Fuel Variance',
 'fuel_variance',
 'fuel_emissions',
 'Client fuel intensity minus benchmark P50 fuel intensity. Negative = outperforming benchmark.',
 'client_fuel_intensity - benchmark_p50_fuel_intensity',
 '{
   "inputs": [
     {"key":"client_fuel_intensity","label":"Client Fuel Intensity (gal/mile)","unit":"gal/mile","type":"number"},
     {"key":"benchmark_p50_fuel_intensity","label":"Benchmark P50 (gal/mile)","unit":"gal/mile","type":"benchmark"}
   ],
   "output_unit": "gal/mile delta",
   "higher_is_better": false,
   "benchmark_p50": 0.0,
   "modes": ["fuel_only","fuel_co2","fuel_co2_nox_pm"]
 }'::jsonb, true),

('Fuel Score',
 'fuel_score',
 'fuel_emissions',
 'Normalized score 0–100 based on fuel intensity vs benchmark. Uses lookup against p50/p75/p80/p90 thresholds.',
 '100 - clamp(((client_fuel_intensity - benchmark_p50) / benchmark_p50) * 100, 0, 90)',
 '{
   "inputs": [
     {"key":"client_fuel_intensity","label":"Client Fuel Intensity (gal/mile)","unit":"gal/mile","type":"number"},
     {"key":"benchmark_p50","label":"Benchmark P50","unit":"gal/mile","type":"benchmark"},
     {"key":"benchmark_p90","label":"Benchmark P90","unit":"gal/mile","type":"benchmark"}
   ],
   "output_unit": "score (0–100)",
   "higher_is_better": true,
   "benchmark_p50": 75.0,
   "modes": ["fuel_only","fuel_co2","fuel_co2_nox_pm"]
 }'::jsonb, true),

('Composite Fuel & Emissions Score',
 'composite_fuel_emissions_score',
 'fuel_emissions',
 'Weighted geometric mean of enabled sub-scores: Fuel Score, CO2 Score, NOx Score, PM Score. Disabled metrics auto-renormalize weights.',
 'exp((w_fuel*ln(fuel_score) + w_co2*ln(co2_score) + w_nox*ln(nox_score) + w_pm*ln(pm_score)) / (w_fuel+w_co2+w_nox+w_pm))',
 '{
   "inputs": [
     {"key":"fuel_score","label":"Fuel Score","unit":"0-100","type":"number","weight":0.45,"enabled":true},
     {"key":"co2_score","label":"CO2 Score","unit":"0-100","type":"number","weight":0.30,"enabled":true},
     {"key":"nox_score","label":"NOx Score","unit":"0-100","type":"number","weight":0.15,"enabled":true},
     {"key":"pm_score","label":"PM Score","unit":"0-100","type":"number","weight":0.10,"enabled":true}
   ],
   "output_unit": "score (0–100)",
   "higher_is_better": true,
   "weight_renormalization": true,
   "disabled_metric_behavior": "remove_and_renormalize",
   "supported_modes": {
     "fuel_only":      {"enabled_metrics":["fuel_score"]},
     "fuel_co2":       {"enabled_metrics":["fuel_score","co2_score"]},
     "fuel_co2_nox_pm":{"enabled_metrics":["fuel_score","co2_score","nox_score","pm_score"]}
   },
   "benchmark_p50": 72.0,
   "benchmark_p75": 82.0,
   "benchmark_p90": 91.0
 }'::jsonb, true)

ON CONFLICT (slug) DO UPDATE SET
  description = EXCLUDED.description,
  expression  = EXCLUDED.expression,
  parameters  = EXCLUDED.parameters,
  updated_at  = now();

-- ── Add formula_weights for fuel_emissions formulas ───────────────────────────
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 2.5, true FROM formula_library WHERE slug = 'fuel_intensity'                  AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 1.5, true FROM formula_library WHERE slug = 'energy_intensity'                AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 2.0, true FROM formula_library WHERE slug = 'co2_intensity'                   AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 0.8, true FROM formula_library WHERE slug = 'nox_proxy'                       AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 0.7, true FROM formula_library WHERE slug = 'pm_proxy'                        AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 2.0, true FROM formula_library WHERE slug = 'fuel_cost_per_mile'              AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 0.5, true FROM formula_library WHERE slug = 'fuel_variance'                   AND is_active = true ON CONFLICT DO NOTHING;
INSERT INTO formula_weights (formula_id, category, weight, is_active)
SELECT id, 'fuel_emissions', 3.5, true FROM formula_library WHERE slug = 'composite_fuel_emissions_score'  AND is_active = true ON CONFLICT DO NOTHING;
