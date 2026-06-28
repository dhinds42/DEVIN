
-- ── 1. Fix audit_trigger_fn to cast record_id to uuid ───────────────────────
-- The live audit_logs table has record_id uuid, but the trigger stored a text.
-- Extract the id from the jsonb and cast to uuid.
CREATE OR REPLACE FUNCTION audit_trigger_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  _old_data       jsonb;
  _new_data       jsonb;
  _changed_fields text[];
  _record_id      uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    _old_data  := to_jsonb(OLD);
    _new_data  := NULL;
    _record_id := (to_jsonb(OLD)->>'id')::uuid;
  ELSIF TG_OP = 'INSERT' THEN
    _old_data  := NULL;
    _new_data  := to_jsonb(NEW);
    _record_id := (to_jsonb(NEW)->>'id')::uuid;
  ELSE
    _old_data  := to_jsonb(OLD);
    _new_data  := to_jsonb(NEW);
    _record_id := (to_jsonb(NEW)->>'id')::uuid;
    SELECT ARRAY_AGG(key ORDER BY key)
    INTO _changed_fields
    FROM jsonb_each(_new_data) AS n(key, value)
    WHERE _old_data->key IS DISTINCT FROM value
      AND key NOT IN ('updated_at');
  END IF;

  INSERT INTO audit_logs (
    table_name, record_id, action, old_data, new_data,
    changed_fields, user_id, user_role
  ) VALUES (
    TG_TABLE_NAME, _record_id, TG_OP, _old_data, _new_data,
    _changed_fields, auth.uid(), get_user_role()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- ── 2. Extend role_permissions with full permission set ──────────────────────
INSERT INTO role_permissions (role, permission, description) VALUES
  ('admin', 'security:view',          'View Security Center and all security settings'),
  ('admin', 'api_keys:manage',        'Create, rotate, and revoke API keys in the vault'),
  ('admin', 'audit_logs:view',        'View and export audit logs and version history'),
  ('admin', 'users:manage',           'Create, edit, and deactivate user accounts and roles'),
  ('admin', 'reports:approve',        'Approve or reject reports before delivery'),
  ('admin', 'assessments:review',     'Review and annotate client assessments'),
  ('admin', 'config:manage',          'Manage platform configuration and environment settings'),
  ('admin', 'prompt_library:manage',  'Create, edit, and version AI prompt templates'),
  ('admin', 'formula_library:manage', 'Create and update scoring formula weights and rules'),
  ('admin', 'workflow:manage',        'Create and manage ingestion workflows'),
  ('consultant', 'security:view',      'View Security Center (read-only)'),
  ('consultant', 'audit_logs:view',    'View audit logs for the organization'),
  ('consultant', 'reports:approve',    'Approve or reject client-facing reports'),
  ('consultant', 'assessments:review', 'Review and annotate client assessments'),
  ('consultant', 'workflow:manage',    'Manage ingestion and import workflows'),
  ('client', 'reports:view',           'View reports assigned to their organization'),
  ('client', 'assessments:view',       'View their own assessment status')
ON CONFLICT (role, permission) DO NOTHING;
