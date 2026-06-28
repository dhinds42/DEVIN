import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, FolderOpen, BarChart3,
  CreditCard, User, Settings, LogOut, Menu, X, Bell,
  ChevronDown, Building2, Calendar, Target, TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../hooks/useOrganization';
import { useClientNotifications } from '../../hooks/useClientMeetings';

const NAV_ITEMS = [
  { label: 'Dashboard',          href: '/portal',               icon: LayoutDashboard, exact: true },
  { label: 'Company Profile',    href: '/portal/profile',       icon: User },
  { label: 'Health Check',       href: '/portal/intake',        icon: ClipboardList },
  { label: 'Documents',          href: '/portal/documents',     icon: FolderOpen },
  { label: 'Benchmark',          href: '/portal/benchmark',     icon: TrendingUp },
  { label: 'Reports',            href: '/portal/reports',       icon: BarChart3 },
  { label: 'Action Plan',        href: '/portal/action-plan',   icon: Target },
  { label: 'Billing',            href: '/portal/billing',       icon: CreditCard },
  { label: 'Settings',           href: '/portal/settings',      icon: Settings },
];

function NavItem({ item, onClick }: { item: typeof NAV_ITEMS[0]; onClick?: () => void }) {
  return (
    <NavLink
      to={item.href}
      end={item.exact}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
          isActive
            ? 'bg-primary-50 text-primary-700'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`
      }
    >
      <item.icon size={17} />
      {item.label}
    </NavLink>
  );
}

export default function ClientPortalShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const { organization } = useOrganization();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { unreadCount } = useClientNotifications();

  const initials = profile
    ? `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase()
    : 'U';

  const handleSignOut = async () => {
    await signOut();
    navigate('/signin');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white font-black text-sm">
            T
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">TBHI</p>
            <p className="text-xs text-slate-400">Client Portal</p>
          </div>
        </div>
      </div>

      {/* Org name */}
      {organization && (
        <div className="px-4 py-3 mx-3 mt-3 bg-slate-50 rounded-xl">
          <div className="flex items-center gap-2">
            <Building2 size={13} className="text-slate-400 shrink-0" />
            <p className="text-xs font-semibold text-slate-700 truncate">{organization.name}</p>
          </div>
          <span className={`mt-1 inline-block text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${
            organization.subscription_tier === 'enterprise' ? 'bg-accent-100 text-accent-700' :
            organization.subscription_tier === 'professional' ? 'bg-primary-100 text-primary-700' :
            'bg-slate-200 text-slate-600'
          }`}>
            {organization.subscription_tier}
          </span>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <NavItem key={item.href} item={item} onClick={() => setSidebarOpen(false)} />
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-slate-100 shrink-0">
        <div className="flex items-center gap-3 p-2">
          <div className="w-8 h-8 rounded-xl bg-primary-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {profile?.first_name} {profile?.last_name}
            </p>
            <p className="text-xs text-slate-400 capitalize">{profile?.role}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="p-1.5 text-slate-400 hover:text-error-600 hover:bg-error-50 rounded-lg transition-colors"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 bg-white border-r border-slate-200 shrink-0 fixed inset-y-0 left-0 z-20">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 transform transition-transform duration-200 lg:hidden ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="absolute top-4 right-4">
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            <X size={18} />
          </button>
        </div>
        {sidebarContent}
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col lg:ml-60 min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 md:px-6 h-14 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-medium text-slate-500 hidden sm:block">
              {organization?.name ?? 'Client Portal'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/portal/notifications')}
              className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-error-500 text-white text-xs font-bold rounded-full flex items-center justify-center leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(o => !o)}
                className="flex items-center gap-2 p-1.5 pr-2 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center text-white text-xs font-bold">
                  {initials}
                </div>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden">
                    <NavLink
                      to="/portal/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <User size={14} /> Profile
                    </NavLink>
                    <NavLink
                      to="/portal/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Settings size={14} /> Settings
                    </NavLink>
                    <div className="border-t border-slate-100 my-1" />
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error-600 hover:bg-error-50"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
