INSERT INTO formula_library (name, slug, description, formula_type, expression, category, is_active)
VALUES
  ('Crash Rate',                     'crash_rate',                    'Total crashes per unit of exposure',                            'custom',   'crash_count / exposure_value',                                                                           'Safety',     true),
  ('Fatal Crash Rate',               'fatal_crash_rate',              'Fatal crashes per unit of exposure',                            'custom',   'fatal_crash_count / exposure_value',                                                                     'Safety',     true),
  ('Injury Crash Rate',              'injury_crash_rate',             'Injury-producing crashes per unit of exposure',                 'custom',   'injury_crash_count / exposure_value',                                                                    'Safety',     true),
  ('Vehicle OOS Rate',               'vehicle_oos_rate',              'Percentage of vehicle inspections resulting in out-of-service', 'custom',   'vehicle_oos_insp_total / vehicle_insp_total',                                                            'Compliance', true),
  ('Driver OOS Rate',                'driver_oos_rate',               'Percentage of driver inspections resulting in out-of-service',  'custom',   'driver_oos_insp_total / driver_insp_total',                                                              'Compliance', true),
  ('HOS Violation Rate',             'hos_violation_rate',            'Hours-of-service violations per driver inspection',             'custom',   'hos_driv_insp_w_viol / driver_insp_total',                                                               'Compliance', true),
  ('Unsafe Driving Violation Rate',  'unsafe_driving_violation_rate', 'Unsafe driving violations per driver inspection',               'custom',   'unsafe_driv_insp_w_viol / driver_insp_total',                                                            'Compliance', true),
  ('Veh Maintenance Violation Rate', 'veh_maint_violation_rate',      'Vehicle maintenance violations per vehicle inspection',         'custom',   'veh_maint_insp_w_viol / vehicle_insp_total',                                                             'Compliance', true),
  ('FMCSA Overall Risk Score',       'fmcsa_risk_score',              'Weighted composite FMCSA risk score (0–100, lower is safer)',   'composite','(0.30*crash_rate_norm + 0.20*vehicle_oos_rate + 0.15*driver_oos_rate + 0.10*hos_violation_rate + 0.10*unsafe_driving_violation_rate + 0.08*veh_maint_violation_rate + 0.07*veh_maint_measure)', 'Safety', true)
ON CONFLICT (slug) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  expression  = EXCLUDED.expression,
  updated_at  = now();
