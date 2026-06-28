import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardCheck, BarChart3, FileText,
  Settings, Users, LogOut, X, ChevronDown, ChevronRight,
  Globe, GitBranch, BarChart2, UploadCloud, CheckCircle2,
  Clock, TrendingUp, FolderOpen, Plug, Bot,
  Cpu, CreditCard, Zap, Shield, Layers, Truck,
  BookOpen, Sliders, Trophy, Database, Key, ShieldCheck,
  Blocks, Settings2, UsersRound, LayoutGrid, AlertTriangle,
  Activity, KeyRound, FlaskConical, FileUp, Inbox, ShieldAlert,
  PieChart, HeartPulse, Fuel, FileCode2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRBAC } from '../../hooks/useRBAC';
import { useOrganization } from '../../hooks/useOrganization';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

// Each benchmark child can optionally require 'admin' minimum role
const BENCHMARK_CHILDREN: { icon: React.ElementType; label: string; path: string; adminOnly?: boolean }[] = [
  { icon: Globe,          label: 'Sources',            path: '/benchmarks/sources' },
  { icon: GitBranch,      label: 'Categories',         path: '/benchmarks/categories' },
  { icon: BarChart2,      label: 'Metrics',            path: '/benchmarks/metrics' },
  { icon: UploadCloud,    label: 'Import Center',      path: '/benchmarks/import' },
  { icon: FileUp,         label: 'File Ingestion',     path: '/benchmarks/file-ingestion' },
  { icon: GitBranch,      label: 'Ingestion Workflow', path: '/benchmarks/ingestion-workflow' },
  { icon: ClipboardCheck, label: 'Import Approval',    path: '/benchmarks/import-approval' },
  { icon: CheckCircle2,   label: 'Approval Queue',     path: '/benchmarks/approval' },
  { icon: Clock,          label: 'History',            path: '/benchmarks/history' },
  { icon: TrendingUp,     label: 'Analytics',          path: '/benchmarks/analytics' },
  { icon: Cpu,            label: 'Doc Extraction',     path: '/benchmarks/doc-extraction' },
  { icon: BookOpen,       label: 'Indicator Dict.',    path: '/benchmarks/indicators' },
  { icon: BarChart3,      label: 'Ranges',             path: '/benchmarks/ranges' },
  { icon: TrendingUp,     label: 'Trend Analysis',     path: '/benchmarks/trends' },
  { icon: Sliders,        label: 'Methodology Mgr',    path: '/benchmarks/methodology' },
  { icon: Trophy,         label: 'Industry Rankings',  path: '/benchmarks/rankings' },
  { icon: Database,       label: 'Data Sources',       path: '/benchmarks/data-sources' },
  { icon: Key,            label: 'Key Vault',          path: '/benchmarks/api-keys',     adminOnly: true },
  { icon: ShieldCheck,    label: 'Data Quality',       path: '/benchmarks/data-quality' },
  { icon: UsersRound,     label: 'Peer Groups',        path: '/benchmarks/peer-groups' },
  { icon: BookOpen,       label: 'Source Audit',       path: '/benchmarks/source-audit' },
  { icon: Activity,       label: 'Feed Health',        path: '/benchmarks/feed-health' },
  { icon: Cpu,            label: 'API Ingestion',      path: '/benchmarks/api-ingestion' },
  { icon: Zap,            label: 'Extraction Engine',  path: '/benchmarks/extraction-engine' },
  { icon: Inbox,          label: 'Import Staging',     path: '/benchmarks/import-staging' },
  { icon: ShieldAlert,    label: 'Quality Engine',     path: '/benchmarks/quality-engine' },
  { icon: BookOpen,       label: 'Source Library',     path: '/benchmarks/source-library' },
  { icon: FileUp,         label: 'File Registry',      path: '/benchmarks/file-registry' },
  { icon: FileCode2,      label: 'Extraction Templates', path: '/benchmarks/extraction-templates' },
];

function SectionHeader({ label }: { label: string }) {
  return (
    <p className="px-3 pt-3 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
      {label}
    </p>
  );
}

