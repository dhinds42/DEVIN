import { Settings2, ToggleRight, Package, Key, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react';
import { ConfigurationManager } from '../../components/engines/ConfigurationManager';
import { useConfig } from '../../contexts/ConfigContext';

export default function ConfigurationDashboardPage() {
  const { flagList, loading } = useConfig();

  const enabledCount  = flagList.filter(f => f.is_enabled).length;
  const totalCount    = flagList.length;
  const moduleFlags   = flagList.filter(f => f.category === 'modules');
  const integFlags    = flagList.filter(f => f.category === 'integrations' || f.category === 'ai_integrations');
  const enabledInteg  = integFlags.filter(f => f.is_enabled).length;

  const stats = [
    {
      label: 'Feature Flags Enabled',
      value: loading ? '—' : `${enabledCount}/${totalCount}`,
      icon: ToggleRight,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Modules Active',
      value: loading ? '—' : moduleFlags.filter(f => f.is_enabled).length,
      icon: Package,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Integrations Enabled',
      value: loading ? '—' : `${enabledInteg}/${integFlags.length}`,
      icon: TrendingUp,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
    },
    {
      label: 'Config Status',
      value: loading ? '—' : (enabledCount > 0 ? 'Active' : 'Default'),
      icon: enabledCount > 0 ? CheckCircle2 : AlertCircle,
      color: enabledCount > 0 ? 'text-emerald-600' : 'text-amber-600',
      bg: enabledCount > 0 ? 'bg-emerald-50' : 'bg-amber-50',
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy-900 flex items-center justify-center">
            <Settings2 size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">Configuration Engine</h1>
            <p className="text-navy-500 text-sm mt-0.5">Control platform features, modules, and environment variables.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
          <AlertCircle size={13} />
          <span>Changes take effect immediately across the platform</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4 flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center flex-shrink-0`}>
                <Icon size={18} className={s.color} />
              </div>
              <div>
                <p className="text-lg font-black text-navy-900">{s.value}</p>
                <p className="text-xs text-navy-400 leading-tight">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Maintenance mode warning */}
      {flagList.find(f => f.key === 'platform_maintenance_mode' && f.is_enabled) && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          <AlertCircle size={16} className="flex-shrink-0" />
          <div>
            <span className="font-bold">Maintenance Mode is active.</span>{' '}
            All write actions are blocked for users. Disable this flag when maintenance is complete.
          </div>
        </div>
      )}

      {/* Main configuration manager */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 mb-1">
          <Key size={15} className="text-navy-400" />
          <h2 className="text-sm font-bold text-navy-700">Configuration Settings</h2>
        </div>
        <ConfigurationManager />
      </div>
    </div>
  );
}
