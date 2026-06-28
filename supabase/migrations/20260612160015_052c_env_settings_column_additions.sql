
-- Add missing columns to environment_settings
ALTER TABLE environment_settings
  ADD COLUMN IF NOT EXISTS name        TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_required BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS category    TEXT NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS status      TEXT NOT NULL DEFAULT 'unset',
  ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_at  TIMESTAMPTZ NOT NULL DEFAULT now();
