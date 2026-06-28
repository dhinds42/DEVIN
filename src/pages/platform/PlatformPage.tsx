import {
  Globe, Database, Bot, Zap, CreditCard, Server, Code2,
  CheckCircle2, AlertCircle, ExternalLink, Truck,
} from 'lucide-react';

const STACK = [
  {
    name: 'Bolt.new',
    role: 'Application Builder & Client Interface',
    description: 'React + Vite frontend. Client-facing SaaS portal, consultant dashboard, and all UI.',
    icon: Code2,
    color: 'from-slate-700 to-slate-900',
    status: 'active',
    badge: 'Core',
  },
  {
    name: 'Supabase',
    role: 'Database, Auth & Storage',
    description: 'PostgreSQL benchmark database, authentication, file storage, and structured data layer with RLS.',
    icon: Database,
    color: 'from-emerald-600 to-emerald-800',
    status: 'active',
    badge: 'Core',
  },
  {
    name: 'NocoBase',
    role: 'Control Center & Backend Ops',
    description: 'Workflow engine, API routing layer, backend operations center, and no-code admin control.',
    icon: Server,
    color: 'from-blue-600 to-blue-800',
    status: 'config',
    badge: 'Ops',
  },
  {
    name: 'OpenAI',
    role: 'TBHI Analysis & Report Writing',
    description: 'GPT-4 / Claude for TBHI analysis, recommendation engine, and report writing automation.',
    icon: Bot,
    color: 'from-teal-600 to-teal-800',
    status: 'active',
    badge: 'AI',
  },
  {
    name: 'Grok (xAI)',
    role: 'Benchmark Research & Intel',
    description: 'Transportation benchmark research, industry intelligence, and real-time data enrichment.',
    icon: Globe,
    color: 'from-purple-600 to-purple-800',
    status: 'config',
    badge: 'AI',
  },
  {
    name: 'n8n',
    role: 'Automation Workflow Layer',
    description: 'Connects all platform components. Automates notifications, data sync, and report delivery.',
    icon: Zap,
    color: 'from-orange-600 to-orange-800',
    status: 'config',
    badge: 'Automation',
  },
  {
    name: 'Stripe',
    role: 'Payment System',
    description: 'Subscription billing, one-time payments, invoice management, and revenue reporting.',
    icon: CreditCard,
    color: 'from-indigo-600 to-indigo-800',
    status: 'pending',
    badge: 'Billing',
  },
] as const;

