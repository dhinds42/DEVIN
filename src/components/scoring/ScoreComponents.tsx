import React from 'react';
import { TrendingUp, TrendingDown, Minus, Activity, Shield, AlertTriangle, CheckCircle } from 'lucide-react';
import { TBHIScoreResult, CategoryScoreResult, RiskBand, RISK_BANDS, getRiskBand, CATEGORY_LABELS } from '../../services/scoringEngine';

// ─── Score Ring ───────────────────────────────────────────────────────────────

export function ScoreRing({ score, size = 120, strokeWidth = 10 }: { score: number; size?: number; strokeWidth?: number }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const band = getRiskBand(score);
  const strokeColor =
    score >= 90 ? '#059669' : score >= 80 ? '#16a34a' : score >= 70 ? '#0284c7' :
    score >= 60 ? '#d97706' : score >= 50 ? '#ea580c' : '#dc2626';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={strokeWidth} />
        <circle
          cx={size/2} cy={size/2} r={r} fill="none"
          stroke={strokeColor} strokeWidth={strokeWidth}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-navy-900 leading-none">{Math.round(score)}</span>
        <span className="text-xs font-medium mt-0.5" style={{ color: strokeColor }}>{band.label}</span>
      </div>
    </div>
  );
}

// ─── Risk Badge ───────────────────────────────────────────────────────────────

export function RiskBadge({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) {
  const band = getRiskBand(score);
  const dotBg =
    score >= 90 ? 'bg-emerald-500' : score >= 80 ? 'bg-green-500' : score >= 70 ? 'bg-sky-500' :
    score >= 60 ? 'bg-amber-500' : score >= 50 ? 'bg-orange-500' : 'bg-red-500';
  const sizes = { sm: 'text-xs px-2 py-0.5', md: 'text-sm px-3 py-1', lg: 'text-base px-4 py-1.5' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${band.bg} ${band.color} ${band.border} ${sizes[size]}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotBg}`} />
      {band.label}
    </span>
  );
}

// ─── Score Bar ────────────────────────────────────────────────────────────────

export function ScoreBar({ score }: { score: number }) {
  const band = getRiskBand(score);
  const barColor =
    score >= 90 ? 'bg-emerald-500' : score >= 80 ? 'bg-green-500' : score >= 70 ? 'bg-sky-500' :
    score >= 60 ? 'bg-amber-500' : score >= 50 ? 'bg-orange-500' : 'bg-red-500';

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-xs">
        <span className={`font-semibold ${band.color}`}>{Math.round(score)}</span>
        <span className={`font-medium ${band.color}`}>{band.label}</span>
      </div>
      <div className="h-1.5 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full ${barColor} rounded-full transition-all duration-500`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

// ─── Risk Spectrum ────────────────────────────────────────────────────────────

export function RiskSpectrum({ activeLevel }: { activeLevel: string }) {
  return (
    <div className="flex gap-1 items-end">
      {[...RISK_BANDS].reverse().map(b => (
        <div key={b.level} className="flex flex-col items-center gap-0.5">
          <div className={`h-2 rounded-full transition-all ${
            activeLevel === b.level
              ? (b.level === 'excellent' ? 'bg-emerald-400 w-6' : b.level === 'healthy' ? 'bg-green-400 w-6' : b.level === 'stable' ? 'bg-sky-400 w-6' : b.level === 'at_risk' ? 'bg-amber-400 w-6' : b.level === 'high_risk' ? 'bg-orange-400 w-6' : 'bg-red-400 w-6')
              : 'bg-navy-200 w-3 opacity-50'
          }`} />
          {activeLevel === b.level && (
            <span className={`text-xs font-semibold ${b.color} whitespace-nowrap`}>{b.label}</span>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── TBHI Score Card ──────────────────────────────────────────────────────────

export function TBHIScoreCard({
  result, previousScore, onClick,
}: { result: TBHIScoreResult; previousScore?: number; onClick?: () => void }) {
  const band = result.riskBand;
  const delta = previousScore !== undefined ? result.overallScore - previousScore : null;

  return (
    <div
      className={`rounded-xl border-2 p-5 bg-white shadow-sm transition-shadow hover:shadow-md ${band.border} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="text-xs font-semibold text-navy-400 uppercase tracking-widest mb-1">TBHI Score</p>
          <div className="flex items-baseline gap-2">
            <span className={`text-5xl font-bold ${band.color}`}>{Math.round(result.overallScore)}</span>
            <span className="text-navy-400 text-lg font-medium">/100</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <RiskBadge score={result.overallScore} />
            {delta !== null && (
              <span className={`flex items-center gap-0.5 text-sm font-medium ${delta > 0 ? 'text-success-600' : delta < 0 ? 'text-error-600' : 'text-navy-400'}`}>
                {delta > 0 ? <TrendingUp className="w-4 h-4" /> : delta < 0 ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                {delta > 0 ? '+' : ''}{Math.round(delta)}
              </span>
            )}
          </div>
          <p className={`text-xs mt-2 ${band.color} opacity-80`}>{band.description}</p>
        </div>
        <ScoreRing score={result.overallScore} size={100} strokeWidth={9} />
      </div>
      <div className="mt-4 pt-4 border-t border-navy-100">
        <div className="flex items-center justify-between text-xs text-navy-400 mb-1.5">
          <span>{result.completionPct}% intake complete</span>
          <span>{result.categories.length} categories scored</span>
        </div>
        <div className="h-1.5 bg-navy-100 rounded-full overflow-hidden">
          <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${result.completionPct}%` }} />
        </div>
      </div>
    </div>
  );
}

// ─── Category Grid ────────────────────────────────────────────────────────────

const CAT_ICON_KEYS: Record<string, React.ElementType> = {
  financial_health: TrendingUp, operations: Activity, fleet_management: Shield,
  safety: AlertTriangle, compliance: CheckCircle, workforce: Shield,
  technology: Activity, customer_performance: TrendingUp, growth_readiness: TrendingUp,
  profitability_intelligence: TrendingUp, leadership: Shield, business_resilience: Shield,
};

export function CategoryGrid({
  result, onCategoryClick,
}: { result: TBHIScoreResult; onCategoryClick?: (cat: string) => void }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
      {result.categories.map(cat => {
        const band = getRiskBand(cat.rawScore);
        const Icon = CAT_ICON_KEYS[cat.category] ?? Activity;
        const barColor =
          cat.rawScore >= 80 ? '#16a34a' : cat.rawScore >= 60 ? '#d97706' : '#dc2626';
        return (
          <div
            key={cat.category}
            className={`rounded-lg border p-3 bg-white hover:shadow-sm transition-shadow ${onCategoryClick ? 'cursor-pointer' : ''} ${band.border}`}
            onClick={() => onCategoryClick?.(cat.category)}
          >
            <div className="flex items-start justify-between mb-2">
              <div className={`w-7 h-7 rounded-md flex items-center justify-center ${band.bg}`}>
                <Icon className={`w-4 h-4 ${band.color}`} />
              </div>
              <span className={`text-lg font-bold ${band.color}`}>{Math.round(cat.rawScore)}</span>
            </div>
            <p className="text-xs font-medium text-navy-700 leading-tight">{CATEGORY_LABELS[cat.category] ?? cat.label}</p>
            <div className="mt-1.5 h-1 bg-navy-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${cat.rawScore}%`, background: barColor }} />
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className={`text-xs font-medium ${band.color}`}>{band.label}</span>
              <span className="text-xs text-navy-400">{Math.round(cat.weight * 100)}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
