-- ── TBHI Scorecards ──────────────────────────────────────────────────────────
-- Production scorecard table. One row per entity per period.
-- Computed by the Scoring Engine (via Formula Library) — never spreadsheet formulas.

CREATE TABLE IF NOT EXISTS tbhi_scorecards (
  scorecard_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_id        uuid,                -- organization / company UUID
  company_id       uuid REFERENCES organizations(id) ON DELETE CASCADE,
  assessment_id    uuid REFERENCES assessments(id) ON DELETE SET NULL,
  period_end       date NOT NULL,

  -- ── Domain scores (0.00–100.00) ──────────────────────────────────────────
  safety_score        numeric(6,2),
  compliance_score    numeric(6,2),
  operations_score    numeric(6,2),
  financial_score     numeric(6,2),
  workforce_score     numeric(6,2),
  technology_score    numeric(6,2),
  customer_score      numeric(6,2),
  strategy_score      numeric(6,2),
  -- Extended TBHI categories (nullable for backward compat)
  fleet_score         numeric(6,2),
  profitability_score numeric(6,2),
  leadership_score    numeric(6,2),
  resilience_score    numeric(6,2),

  -- ── Composite ────────────────────────────────────────────────────────────
  tbhi_score          numeric(6,2),       -- weighted composite 0–100
  trend_score         numeric(6,2),       -- delta vs previous scorecard
  risk_flag           text CHECK (risk_flag IN ('critical','high','at_risk','stable','healthy','excellent')),

  -- ── Peer benchmarking ────────────────────────────────────────────────────
  peer_group_id       uuid REFERENCES peer_groups(peer_group_id) ON DELETE SET NULL,
  peer_percentile     numeric(5,2),       -- where company ranks in peer group
  peer_group_median   numeric(6,2),       -- peer group p50 overall score

  -- ── Source confidence ─────────────────────────────────────────────────────
  source_confidence   numeric(5,2) NOT NULL DEFAULT 0.0,  -- 0–100, data completeness
  questions_answered  integer NOT NULL DEFAULT 0,
  questions_total     integer NOT NULL DEFAULT 0,
  data_sources_used   text[] DEFAULT '{}',

  -- ── Top movers (JSON arrays of {category, delta, score}) ─────────────────
  top_improving       jsonb DEFAULT '[]'::jsonb,
  top_declining       jsonb DEFAULT '[]'::jsonb,

  -- ── Scoring provenance ────────────────────────────────────────────────────
  scoring_version     text NOT NULL DEFAULT '1.0',
  formula_library_ids uuid[] DEFAULT '{}',  -- formula IDs used
  normalization_run_id uuid REFERENCES normalization_runs(run_id) ON DELETE SET NULL,

  -- ── Lifecycle ─────────────────────────────────────────────────────────────
  status              text NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','published','archived')),
  published_at        timestamptz,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  UNIQUE (company_id, period_end, status)     -- one active card per company per period
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_scorecards_company    ON tbhi_scorecards(company_id);
CREATE INDEX IF NOT EXISTS idx_scorecards_assessment ON tbhi_scorecards(assessment_id);
CREATE INDEX IF NOT EXISTS idx_scorecards_period     ON tbhi_scorecards(period_end DESC);
CREATE INDEX IF NOT EXISTS idx_scorecards_status     ON tbhi_scorecards(status);
CREATE INDEX IF NOT EXISTS idx_scorecards_risk       ON tbhi_scorecards(risk_flag);
CREATE INDEX IF NOT EXISTS idx_scorecards_entity     ON tbhi_scorecards(entity_id);

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE tbhi_scorecards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_scorecards" ON tbhi_scorecards FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_scorecards" ON tbhi_scorecards FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_scorecards" ON tbhi_scorecards FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_scorecards" ON tbhi_scorecards FOR DELETE TO authenticated USING (true);
