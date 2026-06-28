-- Phase 11: Add transport_mode_support to ai_prompt_library
-- Also add prompt_group for logical grouping of Phase 11 categories

ALTER TABLE ai_prompt_library
  ADD COLUMN IF NOT EXISTS transport_mode_support text[] DEFAULT ARRAY['all']::text[],
  ADD COLUMN IF NOT EXISTS prompt_group text DEFAULT NULL;

-- Index for prompt_group queries
CREATE INDEX IF NOT EXISTS idx_ai_prompt_library_prompt_group
  ON ai_prompt_library (prompt_group)
  WHERE prompt_group IS NOT NULL;

-- Archive existing v1 entries that will be superseded by v2 seeds below
-- (only those without meaningful required_inputs — i.e., the stub entries)
UPDATE ai_prompt_library
SET status = 'archived', is_active = false
WHERE version = 1
  AND (required_inputs IS NULL OR required_inputs = '[]'::jsonb)
  AND created_at < NOW();
