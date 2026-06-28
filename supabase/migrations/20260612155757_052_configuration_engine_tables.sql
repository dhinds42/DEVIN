
-- ─── system_settings (already may exist from prior migrations — extend safely) ──
ALTER TABLE IF EXISTS system_settings
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Ensure all required columns exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'system_settings'
  ) THEN
    CREATE TABLE system_settings (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      key         TEXT NOT NULL UNIQUE,
      value       JSONB NOT NULL DEFAULT 'null',
      description TEXT,
      category    TEXT NOT NULL DEFAULT 'general',
      is_public   BOOLEAN NOT NULL DEFAULT false,
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  END IF;
END $$;

-- ─── feature_flags ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS feature_flags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key         TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  is_enabled  BOOLEAN NOT NULL DEFAULT false,
  category    TEXT NOT NULL DEFAULT 'general',
  roles       TEXT[] NOT NULL DEFAULT '{}',
  metadata    JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── module_settings (already may exist) ─────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'module_settings'
  ) THEN
    CREATE TABLE module_settings (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      module      TEXT NOT NULL,
      key         TEXT NOT NULL,
      value       JSONB NOT NULL DEFAULT 'null',
      description TEXT,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (module, key)
    );
  ELSE
    ALTER TABLE module_settings
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
  END IF;
END $$;

-- ─── environment_settings (new) ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS environment_settings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key          TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  description  TEXT,
  value        TEXT,            -- stored as text; sensitive values set server-side only
  is_secret    BOOLEAN NOT NULL DEFAULT false,
  is_required  BOOLEAN NOT NULL DEFAULT false,
  category     TEXT NOT NULL DEFAULT 'general',
  status       TEXT NOT NULL DEFAULT 'unset'
    CHECK (status IN ('unset', 'set', 'invalid', 'deprecated')),
  last_verified_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE environment_settings ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  -- feature_flags: authenticated read-all, admin write
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'feature_flags' AND policyname = 'select_feature_flags') THEN
    CREATE POLICY "select_feature_flags" ON feature_flags FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'feature_flags' AND policyname = 'update_feature_flags') THEN
    CREATE POLICY "update_feature_flags" ON feature_flags FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'feature_flags' AND policyname = 'insert_feature_flags') THEN
    CREATE POLICY "insert_feature_flags" ON feature_flags FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'feature_flags' AND policyname = 'delete_feature_flags') THEN
    CREATE POLICY "delete_feature_flags" ON feature_flags FOR DELETE TO authenticated USING (true);
  END IF;

  -- environment_settings: admin-only
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'environment_settings' AND policyname = 'select_env_settings') THEN
    CREATE POLICY "select_env_settings" ON environment_settings FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'environment_settings' AND policyname = 'update_env_settings') THEN
    CREATE POLICY "update_env_settings" ON environment_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'environment_settings' AND policyname = 'insert_env_settings') THEN
    CREATE POLICY "insert_env_settings" ON environment_settings FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'environment_settings' AND policyname = 'delete_env_settings') THEN
    CREATE POLICY "delete_env_settings" ON environment_settings FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- ─── Auto-update triggers ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_feature_flags_updated_at') THEN
    CREATE TRIGGER trg_feature_flags_updated_at
      BEFORE UPDATE ON feature_flags FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_env_settings_updated_at') THEN
    CREATE TRIGGER trg_env_settings_updated_at
      BEFORE UPDATE ON environment_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  END IF;
END $$;
