import { ArrowUp, ArrowDown, Minus, TrendingUp, TrendingDown, Shield, CheckCircle2, AlertTriangle, AlertOctagon, Star, Activity } from 'lucide-react';
import { TBHIScorecard } from '../../hooks/useTBHIScorecard';

// ── Helpers ─────────────────────────────────────────────────────────────────

const RISK_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; ring: string }> = {
  excellent: { label: 'Excellent',  color: 'text-emerald-700', bg: 'bg-emerald-50',  border: 'border-emerald-200', ring: 'text-emerald-500' },
  healthy:   { label: 'Healthy',    color: 'text-green-700',   bg: 'bg-green-50',    border: 'border-green-200',   ring: 'text-green-500' },
  stable:    { label: 'Stable',     color: 'text-blue-700',    bg: 'bg-blue-50',     border: 'border-blue-200',    ring: 'text-blue-500' },
  at_risk:   { label: 'At Risk',    color: 'text-amber-700',   bg: 'bg-amber-50',    border: 'border-amber-200',   ring: 'text-amber-500' },
  high:      { label: 'High Risk',  color: 'text-orange-700',  bg: 'bg-orange-50',   border: 'border-orange-200',  ring: 'text-orange-500' },
  critical:  { label: 'Critical',   color: 'text-red-700',     bg: 'bg-red-50',      border: 'border-red-200',     ring: 'text-red-500' },
};

function scoreColor(score: number | null): string {
  if (score == null) return 'text-slate-400';
  if (score >= 90) return 'text-emerald-600';
  if (score >= 80) return 'text-green-600';
  if (score >= 70) return 'text-blue-600';
  if (score >= 60) return 'text-amber-600';
  if (score >= 50) return 'text-orange-600';
  return 'text-red-600';
}

function scoreBarColor(score: number | null): string {
  if (score == null) return 'bg-slate-200';
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 70) return 'bg-green-500';
  if (score >= 60) return 'bg-blue-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-red-500';
}

function fmt(n: number | null, digits = 1): string {
  if (n == null) return '—';
  return n.toFixed(digits);
}

const CATEGORY_LABELS: Record<string, string> = {
  financial_score:    'Financial Health',
  operations_score:   'Operations',
  fleet_score:        'Fleet Management',
  safety_score:       'Safety',
  compliance_score:   'Compliance',
  workforce_score:    'Workforce',
  technology_score:   'Technology',
  customer_score:     'Customer Performance',
  strategy_score:     'Growth Readiness',
  profitability_score:'Profitability Intelligence',
  leadership_score:   'Leadership',
  resilience_score:   'Business Resilience',
};

const CATEGORY_KEYS = Object.keys(CATEGORY_LABELS) as (keyof TBHIScorecard)[];

// ── 1. Overall TBHI Score ────────────────────────────────────────────────────

interface OverallScoreWidgetProps {
  scorecard: TBHIScorecard;
  className?: string;
}

export function OverallScoreWidget({ scorecard, className = '' }: OverallScoreWidgetProps) {
  const score = scorecard.tbhi_score;
  const cfg = RISK_CONFIG[scorecard.risk_flag] ?? RISK_CONFIG.stable;
  const pct = Math.min(100, Math.max(0, score));

  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-6 flex flex-col items-center gap-4 ${className}`}>
      <div className="text-center">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Overall TBHI Score</p>
      </div>

      <div className="relative w-36 h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#f1f5f9" strokeWidth="10" />
          <circle
            cx="60" cy="60" r="54" fill="none"
            stroke={score >= 80 ? '#10b981' : score >= 70 ? '#3b82f6' : score >= 60 ? '#f59e0b' : '#ef4444'}
            strokeWidth="10" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${scoreColor(score)}`}>{fmt(score, 0)}</span>
          <span className="text-xs text-slate-500">/ 100</span>
        </div>
      </div>

      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
        <Shield size={11} />
        {cfg.label}
      </div>

      <div className="w-full grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
        <div className="text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Period</p>
          <p className="text-sm font-semibold text-slate-700">{scorecard.period_end ?? '—'}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Version</p>
          <p className="text-sm font-semibold text-slate-700">{scorecard.scoring_version ?? '1.0'}</p>
        </div>
      </div>
    </div>
  );
}

