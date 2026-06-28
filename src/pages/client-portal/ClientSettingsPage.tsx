import { useState } from 'react';
import { Settings, Bell, Eye, Shield, ChevronRight, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useClientPreferences } from '../../hooks/useClientMeetings';

interface ToggleProps { enabled: boolean; onChange: (v: boolean) => void; label: string; description?: string; }

function Toggle({ enabled, onChange, label, description }: ToggleProps) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex-1 min-w-0 pr-4">
        <p className="text-sm font-medium text-slate-800">{label}</p>
        {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
      </div>
      <button onClick={() => onChange(!enabled)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${enabled ? 'bg-primary-600' : 'bg-slate-200'}`}>
        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}

export default function ClientSettingsPage() {
  const { profile } = useAuth();
  const { prefs, setPrefs, loading, saving, save } = useClientPreferences();
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    await save(prefs);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const setN = (k: string, v: boolean) => setPrefs(p => ({ ...p, notifications: { ...p.notifications, [k]: v } }));
  const setP = (k: string, v: boolean) => setPrefs(p => ({ ...p, privacy:        { ...p.privacy,        [k]: v } }));
  const setD = (k: string, v: boolean) => setPrefs(p => ({ ...p, display:        { ...p.display,        [k]: v } }));

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="text-slate-500 mt-1 text-sm">Customize your portal experience</p>
        </div>
        <button onClick={handleSave} disabled={saving || loading}
          className="btn-primary gap-2 text-sm py-2.5 px-4 self-start sm:self-auto">
          {saving
            ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</>
            : <><Save size={15} /> Save Settings</>}
        </button>
      </div>

      {saved && (
        <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-success-600" />
          <p className="text-sm font-medium text-success-700">Settings saved successfully!</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}</div>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-1"><Bell size={16} className="text-primary-600" /><h3 className="text-sm font-semibold text-slate-800">Notifications</h3></div>
            <p className="text-xs text-slate-400 mb-4">Choose what updates you receive via email</p>
            <div className="divide-y divide-slate-100">
              <Toggle enabled={!!prefs.notifications.assessmentUpdates} onChange={v => setN('assessmentUpdates', v)} label="Assessment Updates"  description="When your assessment status changes" />
              <Toggle enabled={!!prefs.notifications.reportReady}       onChange={v => setN('reportReady', v)}       label="Report Ready"        description="When a new report is available for download" />
              <Toggle enabled={!!prefs.notifications.documentRequest}   onChange={v => setN('documentRequest', v)}   label="Document Requests"   description="When your consultant requests documents" />
              <Toggle enabled={!!prefs.notifications.meetingReminders}  onChange={v => setN('meetingReminders', v)}  label="Meeting Reminders"   description="24-hour reminders for upcoming meetings" />
              <Toggle enabled={!!prefs.notifications.billingAlerts}     onChange={v => setN('billingAlerts', v)}     label="Billing Alerts"      description="Payment receipts and renewal reminders" />
              <Toggle enabled={!!prefs.notifications.newsletters}       onChange={v => setN('newsletters', v)}       label="TBHI Newsletter"     description="Industry news and best practices" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-1"><Shield size={16} className="text-success-600" /><h3 className="text-sm font-semibold text-slate-800">Privacy & Data</h3></div>
            <p className="text-xs text-slate-400 mb-4">Control how your data is used</p>
            <div className="divide-y divide-slate-100">
              <Toggle enabled={!!prefs.privacy.shareDataWithConsultant}   onChange={v => setP('shareDataWithConsultant', v)}   label="Share Data with Consultant"        description="Allow your consultant to view detailed metrics" />
              <Toggle enabled={!!prefs.privacy.allowBenchmarkAggregation} onChange={v => setP('allowBenchmarkAggregation', v)} label="Anonymous Benchmark Contribution"  description="Contribute anonymized data to improve industry benchmarks" />
              <Toggle enabled={!!prefs.privacy.marketingEmails}           onChange={v => setP('marketingEmails', v)}           label="Marketing Communications"          description="Receive promotional offers and product updates" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-1"><Eye size={16} className="text-accent-600" /><h3 className="text-sm font-semibold text-slate-800">Display Preferences</h3></div>
            <p className="text-xs text-slate-400 mb-4">Customize how information is shown</p>
            <div className="divide-y divide-slate-100">
              <Toggle enabled={!!prefs.display.compactMode}    onChange={v => setD('compactMode', v)}    label="Compact Mode"             description="Reduce spacing to fit more content" />
              <Toggle enabled={!!prefs.display.showBenchmarks} onChange={v => setD('showBenchmarks', v)} label="Show Industry Benchmarks" description="Display benchmark comparisons in reports" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4"><Settings size={16} className="text-slate-500" /><h3 className="text-sm font-semibold text-slate-800">Account</h3></div>
            <div className="space-y-2">
              {[
                { label: 'Download My Data', description: 'Export all your assessment and report data', disabled: true },
                { label: 'Contact Support',  description: 'Reach out to the TBHI support team',        disabled: false },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <div>
                    <p className={`text-sm font-medium ${item.disabled ? 'text-slate-400' : 'text-slate-700'}`}>{item.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>
                  </div>
                  <ChevronRight size={16} className="text-slate-300" />
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="p-3 bg-error-50 border border-error-200 rounded-xl flex items-start gap-3">
                <AlertCircle size={16} className="text-error-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-error-700">Delete Account</p>
                  <p className="text-xs text-error-600 mt-0.5">To delete your account, contact your TBHI consultant or support. This action is permanent and cannot be undone.</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="text-center text-xs text-slate-400 pb-4">
        <p>Account ID: {profile?.id?.slice(0, 8) ?? '—'}…</p>
        <p className="mt-1">TBHI Client Portal v1.0 · <a href="#" className="hover:text-slate-600">Privacy Policy</a> · <a href="#" className="hover:text-slate-600">Terms of Service</a></p>
      </div>
    </div>
  );
}
