import { Link } from 'react-router-dom';
import { ClipboardList, FileText, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useDashboardWidgets } from '../../hooks/useEngineData';
import { ClientWidgetRenderer } from '../../components/engines/ClientWidgetRenderer';
import { Database } from 'lucide-react';

// Widget ordering is driven by the layout stored in dashboard_layouts.
// Each layout slot references a widget_type; we find the matching widget and render it.

interface LayoutSlot {
  widget_type: string;
  col: number;
  row: number;
  w: number;
  h: number;
  order: number;
}

export default function ClientDashboardPage() {
  const { profile } = useAuth();
  const { widgets, layouts, loading } = useDashboardWidgets('client');

  const defaultLayout = layouts.find(l => l.is_default && l.role === 'client') ?? layouts[0];
  const slots: LayoutSlot[] = defaultLayout
    ? ([...(defaultLayout.layout as LayoutSlot[])].sort((a, b) => a.order - b.order))
    : [];

  // Build an ordered list of (widget, slot) pairs following the layout
  const orderedWidgets = slots
    .map(slot => ({ slot, widget: widgets.find(w => w.widget_type === slot.widget_type) }))
    .filter(({ widget }) => !!widget);

  // Separate large (w>=2) from small (w===1) for column assignment
  const largeItems = orderedWidgets.filter(({ slot }) => slot.w >= 2);
  const smallItems = orderedWidgets.filter(({ slot }) => slot.w === 1);

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
        <div className="h-8 w-64 bg-slate-100 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-52 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (widgets.length === 0) {
    return (
      <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
            <Database size={28} className="text-slate-400" />
          </div>
          <p className="text-sm font-semibold text-slate-700">Dashboard not configured</p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            Populate <code className="bg-slate-100 px-1 rounded">dashboard_widgets</code> and{' '}
            <code className="bg-slate-100 px-1 rounded">dashboard_layouts</code> with role <code className="bg-slate-100 px-1 rounded">client</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Good {getGreeting()}, {profile?.first_name}
        </h1>
        <p className="text-slate-500 mt-1 text-sm">Here's your organisation's health snapshot</p>
      </div>

      {/* Small stat cards — 4-column grid */}
      {smallItems.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {smallItems.map(({ widget }) => (
            <ClientWidgetRenderer key={widget!.id} widget={widget!} />
          ))}
        </div>
      )}

      {/* Large / full-width widgets — 2-column grid */}
      {largeItems.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {largeItems.map(({ widget, slot }) => (
            <div key={widget!.id} className={slot.w >= 4 ? 'lg:col-span-2' : ''}>
              <ClientWidgetRenderer widget={widget!} />
            </div>
          ))}
        </div>
      )}

      {/* CTA strip */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 text-white">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-lg">Ready to improve your score?</h3>
            <p className="text-primary-200 text-sm mt-1">Complete your health check and track progress against industry benchmarks.</p>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link to="/portal/documents" className="bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2">
              <FileText size={15} /> Upload Docs
            </Link>
            <Link to="/portal/intake" className="bg-white text-primary-700 text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-primary-50 transition-colors flex items-center gap-2">
              <ClipboardList size={15} /> Start Health Check
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
