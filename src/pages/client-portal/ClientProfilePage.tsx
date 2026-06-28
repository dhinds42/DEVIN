import { useState } from 'react';
import {
  User, Camera, Save, Building2,
  Shield, CheckCircle2, AlertCircle, Edit3,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../hooks/useOrganization';
import { useClientPortalData } from '../../hooks/useClientPortal';

export default function ClientProfilePage() {
  const { profile, updatePassword } = useAuth();
  const { organization } = useOrganization();
  const { updateProfile, assessments, documents } = useClientPortalData();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [form, setForm] = useState({
    first_name: profile?.first_name ?? '',
    last_name: profile?.last_name ?? '',
  });

  const [pwSection, setPwSection] = useState(false);
  const [pw, setPw] = useState({ next: '', confirm: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);

  const initials = profile
    ? `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase()
    : 'U';

  const handleSaveProfile = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile({ first_name: form.first_name.trim(), last_name: form.last_name.trim() });
      setSaveSuccess(true);
      setEditing(false);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (pw.next !== pw.confirm) { setPwError('Passwords do not match.'); return; }
    if (pw.next.length < 6) { setPwError('Password must be at least 6 characters.'); return; }
    setPwSaving(true);
    setPwError(null);
    try {
      await updatePassword(pw.next);
      setPwSuccess(true);
      setPw({ next: '', confirm: '' });
      setPwSection(false);
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <p className="text-slate-500 mt-1 text-sm">Manage your personal information</p>
      </div>

      {saveSuccess && (
        <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-success-600" />
          <p className="text-sm font-medium text-success-700">Profile updated successfully!</p>
        </div>
      )}
      {pwSuccess && (
        <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-success-600" />
          <p className="text-sm font-medium text-success-700">Password updated successfully!</p>
        </div>
      )}

      {/* Avatar + info */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-5 border-b border-slate-100 mb-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-primary-600 flex items-center justify-center text-white text-2xl font-black">
              {initials}
            </div>
            <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-50 shadow-sm transition-colors">
              <Camera size={13} />
            </button>
          </div>

          <div className="flex-1">
            <h2 className="text-lg font-bold text-slate-900">{profile?.first_name} {profile?.last_name}</h2>
            <p className="text-sm text-slate-500 capitalize mt-0.5">{profile?.role}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                profile?.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-slate-100 text-slate-500'
              }`}>
                {profile?.status ?? 'active'}
              </span>
              <span className="text-xs text-slate-400">
                Member since {profile
                  ? new Date(profile.created_at).toLocaleDateString('en', { month: 'long', year: 'numeric' })
                  : '—'}
              </span>
            </div>
          </div>

          {!editing && (
            <button
              onClick={() => { setEditing(true); setForm({ first_name: profile?.first_name ?? '', last_name: profile?.last_name ?? '' }); }}
              className="btn-secondary text-sm py-2 px-4 gap-2 shrink-0"
            >
              <Edit3 size={15} /> Edit Profile
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          {[
            { label: 'Assessments', value: assessments.length },
            { label: 'Documents',   value: documents.length },
            { label: 'Completed',   value: assessments.filter(a => a.status === 'completed').length },
          ].map(s => (
            <div key={s.label} className="text-center p-3 bg-slate-50 rounded-xl">
              <p className="text-xl font-black text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {editing ? (
          <div className="space-y-4">
            {saveError && (
              <div className="bg-error-50 border border-error-200 rounded-xl p-3 flex items-center gap-2 text-sm text-error-700">
                <AlertCircle size={15} /> {saveError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="input-label">First Name</label>
                <input className="input-field" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div>
                <label className="input-label">Last Name</label>
                <input className="input-field" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setEditing(false)} className="btn-ghost flex-1" disabled={saving}>Cancel</button>
              <button onClick={handleSaveProfile} className="btn-primary flex-1 gap-2" disabled={saving}>
                {saving ? 'Saving…' : <><Save size={15} /> Save Changes</>}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <User size={16} className="text-slate-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Full Name</p>
                <p className="text-sm font-medium text-slate-800">{profile?.first_name} {profile?.last_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <Building2 size={16} className="text-slate-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Organization</p>
                <p className="text-sm font-medium text-slate-800">{organization?.name ?? '—'}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Organization */}
      {organization && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Building2 size={16} className="text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-800">Organization</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Company Name',       value: organization.name },
              { label: 'Subscription Tier',  value: organization.subscription_tier, capitalize: true },
              { label: 'DOT Number',         value: organization.dot_number ?? '—' },
              { label: 'MC Number',          value: organization.mc_number ?? '—' },
              { label: 'Account Status',     value: organization.status, capitalize: true },
              { label: 'Member Since',       value: new Date(organization.created_at).toLocaleDateString('en', { month: 'long', year: 'numeric' }) },
            ].map(item => (
              <div key={item.label} className="p-3 bg-slate-50 rounded-xl">
                <p className="text-xs text-slate-400">{item.label}</p>
                <p className={`text-sm font-medium text-slate-800 mt-0.5 ${item.capitalize ? 'capitalize' : ''}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Security */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-800">Security</h3>
          </div>
          {!pwSection && (
            <button onClick={() => setPwSection(true)} className="text-xs text-primary-600 font-medium hover:text-primary-700">
              Change Password
            </button>
          )}
        </div>

        {!pwSection ? (
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <div className="w-2 h-2 rounded-full bg-success-500 shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-800">Password</p>
              <p className="text-xs text-slate-400">Last changed — contact support if you need help</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {pwError && (
              <div className="bg-error-50 border border-error-200 rounded-xl p-3 flex items-center gap-2 text-sm text-error-700">
                <AlertCircle size={15} /> {pwError}
              </div>
            )}
            <div>
              <label className="input-label">New Password</label>
              <input type="password" className="input-field" value={pw.next} onChange={e => setPw(p => ({ ...p, next: e.target.value }))} />
            </div>
            <div>
              <label className="input-label">Confirm New Password</label>
              <input type="password" className="input-field" value={pw.confirm} onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setPwSection(false); setPw({ next: '', confirm: '' }); setPwError(null); }} className="btn-ghost flex-1" disabled={pwSaving}>Cancel</button>
              <button onClick={handleChangePassword} className="btn-primary flex-1" disabled={pwSaving}>
                {pwSaving ? 'Updating…' : 'Update Password'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