// ── 2. Category Score Cards ──────────────────────────────────────────────────

interface CategoryScoreCardsProps {
  scorecard: TBHIScorecard;
  className?: string;
}

export function CategoryScoreCards({ scorecard, className = '' }: CategoryScoreCardsProps) {
  return (
    <div className={className}>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Category Scores</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {CATEGORY_KEYS.map(key => {
          const score = scorecard[key] as number | null;
          const label = CATEGORY_LABELS[key as string];
          const pct = score != null ? Math.min(100, Math.max(0, score)) : 0;
          return (
            <div key={key as string} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-1">
                <p className="text-[11px] font-medium text-slate-600 leading-tight">{label}</p>
                <span className={`text-sm font-bold ${scoreColor(score)} whitespace-nowrap`}>
                  {fmt(score, 0)}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${scoreBarColor(score)}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── 3. Peer Group Comparison ─────────────────────────────────────────────────

interface PeerGroupComparisonProps {
  scorecard: TBHIScorecard;
  className?: string;
}

export function PeerGroupComparison({ scorecard, className = '' }: PeerGroupComparisonProps) {
  const { peer_percentile, peer_group_median, tbhi_score } = scorecard;
  const hasPeer = peer_group_median != null;
  const delta = hasPeer ? tbhi_score - peer_group_median! : null;

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Peer Group Comparison</p>

      {!hasPeer ? (
        <div className="text-center py-6">
          <p className="text-slate-400 text-sm">No peer group assigned</p>
          <p className="text-slate-300 text-xs mt-1">Assign a peer group to enable comparison</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Percentile bar */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-slate-500">Peer Percentile</span>
              <span className="text-sm font-bold text-blue-600">{fmt(peer_percentile, 0)}th</span>
            </div>
            <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-blue-500 rounded-full transition-all duration-700"
                style={{ width: `${peer_percentile ?? 0}%` }}
              />
              {/* P50 marker */}
              <div className="absolute top-0 bottom-0 w-0.5 bg-slate-400 opacity-60" style={{ left: '50%' }} />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>0th</span>
              <span className="text-slate-500">P50</span>
              <span>100th</span>
            </div>
          </div>

          {/* Score vs median */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Your Score</p>
              <p className={`text-xl font-bold mt-1 ${scoreColor(tbhi_score)}`}>{fmt(tbhi_score, 0)}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Peer Median</p>
              <p className="text-xl font-bold mt-1 text-slate-700">{fmt(peer_group_median, 0)}</p>
            </div>
          </div>

          {/* Delta badge */}
          {delta != null && (
            <div className={`flex items-center justify-center gap-2 py-2 rounded-lg ${delta >= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
              {delta >= 0
                ? <ArrowUp size={14} className="text-emerald-600" />
                : <ArrowDown size={14} className="text-red-600" />
              }
              <span className={`text-sm font-semibold ${delta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {delta >= 0 ? '+' : ''}{fmt(delta, 1)} vs peer median
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── 4. Trend Direction ───────────────────────────────────────────────────────

interface TrendDirectionProps {
  scorecard: TBHIScorecard;
  history: TBHIScorecard[];
  className?: string;
}

export function TrendDirection({ scorecard, history, className = '' }: TrendDirectionProps) {
  const { trend_score } = scorecard;
  const hasHistory = history.length > 1;

  const sparkData = history
    .filter(s => s.status !== 'archived')
    .sort((a, b) => a.period_end.localeCompare(b.period_end))
    .slice(-8)
    .map(s => s.tbhi_score);

  const maxVal = sparkData.length ? Math.max(...sparkData) : 100;
  const minVal = sparkData.length ? Math.min(...sparkData) : 0;
  const range = maxVal - minVal || 1;

  const toY = (v: number) => 40 - ((v - minVal) / range) * 36;
  const points = sparkData.map((v, i) => `${(i / Math.max(sparkData.length - 1, 1)) * 140},${toY(v)}`).join(' ');

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Trend Direction</p>

      <div className="flex items-center gap-3 mb-4">
        {trend_score == null ? (
          <Minus size={22} className="text-slate-300" />
        ) : trend_score > 0 ? (
          <TrendingUp size={22} className="text-emerald-500" />
        ) : trend_score < 0 ? (
          <TrendingDown size={22} className="text-red-500" />
        ) : (
          <Minus size={22} className="text-slate-400" />
        )}
        <div>
          <p className={`text-xl font-bold ${trend_score == null ? 'text-slate-300' : trend_score >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {trend_score == null ? 'No prior data' : `${trend_score >= 0 ? '+' : ''}${fmt(trend_score, 1)} pts`}
          </p>
          <p className="text-xs text-slate-400">vs previous period</p>
        </div>
      </div>

      {hasHistory && sparkData.length > 1 && (
        <svg className="w-full h-12" viewBox="0 0 140 44" preserveAspectRatio="none">
          <polyline
            points={points}
            fill="none"
            stroke={trend_score != null && trend_score >= 0 ? '#10b981' : '#ef4444'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {sparkData.map((v, i) => (
            <circle
              key={i}
              cx={(i / Math.max(sparkData.length - 1, 1)) * 140}
              cy={toY(v)}
              r="2.5"
              fill={trend_score != null && trend_score >= 0 ? '#10b981' : '#ef4444'}
            />
          ))}
        </svg>
      )}

      {!hasHistory && (
        <div className="text-center py-4">
          <p className="text-slate-300 text-xs">Build more scorecards to see trend history</p>
        </div>
      )}
    </div>
  );
}

// ── 5. Risk Flag ─────────────────────────────────────────────────────────────

interface RiskFlagWidgetProps {
  scorecard: TBHIScorecard;
  className?: string;
}

const RISK_FLAGS = ['critical', 'high', 'at_risk', 'stable', 'healthy', 'excellent'] as const;

const RISK_ICONS: Record<string, React.ElementType> = {
  excellent: Star,
  healthy: CheckCircle2,
  stable: Shield,
  at_risk: AlertTriangle,
  high: AlertTriangle,
  critical: AlertOctagon,
};

export function RiskFlagWidget({ scorecard, className = '' }: RiskFlagWidgetProps) {
  const cfg = RISK_CONFIG[scorecard.risk_flag] ?? RISK_CONFIG.stable;
  const Icon = RISK_ICONS[scorecard.risk_flag] ?? Shield;
  const currentIdx = RISK_FLAGS.indexOf(scorecard.risk_flag as typeof RISK_FLAGS[number]);

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Risk Flag</p>

      <div className={`flex items-center gap-3 p-4 rounded-xl border ${cfg.bg} ${cfg.border} mb-4`}>
        <Icon size={24} className={cfg.ring} />
        <div>
          <p className={`text-lg font-bold ${cfg.color}`}>{cfg.label}</p>
          <p className="text-xs text-slate-500">Current risk classification</p>
        </div>
      </div>

      {/* Spectrum */}
      <div className="flex gap-1">
        {RISK_FLAGS.map((flag, i) => {
          const c = RISK_CONFIG[flag];
          const isActive = i === currentIdx;
          return (
            <div
              key={flag}
              className={`flex-1 h-2 rounded-full transition-all ${isActive ? `${c.ring.replace('text-', 'bg-').replace('-500', '-500')} scale-y-150` : 'bg-slate-100'}`}
              title={c.label}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[9px] text-slate-400 mt-1">
        <span>Critical</span>
        <span>Excellent</span>
      </div>
    </div>
  );
}

// ── 6. Top Improving KPIs ────────────────────────────────────────────────────

const CATEGORY_HUMAN: Record<string, string> = {
  financial_health: 'Financial Health',
  operations: 'Operations',
  fleet_management: 'Fleet Mgmt',
  safety: 'Safety',
  compliance: 'Compliance',
  workforce: 'Workforce',
  technology: 'Technology',
  customer_performance: 'Customer Perf.',
  growth_readiness: 'Growth Readiness',
  profitability_intelligence: 'Profitability',
  leadership: 'Leadership',
  business_resilience: 'Resilience',
};

interface MoverListProps {
  items: { category: string; delta: number; score: number }[];
  mode: 'improving' | 'declining';
  className?: string;
}

export function TopImprovingWidget({ scorecard, className = '' }: { scorecard: TBHIScorecard; className?: string }) {
  return <MoverList items={scorecard.top_improving ?? []} mode="improving" className={className} />;
}

export function TopDecliningWidget({ scorecard, className = '' }: { scorecard: TBHIScorecard; className?: string }) {
  return <MoverList items={scorecard.top_declining ?? []} mode="declining" className={className} />;
}

function MoverList({ items, mode, className = '' }: MoverListProps) {
  const isImproving = mode === 'improving';
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
        {isImproving ? 'Top Improving' : 'Top Declining'} Categories
      </p>

      {!items.length ? (
        <div className="py-6 text-center">
          <p className="text-slate-300 text-xs">No prior scorecard data to compare</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${isImproving ? 'bg-emerald-50' : 'bg-red-50'}`}>
                {isImproving
                  ? <ArrowUp size={13} className="text-emerald-600" />
                  : <ArrowDown size={13} className="text-red-600" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <p className="text-sm font-medium text-slate-700 truncate">
                    {CATEGORY_HUMAN[item.category] ?? item.category}
                  </p>
                  <span className={`text-xs font-bold ml-2 ${isImproving ? 'text-emerald-600' : 'text-red-600'}`}>
                    {isImproving ? '+' : ''}{fmt(item.delta, 1)}
                  </span>
                </div>
                <div className="w-full h-1 bg-slate-100 rounded-full mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isImproving ? 'bg-emerald-400' : 'bg-red-400'}`}
                    style={{ width: `${Math.min(100, item.score)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── 8. Source Confidence ─────────────────────────────────────────────────────

interface SourceConfidenceProps {
  scorecard: TBHIScorecard;
  className?: string;
}

export function SourceConfidenceWidget({ scorecard, className = '' }: SourceConfidenceProps) {
  const confidence = scorecard.source_confidence ?? 0;
  const answered = scorecard.questions_answered ?? 0;
  const total = scorecard.questions_total ?? 0;

  const band = confidence >= 90 ? 'Excellent'
    : confidence >= 75 ? 'Good'
    : confidence >= 60 ? 'Moderate'
    : confidence >= 40 ? 'Low'
    : 'Insufficient';

  const bandColor = confidence >= 90 ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
    : confidence >= 75 ? 'text-green-600 bg-green-50 border-green-200'
    : confidence >= 60 ? 'text-blue-600 bg-blue-50 border-blue-200'
    : confidence >= 40 ? 'text-amber-600 bg-amber-50 border-amber-200'
    : 'text-red-600 bg-red-50 border-red-200';

  const circumference = 2 * Math.PI * 32;
  const dashOffset = circumference - (confidence / 100) * circumference;
  const barColor = confidence >= 75 ? '#10b981' : confidence >= 60 ? '#3b82f6' : confidence >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Source Confidence</p>
        <Activity size={15} className="text-slate-400" />
      </div>

      <div className="flex items-center gap-5">
        <div className="relative w-20 h-20 flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="32" fill="none" stroke="#f1f5f9" strokeWidth="8" />
            <circle
              cx="40" cy="40" r="32" fill="none"
              stroke={barColor}
              strokeWidth="8" strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold text-slate-700">{fmt(confidence, 0)}%</span>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          <div className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${bandColor}`}>
            {band}
          </div>
          <div className="text-sm text-slate-600">
            <span className="font-semibold">{answered}</span>
            <span className="text-slate-400"> / </span>
            <span className="font-semibold">{total}</span>
            <span className="text-slate-400 text-xs ml-1">questions answered</span>
          </div>
          {confidence < 75 && (
            <p className="text-xs text-amber-600">Complete more questions to improve confidence</p>
          )}
        </div>
      </div>
    </div>
  );
}
