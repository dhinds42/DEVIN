import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface TBHIScorecard {
  scorecard_id: string;
  entity_id: string;
  company_id: string;
  assessment_id: string;
  period_end: string;
  tbhi_score: number;
  trend_score: number | null;
  risk_flag: string;
  status: string;
  published_at: string | null;
  created_at: string;
  // category scores
  financial_score: number | null;
  operations_score: number | null;
  fleet_score: number | null;
  safety_score: number | null;
  compliance_score: number | null;
  workforce_score: number | null;
  technology_score: number | null;
  customer_score: number | null;
  strategy_score: number | null;
  profitability_score: number | null;
  leadership_score: number | null;
  resilience_score: number | null;
  // metadata
  source_confidence: number | null;
  questions_answered: number | null;
  questions_total: number | null;
  peer_group_id: string | null;
  peer_percentile: number | null;
  peer_group_median: number | null;
  top_improving: { category: string; delta: number; score: number }[];
  top_declining: { category: string; delta: number; score: number }[];
  scoring_version: string | null;
}

interface BuildOptions {
  assessmentId: string;
  companyId?: string;
  periodEnd?: string;
}

interface UseTBHIScorecardOptions {
  assessmentId?: string | null;
  companyId?: string | null;
}

export function useTBHIScorecard({ assessmentId, companyId }: UseTBHIScorecardOptions = {}) {
  const [scorecard, setScorecard] = useState<TBHIScorecard | null>(null);
  const [history, setHistory] = useState<TBHIScorecard[]>([]);
  const [loading, setLoading] = useState(false);
  const [building, setBuilding] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!assessmentId && !companyId) return;
    setLoading(true);
    setError(null);
    try {
      let q = supabase
        .from('tbhi_scorecards')
        .select('*')
        .order('created_at', { ascending: false });

      if (assessmentId) q = q.eq('assessment_id', assessmentId);
      else if (companyId) q = q.eq('company_id', companyId);

      const { data, error: err } = await q;
      if (err) throw err;
      const rows = (data ?? []) as TBHIScorecard[];
      const active = rows.find(r => r.status === 'published') ?? rows.find(r => r.status === 'draft') ?? rows[0] ?? null;
      setScorecard(active);
      setHistory(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [assessmentId, companyId]);

  useEffect(() => { load(); }, [load]);

  const build = useCallback(async (opts: BuildOptions) => {
    setBuilding(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scorecard-engine`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'Apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(opts),
      });
      const result = await res.json();
      if (!res.ok || result.error) throw new Error(result.error ?? 'Build failed');
      await load();
      return result;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      throw e;
    } finally {
      setBuilding(false);
    }
  }, [load]);

  const publish = useCallback(async (scorecardId: string) => {
    setPublishing(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scorecard-engine/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'Apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ scorecardId }),
      });
      const result = await res.json();
      if (!res.ok || result.error) throw new Error(result.error ?? 'Publish failed');
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      throw e;
    } finally {
      setPublishing(false);
    }
  }, [load]);

  return { scorecard, history, loading, building, publishing, error, build, publish, reload: load };
}
