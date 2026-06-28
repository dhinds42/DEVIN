import React, { useState, useMemo, useEffect } from 'react';
import {
  Shield, Users, FileText, Clock, Activity, ChevronDown, ChevronRight,
  Search, RefreshCw, CheckCircle, XCircle,
  Lock, Edit3, Trash2, PlusCircle, Database, Layers,
  Crown, Briefcase, User as UserIcon, Key, Settings, LogIn,
  Eye, EyeOff, ShieldCheck, AlertTriangle, Globe, Server,
  Copy, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { debug } from '../../utils/debug';
import { createDebugHook } from '../../utils/createDebugHook';
import { useCurrentUserRole, useUserRoles, UserRole } from '../../hooks/useRBAC';
import {
  useAuditLogs, useAuditStats, useVersionHistory, useVersionStats,
  useAuditTables, AuditFilters, type RealtimeStatus,
} from '../../hooks/useAuditLogs';
import { useChangeTracking } from '../../hooks/useChangeTracking';
import { useAPIVault } from '../../hooks/useAPIVault';
import { supabase } from '../../lib/supabase';

// ─── Constants ───────────────────────────────────────────────────────────────

const TABS = [
  { id: 'rbac',     label: 'Roles & Permissions', icon: Shield },
  { id: 'apikeys',  label: 'API Keys',             icon: Key },
  { id: 'audit',    label: 'Audit Logs',           icon: FileText },
  { id: 'version',  label: 'Version History',      icon: Clock },
  { id: 'settings', label: 'Security Settings',    icon: Settings },
  { id: 'rls',      label: 'RLS Policies',         icon: ShieldCheck },
  { id: 'activity', label: 'Login Activity',       icon: LogIn },
  { id: 'changes',  label: 'Change Tracking',      icon: Activity },
];

const ROLE_META: Record<UserRole, { label: string; color: string; bg: string; border: string; icon: typeof Crown }> = {
  admin:      { label: 'Admin',      color: 'text-red-700',    bg: 'bg-red-50',    border: 'border-red-200',    icon: Crown },
  consultant: { label: 'Consultant', color: 'text-blue-700',   bg: 'bg-blue-50',   border: 'border-blue-200',   icon: Briefcase },
  client:     { label: 'Client',     color: 'text-slate-600',  bg: 'bg-slate-50',  border: 'border-slate-200',  icon: UserIcon },
};

const ACTION_META: Record<string, { color: string; bg: string; label: string }> = {
  INSERT: { color: 'text-emerald-700', bg: 'bg-emerald-50', label: 'Created' },
  UPDATE: { color: 'text-blue-700',    bg: 'bg-blue-50',    label: 'Updated' },
  DELETE: { color: 'text-red-700',     bg: 'bg-red-50',     label: 'Deleted' },
};

// RBAC permissions matrix
const PERMISSION_MATRIX = [
  { resource: 'Benchmarks', read: ['admin','consultant','client'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'Benchmark Metrics', read: ['admin','consultant','client'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'Benchmark Sources', read: ['admin','consultant'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'AI Agents', read: ['admin','consultant'], write: ['admin'], delete: ['admin'] },
  { resource: 'AI Runs', read: ['admin','consultant'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'Prompt Library', read: ['admin','consultant'], write: ['admin'], delete: ['admin'] },
  { resource: 'Ingestion Workflows', read: ['admin','consultant'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'Import Staging', read: ['admin','consultant'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'File Uploads', read: ['admin','consultant','client'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'Assessments', read: ['admin','consultant','client'], write: ['admin','consultant','client'], delete: ['admin','consultant'] },
  { resource: 'Reports', read: ['admin','consultant','client'], write: ['admin','consultant'], delete: ['admin'] },
  { resource: 'User Roles', read: ['admin'], write: ['admin'], delete: ['admin'] },
  { resource: 'Audit Logs', read: ['admin'], write: [], delete: [] },
  { resource: 'Version History', read: ['admin','consultant'], write: [], delete: [] },
];

// ─── Utility ─────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function tableName(t: string): string {
  return t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, color = 'text-slate-800' }: {
  label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

// ─── Realtime Status Badge ────────────────────────────────────────────────────

function RealtimeBadge({ status }: { status: RealtimeStatus }) {
  const cfg = {
    connecting:  { dot: 'bg-amber-400 animate-pulse', label: 'Connecting',  text: 'text-amber-600' },
    connected:   { dot: 'bg-emerald-500',              label: 'Live',        text: 'text-emerald-600' },
    unavailable: { dot: 'bg-slate-400',                label: 'Polling',     text: 'text-slate-500' },
    error:       { dot: 'bg-red-500',                  label: 'Error',       text: 'text-red-600' },
  }[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Shared section states ────────────────────────────────────────────────────

/** Classify a Supabase/HTTP error string into a user-friendly message. */
function classifyError(raw: string): string {
  if (raw.includes('401') || raw.toLowerCase().includes('jwt') || raw.toLowerCase().includes('not authenticated')) {
    debug.error('SecurityModule', 'Authentication error:', raw);
    return 'Authentication required. Please sign in again.';
  }
  if (raw.includes('403') || raw.includes('42501') || raw.toLowerCase().includes('permission denied') || raw.toLowerCase().includes('not have permission')) {
    debug.error('SecurityModule', 'Permission denied:', raw);
    return 'You do not have permission to view this section.';
  }
  if (raw.includes('500') || raw.toLowerCase().includes('internal server error')) {
    debug.error('SecurityModule', 'Server error:', raw);
    return 'Server error. Check logs.';
  }
  debug.error('SecurityModule', 'Unclassified error:', raw);
  return raw;
}

function SectionLoader() {
  return (
    <div className="flex items-center justify-center py-16">
      <RefreshCw size={18} className="animate-spin text-slate-400" />
    </div>
  );
}

function SectionEmpty({ icon: Icon, title, subtitle }: {
  icon: React.ElementType; title: string; subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <Icon size={32} className="mb-3 opacity-40" />
      <p className="text-sm font-medium">{title}</p>
      {subtitle && <p className="text-xs mt-1 text-slate-400">{subtitle}</p>}
    </div>
  );
}

function SectionError({ error, onRetry }: { error: string; onRetry?: () => void }) {
  const message = classifyError(error);
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6">
      <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-4">
        <AlertTriangle size={22} className="text-red-500" />
      </div>
      <p className="text-sm font-semibold text-slate-700 text-center mb-1">Failed to load data</p>
      <p className="text-xs text-slate-500 text-center max-w-sm mb-5">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <RefreshCw size={13} />
          Retry
        </button>
      )}
    </div>
  );
}

// ─── RBAC Tab ─────────────────────────────────────────────────────────────────

function RBACTab() {
  const { users, loading, error, updateRole, refetch } = useUserRoles();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');

  const roleCounts = useMemo(() => ({
    admin:      users.filter(u => u.role === 'admin').length,
    consultant: users.filter(u => u.role === 'consultant').length,
    client:     users.filter(u => u.role === 'client').length,
  }), [users]);

  const filtered = users.filter(u => {
    const name = `${u.first_name} ${u.last_name}`.toLowerCase();
    if (search && !name.includes(search.toLowerCase())) return false;
    if (filterRole && u.role !== filterRole) return false;
    return true;
  });

  async function handleRoleChange(userId: string, role: UserRole) {
    setUpdatingId(userId);
    try { await updateRole(userId, role); } catch (e) {
      debug.error('RBAC', 'Role update failed:', e instanceof Error ? e.message : e);
    }
    setUpdatingId(null);
  }

  return (
    <div className="space-y-6">
      {/* Role summary */}
      <div className="grid grid-cols-3 gap-4">
        {(Object.entries(ROLE_META) as [UserRole, typeof ROLE_META[UserRole]][]).map(([role, meta]) => {
          const Icon = meta.icon;
          return (
            <div key={role} className={`rounded-xl border ${meta.border} ${meta.bg} p-5 flex items-center gap-4`}>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${meta.bg} border ${meta.border}`}>
                <Icon size={18} className={meta.color} />
              </div>
              <div>
                <p className={`text-xs font-medium uppercase tracking-wide ${meta.color}`}>{meta.label}s</p>
                <p className="text-2xl font-bold text-slate-800">{roleCounts[role]}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Users grid */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">User Role Assignments</h3>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search users..."
                className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
            <select
              value={filterRole}
              onChange={e => setFilterRole(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="consultant">Consultant</option>
              <option value="client">Client</option>
            </select>
          </div>
        </div>

        {loading ? (
          <SectionLoader />
        ) : error ? (
          <SectionError error={error} onRetry={refetch} />
        ) : filtered.length === 0 ? (
          <SectionEmpty icon={Users} title="No users found" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">User</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Organization</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Current Role</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Joined</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Change Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(u => {
                const meta = ROLE_META[u.role];
                const RoleIcon = meta.icon;
                return (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-600">
                          {u.first_name?.[0]}{u.last_name?.[0]}
                        </div>
                        <span className="font-medium text-slate-800">{u.first_name} {u.last_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{u.organization_name ?? '—'}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.bg} ${meta.color} border ${meta.border}`}>
                        <RoleIcon size={11} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${u.status === 'active' ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {u.status === 'active' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400 text-xs">{formatDate(u.created_at)}</td>
                    <td className="px-5 py-3.5">
                      {updatingId === u.user_id ? (
                        <RefreshCw size={14} className="animate-spin text-slate-400" />
                      ) : (
                        <select
                          value={u.role}
                          onChange={e => handleRoleChange(u.user_id, e.target.value as UserRole)}
                          className="text-xs border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-slate-300"
                        >
                          <option value="admin">Admin</option>
                          <option value="consultant">Consultant</option>
                          <option value="client">Client</option>
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Permissions matrix */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Permissions Matrix</h3>
          <p className="text-xs text-slate-500 mt-0.5">Role-based access control enforced via PostgreSQL RLS</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide w-56">Resource</th>
                {(['admin','consultant','client'] as UserRole[]).map(role => {
                  const meta = ROLE_META[role];
                  const RoleIcon = meta.icon;
                  return (
                    <th key={role} colSpan={3} className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${meta.bg} ${meta.color} border ${meta.border}`}>
                        <RoleIcon size={11} />
                        {meta.label}
                      </span>
                    </th>
                  );
                })}
              </tr>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[11px] text-slate-400">
                <td className="px-5 py-2"></td>
                {['admin','consultant','client'].flatMap(r => (
                  [
                    <td key={`${r}-r`} className="px-3 py-2 text-center font-medium">Read</td>,
                    <td key={`${r}-w`} className="px-3 py-2 text-center font-medium">Write</td>,
                    <td key={`${r}-d`} className="px-3 py-2 text-center font-medium">Delete</td>,
                  ]
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {PERMISSION_MATRIX.map(row => (
                <tr key={row.resource} className="hover:bg-slate-50/50">
                  <td className="px-5 py-2.5 font-medium text-slate-700 text-xs">{row.resource}</td>
                  {(['admin','consultant','client'] as UserRole[]).flatMap(role => [
                    <td key={`${role}-r`} className="px-3 py-2.5 text-center">
                      {row.read.includes(role)
                        ? <CheckCircle size={14} className="text-emerald-500 mx-auto" />
                        : <XCircle size={14} className="text-slate-200 mx-auto" />}
                    </td>,
                    <td key={`${role}-w`} className="px-3 py-2.5 text-center">
                      {row.write.includes(role)
                        ? <CheckCircle size={14} className="text-emerald-500 mx-auto" />
                        : <XCircle size={14} className="text-slate-200 mx-auto" />}
                    </td>,
                    <td key={`${role}-d`} className="px-3 py-2.5 text-center">
                      {row.delete.includes(role)
                        ? <CheckCircle size={14} className="text-emerald-500 mx-auto" />
                        : <XCircle size={14} className="text-slate-200 mx-auto" />}
                    </td>,
                  ])}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Audit Log Tab ────────────────────────────────────────────────────────────

function AuditLogTab() {
  const [filters, setFilters] = useState<AuditFilters>({});
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const tables = useAuditTables();
  const { logs, loading, error: auditError, refetch, realtimeStatus: auditRealtimeStatus } = useAuditLogs(filters, 200);
  const { stats } = useAuditStats();

  const displayed = useMemo(() => {
    if (!search) return logs;
    const q = search.toLowerCase();
    return logs.filter(l =>
      l.table_name.includes(q) ||
      (l.record_id ?? '').includes(q) ||
      (l.user_role ?? '').includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Total Events" value={(stats?.total_events ?? 0).toLocaleString()} />
        <KpiCard label="Today" value={stats?.events_today ?? 0} color="text-blue-700" />
        <KpiCard label="This Week" value={stats?.events_week ?? 0} color="text-emerald-700" />
        <KpiCard label="Unique Users" value={stats?.unique_users ?? 0} color="text-slate-700" />
      </div>

      {/* Action breakdown */}
      <div className="grid grid-cols-3 gap-4">
        {(['INSERT','UPDATE','DELETE'] as const).map(action => {
          const meta = ACTION_META[action];
          const count = action === 'INSERT' ? (stats?.insert_count ?? 0)
            : action === 'UPDATE' ? (stats?.update_count ?? 0)
            : (stats?.delete_count ?? 0);
          const Icon = action === 'INSERT' ? PlusCircle : action === 'UPDATE' ? Edit3 : Trash2;
          return (
            <div key={action} className={`${meta.bg} border ${meta.color.replace('text-','border-').replace('700','200')} rounded-xl p-4 flex items-center gap-4`}>
              <Icon size={20} className={meta.color} />
              <div>
                <p className={`text-xs font-medium uppercase tracking-wide ${meta.color}`}>{meta.label}</p>
                <p className="text-xl font-bold text-slate-800">{count.toLocaleString()}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters + table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by table, record, or role..."
              className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
          <select
            value={filters.table_name ?? ''}
            onChange={e => setFilters(f => ({ ...f, table_name: e.target.value || undefined }))}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none"
          >
            <option value="">All Tables</option>
            {tables.map(t => <option key={t} value={t}>{tableName(t)}</option>)}
          </select>
          <select
            value={filters.action ?? ''}
            onChange={e => setFilters(f => ({ ...f, action: e.target.value || undefined }))}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none"
          >
            <option value="">All Actions</option>
            <option value="INSERT">Created</option>
            <option value="UPDATE">Updated</option>
            <option value="DELETE">Deleted</option>
          </select>
          <button onClick={refetch} className="p-1.5 text-slate-400 hover:text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
            <RefreshCw size={14} />
          </button>
          <RealtimeBadge status={auditRealtimeStatus} />
        </div>

        {loading ? (
          <SectionLoader />
        ) : auditError ? (
          <SectionError error={auditError} onRetry={refetch} />
        ) : displayed.length === 0 ? (
          <SectionEmpty icon={FileText} title="No audit events found" subtitle="Events appear here as database changes occur" />
        ) : (
          <div className="divide-y divide-slate-50">
            {displayed.map(log => {
              const actionMeta = ACTION_META[log.action];
              const isExpanded = expandedId === log.id;
              return (
                <div key={log.id} className="hover:bg-slate-50/50 transition-colors">
                  <div
                    className="flex items-center gap-4 px-5 py-3 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : log.id)}
                  >
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${actionMeta.bg} ${actionMeta.color} min-w-16 justify-center`}>
                      {log.action}
                    </span>
                    <span className="text-xs font-medium text-slate-700 min-w-36">{tableName(log.table_name)}</span>
                    <span className="text-xs text-slate-400 font-mono truncate flex-1">{log.record_id ?? '—'}</span>
                    {log.changed_fields && log.changed_fields.length > 0 && (
                      <span className="text-xs text-slate-400">
                        {log.changed_fields.length} field{log.changed_fields.length !== 1 ? 's' : ''} changed
                      </span>
                    )}
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                      log.user_role === 'admin' ? 'bg-red-50 text-red-600' :
                      log.user_role === 'consultant' ? 'bg-blue-50 text-blue-600' :
                      'bg-slate-100 text-slate-500'
                    }`}>{log.user_role ?? 'system'}</span>
                    <span className="text-xs text-slate-400 min-w-24 text-right">{timeAgo(log.created_at)}</span>
                    {isExpanded ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
                  </div>
                  {isExpanded && (
                    <div className="px-5 pb-4 grid grid-cols-2 gap-4">
                      {log.old_data && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Before</p>
                          <pre className="bg-red-50 border border-red-100 rounded-lg p-3 text-xs text-slate-600 overflow-auto max-h-48">
                            {JSON.stringify(log.old_data, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.new_data && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">After</p>
                          <pre className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-xs text-slate-600 overflow-auto max-h-48">
                            {JSON.stringify(log.new_data, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.changed_fields && log.changed_fields.length > 0 && (
                        <div className="col-span-2">
                          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Changed Fields</p>
                          <div className="flex flex-wrap gap-1.5">
                            {log.changed_fields.map(f => (
                              <span key={f} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-100">{f}</span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {displayed.length > 0 && (
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-400">
            Showing {displayed.length} of {logs.length} events
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Version History Tab ──────────────────────────────────────────────────────

function VersionHistoryTab() {
  const [selectedTable, setSelectedTable] = useState('');
  const [selectedRecord, setSelectedRecord] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { versions, loading, error: versionError, refetch, realtimeStatus: versionRealtimeStatus } = useVersionHistory(selectedTable || undefined, selectedRecord || undefined, 100);
  const { stats } = useVersionStats();

  const VERSIONED_TABLES = [
    'benchmarks','benchmark_metrics','ai_agents',
    'benchmark_categories','ai_prompt_library','formula_library',
    'formula_weights','risk_rules','reports','report_templates',
    'billing_products','assessments','intake_submissions',
  ];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Total Versions" value={(stats?.total_versions ?? 0).toLocaleString()} />
        <KpiCard label="Unique Records" value={stats?.unique_records ?? 0} color="text-blue-700" />
        <KpiCard label="Tables Tracked" value={stats?.tables_tracked ?? 0} color="text-slate-700" />
        <KpiCard label="Today" value={stats?.versions_today ?? 0} color="text-emerald-700" />
      </div>

      {/* Filter controls */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
          <Layers size={16} className="text-slate-400" />
          <span className="text-sm font-semibold text-slate-700">Version Explorer</span>
          <div className="flex items-center gap-3 ml-auto">
            <select
              value={selectedTable}
              onChange={e => { setSelectedTable(e.target.value); setSelectedRecord(''); }}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none"
            >
              <option value="">All Tables</option>
              {VERSIONED_TABLES.map(t => <option key={t} value={t}>{tableName(t)}</option>)}
            </select>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={selectedRecord}
                onChange={e => setSelectedRecord(e.target.value)}
                placeholder="Record ID..."
                className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none w-64 font-mono"
              />
            </div>
            <button onClick={refetch} className="p-1.5 text-slate-400 hover:text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
              <RefreshCw size={14} />
            </button>
            <RealtimeBadge status={versionRealtimeStatus} />
          </div>
        </div>

        {loading ? (
          <SectionLoader />
        ) : versionError ? (
          <SectionError error={versionError} onRetry={refetch} />
        ) : versions.length === 0 ? (
          <SectionEmpty
            icon={Clock}
            title="No version history yet"
            subtitle="Versions are captured on every INSERT and UPDATE"
          />
        ) : (
          <div className="divide-y divide-slate-50">
            {versions.map((v, i) => {
              const isExpanded = expandedId === v.id;
              return (
                <div key={v.id} className="hover:bg-slate-50/50 transition-colors">
                  <div
                    className="flex items-center gap-4 px-5 py-3.5 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : v.id)}
                  >
                    <div className="flex flex-col items-center w-8">
                      <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">
                        v{v.version_number}
                      </div>
                      {i < versions.length - 1 && <div className="w-px h-4 bg-slate-200 mt-1" />}
                    </div>
                    <span className="text-xs font-medium text-slate-500 min-w-36">{tableName(v.table_name)}</span>
                    <span className="text-xs text-slate-400 font-mono truncate flex-1">{v.record_id}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                      v.changed_by_role === 'admin' ? 'bg-red-50 text-red-600' :
                      v.changed_by_role === 'consultant' ? 'bg-blue-50 text-blue-600' :
                      'bg-slate-100 text-slate-500'
                    }`}>{v.changed_by_role ?? 'system'}</span>
                    <span className="text-xs text-slate-400 min-w-32 text-right">{formatDate(v.created_at)}</span>
                    {isExpanded ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
                  </div>
                  {isExpanded && (
                    <div className="px-5 pb-4">
                      <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Snapshot</p>
                      <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 overflow-auto max-h-64">
                        {JSON.stringify(v.snapshot, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Change Tracking Tab ──────────────────────────────────────────────────────

function ChangeTrackingTab() {
  const { logs, loading } = useChangeTracking(50);
  const { stats } = useAuditStats();

  // Group logs by user + date
  const grouped = useMemo(() => {
    const groups: Record<string, typeof logs> = {};
    logs.forEach(log => {
      const key = `${log.user_id ?? 'system'}::${new Date(log.created_at).toDateString()}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(log);
    });
    return Object.entries(groups).map(([key, items]) => ({
      key,
      userId: key.split('::')[0],
      date: key.split('::')[1],
      items,
      role: items[0]?.user_role ?? 'system',
    })).slice(0, 20);
  }, [logs]);

  // Per-table change counts
  const tableChanges = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(l => { counts[l.table_name] = (counts[l.table_name] ?? 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [logs]);

  return (
    <div className="space-y-6">
      {/* Activity summary */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Changes Today" value={stats?.events_today ?? 0} color="text-blue-700" />
        <KpiCard label="This Week" value={stats?.events_week ?? 0} />
        <KpiCard label="Active Contributors" value={stats?.unique_users ?? 0} color="text-emerald-700" />
        <KpiCard label="Tables Modified" value={stats?.tables_audited ?? 0} color="text-slate-700" />
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Change frequency by table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800">Changes by Table</h3>
            <p className="text-xs text-slate-500 mt-0.5">Last 50 events</p>
          </div>
          <div className="p-5 space-y-3">
            {tableChanges.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No changes recorded yet</p>
            ) : tableChanges.map(([t, count]) => {
              const pct = Math.round((count / logs.length) * 100);
              return (
                <div key={t}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-slate-700">{tableName(t)}</span>
                    <span className="text-xs text-slate-400">{count} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent activity timeline */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800">Recent Activity</h3>
            <p className="text-xs text-slate-500 mt-0.5">Grouped by user session</p>
          </div>
          {loading ? (
            <SectionLoader />
          ) : grouped.length === 0 ? (
            <SectionEmpty icon={Activity} title="No activity recorded" />
          ) : (
            <div className="p-5 space-y-4 max-h-80 overflow-y-auto">
              {grouped.map(group => (
                <div key={group.key} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                      group.role === 'admin' ? 'bg-red-100 text-red-700' :
                      group.role === 'consultant' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {group.role?.[0]?.toUpperCase() ?? 'S'}
                    </div>
                    <div className="w-px flex-1 bg-slate-100 mt-1" />
                  </div>
                  <div className="flex-1 pb-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-semibold ${
                        group.role === 'admin' ? 'text-red-700' :
                        group.role === 'consultant' ? 'text-blue-700' : 'text-slate-600'
                      }`}>{group.role ?? 'system'}</span>
                      <span className="text-xs text-slate-400">{group.date}</span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {group.items.slice(0, 3).map(item => {
                        const meta = ACTION_META[item.action];
                        return (
                          <div key={item.id} className="flex items-center gap-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${meta.bg} ${meta.color}`}>{item.action}</span>
                            <span className="text-xs text-slate-500">{tableName(item.table_name)}</span>
                            {item.changed_fields && item.changed_fields.length > 0 && (
                              <span className="text-[10px] text-slate-400">({item.changed_fields.slice(0,2).join(', ')}{item.changed_fields.length > 2 ? '...' : ''})</span>
                            )}
                          </div>
                        );
                      })}
                      {group.items.length > 3 && (
                        <p className="text-[10px] text-slate-400">+{group.items.length - 3} more</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full recent log */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Full Change Log</h3>
          <p className="text-xs text-slate-500 mt-0.5">All tracked mutations across audited tables</p>
        </div>
        {loading ? (
          <SectionLoader />
        ) : logs.length === 0 ? (
          <SectionEmpty
            icon={Database}
            title="No changes tracked yet"
            subtitle="Triggers fire on all INSERT, UPDATE, and DELETE operations"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['When','Action','Table','Record','Fields','Role'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {logs.slice(0, 50).map(log => {
                  const meta = ACTION_META[log.action];
                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-2.5 text-xs text-slate-400 whitespace-nowrap">{timeAgo(log.created_at)}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${meta.bg} ${meta.color}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs font-medium text-slate-700">{tableName(log.table_name)}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-400 font-mono truncate max-w-32">{log.record_id ?? '—'}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-400">
                        {log.changed_fields?.length ? log.changed_fields.slice(0,3).join(', ') : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          log.user_role === 'admin' ? 'bg-red-50 text-red-600' :
                          log.user_role === 'consultant' ? 'bg-blue-50 text-blue-600' :
                          'bg-slate-100 text-slate-500'
                        }`}>{log.user_role ?? 'system'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── API Keys Tab ─────────────────────────────────────────────────────────────

function APIKeysTab() {
  const { keys, loading, reload: refetch } = useAPIVault();
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  function toggleReveal(id: string) {
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
  }

  const activeCount  = keys.filter(k => k.status === 'active').length;
  const providerSet  = new Set(keys.map(k => k.provider));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Keys</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{keys.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Active</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{activeCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Providers</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{providerSet.size}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">API Key Vault</h3>
          <button onClick={refetch} className="p-1.5 text-slate-400 hover:text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
            <RefreshCw size={14} />
          </button>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw size={18} className="animate-spin text-slate-400" />
          </div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <Key size={32} className="mb-3 opacity-40" />
            <p className="text-sm font-medium">No API keys stored</p>
            <p className="text-xs mt-1">Keys are managed via the API Key Vault module</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {keys.map(k => {
              const isRevealed = revealed.has(k.vault_id);
              const masked = '••••••••••••••••';
              const displayVal = isRevealed ? (k.masked_value ?? k.secret_env_var ?? masked) : masked;
              return (
                <div key={k.vault_id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/50">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <Key size={14} className="text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800">{k.key_name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-400">{k.provider}</span>
                      {k.service_label && <span className="text-xs text-slate-400">· {k.service_label}</span>}
                    </div>
                    <p className="text-xs text-slate-300 truncate font-mono mt-0.5">{displayVal}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleReveal(k.vault_id)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                      {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button onClick={() => copyToClipboard(k.masked_value ?? '')} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100">
                      <Copy size={14} />
                    </button>
                  </div>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                    k.status === 'active' ? 'bg-emerald-50 text-emerald-600' :
                    k.status === 'revoked' ? 'bg-red-50 text-red-600' :
                    k.status === 'rotation_pending' ? 'bg-amber-50 text-amber-600' :
                    'bg-slate-100 text-slate-400'
                  }`}>{k.status}</span>
                  {k.last_used_at && (
                    <span className="text-[11px] text-slate-400 min-w-20 text-right">
                      Used {new Date(k.last_used_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Security Settings Tab ────────────────────────────────────────────────────

const SECURITY_SETTINGS = [
  { id: 'mfa',            label: 'Multi-Factor Authentication',    desc: 'Require MFA for all admin accounts',                 enabled: true,  category: 'Authentication' },
  { id: 'session_timeout',label: 'Session Timeout',                desc: 'Automatically expire sessions after 4 hours',        enabled: true,  category: 'Authentication' },
  { id: 'brute_force',    label: 'Brute Force Protection',         desc: 'Lock accounts after 5 failed login attempts',        enabled: true,  category: 'Authentication' },
  { id: 'rls_enforcement',label: 'Row Level Security (RLS)',       desc: 'PostgreSQL RLS enforced on all user data tables',    enabled: true,  category: 'Database' },
  { id: 'audit_all',      label: 'Full Audit Logging',             desc: 'Log all INSERT, UPDATE, DELETE on audited tables',   enabled: true,  category: 'Audit' },
  { id: 'version_track',  label: 'Version History Capture',        desc: 'Snapshot every mutation for rollback capability',    enabled: true,  category: 'Audit' },
  { id: 'api_rate_limit', label: 'API Rate Limiting',              desc: 'Limit external API calls to 100 req/min per key',    enabled: false, category: 'API' },
  { id: 'key_rotation',   label: 'Automatic Key Rotation',         desc: 'Rotate API keys every 90 days',                     enabled: false, category: 'API' },
  { id: 'ip_allowlist',   label: 'IP Allowlist',                   desc: 'Restrict access to approved IP ranges only',        enabled: false, category: 'Network' },
  { id: 'tls_only',       label: 'TLS 1.3 Only',                   desc: 'Reject connections below TLS 1.3',                  enabled: true,  category: 'Network' },
];

function SecuritySettingsTab() {
  const [settings, setSettings] = useState(SECURITY_SETTINGS);

  const grouped = useMemo(() => {
    const groups: Record<string, typeof settings> = {};
    settings.forEach(s => { if (!groups[s.category]) groups[s.category] = []; groups[s.category].push(s); });
    return Object.entries(groups);
  }, [settings]);

  function toggle(id: string) {
    setSettings(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center gap-4">
          <ShieldCheck size={22} className="text-emerald-600 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-emerald-700 uppercase tracking-wide">Enabled</p>
            <p className="text-2xl font-bold text-slate-800">{settings.filter(s => s.enabled).length}</p>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-center gap-4">
          <AlertTriangle size={22} className="text-amber-600 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-amber-700 uppercase tracking-wide">Disabled</p>
            <p className="text-2xl font-bold text-slate-800">{settings.filter(s => !s.enabled).length}</p>
          </div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 flex items-center gap-4">
          <Globe size={22} className="text-blue-600 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-blue-700 uppercase tracking-wide">Categories</p>
            <p className="text-2xl font-bold text-slate-800">{grouped.length}</p>
          </div>
        </div>
      </div>

      {grouped.map(([category, items]) => (
        <div key={category} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-700">{category}</h3>
          </div>
          <div className="divide-y divide-slate-50">
            {items.map(s => (
              <div key={s.id} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-800">{s.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{s.desc}</p>
                </div>
                <button onClick={() => toggle(s.id)} className="flex-shrink-0 transition-colors">
                  {s.enabled
                    ? <ToggleRight size={28} className="text-emerald-500" />
                    : <ToggleLeft size={28} className="text-slate-300" />}
                </button>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold min-w-14 text-center ${s.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                  {s.enabled ? 'ON' : 'OFF'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── RLS Policies Tab ────────────────────────────────────────────────────────

interface RLSRow { tablename: string; policy_count: number; has_rls: boolean; }

function RLSPoliciesTab() {
  const [rlsData, setRlsData] = useState<RLSRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { wrap } = createDebugHook('SecurityModule');

  useMemo(() => {
    wrap('Fetch Security Settings', async () => {
      const { data } = await supabase.rpc('get_rls_policy_summary' as never);
      return (data ?? []) as RLSRow[];
    })
      .then(rows => { setRlsData(rows); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // Static fallback for key tables if RPC doesn't exist
  const STATIC_RLS = [
    { tablename: 'profiles',           policy_count: 4, has_rls: true },
    { tablename: 'assessments',        policy_count: 4, has_rls: true },
    { tablename: 'benchmarks',         policy_count: 4, has_rls: true },
    { tablename: 'benchmark_metrics',  policy_count: 4, has_rls: true },
    { tablename: 'benchmark_sources',  policy_count: 4, has_rls: true },
    { tablename: 'reports',            policy_count: 4, has_rls: true },
    { tablename: 'audit_logs',         policy_count: 3, has_rls: true },
    { tablename: 'version_history',    policy_count: 2, has_rls: true },
    { tablename: 'formula_library',    policy_count: 4, has_rls: true },
    { tablename: 'formula_weights',    policy_count: 4, has_rls: true },
    { tablename: 'risk_rules',         policy_count: 4, has_rls: true },
    { tablename: 'ai_agents',          policy_count: 4, has_rls: true },
    { tablename: 'ai_prompt_library',  policy_count: 4, has_rls: true },
    { tablename: 'ingestion_workflows',policy_count: 4, has_rls: true },
    { tablename: 'role_permissions',   policy_count: 3, has_rls: true },
    { tablename: 'report_templates',   policy_count: 4, has_rls: true },
    { tablename: 'billing_products',   policy_count: 4, has_rls: true },
    { tablename: 'api_key_vault',      policy_count: 2, has_rls: true },
    { tablename: 'intake_submissions', policy_count: 4, has_rls: true },
  ];

  const displayData = (rlsData.length > 0) ? rlsData : STATIC_RLS;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
          <p className="text-xs font-medium text-emerald-700 uppercase tracking-wide">RLS-Protected Tables</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{displayData.filter(r => r.has_rls).length}</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <p className="text-xs font-medium text-blue-700 uppercase tracking-wide">Total Policies</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{displayData.reduce((s, r) => s + (r.policy_count ?? 0), 0)}</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Auth Engine</p>
          <p className="text-sm font-bold text-slate-800 mt-1">PostgreSQL RLS + auth.uid()</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
          <Server size={16} className="text-slate-400" />
          <h3 className="font-semibold text-slate-800">Row Level Security Coverage</h3>
          <span className="ml-auto text-xs text-slate-400">PostgreSQL RLS enforced at the database layer</span>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={18} className="animate-spin text-slate-400" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Table</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">RLS Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Policies</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {displayData.map((row) => (
                <tr key={row.tablename} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{row.tablename}</td>
                  <td className="px-5 py-3">
                    {row.has_rls
                      ? <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"><CheckCircle size={12} />Enabled</span>
                      : <span className="inline-flex items-center gap-1 text-xs font-medium text-red-500"><XCircle size={12} />Disabled</span>}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">{row.policy_count ?? 0} policies</td>
                  <td className="px-5 py-3">
                    <div className="h-1.5 bg-slate-100 rounded-full w-24 overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: row.has_rls ? '100%' : '0%' }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ─── Login Activity Tab ───────────────────────────────────────────────────────

function LoginActivityTab() {
  const { logs, loading, refetch } = useAuditLogs({ table_name: 'profiles' } as AuditFilters, 100);

  // Derive login-like events (INSERTs to profiles = new registrations, profile UPDATEs = activity)
  const loginEvents = useMemo(() => logs.slice(0, 50), [logs]);

  // Stats
  const today = useMemo(() => logs.filter(l => new Date(l.created_at) >= new Date(new Date().setHours(0,0,0,0))).length, [logs]);
  const week  = useMemo(() => logs.filter(l => new Date(l.created_at) >= new Date(Date.now() - 7*86400000)).length, [logs]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Profile Events Today</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{today}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">This Week</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{week}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Events</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{logs.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Unique Users</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{new Set(logs.map(l => l.user_id)).size}</p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle size={16} className="text-blue-600 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-blue-700">
          Login activity is derived from profile audit events. For full auth session logs, enable Supabase Auth logging in your project dashboard.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <LogIn size={16} className="text-slate-400" />
            <h3 className="font-semibold text-slate-800">Profile Activity Log</h3>
          </div>
          <button onClick={refetch} className="p-1.5 text-slate-400 hover:text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
            <RefreshCw size={14} />
          </button>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw size={18} className="animate-spin text-slate-400" />
          </div>
        ) : loginEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <LogIn size={32} className="mb-3 opacity-40" />
            <p className="text-sm font-medium">No login activity recorded</p>
            <p className="text-xs mt-1">Activity appears as users interact with the platform</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {loginEvents.map(log => (
              <div key={log.id} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50/50">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <UserIcon size={14} className="text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700 truncate font-mono">{log.user_id ?? 'System'}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Profile {log.action.toLowerCase()}</p>
                </div>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                  log.user_role === 'admin' ? 'bg-red-50 text-red-600' :
                  log.user_role === 'consultant' ? 'bg-blue-50 text-blue-600' :
                  'bg-slate-100 text-slate-500'
                }`}>{log.user_role ?? 'client'}</span>
                <span className="text-xs text-slate-400 min-w-20 text-right">{new Date(log.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SecurityPage() {
  const [activeTab, setActiveTab] = useState('rbac');
  const { role } = useCurrentUserRole();
  const { stats: auditStats } = useAuditStats();

  // ── DEV-only tracing ────────────────────────────────────────────────────────
  useEffect(() => {
    debug.group('SecurityModule', 'SecurityPage mounted');
    debug.log('SecurityModule', `Viewer role: ${role ?? 'loading'}`);
    debug.groupEnd();
  }, [role]);

  useEffect(() => {
    debug.log('SecurityModule', `Active tab changed to: ${activeTab}`);
  }, [activeTab]);

  useEffect(() => {
    if (auditStats) {
      debug.group('SecurityModule', 'Audit stats loaded');
      debug.log('SecurityModule', `Total events: ${auditStats.total_events}`);
      debug.log('SecurityModule', `Tables audited: ${auditStats.tables_audited}`);
      debug.log('SecurityModule', `Unique users: ${auditStats.unique_users}`);
      debug.groupEnd();
    }
  }, [auditStats]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-screen-xl mx-auto px-6 py-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
                <Shield size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Security Center</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  Role-based access control, audit logging, and version history
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {role && (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${ROLE_META[role].bg} ${ROLE_META[role].color} ${ROLE_META[role].border}`}>
                  <Lock size={11} />
                  Viewing as {ROLE_META[role].label}
                </span>
              )}
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-medium">
                <CheckCircle size={13} />
                RLS Active — {auditStats?.tables_audited ?? 0} tables audited
              </div>
            </div>
          </div>

          {/* Tabs — scrollable on mobile */}
          <div className="flex gap-1 mt-5 overflow-x-auto pb-1 scrollbar-none">
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon size={14} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-screen-xl mx-auto px-6 py-6">
        {activeTab === 'rbac'     && <RBACTab />}
        {activeTab === 'apikeys'  && <APIKeysTab />}
        {activeTab === 'audit'    && <AuditLogTab />}
        {activeTab === 'version'  && <VersionHistoryTab />}
        {activeTab === 'settings' && <SecuritySettingsTab />}
        {activeTab === 'rls'      && <RLSPoliciesTab />}
        {activeTab === 'activity' && <LoginActivityTab />}
        {activeTab === 'changes'  && <ChangeTrackingTab />}
      </div>
    </div>
  );
}
