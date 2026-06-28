
-- ─── Extend question_bank with engine rules columns ───────────────────────────
ALTER TABLE question_bank
  ADD COLUMN IF NOT EXISTS ai_analysis_enabled  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_benchmark_linked  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS benchmark_metric_key TEXT,
  ADD COLUMN IF NOT EXISTS document_required    TEXT,
  ADD COLUMN IF NOT EXISTS is_required          BOOLEAN NOT NULL DEFAULT false;

-- Extend question_type check to include new types
ALTER TABLE question_bank DROP CONSTRAINT IF EXISTS question_bank_question_type_check;
ALTER TABLE question_bank
  ADD CONSTRAINT question_bank_question_type_check
  CHECK (question_type = ANY (ARRAY[
    'text','number','boolean','select','multi_select','multiselect',
    'date','file','scale','textarea','yes_no','radio','slider',
    'percentage','currency','file_required','rating','calculated_metric'
  ]));

-- ─── Extend questionnaire_sections ────────────────────────────────────────────
ALTER TABLE questionnaire_sections
  ADD COLUMN IF NOT EXISTS assessment_type TEXT NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS category        TEXT;

-- Backfill category from name
UPDATE questionnaire_sections SET category = LOWER(REPLACE(name, ' ', '_')) WHERE category IS NULL;

-- ─── Add 3 missing sections ───────────────────────────────────────────────────
INSERT INTO questionnaire_sections (id, name, description, applies_to_all_modes, sort_order, icon, is_required, assessment_type, category)
VALUES
  ('a1000000-0000-0000-0000-000000000016',
   'Strategic Risk',
   'Identify and assess key strategic, operational, and market risks facing your organization.',
   true, 16, 'AlertTriangle', true, 'all', 'strategic_risk'),
  ('a1000000-0000-0000-0000-000000000017',
   'Sustainability',
   'Environmental performance, fuel efficiency, emissions reduction, and ESG positioning.',
   true, 17, 'Leaf', true, 'all', 'sustainability'),
  ('a1000000-0000-0000-0000-000000000018',
   'Transportation Mode-Specific',
   'Questions specific to your primary transportation mode and regulatory requirements.',
   false, 18, 'Truck', true, 'all', 'mode_specific')
ON CONFLICT (id) DO NOTHING;
