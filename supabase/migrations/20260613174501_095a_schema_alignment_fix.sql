
-- ── 1. Add status column to profiles ─────────────────────────────────────────
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'deactivated'));

UPDATE profiles SET status = 'active' WHERE status IS NULL;

-- ── 2. Rebuild user_role_summary to include email and full_name ───────────────
DROP VIEW IF EXISTS user_role_summary;

CREATE VIEW user_role_summary AS
  SELECT
    p.id,
    p.user_id,
    p.first_name,
    p.last_name,
    p.email,
    p.full_name,
    p.role,
    p.status,
    p.created_at,
    o.name AS organization_name
  FROM profiles p
  LEFT JOIN organizations o ON o.id = p.organization_id;

-- ── 3. Add old_data_json / new_data_json alias columns to audit_logs ──────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'audit_logs'
      AND column_name = 'old_data_json'
  ) THEN
    ALTER TABLE audit_logs
      ADD COLUMN old_data_json jsonb GENERATED ALWAYS AS (old_data) STORED;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'audit_logs'
      AND column_name = 'new_data_json'
  ) THEN
    ALTER TABLE audit_logs
      ADD COLUMN new_data_json jsonb GENERATED ALWAYS AS (new_data) STORED;
  END IF;
END $$;

-- ── 4. Ensure version_history entity columns ──────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'version_history'
      AND column_name = 'entity_type'
  ) THEN
    ALTER TABLE version_history
      ADD COLUMN entity_type text GENERATED ALWAYS AS (table_name) STORED;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'version_history'
      AND column_name = 'entity_id'
  ) THEN
    ALTER TABLE version_history
      ADD COLUMN entity_id uuid GENERATED ALWAYS AS (record_id) STORED;
  END IF;
END $$;

-- ── 5. Fix handle_new_user trigger ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, role, first_name, last_name, email, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'client'),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.email,
    'active'
  )
  ON CONFLICT (user_id) DO UPDATE
    SET email      = EXCLUDED.email,
        first_name = CASE WHEN profiles.first_name = '' THEN EXCLUDED.first_name ELSE profiles.first_name END,
        last_name  = CASE WHEN profiles.last_name  = '' THEN EXCLUDED.last_name  ELSE profiles.last_name  END,
        updated_at = now();
  RETURN NEW;
END;
$$;
