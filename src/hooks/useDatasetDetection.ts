import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DatasetDetectionRule {
  rule_id: string;
  dataset_family: string;
  dataset_type: string;
  required_columns_json: string[];
  optional_columns_json: string[];
  source_name: string | null;
  confidence_threshold: number;
  route_to_workflow: string;
  priority: number;
  active_status: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RuleMatchDetail {
  rule: DatasetDetectionRule;
  matched_required: string[];
  missing_required: string[];
  matched_optional: string[];
  raw_confidence: number;
  confidence_score: number;
  passes_threshold: boolean;
}

export interface DetectionResult {
  dataset_family: string | null;
  dataset_type: string | null;
  confidence_score: number;
  matched_rules: RuleMatchDetail[];
  recommended_workflow: string | null;
  missing_required_columns: string[];
  auto_route: boolean;
  status: 'confident' | 'low_confidence' | 'no_match' | 'manual_review';
  file_name: string;
  headers_detected: string[];
  is_wide_format: boolean;
  detected_year_columns: string[];
}

// ── Header normalization ──────────────────────────────────────────────────────

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function normalizeHeaders(headers: string[]): string[] {
  return headers.map(normalizeHeader).filter(Boolean);
}

function detectYearColumns(headers: string[]): string[] {
  return headers.filter(h => /^(19|20)\d{2}$/.test(h.trim()));
}

function isWideFormat(headers: string[]): boolean {
  return detectYearColumns(headers).length >= 2;
}

// ── Core detection function ───────────────────────────────────────────────────

export function detectDatasetType(
  fileHeaders: string[],
  rules: DatasetDetectionRule[],
  fileName = ''
): DetectionResult {
  const normalizedHeaders = normalizeHeaders(fileHeaders);
  const headerSet = new Set(normalizedHeaders);
  const rawHeaders = fileHeaders.map(h => h.trim());
  const yearCols = detectYearColumns(rawHeaders);
  const wideFormat = isWideFormat(rawHeaders);

  const activeRules = rules.filter(r => r.active_status).sort((a, b) => a.priority - b.priority);

  const ruleMatches: RuleMatchDetail[] = activeRules.map(rule => {
    const required: string[] = rule.required_columns_json ?? [];
    const optional: string[] = rule.optional_columns_json ?? [];

    // For IRS SOI historical_financial: also check for wide-format pattern
    let effectiveRequired = required;
    if (rule.dataset_family === 'IRS_SOI' && rule.dataset_type === 'historical_financial' && wideFormat) {
      // Wide format tables have year cols; required metrics may appear as row labels rather than headers
      // Give partial credit based on how many financial keywords appear in ALL headers including row-label hints
      const allHeaderContent = rawHeaders.join(' ').toLowerCase();
      effectiveRequired = required.filter(col => {
        const normalized = normalizeHeader(col);
        return headerSet.has(normalized) || allHeaderContent.includes(normalized.replace(/_/g, ' '));
      });
    }

    const matched_required = effectiveRequired.filter(col => {
      const normalized = normalizeHeader(col);
      return headerSet.has(normalized);
    });
    const missing_required = effectiveRequired.filter(col => {
      const normalized = normalizeHeader(col);
      return !headerSet.has(normalized);
    });
    const matched_optional = optional.filter(col => {
      const normalized = normalizeHeader(col);
      return headerSet.has(normalized);
    });

    const totalRequired = Math.max(effectiveRequired.length, 1);
    const requiredScore = (matched_required.length / totalRequired) * 80;
    const optionalBonus = Math.min((matched_optional.length / Math.max(optional.length, 1)) * 20, 20);
    const raw_confidence = requiredScore + optionalBonus;

    // Wide-format bonus for IRS SOI historical
    const wideBonus = (rule.dataset_family === 'IRS_SOI' && rule.dataset_type === 'historical_financial' && wideFormat) ? 10 : 0;
    const confidence_score = Math.min(raw_confidence + wideBonus, 100);
    const passes_threshold = confidence_score >= rule.confidence_threshold;

    return {
      rule,
      matched_required,
      missing_required,
      matched_optional,
      raw_confidence,
      confidence_score,
      passes_threshold,
    };
  });

  const sorted = [...ruleMatches].sort((a, b) => b.confidence_score - a.confidence_score);
  const best = sorted[0];

  if (!best || best.confidence_score === 0) {
    return {
      dataset_family: null,
      dataset_type: null,
      confidence_score: 0,
      matched_rules: sorted,
      recommended_workflow: null,
      missing_required_columns: [],
      auto_route: false,
      status: 'no_match',
      file_name: fileName,
      headers_detected: rawHeaders,
      is_wide_format: wideFormat,
      detected_year_columns: yearCols,
    };
  }

  const status: DetectionResult['status'] = best.passes_threshold
    ? 'confident'
    : best.confidence_score >= 40
    ? 'low_confidence'
    : 'manual_review';

  return {
    dataset_family: best.passes_threshold ? best.rule.dataset_family : null,
    dataset_type: best.passes_threshold ? best.rule.dataset_type : null,
    confidence_score: best.confidence_score,
    matched_rules: sorted,
    recommended_workflow: best.passes_threshold ? best.rule.route_to_workflow : null,
    missing_required_columns: best.missing_required,
    auto_route: best.passes_threshold,
    status,
    file_name: fileName,
    headers_detected: rawHeaders,
    is_wide_format: wideFormat,
    detected_year_columns: yearCols,
  };
}

// ── CSV header parser (first row only) ───────────────────────────────────────

export function parseCSVHeaders(text: string): string[] {
  const firstLine = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')[0] ?? '';
  const headers: string[] = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      if (inQuote && firstLine[i + 1] === '"') { cur += '"'; i++; }
      else inQuote = !inQuote;
    } else if (ch === ',' && !inQuote) {
      headers.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) headers.push(cur.trim());
  return headers;
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useDetectionRules() {
  const [rules, setRules] = useState<DatasetDetectionRule[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('dataset_detection_rules')
      .select('*')
      .order('priority', { ascending: true });
    setRules(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const toggleActive = useCallback(async (id: string, current: boolean) => {
    await supabase
      .from('dataset_detection_rules')
      .update({ active_status: !current, updated_at: new Date().toISOString() })
      .eq('rule_id', id);
    await fetch();
  }, [fetch]);

  const upsertRule = useCallback(async (
    rule: Omit<DatasetDetectionRule, 'rule_id' | 'created_at' | 'updated_at'>
  ) => {
    await supabase
      .from('dataset_detection_rules')
      .upsert({ ...rule, updated_at: new Date().toISOString() }, { onConflict: 'dataset_family,dataset_type' });
    await fetch();
  }, [fetch]);

  const stats = useMemo(() => ({
    total: rules.length,
    active: rules.filter(r => r.active_status).length,
    byFamily: Array.from(
      rules.reduce((m, r) => {
        m.set(r.dataset_family, (m.get(r.dataset_family) ?? 0) + 1);
        return m;
      }, new Map<string, number>())
    ).map(([family, count]) => ({ family, count })),
  }), [rules]);

  return { rules, loading, stats, refresh: fetch, toggleActive, upsertRule };
}

export function useFileDetector(rules: DatasetDetectionRule[]) {
  const [detecting, setDetecting] = useState(false);
  const [result, setResult] = useState<DetectionResult | null>(null);

  const detectFile = useCallback(async (file: File) => {
    setDetecting(true);
    setResult(null);
    try {
      // Read only first 4KB to get headers quickly
      const slice = file.slice(0, 4096);
      const text = await slice.text();
      const headers = parseCSVHeaders(text);
      const detection = detectDatasetType(headers, rules, file.name);
      setResult(detection);
    } finally {
      setDetecting(false);
    }
  }, [rules]);

  const reset = useCallback(() => setResult(null), []);

  return { detecting, result, detectFile, reset };
}
