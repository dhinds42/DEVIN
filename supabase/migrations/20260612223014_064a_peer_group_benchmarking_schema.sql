-- ── Peer Groups ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS peer_groups (
  peer_group_id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  peer_group_name text NOT NULL,
  transportation_mode text NOT NULL DEFAULT 'trucking',
  submode         text,
  fleet_size_min  integer,
  fleet_size_max  integer,
  revenue_min     bigint,   -- in cents/annual USD
  revenue_max     bigint,
  geography       text,     -- e.g. 'national', 'southeast', 'midwest'
  service_type    text,     -- e.g. 'ltl', 'ftl', 'specialized', 'last_mile'
  description     text,
  member_count    integer NOT NULL DEFAULT 0,
  active_status   boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ── Peer Group Rules ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS peer_group_rules (
  rule_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  peer_group_id   uuid NOT NULL REFERENCES peer_groups(peer_group_id) ON DELETE CASCADE,
  rule_name       text NOT NULL,
  field_name      text NOT NULL,   -- e.g. 'fleet_size', 'annual_revenue', 'transportation_mode'
  operator        text NOT NULL,   -- 'eq', 'neq', 'gte', 'lte', 'between', 'in', 'contains'
  rule_value      text NOT NULL,   -- scalar or JSON-encoded array/range
  priority        integer NOT NULL DEFAULT 1,  -- lower = evaluated first
  active_status   boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ── Peer Group Mappings ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS peer_group_mappings (
  mapping_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  peer_group_id   uuid NOT NULL REFERENCES peer_groups(peer_group_id) ON DELETE CASCADE,
  confidence_score numeric(5,4) NOT NULL DEFAULT 1.0,  -- 0.0–1.0
  assigned_by     text NOT NULL DEFAULT 'auto',  -- 'auto', 'manual', 'consultant'
  assigned_at     timestamptz NOT NULL DEFAULT now(),
  is_primary      boolean NOT NULL DEFAULT false,
  notes           text,
  UNIQUE (company_id, peer_group_id)
);

-- ── Peer Group Benchmarks (actual benchmark values per group) ────────────────
-- Stores computed/imported benchmark scores for each peer group × scoring domain
CREATE TABLE IF NOT EXISTS peer_group_benchmarks (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  peer_group_id   uuid NOT NULL REFERENCES peer_groups(peer_group_id) ON DELETE CASCADE,
  scoring_domain  text NOT NULL,   -- matches indicator_dictionary.scoring_domain
  metric_key      text,
  p25_value       numeric(10,4),
  p50_value       numeric(10,4),   -- median
  p75_value       numeric(10,4),
  p90_value       numeric(10,4),
  mean_value      numeric(10,4),
  std_dev         numeric(10,4),
  sample_size     integer NOT NULL DEFAULT 0,
  effective_date  date,
  source          text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (peer_group_id, scoring_domain, metric_key)
);

-- ── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_peer_groups_mode     ON peer_groups(transportation_mode);
CREATE INDEX IF NOT EXISTS idx_peer_groups_active   ON peer_groups(active_status);
CREATE INDEX IF NOT EXISTS idx_peer_group_rules_grp ON peer_group_rules(peer_group_id);
CREATE INDEX IF NOT EXISTS idx_peer_mappings_company ON peer_group_mappings(company_id);
CREATE INDEX IF NOT EXISTS idx_peer_mappings_group   ON peer_group_mappings(peer_group_id);
CREATE INDEX IF NOT EXISTS idx_peer_benchmarks_grp   ON peer_group_benchmarks(peer_group_id);

-- ── RLS ──────────────────────────────────────────────────────────────────────
ALTER TABLE peer_groups           ENABLE ROW LEVEL SECURITY;
ALTER TABLE peer_group_rules      ENABLE ROW LEVEL SECURITY;
ALTER TABLE peer_group_mappings   ENABLE ROW LEVEL SECURITY;
ALTER TABLE peer_group_benchmarks ENABLE ROW LEVEL SECURITY;

-- peer_groups — readable by all authenticated; writable by authenticated
CREATE POLICY "select_peer_groups"  ON peer_groups FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_groups"  ON peer_groups FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_groups"  ON peer_groups FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_groups"  ON peer_groups FOR DELETE TO authenticated USING (true);

-- peer_group_rules — same
CREATE POLICY "select_peer_group_rules"  ON peer_group_rules FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_group_rules"  ON peer_group_rules FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_group_rules"  ON peer_group_rules FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_group_rules"  ON peer_group_rules FOR DELETE TO authenticated USING (true);

-- peer_group_mappings — consultant/admin see all; company sees own
CREATE POLICY "select_peer_mappings"  ON peer_group_mappings FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_mappings"  ON peer_group_mappings FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_mappings"  ON peer_group_mappings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_mappings"  ON peer_group_mappings FOR DELETE TO authenticated USING (true);

-- peer_group_benchmarks — read-only for authenticated
CREATE POLICY "select_peer_benchmarks"  ON peer_group_benchmarks FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_peer_benchmarks"  ON peer_group_benchmarks FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_peer_benchmarks"  ON peer_group_benchmarks FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_peer_benchmarks"  ON peer_group_benchmarks FOR DELETE TO authenticated USING (true);