function NavItem({ to, icon: Icon, label, onClick, end }: {
  to: string; icon: React.ElementType; label: string; onClick?: () => void; end?: boolean;
}) {
  return (
    <NavLink to={to} end={end} onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm ${
          isActive ? 'bg-blue-600 text-white font-semibold' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        }`
      }
    >
      <Icon size={17} /><span>{label}</span>
    </NavLink>
  );
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { profile, signOut } = useAuth();
  const { isAdmin, isConsultant, isStaff, canAccessModule } = useRBAC();
  const { organization } = useOrganization();
  const location = useLocation();
  const isBenchmarkActive = location.pathname.startsWith('/benchmarks');
  const [benchmarkOpen, setBenchmarkOpen] = useState(isBenchmarkActive);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // Sign-out failures are non-critical; navigate to signin regardless
    }
  };

  const base = 'fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white transition-transform duration-200 ease-in-out md:static md:translate-x-0 md:z-0 flex flex-col overflow-y-auto';

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={onClose} />}

      <aside className={`${base} ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
              <Truck size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">TBHI™</p>
              <p className="text-[10px] text-slate-400 leading-none">Master Orchestrator</p>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden p-1 hover:bg-slate-800 rounded text-slate-400"><X size={18} /></button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">

          <SectionHeader label="Core" />
          <NavItem to="/dashboard"   icon={LayoutDashboard} label="Dashboard"    onClick={onClose} />
          <NavItem to="/assessments" icon={ClipboardCheck}  label="Assessments"  onClick={onClose} />
          <NavItem to="/reports"     icon={FileText}        label="Report Center" onClick={onClose} />
          <NavItem to="/documents"   icon={FolderOpen}      label="Documents"    onClick={onClose} />

          {/* Dashboards — staff only */}
          {canAccessModule('dashboards') && (
            <>
              <SectionHeader label="Dashboards" />
              <NavItem to="/dashboards/imports"       icon={UploadCloud} label="Import Dashboard"   onClick={onClose} />
              <NavItem to="/dashboards/source-health" icon={HeartPulse}  label="Source Health"      onClick={onClose} />
              <NavItem to="/dashboards/benchmarks"    icon={PieChart}    label="Benchmark Overview" onClick={onClose} />
            </>
          )}

          <SectionHeader label="Intelligence" />
          <NavItem to="/scorecards" icon={LayoutGrid} label="TBHI Scorecards" onClick={onClose} />

          {/* Benchmarks — staff only, collapsible */}
          {canAccessModule('benchmarks') && (
            <div>
              <button onClick={() => setBenchmarkOpen(o => !o)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm ${
                  isBenchmarkActive ? 'bg-blue-600 text-white font-semibold' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <BarChart3 size={17} />
                <span className="flex-1 text-left">Benchmarks</span>
                {benchmarkOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
              {benchmarkOpen && (
                <div className="mt-0.5 ml-3 pl-3 border-l border-slate-700 space-y-0.5">
                  <NavLink to="/benchmarks" end onClick={onClose}
                    className={({ isActive }) => `flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors text-xs ${isActive ? 'bg-blue-500/30 text-white font-semibold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                    <BarChart3 size={12} />Dashboard
                  </NavLink>
                  {BENCHMARK_CHILDREN.filter(item => !item.adminOnly || isAdmin).map(item => {
                    const Icon = item.icon;
                    return (
                      <NavLink key={item.path} to={item.path} onClick={onClose}
                        className={({ isActive }) => `flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors text-xs ${isActive ? 'bg-blue-500/30 text-white font-semibold' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <Icon size={12} />{item.label}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* AI Agents — staff only */}
          {isStaff && (
            <>
              <NavItem to="/agents"           icon={Bot}       label="AI Agent Center"     onClick={onClose} />
              <NavItem to="/agents/benchmark" icon={BarChart3} label="Benchmark Agents"    onClick={onClose} />
              <NavItem to="/data-quality"     icon={Shield}    label="Data Quality Engine" onClick={onClose} />
            </>
          )}

          {/* Security — admin only */}
          {canAccessModule('security') && (
            <NavItem to="/security" icon={ShieldCheck} label="Security Center" onClick={onClose} />
          )}

          {/* Operations — staff only */}
          {isStaff && (
            <>
              <SectionHeader label="Operations" />
              <NavItem to="/engines"              icon={Blocks}        label="Engine Catalog"         onClick={onClose} />
              <NavItem to="/engines/normalization" icon={Cpu}          label="Normalization Engine"   onClick={onClose} />
              <NavItem to="/engines/alerts"        icon={AlertTriangle} label="Alert & Anomaly Engine" onClick={onClose} />
              <NavItem to="/engines/tbhi-workbook" icon={BookOpen}     label="TBHI Workbook Engine"   onClick={onClose} />
              <NavItem to="/engines/api-vault"     icon={Shield}       label="API Vault & Monitoring" onClick={onClose} />
              {canAccessModule('engines.api-keys') && (
                <NavItem to="/engines/api-keys"    icon={KeyRound}     label="API Key Vault Module"   onClick={onClose} />
              )}
              <NavItem to="/engines/api-testing"   icon={FlaskConical} label="API Testing Framework"  onClick={onClose} />
              <NavItem to="/engines/fuel-emissions" icon={Fuel}         label="Fuel & Emissions Engine" onClick={onClose} />
              <NavItem to="/workflow"              icon={Zap}          label="Workflow Center™"       onClick={onClose} />
              <NavItem to="/api-integrations"      icon={Plug}         label="API Gateway"            onClick={onClose} />

              <SectionHeader label="FMCSA Safety Data" />
              <NavItem to="/fmcsa"                icon={Shield}        label="Import Dashboard"       onClick={onClose} />
              <NavItem to="/fmcsa/crash-review"   icon={AlertTriangle} label="Crash Review"           onClick={onClose} />
              <NavItem to="/fmcsa/basic-measures" icon={BarChart2}     label="BASIC Measures"         onClick={onClose} />
              <NavItem to="/fmcsa/carrier-safety" icon={Truck}         label="Carrier Safety"         onClick={onClose} />
              <NavItem to="/fmcsa/data-quality"   icon={ShieldAlert}   label="Data Quality"           onClick={onClose} />
              <NavItem to="/fmcsa/risk-score"     icon={Activity}      label="Risk Score View"        onClick={onClose} />
              <SectionHeader label="Detection Engine" />
              <NavItem to="/detection" icon={Cpu} label="Dataset Detection" onClick={onClose} />

              <SectionHeader label="IRS SOI Financials" />
              <NavItem to="/irs-soi"                   icon={BookOpen}   label="Import Dashboard"    onClick={onClose} />
              <NavItem to="/irs-soi/financial-metrics" icon={BarChart3}  label="Financial Metrics"   onClick={onClose} />
              <NavItem to="/irs-soi/release-calendar"  icon={Clock}      label="Release Calendar"    onClick={onClose} />
              <NavItem to="/irs-soi/source-monitoring" icon={Database}   label="Source Monitoring"   onClick={onClose} />
              <NavItem to="/irs-soi/benchmark-review"  icon={TrendingUp} label="Benchmark Review"    onClick={onClose} />
            </>
          )}

          {/* Account */}
          <SectionHeader label="Account" />
          <NavItem to="/billing"  icon={CreditCard} label="Billing"  onClick={onClose} />
          <NavItem to="/settings" icon={Settings}   label="Settings" onClick={onClose} />

          {/* Admin-only section */}
          {isAdmin && (
            <>
              <SectionHeader label="Admin" />
              <NavItem to="/config"                icon={Settings2}    label="Configuration"           onClick={onClose} />
              <NavItem to="/platform"              icon={Layers}       label="Platform"                onClick={onClose} />
              <NavItem to="/security"              icon={Users}        label="Users & RBAC"            onClick={onClose} />
              <NavItem to="/admin/server-logs"     icon={Activity}     label="Server Logs"             onClick={onClose} />
              <NavItem to="/admin/tenants"         icon={Blocks}       label="Tenant Management"       onClick={onClose} />
              <NavItem to="/admin/metric-catalog"  icon={Database}     label="Metric Catalog"          onClick={onClose} />
              <NavItem to="/qa/production-readiness" icon={ShieldCheck} label="Production Readiness"  onClick={onClose} />
              <NavItem to="/observability"         icon={HeartPulse}   label="Observability"           onClick={onClose} />
            </>
          )}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-slate-700 space-y-3">
          {/* Role badge */}
          {profile?.role && (
            <div className="px-2 flex items-center gap-2">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide ${
                isAdmin ? 'bg-red-500/20 text-red-300' :
                isConsultant ? 'bg-blue-500/20 text-blue-300' :
                'bg-slate-700 text-slate-400'
              }`}>
                {profile.role}
              </span>
            </div>
          )}
          {organization && (
            <div className="px-2">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Organization</p>
              <p className="text-xs font-semibold text-white truncate">{organization.name}</p>
            </div>
          )}
          {profile && (
            <div className="px-2">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">Signed in as</p>
              <p className="text-xs font-semibold text-white truncate">
                {profile.full_name ?? `${profile.first_name} ${profile.last_name}`.trim()}
              </p>
            </div>
          )}
          <button onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white rounded-lg transition-colors text-sm">
            <LogOut size={15} /><span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
