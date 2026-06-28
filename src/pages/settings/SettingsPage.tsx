import { useState } from 'react';
import { User, Building2, CreditCard, Bell, Shield, Terminal, ToggleLeft, ToggleRight, CheckCircle, AlertTriangle, Server } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../hooks/useOrganization';
import { useDebugSettings } from '../../hooks/useDebugSettings';
import ServerLogsPage from '../admin/ServerLogsPage';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const { profile } = useAuth();
  const { organization } = useOrganization();

  const isAdmin = profile?.role === 'admin';

  const TABS = [
    { id: 'profile',       label: 'Profile',       icon: User },
    { id: 'organization',  label: 'Organization',  icon: Building2 },
    { id: 'billing',       label: 'Billing',       icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security',      label: 'Security',      icon: Shield },
    ...(isAdmin ? [
      { id: 'admin',       label: 'Admin',       icon: Terminal },
      { id: 'server-logs', label: 'Server Logs', icon: Server },
    ] : []),
  ];

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
        <p className="text-navy-500 mt-1">Manage your account and organization settings.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Tabs */}
        <nav className="lg:w-56 flex-shrink-0">
          <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-navy-600 hover:bg-navy-50'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Content */}
        <div className="flex-1 card p-6">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-navy-900">Profile Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">First Name</label>
                  <input type="text" className="input-field" defaultValue={profile?.first_name || ''} />
                </div>
                <div>
                  <label className="input-label">Last Name</label>
                  <input type="text" className="input-field" defaultValue={profile?.last_name || ''} />
                </div>
                <div className="sm:col-span-2">
                  <label className="input-label">Email</label>
                  <input type="email" className="input-field" defaultValue={profile?.email || ''} disabled />
                </div>
                <div>
                  <label className="input-label">Role</label>
                  <input type="text" className="input-field" defaultValue={profile?.role || ''} disabled />
                </div>
              </div>
              <button className="btn-primary">Save Changes</button>
            </div>
          )}

          {activeTab === 'organization' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-navy-900">Organization Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="input-label">Organization Name</label>
                  <input type="text" className="input-field" defaultValue={organization?.name || ''} />
                </div>
                <div>
                  <label className="input-label">DOT Number</label>
                  <input type="text" className="input-field" defaultValue={organization?.dot_number || ''} />
                </div>
                <div>
                  <label className="input-label">MC Number</label>
                  <input type="text" className="input-field" defaultValue={organization?.mc_number || ''} />
                </div>
              </div>
              <button className="btn-primary">Save Changes</button>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-navy-900">Billing &amp; Subscription</h2>
              <div className="p-4 rounded-lg bg-navy-50 border border-navy-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-navy-900 capitalize">
                      {organization?.subscription_tier || 'Starter'} Plan
                    </p>
                    <p className="text-sm text-navy-500 mt-1">
                      Status:{' '}
                      <span className="capitalize font-medium">
                        {organization?.subscription_status || 'Trialing'}
                      </span>
                    </p>
                  </div>
                  <button className="btn-secondary text-sm">Upgrade Plan</button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-navy-900">Notification Preferences</h2>
              <div className="space-y-4">
                {[
                  'Assessment completion alerts',
                  'Critical finding notifications',
                  'Benchmark update alerts',
                  'Monthly health summary reports',
                  'System maintenance notices',
                ].map((pref) => (
                  <label key={pref} className="flex items-center justify-between py-2">
                    <span className="text-sm text-navy-700">{pref}</span>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </label>
                ))}
              </div>
              <button className="btn-primary">Save Preferences</button>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-navy-900">Security Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="input-label">Current Password</label>
                  <input type="password" className="input-field" />
                </div>
                <div>
                  <label className="input-label">New Password</label>
                  <input type="password" className="input-field" />
                </div>
                <div>
                  <label className="input-label">Confirm New Password</label>
                  <input type="password" className="input-field" />
                </div>
              </div>
              <button className="btn-primary">Update Password</button>
            </div>
          )}

          {activeTab === 'admin' && isAdmin && <AdminSettingsTab />}
          {activeTab === 'server-logs' && isAdmin && <ServerLogsPage />}
        </div>
      </div>
    </div>
  );
}

// ── Admin Settings Tab ────────────────────────────────────────────────────────

function AdminSettingsTab() {
  const { debugEnabled, loading, saving, error, setDebugEnabled } = useDebugSettings();
  const [savedConfirmation, setSavedConfirmation] = useState(false);

  async function handleToggle(value: boolean) {
    await setDebugEnabled(value);
    setSavedConfirmation(true);
    setTimeout(() => setSavedConfirmation(false), 3000);
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-navy-900">Admin Settings</h2>
        <p className="text-sm text-navy-500 mt-1">
          Platform-level controls visible only to Admin accounts.
        </p>
      </div>

      {/* Diagnostics section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Terminal size={15} className="text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Diagnostics</h3>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Debug Mode row */}
          <div className="flex items-start justify-between gap-6 px-5 py-5">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-slate-800">Debug Mode</p>
                {loading && (
                  <span className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-400 rounded-full">
                    Loading…
                  </span>
                )}
                {!loading && debugEnabled && (
                  <span className="text-[11px] px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-medium">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Enables development diagnostics for the Security Center and system hooks.
                When active, structured logs appear in the browser console — colour-coded by module
                and organized in collapsible groups. Sensitive values are always redacted.
              </p>
              <p className="text-[11px] text-slate-400 mt-2">
                Module coverage: Auth · RBAC · AuditLogs · VersionHistory · ChangeTracking ·
                SecurityModule · API · Benchmark · Reports · Workflow
              </p>
            </div>

            <div className="flex-shrink-0 flex flex-col items-end gap-2 pt-0.5">
              <button
                onClick={() => !loading && !saving && handleToggle(!debugEnabled)}
                disabled={loading || saving}
                className="transition-opacity disabled:opacity-40"
                aria-label={debugEnabled ? 'Disable debug mode' : 'Enable debug mode'}
              >
                {debugEnabled
                  ? <ToggleRight size={32} className="text-emerald-500" />
                  : <ToggleLeft size={32} className="text-slate-300" />}
              </button>
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold min-w-10 text-center ${
                debugEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
              }`}>
                {saving ? '…' : debugEnabled ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>

          {/* Confirmation / error banner */}
          {(savedConfirmation || error) && (
            <div className={`flex items-center gap-2 px-5 py-3 border-t text-xs font-medium ${
              error
                ? 'bg-red-50 border-red-100 text-red-700'
                : 'bg-emerald-50 border-emerald-100 text-emerald-700'
            }`}>
              {error
                ? <><AlertTriangle size={13} />{error}</>
                : <><CheckCircle size={13} />Debug mode {debugEnabled ? 'enabled' : 'disabled'} — setting saved.</>}
            </div>
          )}
        </div>

        {/* Informational callout */}
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3.5">
          <AlertTriangle size={15} className="text-blue-600 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-700">
            Debug Mode is stored in <code className="font-mono bg-blue-100 px-1 rounded">system_settings</code> and
            applies immediately without a page reload. In production builds, no sensitive data is
            ever logged — only diagnostic metadata. Turn off when finished debugging.
          </p>
        </div>
      </div>
    </div>
  );
}
