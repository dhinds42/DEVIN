import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { usePermissions, type Permission } from '../../hooks/usePermissions';

interface PermissionGateProps {
  /** Permission required to render children */
  permission: Permission;
  /** Rendered when user lacks permission. Defaults to null (hidden). */
  fallback?: ReactNode;
  /** When true, shows a visible locked indicator instead of hiding */
  showLocked?: boolean;
  children: ReactNode;
}

/**
 * Conditionally renders children based on whether the current user holds
 * the specified permission. Use `showLocked` for action buttons that should
 * visually indicate restricted access rather than disappear entirely.
 */
export default function PermissionGate({ permission, fallback = null, showLocked = false, children }: PermissionGateProps) {
  const { can, loading } = usePermissions();

  if (loading) return null;
  if (can(permission)) return <>{children}</>;

  if (showLocked) {
    return (
      <span
        title={`Requires ${permission} permission`}
        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-400 text-sm rounded-lg cursor-not-allowed select-none"
      >
        <Lock size={13} />
        Restricted
      </span>
    );
  }

  return <>{fallback}</>;
}

/** Tooltip-only wrapper — renders children as disabled with a lock tooltip */
export function LockedButton({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can, loading } = usePermissions();
  if (loading || can(permission)) return <>{children}</>;
  return (
    <span
      title={`Requires ${permission} permission`}
      className="cursor-not-allowed opacity-40 select-none"
    >
      {children}
    </span>
  );
}
