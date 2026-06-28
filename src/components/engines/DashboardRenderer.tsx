import { useDashboardWidgets, type DashboardWidget, type DashboardLayout } from '../../hooks/useEngineData';
import { BarChart2, PieChart, TrendingUp, Table2, List, Gauge, Database, LayoutDashboard } from 'lucide-react';
import { ConsultantWidgetRenderer, ALL_CONSULTANT_WIDGET_TYPES } from './ConsultantWidgetRenderer';

const WIDGET_ICONS: Record<string, typeof BarChart2> = {
  stat_card: Gauge, line_chart: TrendingUp, bar_chart: BarChart2, radar_chart: BarChart2,
  pie_chart: PieChart, table: Table2, list: List, gauge: Gauge, score_ring: Gauge,
  map: LayoutDashboard, comparison: BarChart2, heatmap: LayoutDashboard,
};

// ─── Section header ────────────────────────────────────────────────────────────

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center gap-3 mb-3 mt-2">
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</h3>
      <div className="flex-1 h-px bg-slate-100" />
      <span className="text-xs text-slate-400">{count} widget{count !== 1 ? 's' : ''}</span>
    </div>
  );
}

// ─── Placeholder for non-consultant widget types ───────────────────────────────

function WidgetPlaceholder({ widget }: { widget: DashboardWidget }) {
  const Icon = WIDGET_ICONS[widget.widget_type] ?? BarChart2;
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary-50 rounded-lg">
            <Icon size={13} className="text-primary-600" />
          </div>
          <p className="text-xs font-bold text-slate-800">{widget.name}</p>
        </div>
        <span className="text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded capitalize">
          {widget.widget_type.replace(/_/g, ' ')}
        </span>
      </div>
      <div className="flex-1 flex items-center justify-center bg-slate-50 rounded-xl min-h-20">
        <div className="text-center">
          <Icon size={24} className="mx-auto text-slate-300 mb-1" />
          <p className="text-xs text-slate-400 font-medium">{widget.data_source}</p>
          <p className="text-xs text-slate-300 mt-0.5">Renders from DB</p>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>Refresh: {widget.refresh_seconds}s</span>
        <span className="capitalize">{widget.default_size}</span>
      </div>
    </div>
  );
}

// ─── Single widget cell ────────────────────────────────────────────────────────

function WidgetCell({ widget, role }: { widget: DashboardWidget; role: string }) {
  const isConsultantWidget = ALL_CONSULTANT_WIDGET_TYPES.has(widget.widget_type);
  if (isConsultantWidget && (role === 'consultant' || role === 'admin')) {
    return (
      <div className={widget.default_size === 'large' || widget.default_size === 'full' ? 'col-span-2' : ''}>
        <ConsultantWidgetRenderer widget={widget} />
      </div>
    );
  }
  return <WidgetPlaceholder widget={widget} />;
}

// ─── Sectioned layout from DB ──────────────────────────────────────────────────

interface LayoutSection {
  title: string;
  cols?: number;
  widgets: string[];
}

// Static map — Tailwind cannot detect dynamically constructed class names.
const GRID_COLS_MAP: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
  6: 'lg:grid-cols-6',
};

function SectionedDashboard({
  sections, widgetMap, role,
}: {
  sections: LayoutSection[];
  widgetMap: Map<string, DashboardWidget>;
  role: string;
}) {
  return (
    <div className="space-y-6">
      {sections.map((section) => {
        const sectionWidgets = section.widgets
          .map(wt => widgetMap.get(wt))
          .filter((w): w is DashboardWidget => !!w);
        if (sectionWidgets.length === 0) return null;
        const cols = section.cols ?? 3;
        const colClass = GRID_COLS_MAP[cols] ?? 'lg:grid-cols-3';
        return (
          <div key={section.title}>
            <SectionHeader title={section.title} count={sectionWidgets.length} />
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${colClass} gap-4 auto-rows-min`}>
              {sectionWidgets.map(w => (
                <WidgetCell key={w.id} widget={w} role={role} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main renderer ─────────────────────────────────────────────────────────────

export function DashboardRenderer({ role = 'client' }: { role?: string; modeId?: string }) {
  const { widgets, layouts, loading } = useDashboardWidgets(role);

  const defaultLayout = layouts.find((l: DashboardLayout) => l.is_default && l.role === role) ?? layouts[0];

  // Build a map from widget_type → widget for fast section lookup
  const widgetByType = new Map<string, DashboardWidget>(
    widgets.map(w => [w.widget_type, w])
  );

  // Parse sections from layout JSON if available
  const layoutSections: LayoutSection[] | null =
    (defaultLayout?.layout as { sections?: LayoutSection[] } | null)?.sections ?? null;

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map(i => (
          <div key={i}>
            <div className="h-4 w-40 bg-slate-100 rounded animate-pulse mb-3" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(j => <div key={j} className="h-40 bg-slate-100 rounded-2xl animate-pulse" />)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (widgets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <Database size={24} className="text-slate-400" />
        </div>
        <p className="text-sm font-semibold text-slate-700">No dashboard widgets configured</p>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          Add widgets to the <code className="bg-slate-100 px-1 rounded">dashboard_widgets</code> table and layouts to <code className="bg-slate-100 px-1 rounded">dashboard_layouts</code>.
        </p>
      </div>
    );
  }

  // If we have a sectioned layout, render that
  if (layoutSections && layoutSections.length > 0) {
    return (
      <div className="space-y-2">
        {defaultLayout && (
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <LayoutDashboard size={12} />
            Layout: <span className="font-medium text-slate-600">{defaultLayout.name}</span>
            <span className="capitalize">({defaultLayout.role})</span>
          </div>
        )}
        <SectionedDashboard sections={layoutSections} widgetMap={widgetByType} role={role} />
      </div>
    );
  }

  // Fallback: flat grid
  return (
    <div className="space-y-4">
      {defaultLayout && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <LayoutDashboard size={12} />Layout: <span className="font-medium text-slate-600">{defaultLayout.name}</span>
          <span className="capitalize">({defaultLayout.role})</span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-min">
        {widgets.map(w => <WidgetCell key={w.id} widget={w} role={role} />)}
      </div>
    </div>
  );
}
