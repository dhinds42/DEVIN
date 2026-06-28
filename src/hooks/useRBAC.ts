import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions, clearPermissionCache } from './usePermissions';
import { debug } from '../utils/debug';
import type { Permission } from './usePermissions';

export type UserRole = 'admin' | 'consultant' | 'client';

export interface UserRoleSummary {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  status: string;
  created_at: string;
  organization_name: string | null;
}

// ── Module-level access map ───────────────────────────────────────────────────
const MODULE_ACCESS: Record<string, UserRole> = {
  // Client-accessible
  'portal':            'client',
  'portal.dashboard':  'client',
  'portal.assessments':'client',
  'portal.documents':  'client',
  'portal.reports':    'client',
  'portal.billing':    'client',
  'portal.action-plan':'client',

  // Staff (consultant + admin)
  'dashboard':         'consultant',
  'assessments':       'consultant',
  'reports':           'consultant',
  'documents':         'consultant',
  'scorecards':        'consultant',
  'benchmarks':        'consultant',
  'agents':            'consultant',
  'data-quality':      'consultant',
  'billing':           'consultant',
  'settings':          'consultant',
  'engines':           'consultant',
  'workflow':          'consultant',
  'api-integrations':  'consultant',
  'dashboards':        'consultant',

  // Admin-only
  'security':          'admin',
  'config':            'admin',
  'platform':          'admin',
  'admin.users':       'admin',
  'engines.api-keys':  'admin',
  'benchmarks.api-keys':'admin',
  'prompt-library':    'admin',
  'formula-library':   'admin',
};

// ── Role hierarchy ────────────────────────────────────────────────────────────
function roleAtLeast(actual: UserRole, required: UserRole): boolean {
  const rank: Record<UserRole, number> = { client: 0, consultant: 1, admin: 2 };
  return rank[actual] >= rank[required];
}

// ── Primary hook ─────────────────────────────────────────────────────────────

export function useRBAC() {
  const { profile, loading: authLoading, user } = useAuth();
  const { can, canAny, permissions, loading: permLoading, error: permError } = usePermissions();

  // Role is always read from profile.role — never from user.user_metadata.
  // While auth is still loading or the profile hasn't arrived yet, keep
  // loading=true so route guards do not make premature access decisions.
  const typedRole = (profile?.role as UserRole) ?? 'client';
  const loading = authLoading || permLoading || (!!user && !profile && !authLoading);

  if (!loading) {
    debug.group('RBAC', 'Hook resolved');
    debug.log('RBAC', `User: ${user?.id ?? 'none'}`);
    debug.log('RBAC', `Profile loaded: ${!!profile}`);
    debug.log('RBAC', `Role resolved: ${typedRole}`);
    debug.log('RBAC', `Permissions resolved: ${[...permissions].join(', ') || 'none'}`);
    debug.groupEnd();
  }

  const canAccessModule = (moduleName: string) => {
    const required = MODULE_ACCESS[moduleName] ?? 'consultant';
    const allowed = roleAtLeast(typedRole, required);
    debug.log('RBAC', `Route access decision — module: ${moduleName} | required: ${required} | role: ${typedRole} | allowed: ${allowed}`);
    return allowed;
  };

  return {
    profile,
    role: typedRole,
    permissions,
    loading,
    error: permError ?? null,

    isClient:     typedRole === 'client',
    isConsultant: typedRole === 'consultant',
    isAdmin:      typedRole === 'admin',
    isStaff:      typedRole === 'admin' || typedRole === 'consultant',

    hasRole: (required: UserRole) => roleAtLeast(typedRole, required),
    hasPermission: (permission: Permission) => can(permission),
    hasAnyPermission: (...perms: Permission[]) => canAny(...perms),
    canAccessModule,
  };
}

/** Backward-compatible alias */
export const useCurrentUserRole = useRBAC;

// ── Admin: list all users ─────────────────────────────────────────────────────

export function useUserRoles() {
  const [users, setUsers] = useState<UserRoleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    debug.group('RBAC', 'useUserRoles — fetch started');
    setLoading(true);
    const { data, error: err } = await supabase
      .from('user_role_summary')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) {
      debug.error('RBAC', 'useUserRoles fetch error:', err.message);
      debug.groupEnd();
      setError(err.message);
    } else {
      const rows = (data ?? []) as UserRoleSummary[];
      debug.log('RBAC', `Fetch success — ${rows.length} users loaded`);
      debug.groupEnd();
      setUsers(rows);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const updateRole = useCallback(async (userId: string, newRole: UserRole) => {
    debug.group('RBAC', `updateRole — userId: ${userId} → ${newRole}`);
    const { error: err } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('user_id', userId);
    if (err) {
      debug.error('RBAC', 'updateRole failed:', err.message);
      debug.groupEnd();
      throw new Error(err.message);
    }
    clearPermissionCache();
    debug.log('RBAC', 'Permission cache cleared after role update');
    debug.groupEnd();
    await fetch();
  }, [fetch]);

  return { users, loading, error, refetch: fetch, updateRole };
}
