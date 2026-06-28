
-- Add missing columns to existing tables
ALTER TABLE feature_flags
  ADD COLUMN IF NOT EXISTS name     TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}';

ALTER TABLE module_settings
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE system_settings
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- environment_settings RLS (already enabled via migration 052 but add if table was recreated)
ALTER TABLE environment_settings ENABLE ROW LEVEL SECURITY;
