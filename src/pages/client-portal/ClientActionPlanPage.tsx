import { Target, Lightbulb, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { RiskEvaluator } from '../../components/engines/RiskAndRecommendationEngines';
import { RecommendationRenderer } from '../../components/engines/RiskAndRecommendationEngines';
import { useState } from 'react';

export default function ClientActionPlanPage() {
  const [tab, setTab] = useState<'priorities' | 'risks' | 'opportunities'>('priorities');

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <span>Portal</span><ChevronRight size={11} /><span className="text-slate-600 font-medium">Action Plan</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Action Plan</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Your personalised roadmap — risks to address and opportunities to capture, in priority order.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {[
          { key: 'priorities',   label: '30-Day Priorities', icon: Target },
          { key: 'risks',        label: 'Risks',             icon: AlertTriangle },
          { key: 'opportunities',label: 'Opportunities',     icon: Lightbulb },
        ].map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon size={12} />{t.label}
            </button>
          );
        })}
      </div>

      {/* Content — all driven by recommendation_library and risk_rules tables */}
      {tab === 'priorities' && (
        <div className="space-y-3">
          <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 flex items-start gap-2">
            <CheckCircle2 size={14} className="text-primary-600 shrink-0 mt-0.5" />
            <p className="text-xs text-primary-700">
              Priorities are generated from your assessment results and pulled from the <code className="bg-primary-100 px-1 rounded">recommendation_library</code> table, ordered by severity.
            </p>
          </div>
          <RecommendationRenderer maxItems={10} />
        </div>
      )}

      {tab === 'risks' && (
        <div className="space-y-3">
          <RiskEvaluator />
        </div>
      )}

      {tab === 'opportunities' && (
        <div className="space-y-3">
          <RecommendationRenderer maxItems={10} />
        </div>
      )}
    </div>
  );
}
