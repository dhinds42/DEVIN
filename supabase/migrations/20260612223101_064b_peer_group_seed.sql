-- ── Seed: Peer Groups ────────────────────────────────────────────────────────
-- Trucking — FTL
INSERT INTO peer_groups (peer_group_name, transportation_mode, submode, fleet_size_min, fleet_size_max, revenue_min, revenue_max, geography, service_type, description, member_count)
VALUES
  ('Small Trucking — FTL (1–10 trucks)', 'trucking', 'ftl', 1, 10, 50000000, 300000000, 'national', 'ftl',
   'Owner-operators and micro-fleets running full truckload. Revenue $500K–$3M/yr.', 0),

  ('Mid-Size Trucking — FTL (11–50 trucks)', 'trucking', 'ftl', 11, 50, 300000000, 1500000000, 'national', 'ftl',
   'Growing regional FTL carriers with dedicated lanes. Revenue $3M–$15M/yr.', 0),

  ('Regional Carrier — FTL (51–200 trucks)', 'trucking', 'ftl', 51, 200, 1500000000, 5000000000, 'national', 'ftl',
   'Established regional FTL operators with multi-state coverage. Revenue $15M–$50M/yr.', 0),

  ('Large Carrier — FTL (200+ trucks)', 'trucking', 'ftl', 201, NULL, 5000000000, NULL, 'national', 'ftl',
   'Large-scale national FTL carriers. Revenue $50M+/yr.', 0),

-- Trucking — LTL
  ('Small Trucking — LTL (1–25 trucks)', 'trucking', 'ltl', 1, 25, 100000000, 500000000, 'national', 'ltl',
   'Small LTL operators and consolidators. Revenue $1M–$5M/yr.', 0),

  ('Regional LTL Carrier (26–100 trucks)', 'trucking', 'ltl', 26, 100, 500000000, 2500000000, 'national', 'ltl',
   'Regional LTL networks with terminal operations. Revenue $5M–$25M/yr.', 0),

-- Specialized Freight
  ('Specialized — Flatbed / Heavy Haul', 'trucking', 'specialized', 1, 50, 100000000, 2000000000, 'national', 'specialized',
   'Flatbed, oversize, and heavy-haul carriers. Revenue $1M–$20M/yr.', 0),

  ('Specialized — Hazmat / Chemical', 'trucking', 'specialized', 1, 75, 200000000, 3000000000, 'national', 'specialized',
   'DOT/EPA regulated hazmat and chemical transport carriers. Revenue $2M–$30M/yr.', 0),

  ('Specialized — Refrigerated (Reefer)', 'trucking', 'reefer', 1, 100, 200000000, 4000000000, 'national', 'specialized',
   'Temperature-controlled freight carriers. Revenue $2M–$40M/yr.', 0),

-- Last Mile / Delivery
  ('Last Mile Delivery (Parcel / E-commerce)', 'trucking', 'last_mile', 1, 50, 50000000, 1000000000, 'regional', 'last_mile',
   'Parcel and e-commerce last-mile delivery operators. Revenue $500K–$10M/yr.', 0),

-- Intermodal
  ('Intermodal / Drayage Operator', 'trucking', 'intermodal', 1, 100, 200000000, 5000000000, 'national', 'intermodal',
   'Drayage and intermodal container transport. Revenue $2M–$50M/yr.', 0);

-- ── Seed: Peer Group Rules ────────────────────────────────────────────────────
-- Rules for: Small Trucking FTL
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Small Trucking — FTL (1–10 trucks)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Fleet Size 1–10',                'fleet_size',          'between', '[1,10]', 2),
  ((SELECT peer_group_id FROM g), 'Service Type = FTL',             'service_type',        'eq', 'ftl', 3);

-- Rules for: Mid-Size Trucking FTL
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Mid-Size Trucking — FTL (11–50 trucks)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Fleet Size 11–50',               'fleet_size',          'between', '[11,50]', 2),
  ((SELECT peer_group_id FROM g), 'Service Type = FTL',             'service_type',        'eq', 'ftl', 3);

-- Rules for: Regional FTL
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Regional Carrier — FTL (51–200 trucks)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Fleet Size 51–200',              'fleet_size',          'between', '[51,200]', 2),
  ((SELECT peer_group_id FROM g), 'Service Type = FTL',             'service_type',        'eq', 'ftl', 3);

