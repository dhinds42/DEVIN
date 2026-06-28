-- Fix energy_basis check to include per_ton (marine fuels), then reseed factors

ALTER TABLE fuel_energy_factors
  DROP CONSTRAINT IF EXISTS fuel_energy_factors_energy_basis_check;

ALTER TABLE fuel_energy_factors
  ADD CONSTRAINT fuel_energy_factors_energy_basis_check
  CHECK (energy_basis IN ('per_gallon','per_liter','per_kg','per_mmbtu','per_kwh','per_therm','per_ton'));

INSERT INTO fuel_energy_factors (
  fuel_type, region, energy_basis, lhv_value, hhv_value, unit, source_name, source_version, effective_year
) VALUES
  ('diesel',           'USA',    'per_gallon', 128450, 137381, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('biodiesel_b100',   'USA',    'per_gallon', 119550, 127960, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('renewable_diesel', 'USA',    'per_gallon', 128100, 136900, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('gasoline',         'USA',    'per_gallon', 116090, 125000, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('e85',              'USA',    'per_gallon',  80460,  84530, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('cng',              'USA',    'per_therm',   91452, 102400, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('lng',              'USA',    'per_gallon',  84411,  91330, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('propane',          'USA',    'per_gallon',  84250,  91330, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('hydrogen',         'USA',    'per_kg',      51218,  60820, 'BTU', 'Argonne GREET',  '2023', 2023),
  ('electricity',      'USA',    'per_kwh',      3412,   3412, 'BTU', 'EPA eGRID',      '2022', 2022),
  ('jet_fuel',         'USA',    'per_gallon', 119000, 127516, 'BTU', 'IPCC',           '2021', 2021),
  ('bunker_fuel_hfo',  'GLOBAL', 'per_ton',     40200,  42200, 'MJ',  'IMO / IPCC',    '2021', 2021),
  ('vlsfo',            'GLOBAL', 'per_ton',     40600,  42600, 'MJ',  'IMO / IPCC',    '2021', 2021),
  ('mgo',              'GLOBAL', 'per_ton',     42700,  44800, 'MJ',  'IMO / IPCC',    '2021', 2021);

INSERT INTO fuel_emission_factors (
  fuel_type, region, co2_factor, ch4_factor, n2o_factor, nox_factor, pm_factor,
  tank_to_wheel_flag, well_to_wheel_flag, source_name, source_version, effective_year, unit_basis
) VALUES
  ('diesel',           'USA',    10.180, 0.000530, 0.000530, 0.001620, 0.0000320, true,  false, 'EPA MOVES',     '2014b', 2023, 'per_gallon'),
  ('diesel',           'USA',    13.310, 0.000680, 0.000640, 0.001950, 0.0000390, false, true,  'Argonne GREET', '2023',  2023, 'per_gallon'),
  ('renewable_diesel', 'USA',     2.640, 0.000200, 0.000180, 0.001540, 0.0000280, true,  false, 'Argonne GREET', '2023',  2023, 'per_gallon'),
  ('biodiesel_b100',   'USA',     0.000, 0.001200, 0.001200, 0.001410, 0.0000290, true,  false, 'Argonne GREET', '2023',  2023, 'per_gallon'),
  ('gasoline',         'USA',     8.780, 0.000530, 0.000530, 0.001020, 0.0000180, true,  false, 'EPA MOVES',     '2014b', 2023, 'per_gallon'),
  ('cng',              'USA',     5.670, 0.001800, 0.000530, 0.000820, 0.0000050, true,  false, 'EPA MOVES',     '2014b', 2023, 'per_therm'),
  ('lng',              'USA',     4.500, 0.001200, 0.000420, 0.000700, 0.0000040, true,  false, 'Argonne GREET', '2023',  2023, 'per_gallon'),
  ('hydrogen_green',   'USA',     0.000, 0.000000, 0.000000, 0.000080, 0.0000010, true,  false, 'Argonne GREET', '2023',  2023, 'per_kg'),
  ('electricity',      'USA',     0.386, 0.000005, 0.000007, 0.000210, 0.0000030, true,  false, 'EPA eGRID',     '2022',  2022, 'per_kwh'),
  ('jet_fuel',         'GLOBAL',  9.520, 0.000480, 0.000480, 0.001900, 0.0000120, true,  false, 'IPCC',          '2021',  2021, 'per_gallon'),
  ('bunker_fuel_hfo',  'GLOBAL',  3.114, 0.000060, 0.000060, 0.087000, 0.0001800, true,  false, 'IMO / IPCC',    '2020',  2020, 'per_ton'),
  ('vlsfo',            'GLOBAL',  3.151, 0.000060, 0.000060, 0.078000, 0.0001400, true,  false, 'IMO / IPCC',    '2020',  2020, 'per_ton');
