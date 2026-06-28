import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { debug } from '../utils/debug';
import { createDebugHook } from '../utils/createDebugHook';
import { logServerEvent } from '../utils/serverLogger';

// All known permissions — extend here as new modules are added
export type Permission =
  // Benchmark
  | 'benchmark:view'
  | 'benchmark:create'
  | 'benchmark:update'
  | 'benchmark:approve'
  | 'benchmark:delete'
  // Security / audit
  | 'security:view'
  | 'api_keys:manage'
  | 'audit_logs:view'
  // User management
  | 'users:manage'
  // Reports
  | 'reports:view'
  | 'reports:approve'
  // Assessments
  | 'assessments:view'
  | 'assessments:review'
  // Config / platform
  | 'config:manage'
  | 'prompt_library:manage'
  | 'formula_library:manage'
  | 'workflow:manage';

interface PermissionsState {
  permissions: Set<Permission>;
  loading: boolean;
  error: string | null;
  can: (permission: Permission) => boolean;
  canAny: (...perms: Permission[]) => boolean;
  canAll: (...perms: Permission[]) => boolean;
}

// Module-level cache keyed by role so re-mounts don't re-fetch
const permissionCache = new Map<string, Set<Permission>>();

const { wrap } = createDebugHook('RBAC');

export function usePermissions(): PermissionsState {
  const { role } = useAuth();
  const [permissions, setPermissions] = useState<Set<Permission>>(
    () => (role ? (permissionCache.get(role) ?? new Set()) : new Set())
  );
  const [loading, setLoading] = useState(!role || !permissionCache.has(role ?? ''));
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!role) { setLoading(false); return; }
    if (permissionCache.has(role)) {
      setPermissions(permissionCache.get(role)!);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const perms = await wrap('Fetch Permissions', async () => {
        const { data, error: rpcErr } = await supabase.rpc('get_user_permissions');
        if (rpcErr) throw rpcErr;
        return new Set<Permission>((data as Permission[]) ?? []);
      });
      permissionCache.set(role, perms);
      setPermissions(perms);
      setError(null);
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message ?? String(err);
      const isPermissionDenied = (err as { code?: string }).code === '42501'
        || msg.toLowerCase().includes('permission denied');
      debug.error('RBAC', 'get_user_permissions RPC error:', msg);
      void logServerEvent({
        module_name: 'RBAC',
        event_name:  isPermissionDenied ? 'permission_denied' : 'permissions_fetch_failed',
        severity:    isPermissionDenied ? 'warning' : 'error',
        message:     isPermissionDenied
          ? `Permission denied fetching permissions for role: ${role}`
          : `Failed to fetch permissions: ${msg}`,
        metadata:    { role, errorCode: (err as { code?: string }).code },
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => { fetch(); }, [fetch]);

  const can = useCallback((p: Permission) => permissions.has(p), [permissions]);
  const canAny = useCallback((...ps: Permission[]) => ps.some(p => permissions.has(p)), [permissions]);
  const canAll = useCallback((...ps: Permission[]) => ps.every(p => permissions.has(p)), [permissions]);

  return { permissions, loading, error, can, canAny, canAll };
}

/** Convenience: clear the cache when role changes (e.g. after admin updates a user's role) */
export function clearPermissionCache() {
  permissionCache.clear();
}
