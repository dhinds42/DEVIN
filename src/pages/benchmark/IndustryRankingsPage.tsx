import { Trophy, RefreshCw, Medal } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { PageWrapper, SectionHeader, StatCard, DataTable, EmptyState } from '../../components/benchmark/BenchmarkShared';
import { useIndustryRankings } from '../../hooks/useBenchmarkIntelligence';

const RANK_COLORS = ['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#0891b2','#059669','#b45309'];

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-100 text-yellow-700 font-bold text-sm">1</span>;
  if (rank === 2) return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold text-sm">2</span>;
  if (rank === 3) return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 text-orange-700 font-bold text-sm">3</span>;
  return <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-navy-100 text-navy-600 font-semibold text-sm">{rank}</span>;
}

function ScoreBar({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score));
  const color = pct >= 75 ? 'bg-success-500' : pct >= 50 ? 'bg-warning-400' : pct >= 25 ? 'bg-orange-500' : 'bg-error-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-navy-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono font-bold text-navy-700 w-10 text-right">{score.toFixed(1)}</span>
    </div>
  );
}

export default function IndustryRankingsPage() {
  const { rankings, periods, selectedPeriod, setSelectedPeriod, loading, refresh } = useIndustryRankings();
  const top3 = rankings.slice(0, 3);
  const chartData = rankings.map(r => ({
    name: r.transportation_mode.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    score: parseFloat(r.composite_score.toFixed(1)),
  }));

  return (
    <PageWrapper>
      <SectionHeader
        title="Industry Rankings"
        description="TBHI™ composite scores ranked by transportation mode — benchmarking sector health across all 23 modes."
        action={<button onClick={refresh} className="btn-secondary text-sm py-2 px-4 gap-2"><RefreshCw size={14} />Refresh</button>}
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Modes Ranked"    value={rankings.length}                                    icon={Trophy} />
        <StatCard title="Leader"          value={top3[0]?.transportation_mode?.replace(/_/g, ' ') ?? '—'} icon={Medal} iconBg="bg-yellow-100" iconColor="text-yellow-600" subtitle={top3[0] ? `Score: ${top3[0].composite_score.toFixed(1)}` : undefined} />
        <StatCard title="Avg Score"       value={rankings.length ? (rankings.reduce((s, r) => s + r.composite_score, 0) / rankings.length).toFixed(1) : '—'} icon={Trophy} iconBg="bg-accent-100" iconColor="text-accent-600" />
        <StatCard title="Periods"         value={periods.length}                                     icon={Trophy} iconBg="bg-primary-100" iconColor="text-primary-600" />
      </div>
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-navy-700">Period:</label>
        <select className="input-field max-w-xs py-2 text-sm" value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}>
          {periods.map(p => <option key={p} value={p}>{p}</option>)}
          {periods.length === 0 && <option value="">No data available</option>}
        </select>
      </div>
      {loading ? (
        <div className="card p-8 animate-pulse min-h-64" />
      ) : rankings.length === 0 ? (
        <EmptyState icon={Trophy} title="No rankings data" description="No published index scores available. Run the scoring engine to generate rankings." />
      ) : (
        <>
          {chartData.length > 0 && (
            <div className="card p-6">
              <h3 className="font-semibold text-navy-900 mb-4">TBHI Composite Score by Transportation Mode</h3>
              <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 36)}>
                <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 30, left: 130, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f2f5" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} width={125} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v: number) => [`${v.toFixed(1)}`, 'Score']} />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {chartData.map((_, i) => <Cell key={i} fill={RANK_COLORS[i % RANK_COLORS.length]} fillOpacity={0.85} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <DataTable headers={['Rank','Transportation Mode','Composite Score','Sample Size','Methodology','Period']} loading={false} rows={rankings.length}>
            {rankings.map(r => (
              <tr key={`${r.transportation_mode}-${r.period_date}`} className="hover:bg-navy-50/50 transition-colors">
                <td className="px-6 py-3"><RankBadge rank={r.rank ?? 0} /></td>
                <td className="px-6 py-3 font-medium text-navy-900 text-sm capitalize">{r.transportation_mode.replace(/_/g, ' ')}</td>
                <td className="px-6 py-3 w-48"><ScoreBar score={r.composite_score} /></td>
                <td className="px-6 py-3 text-xs text-navy-500">{r.sample_size ?? '—'}</td>
                <td className="px-6 py-3 text-xs font-mono text-navy-500">{r.methodology_version}</td>
                <td className="px-6 py-3 text-xs text-navy-500">{r.period_date}</td>
              </tr>
            ))}
          </DataTable>
        </>
      )}
    </PageWrapper>
  );
}
