import { useState } from 'react';
import { Calendar, Clock, Video, MapPin, User, RefreshCw, CheckCircle2, XCircle, AlertCircle, ChevronRight } from 'lucide-react';
import { useClientMeetings, type ClientMeeting } from '../../hooks/useClientMeetings';

const TYPE_LABELS: Record<string, string> = {
  assessment_review: 'Assessment Review', safety_check: 'Safety Check',
  onboarding: 'Onboarding', quarterly_review: 'Quarterly Review',
  document_review: 'Document Review', consultation: 'Consultation', follow_up: 'Follow-Up',
};

const TYPE_COLORS: Record<string, string> = {
  assessment_review: 'bg-primary-100 text-primary-700', safety_check: 'bg-warning-100 text-warning-700',
  onboarding: 'bg-success-100 text-success-700', quarterly_review: 'bg-accent-100 text-accent-700',
  document_review: 'bg-slate-100 text-slate-700', consultation: 'bg-primary-50 text-primary-600',
  follow_up: 'bg-orange-100 text-orange-700',
};

const STATUS_CFG: Record<string, { label: string; icon: typeof CheckCircle2; color: string }> = {
  scheduled:   { label: 'Scheduled',   icon: Clock,        color: 'text-primary-600 bg-primary-50' },
  confirmed:   { label: 'Confirmed',   icon: CheckCircle2, color: 'text-success-600 bg-success-50' },
  completed:   { label: 'Completed',   icon: CheckCircle2, color: 'text-slate-500 bg-slate-100' },
  cancelled:   { label: 'Cancelled',   icon: XCircle,      color: 'text-error-600 bg-error-50' },
  rescheduled: { label: 'Rescheduled', icon: AlertCircle,  color: 'text-warning-600 bg-warning-50' },
};

function MeetingCard({ meeting }: { meeting: ClientMeeting }) {
  const d = new Date(meeting.scheduled_at);
  const status = STATUS_CFG[meeting.status] ?? STATUS_CFG.scheduled;
  const StatusIcon = status.icon;
  const isUpcoming = d > new Date() && meeting.status !== 'cancelled';

  return (
    <div className={`bg-white rounded-2xl border shadow-sm p-5 transition-all hover:shadow-md ${isUpcoming ? 'border-slate-200' : 'border-slate-100 opacity-80'}`}>
      <div className="flex gap-4">
        <div className="w-14 shrink-0 flex flex-col items-center justify-center bg-primary-50 rounded-xl py-2 px-1 text-center">
          <p className="text-xs font-semibold text-primary-500 uppercase">{d.toLocaleDateString('en-US', { month: 'short' })}</p>
          <p className="text-2xl font-black text-primary-700 leading-none">{d.getDate()}</p>
          <p className="text-xs text-primary-400 mt-0.5">{d.toLocaleDateString('en-US', { weekday: 'short' })}</p>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900">{meeting.title}</h3>
            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${status.color}`}>
              <StatusIcon size={10} />{status.label}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Clock size={11} />{d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · {meeting.duration_minutes} min
            </span>
            {meeting.consultant_name && <span className="flex items-center gap-1 text-xs text-slate-500"><User size={11} />{meeting.consultant_name}</span>}
            {meeting.location && <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={11} />{meeting.location}</span>}
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[meeting.meeting_type] ?? 'bg-slate-100 text-slate-600'}`}>
              {TYPE_LABELS[meeting.meeting_type] ?? meeting.meeting_type}
            </span>
            {meeting.meeting_url && isUpcoming && (
              <a href={meeting.meeting_url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 px-3 py-1.5 rounded-lg transition-colors">
                <Video size={11} />Join Meeting
              </a>
            )}
          </div>
          {meeting.notes && <p className="mt-2 text-xs text-slate-400 italic line-clamp-2">{meeting.notes}</p>}
        </div>
      </div>
    </div>
  );
}

export default function ClientMeetingsPage() {
  const { meetings, loading, refresh } = useClientMeetings();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const now = new Date();
  const upcoming = meetings.filter(m => new Date(m.scheduled_at) >= now && m.status !== 'cancelled' && m.status !== 'completed');
  const past = meetings.filter(m => new Date(m.scheduled_at) < now || m.status === 'completed' || m.status === 'cancelled');
  const displayed = tab === 'upcoming' ? upcoming : [...past].reverse();

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Meetings</h1>
          <p className="text-slate-500 mt-1 text-sm">Upcoming and past consultation sessions</p>
        </div>
        <button onClick={refresh} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 border border-slate-200 bg-white px-4 py-2 rounded-xl hover:border-slate-300 transition-colors self-start sm:self-auto">
          <RefreshCw size={14} />Refresh
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Upcoming',  value: upcoming.length,                                         color: 'text-primary-700' },
          { label: 'Completed', value: past.filter(m => m.status === 'completed').length,       color: 'text-success-700' },
          { label: 'Cancelled', value: meetings.filter(m => m.status === 'cancelled').length,   color: 'text-error-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {(['upcoming', 'past'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors capitalize ${tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {t} ({t === 'upcoming' ? upcoming.length : past.length})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}</div>
      ) : displayed.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
          <Calendar size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-700">{tab === 'upcoming' ? 'No upcoming meetings' : 'No past meetings'}</p>
          <p className="text-xs text-slate-400 mt-1">{tab === 'upcoming' ? 'Your consultant will schedule meetings as your assessment progresses.' : 'Completed meetings will appear here.'}</p>
        </div>
      ) : (
        <div className="space-y-3">{displayed.map(m => <MeetingCard key={m.id} meeting={m} />)}</div>
      )}

      <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 flex gap-3">
        <ChevronRight size={16} className="text-primary-500 shrink-0 mt-0.5" />
        <p className="text-xs text-primary-700">Meetings are scheduled by your TBHI consultant. To request a meeting, contact your consultant directly or reach out to support.</p>
      </div>
    </div>
  );
}
