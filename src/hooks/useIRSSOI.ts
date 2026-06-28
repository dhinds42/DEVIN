import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SOISourceCatalog {
  soi_source_id: string;
  source_name: string;
  file_name: string | null;
  publication_name: string | null;
  program_name: string | null;
  program_year: number | null;
  release_date: string | null;
  data_scope: string | null;
  update_frequency: string | null;
  transportation_relevance: string | null;
  benchmark_use_case: string | null;
  active_status: boolean;
  created_at: string;
  updated_at: string;
}

export interface SOIFinancialFact {
  fact_id: string;
  source_file_id: string | null;
  industry_classification: string | null;
  industry_division: string | null;
  year: number | null;
  metric_name: string;
  metric_value: number | null;
  unit: string | null;
  money_amount_flag: boolean | null;
  source_table: string | null;
  source_row_label: string | null;
  is_historical: boolean;
  is_approved: boolean;
  is_stale: boolean;
  dq_year_missing: boolean;
  dq_metric_name_missing: boolean;
  dq_non_numeric_value: boolean;
  created_at: string;
}

export interface SOIReleaseCalendar {
  release_id: string;
  program_name: string | null;
  program_content: string | null;
  program_year: number | null;
  planned_release_date: string | null;
  tbhi_relevance: string | null;
  source_priority: number | null;
  monitoring_status: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SOIFinancialRatios {
  industry_classification: string;
  year: number;
  net_income_margin: number | null;
  deduction_ratio: number | null;
  cogs_ratio: number | null;
  interest_burden_ratio: number | null;
  net_worth_ratio: number | null;
  current_ratio: number | null;
  operating_ratio: number | null;
}

export interface SOIDQResult {
  row: number;
  industry: string;
  year: string;
  metric: string;
  value: string;
  flags: string[];
}

export interface SOIInsertRow {
  industry_classification: string | null;
  industry_division: string | null;
  year: number | null;
  metric_name: string;
  metric_value: number | null;
  unit: string | null;
  money_amount_flag: boolean;
  source_row_label: string | null;
  is_historical: boolean;
  is_approved: boolean;
  is_stale: boolean;
  dq_year_missing: boolean;
  dq_metric_name_missing: boolean;
  dq_non_numeric_value: boolean;
}

// ── Constants ─────────────────────────────────────────────────────────────────

export const SOI_METRIC_CATEGORIES = [
  'total_assets',
  'net_worth',
  'total_receipts',
  'business_receipts',
  'total_deductions',
  'cost_of_goods_sold',
  'interest_paid',
  'net_income',
  'deficit',
  'balance_sheet_ratios',
  'income_statement_ratios',
] as const;

export const MONITORING_STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  delayed: 'bg-orange-100 text-orange-700 border-orange-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const RELEVANCE_STYLES: Record<string, string> = {
  high: 'bg-blue-100 text-blue-700 border-blue-200',
  medium: 'bg-sky-100 text-sky-700 border-sky-200',
  low: 'bg-slate-100 text-slate-500 border-slate-200',
};

// ── CSV Parser ────────────────────────────────────────────────────────────────

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuote = !inQuote;
      } else if (ch === ',' && !inQuote) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}

function detectWideFormat(headers: string[]): boolean {
  return headers.some(h => /^(19|20)\d{2}$/.test(h.trim()));
}

export function validateAndMapSOIRow(
  industry: string | null,
  division: string | null,
  year: number | null,
  metric: string,
  rawValue: string,
  rowLabel: string | null,
): SOIInsertRow {
  const flags: string[] = [];

  if (!year) flags.push('dq_year_missing');
  if (!metric.trim()) flags.push('dq_metric_name_missing');

  const cleaned = rawValue.replace(/[$,\s]/g, '');
  const numeric = parseFloat(cleaned);
  const isNonNumeric = cleaned !== '' && isNaN(numeric);
  if (isNonNumeric) flags.push('dq_non_numeric_value');

  const isMoney = /\$([\d,]+)/.test(rawValue) || metric.toLowerCase().includes('amount');

  return {
    industry_classification: industry || null,
    industry_division: division || null,
    year,
    metric_name: metric.trim(),
    metric_value: isNaN(numeric) ? null : numeric,
    unit: isMoney ? 'usd_thousands' : null,
    money_amount_flag: isMoney,
    source_row_label: rowLabel || null,
    is_historical: year !== null && year < 2020,
    is_approved: false,
    is_stale: false,
    dq_year_missing: flags.includes('dq_year_missing'),
    dq_metric_name_missing: flags.includes('dq_metric_name_missing'),
    dq_non_numeric_value: isNonNumeric,
  };
}

