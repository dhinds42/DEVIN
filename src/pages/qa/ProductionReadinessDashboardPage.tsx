import { useState } from 'react';
import {
  CheckCircle2, XCircle, AlertTriangle, Smartphone, Navigation2,
  Lock, Route, BarChart3, RefreshCw, ChevronDown, ChevronRight,
  ClipboardCheck,
} from 'lucide-react';
import { useQAChecklists, useQAResults, QA_CATEGORIES } from '../../hooks/useQAGate';

const SEVERITY_COLOR: Record<string, string> = {
  critical: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-amber-100 text-amber-700 border-amber-200',
  low: 'bg-blue-100 text-blue-700 border-blue-200',
};

const STATUS_STYLES: Record<string, string> = {
  pass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  fail: 'bg-red-50 text-red-700 border-red-200',
  blocked: 'bg-orange-50 text-orange-700 border-orange-200',
  not_started: 'bg-slate-50 text-slate-500 border-slate-200',
  n_a: 'bg-slate-100 text-slate-400 border-slate-200',
};

const TEST_RUN_ID = 'prod-readiness-v1';

function ScoreMeter({ score }: { score: number }) {
  const color = score >= 90 ? 'text-emerald-600' : score >= 70 ? 'text-amber-600' : 'text-red-600';
  const trackColor = score >= 90 ? 'stroke-emerald-500' : score >= 70 ? 'stroke-amber-500' : 'stroke-red-500';
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="96" height="96" className="-rotate-90">
        <circle cx="48" cy="48" r="36" fill="none" strokeWidth="8" className="stroke-slate-200" />
        <circle cx="48" cy="48" r="36" fill="none" strokeWidth="8"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className={`${trackColor} transition-all duration-700`} />
      </svg>
      <div className="absolute text-center">
        <p className={`text-2xl font-bold ${color}`}>{score}</p>
        <p className="text-[10px] text-slate-400 -mt-0.5">/ 100</p>
      </div>
    </div>
  );
}

