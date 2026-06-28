import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

// ── Stat Card ──────────────────────────────────────────────
interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: { value: number; label: string };
  accent?: boolean;
}

export function StatCard({
  title, value, subtitle, icon: Icon,
  iconColor = 'text-primary-600', iconBg = 'bg-primary-100',
  trend, accent,
}: StatCardProps) {
  return (
    <div className={`card p-5 ${accent ? 'border-primary-200 bg-primary-50/30' : ''}`}>
      <div className="flex items-start justify-between">
        <div className={`p-2.5 rounded-lg ${iconBg}`}>
          <Icon size={20} className={iconColor} />
        </div>
        {trend && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${trend.value >= 0 ? 'bg-success-100 text-success-700' : 'bg-error-100 text-error-700'}`}>
            {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-navy-900">{value}</p>
        <p className="text-sm font-medium text-navy-700 mt-0.5">{title}</p>
        {subtitle && <p className="text-xs text-navy-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Status Badge ───────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  active:     { label: 'Active',      cls: 'badge-success' },
  inactive:   { label: 'Inactive',    cls: 'badge-warning' },
  deprecated: { label: 'Deprecated',  cls: 'bg-navy-100 text-navy-600 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium' },
  error:      { label: 'Error',       cls: 'badge-error' },
  draft:      { label: 'Draft',       cls: 'badge-warning' },
  pending:    { label: 'Pending',     cls: 'badge-info' },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, cls: 'badge-info' };
  return <span className={cfg.cls}>{cfg.label}</span>;
}

// ── Source Type Badge ─────────────────────────────────────
const SOURCE_TYPE_CONFIG: Record<string, { label: string; cls: string }> = {
  api:            { label: 'API',             cls: 'bg-primary-100 text-primary-700 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold' },
  research_report:{ label: 'Research Report', cls: 'bg-accent-100 text-accent-700 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold' },
  manual_entry:   { label: 'Manual Entry',    cls: 'bg-navy-100 text-navy-700 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold' },
  client_data:    { label: 'Client Data',     cls: 'bg-success-100 text-success-700 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold' },
};

export function SourceTypeBadge({ type }: { type: string }) {
  const cfg = SOURCE_TYPE_CONFIG[type] ?? { label: type, cls: 'badge-info' };
  return <span className={cfg.cls}>{cfg.label}</span>;
}

// ── Empty State ───────────────────────────────────────────
export function EmptyState({
  icon: Icon, title, description, action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-16">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-navy-100 mb-4">
        <Icon size={28} className="text-navy-400" />
      </div>
      <h3 className="text-base font-semibold text-navy-800">{title}</h3>
      <p className="text-sm text-navy-500 mt-1 max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

// ── Section Header ─────────────────────────────────────────
export function SectionHeader({
  title, description, action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
        {description && <p className="text-navy-500 mt-1 text-sm">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// ── Page Wrapper ───────────────────────────────────────────
export function PageWrapper({ children }: { children: ReactNode }) {
  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto animate-fade-in">
      {children}
    </div>
  );
}

// ── Tab Nav ────────────────────────────────────────────────
export function TabNav({
  tabs, active, onChange,
}: {
  tabs: { key: string; label: string; count?: number }[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex gap-1 bg-navy-100 p-1 rounded-lg w-fit">
      {tabs.map(tab => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            active === tab.key
              ? 'bg-white text-navy-900 shadow-sm'
              : 'text-navy-500 hover:text-navy-700'
          }`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
              active === tab.key ? 'bg-primary-100 text-primary-700' : 'bg-navy-200 text-navy-600'
            }`}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// ── Confirm Modal ──────────────────────────────────────────
export function ConfirmModal({
  open, title, message, confirmLabel = 'Confirm',
  confirmClass = 'btn-primary', onConfirm, onCancel, loading,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmClass?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-scale-in">
        <h3 className="text-lg font-semibold text-navy-900">{title}</h3>
        <p className="text-sm text-navy-600 mt-2">{message}</p>
        <div className="flex gap-3 mt-6 justify-end">
          <button onClick={onCancel} className="btn-ghost" disabled={loading}>Cancel</button>
          <button onClick={onConfirm} className={confirmClass} disabled={loading}>
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Loading Skeleton ───────────────────────────────────────
export function SkeletonRow({ cols = 4 }: { cols?: number }) {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-6 py-4">
          <div className="h-4 bg-navy-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

// ── Data Table wrapper ─────────────────────────────────────
export function DataTable({
  headers, children, loading, rows = 5,
}: {
  headers: string[];
  children: ReactNode;
  loading?: boolean;
  rows?: number;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-navy-100">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-navy-50 border-b border-navy-100">
            {headers.map(h => (
              <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-navy-500 uppercase tracking-wider">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-50 bg-white">
          {loading
            ? Array.from({ length: rows }).map((_, i) => <SkeletonRow key={i} cols={headers.length} />)
            : children}
        </tbody>
      </table>
    </div>
  );
}

// ── Search Input ───────────────────────────────────────────
export function SearchInput({
  value, onChange, placeholder = 'Search…',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="input-field max-w-xs py-2 text-sm"
    />
  );
}
