import { useState } from 'react';
import { Bell, CheckCheck, ClipboardList, FileText, FolderOpen, Calendar, CreditCard, Cpu, AlertTriangle, RefreshCw, Check } from 'lucide-react';
import { useClientNotifications, type ClientNotification } from '../../hooks/useClientMeetings';

const TYPE_CFG: Record<string, { icon: typeof Bell; bg: string; iconColor: string; label: string }> = {
  assessment: { icon: ClipboardList, bg: 'bg-primary-50',  iconColor: 'text-primary-600',  label: 'Assessment' },
  report:     { icon: FileText,      bg: 'bg-accent-50',   iconColor: 'text-accent-600',   label: 'Report' },
  document:   { icon: FolderOpen,   bg: 'bg-success-50',  iconColor: 'text-success-600',  label: 'Document' },
  meeting:    { icon: Calendar,      bg: 'bg-warning-50',  iconColor: 'text-warning-600',  label: 'Meeting' },
  billing:    { icon: CreditCard,    bg: 'bg-slate-50',    iconColor: 'text-slate-500',    label: 'Billing' },
  finding:    { icon: AlertTriangle, bg: 'bg-error-50',    iconColor: 'text-error-600',    label: 'Finding' },
  system:     { icon: Cpu,           bg: 'bg-slate-50',    iconColor: 'text-slate-400',    label: 'System' },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function NotificationItem({ notif, onMarkRead }: { notif: ClientNotification; onMarkRead: (id: string) => void }) {
  const cfg = TYPE_CFG[notif.type] ?? TYPE_CFG.system;
  const Icon = cfg.icon;
  return (
    <div
      onClick={() => { if (!notif.is_read) onMarkRead(notif.id); }}
      className={`flex gap-3 px-5 py-4 hover:bg-slate-50 transition-colors cursor-pointer ${!notif.is_read ? 'bg-primary-50/40' : ''}`}
    >
      <div className={`p-2.5 rounded-xl shrink-0 h-fit ${cfg.bg}`}>
        <Icon size={14} className={cfg.iconColor} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm font-semibold leading-snug ${notif.is_read ? 'text-slate-700' : 'text-slate-900'}`}>{notif.title}</p>
          <div className="flex items-center gap-1.5 shrink-0">
            {!notif.is_read && <span className="w-2 h-2 rounded-full bg-primary-500 shrink-0" />}
            <span className="text-xs text-slate-400 whitespace-nowrap">{timeAgo(notif.created_at)}</span>
          </div>
        </div>
        {notif.body && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{notif.body}</p>}
        <span className={`mt-1.5 inline-block text-xs font-medium px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.iconColor}`}>{cfg.label}</span>
      </div>
    </div>
  );
}

export default function ClientNotificationsPage() {
  const { notifications, loading, unreadCount, markRead, markAllRead, refresh } = useClientNotifications();
  const [filter, setFilter] = useState('all');

  const types = ['all', ...Array.from(new Set(notifications.map(n => n.type)))];
  const filtered = notifications.filter(n => filter === 'all' || n.type === filter);
  const unreadFiltered = filtered.filter(n => !n.is_read).length;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Notifications
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primary-600 rounded-full">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Stay up to date with your account activity</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="inline-flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 border border-primary-200 bg-primary-50 px-3 py-2 rounded-xl transition-colors">
              <CheckCheck size={14} />Mark all read
            </button>
          )}
          <button onClick={refresh} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 border border-slate-200 bg-white px-3 py-2 rounded-xl hover:border-slate-300 transition-colors">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total',  value: notifications.length,              color: 'text-slate-900' },
          { label: 'Unread', value: unreadCount,                        color: 'text-primary-700' },
          { label: 'Read',   value: notifications.length - unreadCount, color: 'text-success-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {types.map(t => (
          <button key={t} onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${filter === t ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {t === 'all' ? `All (${notifications.length})` : `${TYPE_CFG[t]?.label ?? t} (${notifications.filter(n => n.type === t).length})`}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="flex gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-xl animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
                  <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Bell size={36} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-semibold text-slate-700">{filter === 'all' ? 'No notifications yet' : `No ${filter} notifications`}</p>
            <p className="text-xs text-slate-400 mt-1">Activity from your assessments, reports, and meetings will appear here.</p>
          </div>
        ) : (
          <>
            {unreadFiltered > 0 && (
              <div className="px-5 py-2.5 bg-primary-50 border-b border-primary-100">
                <p className="text-xs font-semibold text-primary-600">{unreadFiltered} unread — click to mark as read</p>
              </div>
            )}
            <div className="divide-y divide-slate-50">
              {filtered.map(n => <NotificationItem key={n.id} notif={n} onMarkRead={markRead} />)}
            </div>
          </>
        )}
      </div>

      {!loading && filtered.length > 0 && unreadFiltered > 0 && (
        <button onClick={markAllRead} className="w-full flex items-center justify-center gap-2 py-3 text-sm text-primary-600 hover:text-primary-700 border border-primary-200 bg-primary-50 rounded-2xl transition-colors">
          <Check size={15} />Mark all notifications as read
        </button>
      )}
    </div>
  );
}
