/*
# Migration 045: Extend ai_prompt_library with versioning metadata

## Summary
Adds four new columns to ai_prompt_library to support the PromptManager UI:
- required_inputs: JSON array describing each required input field
- expected_outputs: JSON array describing each expected output field
- status: 'active' | 'inactive' | 'draft' | 'archived'
- last_updated: timestamp that is automatically set via trigger

## Changes to ai_prompt_library
- Add required_inputs JSONB DEFAULT '[]'
- Add expected_outputs JSONB DEFAULT '[]'
- Add status TEXT DEFAULT 'active' CHECK IN ('active','inactive','draft','archived')
- Add last_updated TIMESTAMPTZ — updated by trigger on row change
- Backfill status = 'active' for all existing rows
- Backfill last_updated = updated_at for all existing rows

## Security
No RLS changes.
*/

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_prompt_library' AND column_name='required_inputs') THEN
    ALTER TABLE ai_prompt_library ADD COLUMN required_inputs JSONB NOT NULL DEFAULT '[]';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_prompt_library' AND column_name='expected_outputs') THEN
    ALTER TABLE ai_prompt_library ADD COLUMN expected_outputs JSONB NOT NULL DEFAULT '[]';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_prompt_library' AND column_name='status') THEN
    ALTER TABLE ai_prompt_library ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
      CHECK (status IN ('active','inactive','draft','archived'));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_prompt_library' AND column_name='last_updated') THEN
    ALTER TABLE ai_prompt_library ADD COLUMN last_updated TIMESTAMPTZ NOT NULL DEFAULT now();
  END IF;
END $$;

-- Trigger to keep last_updated current on any update
CREATE OR REPLACE FUNCTION set_prompt_last_updated()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prompt_last_updated ON ai_prompt_library;
CREATE TRIGGER trg_prompt_last_updated
  BEFORE UPDATE ON ai_prompt_library
  FOR EACH ROW EXECUTE FUNCTION set_prompt_last_updated();

-- Backfill existing rows
UPDATE ai_prompt_library SET status = 'active', last_updated = COALESCE(updated_at, now())
  WHERE status IS NULL OR last_updated IS NULL;
