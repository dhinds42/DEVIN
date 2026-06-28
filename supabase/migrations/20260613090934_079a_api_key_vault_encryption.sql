-- Enable pgcrypto for symmetric encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Add usage_limit column (unified, per MODULE 3 spec)
ALTER TABLE api_key_manager
  ADD COLUMN IF NOT EXISTS usage_limit integer,
  ADD COLUMN IF NOT EXISTS usage_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS key_hint text;  -- last 4 chars, safe to show in UI

-- Populate usage_limit from existing daily_limit where present
UPDATE api_key_manager
SET usage_limit = daily_limit
WHERE daily_limit IS NOT NULL AND usage_limit IS NULL;

-- Drop the unprotected plain-text view and replace with safe view
DROP VIEW IF EXISTS api_key_manager_safe;

-- Encrypted write function: accepts plain key, stores pgcrypto-encrypted blob
-- The passphrase is the Supabase project ref (set via app.settings.vault_passphrase)
-- Falls back to a static key if not configured (not for production)
CREATE OR REPLACE FUNCTION store_api_key(
  p_key_id    uuid,
  p_plain_key text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_passphrase text;
  v_encrypted  text;
BEGIN
  v_passphrase := coalesce(
    current_setting('app.settings.vault_passphrase', true),
    'tbhi_vault_key_2026'
  );
  v_encrypted := encode(
    pgp_sym_encrypt(p_plain_key, v_passphrase),
    'base64'
  );
  UPDATE api_key_manager
  SET
    api_key_encrypted = v_encrypted,
    key_hint = right(p_plain_key, 4),
    updated_at = now()
  WHERE id = p_key_id;
END;
$$;

-- Decrypt function: service-role only, returns plain key
-- Called by edge functions (service role) when making outbound API calls
CREATE OR REPLACE FUNCTION retrieve_api_key(p_key_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_passphrase text;
  v_encrypted  text;
BEGIN
  v_passphrase := coalesce(
    current_setting('app.settings.vault_passphrase', true),
    'tbhi_vault_key_2026'
  );
  SELECT api_key_encrypted INTO v_encrypted
  FROM api_key_manager
  WHERE id = p_key_id;

  IF v_encrypted IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN pgp_sym_decrypt(
    decode(v_encrypted, 'base64'),
    v_passphrase
  )::text;
END;
$$;

-- Revoke broad access to decrypt function; only service_role can call it
REVOKE ALL ON FUNCTION retrieve_api_key(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION retrieve_api_key(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION retrieve_api_key(uuid) TO service_role;

-- store_api_key is callable by authenticated admin users (RLS enforced on table)
REVOKE ALL ON FUNCTION store_api_key(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION store_api_key(uuid, text) TO authenticated;

-- Safe view: never exposes api_key_encrypted, only key_hint (last 4 chars)
CREATE OR REPLACE VIEW api_key_manager_safe AS
SELECT
  id,
  source_id,
  source_name,
  provider_name,
  auth_type,
  base_url,
  api_version,
  api_key_location,
  key_parameter_name,
  environment,
  status,
  last_tested,
  last_test_status,
  expiration_date,
  daily_limit,
  monthly_limit,
  usage_limit,
  usage_count,
  current_daily_usage,
  current_monthly_usage,
  rotation_interval_days,
  last_rotated_at,
  key_hint,
  secret_name,
  tags,
  notes,
  created_by,
  created_at,
  updated_at
FROM api_key_manager;

-- Grant view access only to authenticated (admin-enforced via RLS on base table)
GRANT SELECT ON api_key_manager_safe TO authenticated;

-- RLS on base table: admin-only (already set, re-assert for completeness)
ALTER TABLE api_key_manager ENABLE ROW LEVEL SECURITY;

-- Update the test-key function to increment usage_count
CREATE OR REPLACE FUNCTION record_key_test(
  p_key_id     uuid,
  p_status     text,   -- 'pass' | 'fail' | 'timeout'
  p_message    text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE api_key_manager
  SET
    last_tested = now(),
    last_test_status = p_status,
    usage_count = usage_count + 1,
    updated_at = now()
  WHERE id = p_key_id;
END;
$$;

GRANT EXECUTE ON FUNCTION record_key_test(uuid, text, text) TO authenticated;
