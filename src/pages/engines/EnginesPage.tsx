import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList, FileCheck, Calculator, FileText, LayoutDashboard, Bot, GitBranch,
  Settings, AlertTriangle, Lightbulb, Truck, ShieldCheck, MessageSquare, Bell,
  CreditCard, Cpu, Layers, ChevronRight, Database, CheckCircle2,
  BarChart3, Globe, BookOpen, FolderSync, FlaskConical, Key, KeyRound,
} from 'lucide-react';

interface EngineCard {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  tables: string[];
  category: string;
  href?: string;
}

const ENGINES: EngineCard[] = [
  {
    id: 'questionnaire',
    name: 'Questionnaire Engine',
    description: 'Dynamic question rendering from the question bank with section navigation and auto-save.',
    icon: ClipboardList,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    tables: ['question_bank', 'questionnaire_sections', 'assessment_answers'],
    category: 'Assessment',
  },
  {
    id: 'document-request',
    name: 'Document Request Engine',
    description: 'Configurable document requirement checklists with upload tracking per transportation mode.',
    icon: FileCheck,
    color: 'text-teal-600',
    bg: 'bg-teal-50',
    tables: ['document_requirements'],
    category: 'Assessment',
  },
  {
    id: 'scoring',
    name: 'Scoring Engine',
    description: 'Formula-driven scoring with category breakdowns, benchmark comparisons, and weighted calculations.',
    icon: Calculator,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    tables: ['formula_library', 'formula_weights', 'risk_rules', 'benchmark_metrics', 'indicator_dictionary'],
    category: 'Intelligence',
    href: '/engines/scoring',
  },
  {
    id: 'report',
    name: 'Report Engine',
    description: 'Template-based report generation with dynamic variable interpolation and section rendering.',
    icon: FileText,
    color: 'text-violet-600',
    bg: 'bg-violet-50',
    tables: ['report_templates', 'report_sections'],
    category: 'Intelligence',
    href: '/engines/report',
  },
  {
    id: 'dashboard',
    name: 'Dashboard Renderer',
    description: 'Role-aware widget grid layout engine driven by dashboard layout and widget configuration tables.',
    icon: LayoutDashboard,
    color: 'text-sky-600',
    bg: 'bg-sky-50',
    tables: ['dashboard_widgets', 'dashboard_layouts'],
    category: 'Intelligence',
  },
  {
    id: 'ai-agent',
    name: 'AI Agent Runner',
    description: 'Manages AI agent definitions, trigger conditions, and maintains run history with output logging.',
    icon: Bot,
    color: 'text-fuchsia-600',
    bg: 'bg-fuchsia-50',
    tables: ['ai_agents', 'ai_agent_runs'],
    category: 'AI & Automation',
  },
  {
    id: 'workflow',
    name: 'Workflow Runner',
    description: 'Step-based workflow definitions with manual triggering, run tracking, and status monitoring.',
    icon: GitBranch,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    tables: ['workflow_definitions', 'workflow_runs'],
    category: 'AI & Automation',
  },
  {
    id: 'risk',
    name: 'Risk Evaluator',
    description: 'Evaluates risk rules against assessment context, surfaces triggered rules with severity classification.',
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    tables: ['risk_rules'],
    category: 'Intelligence',
  },
  {
    id: 'recommendations',
    name: 'Recommendation Renderer',
    description: 'Displays curated recommendations with action items, regulatory references, and impact estimates.',
    icon: Lightbulb,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    tables: ['recommendation_library'],
    category: 'Intelligence',
  },
  {
    id: 'transport-mode',
    name: 'Transportation Mode Renderer',
    description: 'Mode selection grid with per-mode requirement detail panels covering all 21 transportation types.',
    icon: Truck,
    color: 'text-slate-600',
    bg: 'bg-slate-100',
    tables: ['transportation_modes', 'mode_requirements'],
    category: 'Operations',
  },
  {
    id: 'compliance',
    name: 'Compliance Checklist Renderer',
    description: 'Interactive compliance checklists with per-item completion tracking and regulatory type badges.',
    icon: ShieldCheck,
    color: 'text-green-600',
    bg: 'bg-green-50',
    tables: ['compliance_checklists'],
    category: 'Operations',
  },
  {
    id: 'prompt',
    name: 'Prompt Manager',
    description: 'Searchable library of AI prompts with category filtering and one-click copy to clipboard.',
    icon: MessageSquare,
    color: 'text-indigo-600',
    bg: 'bg-indigo-50',
    tables: ['ai_prompt_library'],
    category: 'AI & Automation',
  },
  {
    id: 'notification',
    name: 'Notification Manager',
    description: 'Notification template browser with channel indicators, event types, and variable documentation.',
    icon: Bell,
    color: 'text-yellow-600',
    bg: 'bg-yellow-50',
    tables: ['notification_templates'],
    category: 'Operations',
  },
  {
    id: 'payment',
    name: 'Payment Product Renderer',
    description: 'Billing product grid with pricing display, feature lists, and plan selection callbacks.',
    icon: CreditCard,
    color: 'text-rose-600',
    bg: 'bg-rose-50',
    tables: ['billing_products'],
    category: 'Operations',
  },
  {
    id: 'configuration',
    name: 'Configuration Manager',
    description: 'Live-editable system settings, feature flag toggles, and module configuration panels.',
    icon: Settings,
    color: 'text-gray-600',
    bg: 'bg-gray-100',
    tables: ['system_settings', 'feature_flags', 'module_settings'],
    category: 'Admin',
  },
  {
    id: 'benchmark-comparison',
    name: 'Benchmark Comparison Engine',
    description: 'Client-vs-industry percentile bars for any metric with variance indicators and mode filtering.',
    icon: BarChart3,
    color: 'text-sky-700',
    bg: 'bg-sky-50',
    tables: ['benchmark_metrics'],
    category: 'Intelligence',
  },
  {
    id: 'benchmark-acquisition',
    name: 'Benchmark Acquisition Engine',
    description: 'Manages data source connections, monitors sync status, and triggers benchmark refreshes.',
    icon: FolderSync,
    color: 'text-cyan-600',
    bg: 'bg-cyan-50',
    tables: ['data_source_catalog'],
    category: 'Intelligence',
  },
  {
    id: 'api-integration',
    name: 'API Integration Engine',
    description: 'Catalog of API and partner integrations with auth type badges, endpoint visibility, and configure actions.',
    icon: Globe,
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    tables: ['data_source_catalog'],
    category: 'AI & Automation',
  },
  {
    id: 'data-source-catalog',
    name: 'Data Source Catalog Engine',
    description: 'Browsable registry of all data sources with type, quality scores, transport mode tags, and sync history.',
    icon: Database,
    color: 'text-slate-600',
    bg: 'bg-slate-100',
    tables: ['data_source_catalog'],
    category: 'Intelligence',
  },
  {
    id: 'indicator-dictionary',
    name: 'Indicator Dictionary Engine',
    description: 'Searchable KPI dictionary with data types, formulas, regulatory references, and benchmark availability flags.',
    icon: BookOpen,
    color: 'text-violet-600',
    bg: 'bg-violet-50',
    tables: ['indicator_dictionary', 'indicator_values'],
    category: 'Intelligence',
  },
  {
    id: 'normalization',
    name: 'Normalization Engine',
    description: 'Converts raw transportation KPI data into comparable 0–100 benchmark scores using z-score, percentile, winsorization, exposure rates, rolling averages, and missing-data penalties.',
    icon: FlaskConical,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    tables: ['raw_data_ingestion', 'normalized_indicator_values', 'normalization_runs', 'normalization_peer_stats'],
    category: 'Intelligence',
    href: '/engines/normalization',
  },
  {
    id: 'alert-anomaly',
    name: 'Alert Threshold & Anomaly Engine',
    description: 'Mode-specific KPI thresholds, z-score anomaly detection, stale source flags, score drop monitoring, and persistence/hysteresis logic. Routes anomalies to Dashboard, Notifications, and Report Engine.',
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50',
    tables: ['alert_thresholds', 'anomaly_logs'],
    category: 'Intelligence',
    href: '/engines/alerts',
  },
  {
    id: 'tbhi-workbook',
    name: 'TBHI Workbook Engine',
    description: 'Full workbook-to-Supabase migration map. Converts 7 workbook tabs into production tables, replaces 6 Apps Script triggers with n8n workflows, and maps all spreadsheet formulas to the formula_library and FormulaEvaluator.',
    icon: BookOpen,
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    tables: ['raw_data_ingestion', 'formula_library', 'formula_evaluator_cache', 'workflow_definitions'],
    category: 'Intelligence',
    href: '/engines/tbhi-workbook',
  },
  {
    id: 'api-vault',
    name: 'API Vault & Monitoring',
    description: 'Secure API key registry with rotation tracking, rate limit monitoring, and provider health dashboards. Includes file-based data ingestion for CSV/Excel/JSON uploads feeding raw_data_ingestion.',
    icon: Key,
    color: 'text-slate-700',
    bg: 'bg-slate-100',
    tables: ['api_key_vault', 'api_monitoring_logs', 'api_monitoring_alerts', 'file_ingestion_jobs'],
    category: 'Intelligence',
    href: '/engines/api-vault',
  },
  {
    id: 'api-key-vault-module',
    name: 'API Key Vault Module',
    description: 'Centralized API key manager with 7 views: key registry, source catalog, test console, health dashboard, usage tracking, error log, and schedule manager. Keys vault-secured — never exposed to frontend.',
    icon: KeyRound,
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    tables: ['api_key_manager', 'api_schedules'],
    category: 'Intelligence',
    href: '/engines/api-keys',
  },
  {
    id: 'api-testing-framework',
    name: 'API Testing Framework',
    description: 'Live connection testing, usage tracking, error logging, and alert center for all integrated APIs. Tests execute server-side via Edge Function — keys never exposed to browser.',
    icon: FlaskConical,
    color: 'text-cyan-700',
    bg: 'bg-cyan-50',
    tables: ['api_test_results', 'api_usage_tracking', 'api_error_log'],
    category: 'Intelligence',
    href: '/engines/api-testing',
  },
];

