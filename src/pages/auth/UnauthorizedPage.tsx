import { useNavigate } from 'react-router-dom';
import { ShieldOff, ArrowLeft, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRBAC } from '../../hooks/useRBAC';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  consultant: 'Consultant',
  client: 'Client',
};

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { isClient } = useRBAC();

  const homeRoute = isClient ? '/portal' : '/dashboard';
  const homeLabel = isClient ? 'Go to Portal' : 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md w-full p-10 text-center">
        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <ShieldOff size={28} className="text-red-500" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">Access Denied</h1>
        <p className="text-sm text-slate-500 mb-1">
          You don't have permission to access this section.
        </p>
        {role && (
          <p className="text-xs text-slate-400 mb-6">
            Signed in as <span className="font-semibold text-slate-600">{ROLE_LABELS[role] ?? role}</span>
            {isClient && (
              <span className="block mt-1 text-slate-400">
                Client accounts have access to the client portal only.
              </span>
            )}
          </p>
        )}
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={15} />
            Go Back
          </button>
          <button
            onClick={() => navigate(homeRoute)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <LayoutDashboard size={15} />
            {homeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
