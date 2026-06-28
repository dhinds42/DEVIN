import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export const QA_CATEGORIES = [
  'Landing Page', 'Navigation', 'Mobile Responsiveness', 'Accessibility',
  'WCAG 2.2 AA', 'Forms', 'Dashboards', 'Tables', 'Charts',
  'Performance', 'Error States', 'Security Pages', 'Admin Views', 'Report Pages',
] as const;

export const QA_STATUS = ['not_started', 'pass', 'fail', 'blocked', 'n_a'] as const;

export interface QAChecklist {
  checklist_id: string;
  checklist_category: string;
  requirement: string;
  description: string | null;
  severity: string | null;
  test_method: string | null;
  acceptance_criteria: string | null;
  is_launch_blocker: boolean;
  active_status: boolean;
  sort_order: number;
  created_at: string;
}

export interface QAResult {
  result_id: string;
  checklist_id: string;
  test_run_id: string | null;
  tested_by: string | null;
  test_status: string;
  notes: string | null;
  tested_at: string;
  checklist?: QAChecklist | null;
}

export function useQAChecklists() {
  const [checklists, setChecklists] = useState<QAChecklist[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('qa_checklists')
      .select('*')
      .eq('active_status', true)
      .order('checklist_category')
      .order('sort_order');
    setChecklists((data ?? []) as QAChecklist[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const stats = {
    total: checklists.length,
    blockers: checklists.filter(c => c.is_launch_blocker).length,
    byCategory: QA_CATEGORIES.map(cat => ({
      category: cat,
      total: checklists.filter(c => c.checklist_category === cat).length,
      blockers: checklists.filter(c => c.checklist_category === cat && c.is_launch_blocker).length,
    })).filter(c => c.total > 0),
  };

  return { checklists, loading, stats, refresh: load };
}

export function useQAResults(testRunId?: string) {
  const [results, setResults] = useState<QAResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('qa_results')
      .select('*, checklist:qa_checklists(*)')
      .order('tested_at', { ascending: false });
    if (testRunId) query = query.eq('test_run_id', testRunId);
    const { data } = await query;
    setResults((data ?? []) as QAResult[]);
    setLoading(false);
  }, [testRunId]);

  useEffect(() => { load(); }, [load]);

  const upsertResult = useCallback(async (checklistId: string, status: string, notes?: string, runId?: string) => {
    setSaving(true);
    const { error } = await supabase.from('qa_results').upsert({
      checklist_id: checklistId,
      test_run_id: runId ?? testRunId ?? null,
      test_status: status,
      notes: notes ?? null,
      tested_at: new Date().toISOString(),
    }, { onConflict: 'checklist_id,test_run_id' });
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load, testRunId]);

  const statusCounts = {
    pass: results.filter(r => r.test_status === 'pass').length,
    fail: results.filter(r => r.test_status === 'fail').length,
    blocked: results.filter(r => r.test_status === 'blocked').length,
    not_started: results.filter(r => r.test_status === 'not_started').length,
    n_a: results.filter(r => r.test_status === 'n_a').length,
  };

  const blockerFails = results.filter(r => r.test_status === 'fail' && r.checklist?.is_launch_blocker);

  const launchScore = results.length > 0
    ? Math.round((statusCounts.pass / results.filter(r => r.test_status !== 'n_a').length) * 100)
    : 0;

  return { results, loading, saving, statusCounts, blockerFails, launchScore, upsertResult, refresh: load };
}