const STATUS_CFG = {
  active:  { label: 'Active',  cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
  config:  { label: 'Config Required', cls: 'text-amber-700 bg-amber-50 border-amber-200',   icon: AlertCircle },
  pending: { label: 'Not Connected', cls: 'text-red-700 bg-red-50 border-red-200',     icon: AlertCircle },
} as const;

const TRANSPORT_MODES = [
  'Trucking', 'Logistics & 3PL', 'Freight Brokerage', 'Warehousing',
  'NEMT', 'Last-Mile Delivery', 'Courier', 'Public Transit',
  'School Transportation', 'Passenger Transportation', 'Rail', 'Maritime',
  'Port Operations', 'Aviation', 'Pipeline', 'Intermodal',
  'Drayage', 'Specialized Transport', 'Hazmat', 'Reefer / Refrigerated',
  'Bulk Carrier', 'Heavy Haul', 'Emerging Modes',
];

const MODULES = [
  { name: 'Client-Facing SaaS Portal', path: '/portal', status: 'live' },
  { name: 'Consultant Dashboard', path: '/dashboard', status: 'live' },
  { name: 'Scoring Engine', path: '/assessments', status: 'live' },
  { name: 'Benchmark Intelligence Center™', path: '/benchmarks', status: 'live' },
  { name: 'AI Agent Center', path: '/agents', status: 'live' },
  { name: 'Prompt Library™', path: '/agents', status: 'live' },
  { name: 'API Gateway', path: '/api-integrations', status: 'live' },
  { name: 'Report Writing Center', path: '/reports', status: 'live' },
  { name: 'Workflow Center™', path: '/workflow', status: 'live' },
  { name: 'Data Quality Engine', path: '/data-quality', status: 'live' },
  { name: 'Stripe Billing', path: '/billing', status: 'config' },
  { name: 'NocoBase Control Center™', path: '#', status: 'external' },
];

export default function PlatformPage() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-navy-900 flex items-center justify-center">
            <Truck size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">TBHI™ Master Orchestrator</h1>
            <p className="text-navy-500 text-sm">Transportation Business Health Index™ — Platform Architecture</p>
          </div>
        </div>
      </div>

      {/* Tech Stack */}
      <section>
        <h2 className="text-lg font-bold text-navy-900 mb-4">Core Platform Stack</h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {STACK.map(s => {
            const Icon = s.icon;
            const stat = STATUS_CFG[s.status];
            const StatIcon = stat.icon;
            return (
              <div key={s.name} className="card overflow-hidden">
                <div className={`bg-gradient-to-br ${s.color} p-5 flex items-start gap-4`}>
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                    <Icon size={20} className="text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-white text-base">{s.name}</p>
                      <span className="text-xs font-semibold text-white/80 bg-white/20 px-2 py-0.5 rounded-full">{s.badge}</span>
                    </div>
                    <p className="text-xs text-white/70 mt-0.5">{s.role}</p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-navy-600 leading-relaxed">{s.description}</p>
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${stat.cls}`}>
                    <StatIcon size={11} />{stat.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Platform Modules */}
      <section>
        <h2 className="text-lg font-bold text-navy-900 mb-4">Platform Modules</h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {MODULES.map(m => (
            <div key={m.name} className="card p-4 flex items-center gap-3">
              <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                m.status === 'live' ? 'bg-emerald-500' :
                m.status === 'config' ? 'bg-amber-500' : 'bg-blue-500'
              }`} />
              <p className="text-sm font-semibold text-navy-900 flex-1">{m.name}</p>
              {m.status === 'live' && m.path !== '#' ? (
                <a href={m.path} className="text-xs text-primary-600 hover:text-primary-800 flex items-center gap-0.5">
                  Open <ExternalLink size={10} />
                </a>
              ) : (
                <span className={`text-xs font-medium capitalize ${
                  m.status === 'config' ? 'text-amber-600' : 'text-blue-600'
                }`}>{m.status === 'external' ? 'External' : 'Config'}</span>
              )}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 mt-3 text-xs text-navy-400">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" />Live</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" />Configuration required</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" />External service</span>
        </div>
      </section>

      {/* Transportation Modes */}
      <section>
        <h2 className="text-lg font-bold text-navy-900 mb-4">
          Supported Transportation Modes
          <span className="ml-2 text-sm font-semibold text-primary-600 bg-primary-50 border border-primary-200 px-2 py-0.5 rounded-full">{TRANSPORT_MODES.length} modes</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
          {TRANSPORT_MODES.map(mode => (
            <div key={mode} className="card p-3 flex items-center gap-2">
              <Truck size={13} className="text-navy-400 flex-shrink-0" />
              <span className="text-xs font-medium text-navy-700">{mode}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture Flow */}
      <section>
        <h2 className="text-lg font-bold text-navy-900 mb-4">Architecture Flow</h2>
        <div className="card p-6">
          <div className="flex flex-col sm:flex-row items-center gap-2 text-sm overflow-x-auto">
            {[
              { label: 'Client', sub: 'Bolt.new Portal' },
              { label: 'Auth', sub: 'Supabase Auth' },
              { label: 'API', sub: 'Edge Functions' },
              { label: 'AI', sub: 'Claude / GPT-4' },
              { label: 'Data', sub: 'Supabase DB' },
              { label: 'Automation', sub: 'n8n Workflows' },
              { label: 'Billing', sub: 'Stripe' },
            ].map((node, i, arr) => (
              <>
                <div key={node.label} className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="w-20 h-16 rounded-xl bg-navy-50 border border-navy-200 flex flex-col items-center justify-center">
                    <p className="text-xs font-bold text-navy-800">{node.label}</p>
                    <p className="text-[10px] text-navy-400 text-center leading-tight">{node.sub}</p>
                  </div>
                </div>
                {i < arr.length - 1 && (
                  <div key={`arrow-${i}`} className="text-navy-300 text-lg font-bold flex-shrink-0 rotate-90 sm:rotate-0">→</div>
                )}
              </>
            ))}
          </div>
        </div>
      </section>

      {/* Dual assessment model */}
      <section>
        <h2 className="text-lg font-bold text-navy-900 mb-4">Assessment Model</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="card p-5 border-l-4 border-l-primary-500">
            <p className="font-bold text-navy-900 mb-1">Company-Level Health Check</p>
            <p className="text-sm text-navy-600">Individual transportation company TBHI assessment covering 12 categories: Financial Health, Operations, Fleet Management, Safety, Compliance, Workforce, Technology, Customer Performance, Growth Readiness, Profitability Intelligence, Leadership, and Business Resilience.</p>
          </div>
          <div className="card p-5 border-l-4 border-l-emerald-500">
            <p className="font-bold text-navy-900 mb-1">Industry-Level Benchmark Index</p>
            <p className="text-sm text-navy-600">Cross-company Transportation Benchmark Health Index analytics. Aggregates anonymised data across modes and company sizes to provide percentile rankings, industry norms, and competitive intelligence.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