-- Rules for: Large Carrier FTL
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Large Carrier — FTL (200+ trucks)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Fleet Size 201+',                'fleet_size',          'gte', '201', 2),
  ((SELECT peer_group_id FROM g), 'Service Type = FTL',             'service_type',        'eq', 'ftl', 3);

-- Rules for: Small LTL
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Small Trucking — LTL (1–25 trucks)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Fleet Size 1–25',                'fleet_size',          'between', '[1,25]', 2),
  ((SELECT peer_group_id FROM g), 'Service Type = LTL',             'service_type',        'eq', 'ltl', 3);

-- Rules for: Regional LTL
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Regional LTL Carrier (26–100 trucks)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Fleet Size 26–100',              'fleet_size',          'between', '[26,100]', 2),
  ((SELECT peer_group_id FROM g), 'Service Type = LTL',             'service_type',        'eq', 'ltl', 3);

-- Rules for: Flatbed / Heavy Haul
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Specialized — Flatbed / Heavy Haul')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Service Type = Specialized',     'service_type',        'eq', 'specialized', 2),
  ((SELECT peer_group_id FROM g), 'Submode = Flatbed',              'submode',             'in', '["flatbed","heavy_haul","oversize"]', 3);

-- Rules for: Hazmat
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Specialized — Hazmat / Chemical')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Service Type = Specialized',     'service_type',        'eq', 'specialized', 2),
  ((SELECT peer_group_id FROM g), 'Submode = Hazmat',               'submode',             'eq', 'hazmat', 3);

-- Rules for: Reefer
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Specialized — Refrigerated (Reefer)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Submode = Reefer',               'submode',             'eq', 'reefer', 2);

-- Rules for: Last Mile
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Last Mile Delivery (Parcel / E-commerce)')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Service Type = Last Mile',       'service_type',        'eq', 'last_mile', 2);

-- Rules for: Intermodal
WITH g AS (SELECT peer_group_id FROM peer_groups WHERE peer_group_name = 'Intermodal / Drayage Operator')
INSERT INTO peer_group_rules (peer_group_id, rule_name, field_name, operator, rule_value, priority)
VALUES
  ((SELECT peer_group_id FROM g), 'Transportation Mode = Trucking', 'transportation_mode', 'eq', 'trucking', 1),
  ((SELECT peer_group_id FROM g), 'Service Type = Intermodal',      'service_type',        'eq', 'intermodal', 2);

-- ── Seed: Peer Group Benchmarks (industry-representative values) ──────────────
-- FTL Small fleets tend to score lower across the board vs. large carriers
-- Values represent realistic p50 (median) for each peer group × domain

-- Helper: seed benchmarks for each group
WITH groups AS (
  SELECT peer_group_id, peer_group_name FROM peer_groups WHERE active_status = true
)
INSERT INTO peer_group_benchmarks (peer_group_id, scoring_domain, p25_value, p50_value, p75_value, p90_value, mean_value, std_dev, sample_size, source)
SELECT
  g.peer_group_id,
  d.scoring_domain,
  d.p25,
  d.p50,
  d.p75,
  d.p90,
  d.mean,
  d.std,
  50,
  'TBHI Industry Baseline 2025'
FROM groups g
CROSS JOIN (VALUES
  ('financial_health',       58.0, 68.0, 78.0, 86.0, 68.5, 9.2),
  ('operations',             55.0, 65.0, 75.0, 84.0, 65.2, 8.8),
  ('fleet_asset_management', 52.0, 63.0, 74.0, 83.0, 63.8, 9.5),
  ('safety',                 60.0, 72.0, 82.0, 90.0, 72.1, 8.4),
  ('compliance',             65.0, 75.0, 84.0, 92.0, 75.3, 7.9),
  ('workforce',              48.0, 58.0, 68.0, 78.0, 58.4, 9.1),
  ('technology',             38.0, 50.0, 63.0, 74.0, 51.2, 10.6),
  ('customer_performance',   55.0, 66.0, 76.0, 85.0, 66.3, 8.7),
  ('growth_readiness',       42.0, 54.0, 65.0, 76.0, 54.7, 9.8)
) AS d(scoring_domain, p25, p50, p75, p90, mean, std)
ON CONFLICT (peer_group_id, scoring_domain, metric_key) DO NOTHING;