// ── Financial Ratio Computation ───────────────────────────────────────────────

export function computeFinancialRatios(facts: SOIFinancialFact[]): SOIFinancialRatios[] {
  const groups = new Map<string, Map<string, number | null>>();

  for (const f of facts) {
    if (!f.industry_classification || !f.year || f.metric_value === null) continue;
    const key = `${f.industry_classification}::${f.year}`;
    if (!groups.has(key)) groups.set(key, new Map());
    groups.get(key)!.set(f.metric_name.toLowerCase().replace(/\s+/g, '_'), f.metric_value);
  }

  const results: SOIFinancialRatios[] = [];
  for (const [key, metrics] of groups) {
    const [industry, yearStr] = key.split('::');
    const year = parseInt(yearStr);

    const get = (k: string) => metrics.get(k) ?? null;

    const totalReceipts = get('total_receipts') ?? get('business_receipts');
    const netIncome = get('net_income');
    const totalDeductions = get('total_deductions');
    const cogs = get('cost_of_goods_sold');
    const interestPaid = get('interest_paid');
    const totalAssets = get('total_assets');
    const netWorth = get('net_worth');

    results.push({
      industry_classification: industry,
      year,
      net_income_margin: totalReceipts && netIncome !== null ? (netIncome / totalReceipts) * 100 : null,
      deduction_ratio: totalReceipts && totalDeductions !== null ? (totalDeductions / totalReceipts) * 100 : null,
      cogs_ratio: totalReceipts && cogs !== null ? (cogs / totalReceipts) * 100 : null,
      interest_burden_ratio: totalReceipts && interestPaid !== null ? (interestPaid / totalReceipts) * 100 : null,
      net_worth_ratio: totalAssets && netWorth !== null ? (netWorth / totalAssets) * 100 : null,
      current_ratio: null,
      operating_ratio: totalReceipts && totalDeductions !== null ? (totalDeductions / totalReceipts) * 100 : null,
    });
  }

  return results.sort((a, b) => b.year - a.year || a.industry_classification.localeCompare(b.industry_classification));
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useSOISourceCatalog() {
  const [sources, setSources] = useState<SOISourceCatalog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('irs_soi_source_catalog')
      .select('*')
      .order('program_year', { ascending: false });
    setSources(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const toggleActive = useCallback(async (id: string, current: boolean) => {
    await supabase
      .from('irs_soi_source_catalog')
      .update({ active_status: !current, updated_at: new Date().toISOString() })
      .eq('soi_source_id', id);
    await fetch();
  }, [fetch]);

  const stats = useMemo(() => ({
    total: sources.length,
    active: sources.filter(s => s.active_status).length,
    byFrequency: Array.from(
      sources.reduce((m, s) => {
        const k = s.update_frequency ?? 'unknown';
        m.set(k, (m.get(k) ?? 0) + 1);
        return m;
      }, new Map<string, number>())
    ).map(([frequency, count]) => ({ frequency, count })),
  }), [sources]);

  return { sources, loading, stats, refresh: fetch, toggleActive };
}

export function useSOIFinancialFacts(limit = 500) {
  const [facts, setFacts] = useState<SOIFinancialFact[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('irs_soi_financial_facts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    setFacts(data ?? []);
    setLoading(false);
  }, [limit]);

  useEffect(() => { fetch(); }, [fetch]);

  const insert = useCallback(async (rows: SOIInsertRow[]) => {
    if (!rows.length) return { inserted: 0, errors: 0 };
    const { data, error } = await supabase
      .from('irs_soi_financial_facts')
      .insert(rows)
      .select('fact_id');
    return { inserted: data?.length ?? 0, errors: error ? rows.length : 0 };
  }, []);

  const stats = useMemo(() => {
    const dqCount = facts.filter(f => f.dq_year_missing || f.dq_metric_name_missing || f.dq_non_numeric_value).length;
    const years = [...new Set(facts.map(f => f.year).filter(Boolean))].sort((a, b) => (b ?? 0) - (a ?? 0));
    const industries = [...new Set(facts.map(f => f.industry_classification).filter(Boolean))];
    return {
      total: facts.length,
      approved: facts.filter(f => f.is_approved).length,
      historical: facts.filter(f => f.is_historical).length,
      stale: facts.filter(f => f.is_stale).length,
      dqIssues: dqCount,
      years,
      industries,
    };
  }, [facts]);

  return { facts, loading, stats, insert, refresh: fetch };
}

export function useReleaseCalendar() {
  const [releases, setReleases] = useState<SOIReleaseCalendar[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('irs_soi_release_calendar')
      .select('*')
      .order('program_year', { ascending: false });
    setReleases(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const stats = useMemo(() => {
    const byStatus = releases.reduce((m, r) => {
      const k = r.monitoring_status ?? 'unknown';
      m.set(k, (m.get(k) ?? 0) + 1);
      return m;
    }, new Map<string, number>());

    return {
      total: releases.length,
      active: releases.filter(r => r.monitoring_status === 'active').length,
      highRelevance: releases.filter(r => r.tbhi_relevance === 'high').length,
      byStatus: Array.from(byStatus).map(([status, count]) => ({ status, count })),
    };
  }, [releases]);

  return { releases, loading, stats, refresh: fetch };
}

export function useSOICSVUpload(insertFn: (rows: SOIInsertRow[]) => Promise<{ inserted: number; errors: number }>) {
  const [uploading, setUploading] = useState(false);
  const [lastResult, setLastResult] = useState<{
    inserted: number;
    errors: number;
    dqIssues: SOIDQResult[];
    fileName: string;
  } | null>(null);

  const processFile = useCallback(async (file: File) => {
    setUploading(true);
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length < 2) return;

      const headers = rows[0];
      const isWide = detectWideFormat(headers);
      const dqIssues: SOIDQResult[] = [];
      const toInsert: SOIInsertRow[] = [];

      if (isWide) {
        const yearCols = headers
          .map((h, i) => ({ idx: i, year: parseInt(h) }))
          .filter(x => !isNaN(x.year) && x.year > 1990 && x.year < 2100);

        const industryIdx = headers.findIndex(h => /industry|class|naics|division/i.test(h));
        const divisionIdx = headers.findIndex(h => /division/i.test(h));
        const metricIdx = headers.findIndex(h => /metric|variable|item|label|measure/i.test(h));

        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          const industry = industryIdx >= 0 ? row[industryIdx] || null : null;
          const division = divisionIdx >= 0 ? row[divisionIdx] || null : null;
          const metric = metricIdx >= 0 ? (row[metricIdx] || '') : headers[0];

          for (const { idx, year } of yearCols) {
            const raw = row[idx] ?? '';
            const mapped = validateAndMapSOIRow(industry, division, year, metric, raw, null);
            if (mapped.dq_year_missing || mapped.dq_metric_name_missing || mapped.dq_non_numeric_value) {
              dqIssues.push({
                row: r + 1,
                industry: industry ?? '',
                year: String(year),
                metric,
                value: raw,
                flags: [
                  mapped.dq_year_missing ? 'year_missing' : '',
                  mapped.dq_metric_name_missing ? 'metric_missing' : '',
                  mapped.dq_non_numeric_value ? 'non_numeric' : '',
                ].filter(Boolean),
              });
            }
            toInsert.push(mapped);
          }
        }
      } else {
        const yearIdx = headers.findIndex(h => /^year$/i.test(h));
        const industryIdx = headers.findIndex(h => /industry|class|naics/i.test(h));
        const divisionIdx = headers.findIndex(h => /division/i.test(h));
        const metricIdx = headers.findIndex(h => /metric|variable|item|measure/i.test(h));
        const valueIdx = headers.findIndex(h => /value|amount|count/i.test(h));

        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          const year = yearIdx >= 0 ? parseInt(row[yearIdx]) : null;
          const industry = industryIdx >= 0 ? row[industryIdx] || null : null;
          const division = divisionIdx >= 0 ? row[divisionIdx] || null : null;
          const metric = metricIdx >= 0 ? (row[metricIdx] || '') : '';
          const raw = valueIdx >= 0 ? (row[valueIdx] ?? '') : '';
          const mapped = validateAndMapSOIRow(industry, division, isNaN(year!) ? null : year, metric, raw, null);
          if (mapped.dq_year_missing || mapped.dq_metric_name_missing || mapped.dq_non_numeric_value) {
            dqIssues.push({
              row: r + 1,
              industry: industry ?? '',
              year: String(year),
              metric,
              value: raw,
              flags: [
                mapped.dq_year_missing ? 'year_missing' : '',
                mapped.dq_metric_name_missing ? 'metric_missing' : '',
                mapped.dq_non_numeric_value ? 'non_numeric' : '',
              ].filter(Boolean),
            });
          }
          toInsert.push(mapped);
        }
      }

      const result = await insertFn(toInsert);
      setLastResult({ ...result, dqIssues, fileName: file.name });
    } finally {
      setUploading(false);
    }
  }, [insertFn]);

  return { uploading, processFile, lastResult };
}
