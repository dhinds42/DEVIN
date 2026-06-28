/*
# Migration 043: Expand ai_agents for 22 agents + schema columns

## Summary
Removes the restrictive agent_type CHECK constraint on ai_agents so all 22 new agent
types can be inserted. Adds provider, prompt_id, input_schema, output_schema,
token_tracking_enabled, cost_tracking_enabled, and cost_per_1k_tokens columns.
Also adds agent_name as an alias-friendly column. Existing 9 agents are preserved
and updated with the new column defaults.

## Changes to ai_agents
- Drop agent_type CHECK constraint (was limited to 9 values)
- Add provider TEXT DEFAULT 'openai' CHECK IN ('openai','grok','anthropic')
- Add agent_name TEXT (display alias, mirrors display_name)
- Add prompt_id UUID nullable FK to ai_prompt_library
- Add input_schema JSONB DEFAULT '{}'
- Add output_schema JSONB DEFAULT '{}'
- Add token_tracking_enabled BOOLEAN DEFAULT true
- Add cost_tracking_enabled BOOLEAN DEFAULT true
- Add cost_per_1k_tokens NUMERIC(10,6) DEFAULT 0

## Security
No RLS changes — existing policies remain intact.
*/

-- 1. Drop the restrictive CHECK constraint on agent_type
ALTER TABLE ai_agents DROP CONSTRAINT IF EXISTS ai_agents_agent_type_check;

-- 2. Add new columns (idempotent)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='provider') THEN
    ALTER TABLE ai_agents ADD COLUMN provider TEXT NOT NULL DEFAULT 'openai'
      CHECK (provider IN ('openai','grok','anthropic'));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='agent_name') THEN
    ALTER TABLE ai_agents ADD COLUMN agent_name TEXT;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='prompt_id') THEN
    ALTER TABLE ai_agents ADD COLUMN prompt_id UUID REFERENCES ai_prompt_library(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='input_schema') THEN
    ALTER TABLE ai_agents ADD COLUMN input_schema JSONB NOT NULL DEFAULT '{}';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='output_schema') THEN
    ALTER TABLE ai_agents ADD COLUMN output_schema JSONB NOT NULL DEFAULT '{}';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='token_tracking_enabled') THEN
    ALTER TABLE ai_agents ADD COLUMN token_tracking_enabled BOOLEAN NOT NULL DEFAULT true;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='cost_tracking_enabled') THEN
    ALTER TABLE ai_agents ADD COLUMN cost_tracking_enabled BOOLEAN NOT NULL DEFAULT true;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ai_agents' AND column_name='cost_per_1k_tokens') THEN
    ALTER TABLE ai_agents ADD COLUMN cost_per_1k_tokens NUMERIC(10,6) NOT NULL DEFAULT 0;
  END IF;
END $$;

-- 3. Sync agent_name from display_name for existing rows
UPDATE ai_agents SET agent_name = display_name WHERE agent_name IS NULL;