const CATEGORIES = ['All', 'Assessment', 'Intelligence', 'AI & Automation', 'Operations', 'Admin'];

const CATEGORY_META: Record<string, { color: string; bg: string }> = {
  'Assessment':      { color: 'text-blue-700',    bg: 'bg-blue-50' },
  'Intelligence':    { color: 'text-violet-700',  bg: 'bg-violet-50' },
  'AI & Automation': { color: 'text-fuchsia-700', bg: 'bg-fuchsia-50' },
  'Operations':      { color: 'text-teal-700',    bg: 'bg-teal-50' },
  'Admin':           { color: 'text-gray-700',    bg: 'bg-gray-100' },
};

function EngineCardView({ engine }: { engine: EngineCard }) {
  const navigate = useNavigate();
  const Icon = engine.icon;
  const catMeta = CATEGORY_META[engine.category] ?? { color: 'text-slate-600', bg: 'bg-slate-100' };

  return (
    <div
      onClick={() => engine.href && navigate(engine.href)}
      className={`group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all p-5 flex flex-col gap-4 ${engine.href ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`w-10 h-10 rounded-xl ${engine.bg} flex items-center justify-center shrink-0`}>
          <Icon size={18} className={engine.color} />
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${catMeta.bg} ${catMeta.color}`}>
          {engine.category}
        </span>
      </div>

      <div className="flex-1">
        <p className="text-sm font-bold text-slate-900 mb-1">{engine.name}</p>
        <p className="text-xs text-slate-500 leading-relaxed">{engine.description}</p>
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
          <Database size={9} />Tables
        </p>
        <div className="flex flex-wrap gap-1">
          {engine.tables.map(t => (
            <span key={t} className="text-[10px] font-mono bg-slate-50 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded">
              {t}
            </span>
          ))}
        </div>
        {engine.href && (
          <div className="flex justify-end mt-1">
            <span className="text-[10px] font-semibold text-primary-600 flex items-center gap-0.5 group-hover:gap-1 transition-all">
              Open Engine <ChevronRight size={9} />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function EnginesPage() {
  const [category, setCategory] = useState('All');

  const filtered = category === 'All' ? ENGINES : ENGINES.filter(e => e.category === category);

  const categoryCounts = CATEGORIES.slice(1).map(c => ({
    label: c,
    count: ENGINES.filter(e => e.category === c).length,
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
          <span>Platform</span>
          <ChevronRight size={11} />
          <span className="text-slate-600 font-medium">Engine Catalog</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Engine Catalog</h1>
            <p className="text-sm text-slate-500 mt-1">
              {ENGINES.length} reusable database-driven engines — all content pulled from Supabase tables, zero hardcoded data.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 shrink-0">
            <CheckCircle2 size={14} className="text-emerald-600" />
            <span className="text-xs font-semibold text-emerald-700">Architecture Active</span>
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {categoryCounts.map(({ label, count }) => {
          const meta = CATEGORY_META[label] ?? { color: 'text-slate-600', bg: 'bg-slate-100' };
          return (
            <button
              key={label}
              onClick={() => setCategory(label)}
              className={`rounded-xl border p-3 text-left transition-all ${
                category === label
                  ? 'border-slate-300 shadow-sm bg-white'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className={`text-2xl font-black ${meta.color}`}>{count}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </button>
          );
        })}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              category === c
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {c} {c !== 'All' && <span className="opacity-60">({ENGINES.filter(e => e.category === c).length})</span>}
          </button>
        ))}
      </div>

      {/* Engine grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(engine => (
          <EngineCardView key={engine.id} engine={engine} />
        ))}
      </div>

      {/* Architecture summary */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center">
            <Layers size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold">Enterprise Architecture Principles</p>
            <p className="text-xs text-slate-400">How the engine system works</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-300">
          {[
            { icon: Database, label: 'Database-Driven', desc: 'All content — questions, formulas, templates, prompts — lives in Supabase tables, not in code.' },
            { icon: Truck, label: '21 Transport Modes', desc: 'Every engine filters by transportation_mode_id + applies_to_all_modes for mode-aware content.' },
            { icon: ShieldCheck, label: 'RLS Enforced', desc: 'Row-level security on every table. Clients read-only, consultants read/write, admins full access.' },
            { icon: Cpu, label: 'Zero Hardcoding', desc: 'No questions, formulas, reports, or prompts hardcoded. Populate the tables — engines auto-adapt.' },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1.5">
                <Icon size={13} className="text-blue-400 shrink-0" />
                <p className="font-semibold text-white text-xs">{label}</p>
              </div>
              <p className="leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
