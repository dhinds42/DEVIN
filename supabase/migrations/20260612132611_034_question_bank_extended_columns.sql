-- Add new columns to question_bank for full field spec
ALTER TABLE question_bank
  ADD COLUMN IF NOT EXISTS assessment_type       TEXT NOT NULL DEFAULT 'health_check',
  ADD COLUMN IF NOT EXISTS transportation_mode   TEXT NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS scoring_enabled       BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS related_metric        TEXT,
  ADD COLUMN IF NOT EXISTS related_document_type TEXT,
  ADD COLUMN IF NOT EXISTS conditional_logic_json JSONB;

-- Back-fill existing questions
UPDATE question_bank SET assessment_type = 'health_check', transportation_mode = 'all', scoring_enabled = true WHERE assessment_type = 'health_check';

-- Add 3 new sections
INSERT INTO questionnaire_sections (id, name, description, applies_to_all_modes, sort_order, is_required, is_active) VALUES
  ('a1000000-0000-0000-0000-000000000013', 'Profitability Intelligence', 'Revenue drivers, cost structure, and per-unit profitability metrics.',       true, 13, true, true),
  ('a1000000-0000-0000-0000-000000000014', 'Benchmark Awareness',        'Your familiarity with industry benchmarks and KPI tracking maturity.',        true, 14, true, true),
  ('a1000000-0000-0000-0000-000000000015', 'Industry Position',          'Market standing, competitive differentiation, and brand recognition.',        true, 15, true, true)
ON CONFLICT (id) DO NOTHING;
