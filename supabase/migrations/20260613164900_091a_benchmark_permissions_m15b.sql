
-- ============================================================
-- MODULE 15b: GRANULAR BENCHMARK PERMISSIONS
-- ============================================================

-- 1. Role permissions table
CREATE TABLE IF NOT EXISTS role_permissions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  role        text        NOT NULL CHECK (role IN ('admin', 'consultant', 'client')),
  permission  text        NOT NULL,
  description text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role, permission)
);

ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read permissions for their own role
CREATE POLICY "rp_select_own_role" ON role_permissions FOR SELECT
  TO authenticated USING (role = get_user_role());

-- Only admins can manage permissions
CREATE POLICY "rp_manage_admin" ON role_permissions FOR ALL
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- 2. Seed permissions per role
INSERT INTO role_permissions (role, permission, description) VALUES
  -- Admin: full control
  ('admin', 'benchmark:view',    'View all benchmarks and benchmark data'),
  ('admin', 'benchmark:create',  'Create new benchmarks and benchmark records'),
  ('admin', 'benchmark:update',  'Update benchmark data and metadata'),
  ('admin', 'benchmark:approve', 'Approve, reject, and promote benchmark records'),
  ('admin', 'benchmark:delete',  'Delete or deactivate benchmarks and sources'),

  -- Consultant: can view, create, update, approve — but NOT delete
  ('consultant', 'benchmark:view',    'View all benchmarks and benchmark data'),
  ('consultant', 'benchmark:create',  'Create new benchmarks and benchmark records'),
  ('consultant', 'benchmark:update',  'Update benchmark data and metadata'),
  ('consultant', 'benchmark:approve', 'Approve and promote benchmark records'),

  -- Client: view only
  ('client', 'benchmark:view', 'View benchmark data relevant to their organization')

ON CONFLICT (role, permission) DO NOTHING;

-- 3. Helper function: check if current user has a specific permission
CREATE OR REPLACE FUNCTION user_has_permission(p_permission text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM role_permissions
    WHERE role = get_user_role() AND permission = p_permission
  );
$$;

-- 4. Get all permissions for current user
CREATE OR REPLACE FUNCTION get_user_permissions()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
  SELECT ARRAY_AGG(permission ORDER BY permission)
  FROM role_permissions
  WHERE role = get_user_role();
$$;