export default function ProductionReadinessDashboardPage() {
  const { checklists, loading: clLoading, stats: clStats } = useQAChecklists();
  const { results, statusCounts, blockerFails, launchScore, upsertResult, saving } = useQAResults(TEST_RUN_ID);
  const [expandedCat, setExpandedCat] = useState<Set<string>>(new Set(['Landing Page', 'Navigation']));
  const [activeFilter, setActiveFilter] = useState<string>('');

  const toggleCat = (cat: string) =>
    setExpandedCat(prev => { const s = new Set(prev); s.has(cat) ? s.delete(cat) : s.add(cat); return s; });

  const resultMap = new Map(results.map(r => [r.checklist_id, r]));

  const isReadyToLaunch = blockerFails.length === 0 && launchScore >= 90;

  const widgets = [
    {
      label: 'Critical QA Failures',
      value: statusCounts.fail,
      icon: XCircle,
      color: statusCounts.fail === 0 ? 'text-emerald-600' : 'text-red-600',
      bg: statusCounts.fail === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200',
    },
    {
      label: 'Launch Blockers Failed',
      value: blockerFails.length,
      icon: AlertTriangle,
      color: blockerFails.length === 0 ? 'text-emerald-600' : 'text-red-600',
      bg: blockerFails.length === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200',
    },
    {
      label: 'Mobile Issues',
      value: results.filter(r => r.test_status === 'fail' && r.checklist?.checklist_category === 'Mobile Responsiveness').length,
      icon: Smartphone,
      color: 'text-blue-600',
      bg: 'bg-blue-50 border-blue-200',
    },
    {
      label: 'Accessibility Issues',
      value: results.filter(r => r.test_status === 'fail' && (r.checklist?.checklist_category === 'Accessibility' || r.checklist?.checklist_category === 'WCAG 2.2 AA')).length,
      icon: Navigation2,
      color: 'text-purple-600',
      bg: 'bg-purple-50 border-purple-200',
    },
    {
      label: 'Security Findings',
      value: results.filter(r => r.test_status === 'fail' && r.checklist?.checklist_category === 'Security Pages').length,
      icon: Lock,
      color: 'text-slate-600',
      bg: 'bg-slate-50 border-slate-200',
    },
    {
      label: 'Tests Passed',
      value: statusCounts.pass,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 border-emerald-200',
    },
  ];

  const filteredCategories = activeFilter ? [activeFilter] : QA_CATEGORIES.filter(cat => checklists.some(c => c.checklist_category === cat));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ClipboardCheck size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Production Readiness Dashboard</h1>
          </div>
          <p className="text-slate-500 text-sm">QA Gate — Phase 26 · Test Run: <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{TEST_RUN_ID}</code></p>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-semibold text-sm ${
          isReadyToLaunch ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-red-50 border-red-300 text-red-700'
        }`}>
          {isReadyToLaunch ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          {isReadyToLaunch ? 'Ready to Launch' : 'Not Ready'}
        </div>
      </div>

      {/* Score + Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col items-center justify-center gap-2">
          <ScoreMeter score={launchScore} />
          <p className="text-sm font-semibold text-slate-700">Launch Readiness Score</p>
          <p className="text-xs text-slate-400">{results.filter(r => r.test_status !== 'n_a').length} tests evaluated</p>
        </div>
        <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {widgets.map(w => {
            const Icon = w.icon;
            return (
              <div key={w.label} className={`border rounded-xl p-4 ${w.bg}`}>
                <div className="flex items-center justify-between mb-2">
                  <Icon size={18} className={w.color} />
                </div>
                <p className={`text-3xl font-bold ${w.color}`}>{w.value}</p>
                <p className="text-xs text-slate-600 mt-0.5">{w.label}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setActiveFilter('')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${!activeFilter ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
          All Categories
        </button>
        {QA_CATEGORIES.filter(cat => clStats.byCategory.some(b => b.category === cat)).map(cat => {
          const stats = clStats.byCategory.find(b => b.category === cat);
          return (
            <button key={cat} onClick={() => setActiveFilter(activeFilter === cat ? '' : cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${activeFilter === cat ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
              {cat} <span className="opacity-60">({stats?.total ?? 0})</span>
            </button>
          );
        })}
      </div>

      {/* Checklist by Category */}
      {clLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCategories.map(cat => {
            const catItems = checklists.filter(c => c.checklist_category === cat);
            if (!catItems.length) return null;
            const isOpen = expandedCat.has(cat);
            const catResults = catItems.map(c => resultMap.get(c.checklist_id));
            const passCount = catResults.filter(r => r?.test_status === 'pass').length;
            const failCount = catResults.filter(r => r?.test_status === 'fail').length;

            return (
              <div key={cat} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => toggleCat(cat)}
                  className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                  <span className="font-semibold text-slate-800 flex-1 text-left">{cat}</span>
                  <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mr-1">{passCount} pass</span>
                  {failCount > 0 && <span className="text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded-full mr-1">{failCount} fail</span>}
                  <span className="text-xs text-slate-400">{catItems.length} items</span>
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-2.5 text-left font-semibold w-8">#</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Requirement</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Severity</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Blocker</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Mark</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {catItems.map((item, idx) => {
                          const result = resultMap.get(item.checklist_id);
                          const status = result?.test_status ?? 'not_started';
                          return (
                            <tr key={item.checklist_id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-2.5 text-slate-400 text-xs">{idx + 1}</td>
                              <td className="px-4 py-2.5">
                                <p className="font-medium text-slate-800">{item.requirement}</p>
                                {item.description && <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>}
                              </td>
                              <td className="px-4 py-2.5">
                                {item.severity && (
                                  <span className={`text-xs px-2 py-0.5 rounded border ${SEVERITY_COLOR[item.severity] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                    {item.severity}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                {item.is_launch_blocker && <span className="text-xs font-bold text-red-600">BLOCKER</span>}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={`text-xs px-2 py-0.5 rounded border ${STATUS_STYLES[status]}`}>
                                  {status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center justify-end gap-1">
                                  {(['pass', 'fail', 'blocked', 'n_a'] as const).map(s => (
                                    <button key={s} disabled={saving} onClick={() => upsertResult(item.checklist_id, s, undefined, TEST_RUN_ID)}
                                      className={`px-2 py-0.5 rounded text-xs font-medium transition-colors border ${
                                        status === s
                                          ? STATUS_STYLES[s]
                                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-400'
                                      }`}>
                                      {s === 'n_a' ? 'N/A' : s}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Blocker summary */}
      {blockerFails.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-600" />
            <p className="font-semibold text-red-800">Launch Blockers Requiring Resolution</p>
          </div>
          <ul className="space-y-1.5">
            {blockerFails.map(r => (
              <li key={r.result_id} className="flex items-start gap-2 text-sm text-red-700">
                <XCircle size={14} className="mt-0.5 flex-shrink-0" />
                <span>{r.checklist?.requirement ?? r.checklist_id}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
