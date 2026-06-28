import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { requireStaff, isUUID, jsonError } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

// ── Types ────────────────────────────────────────────────────────────────────

type ReviewStatus = "pending" | "needs_review";

interface StagingRecord {
  upload_id: string;
  source_id?: string | null;
  source_name: string;
  report_name: string;
  report_year: number | null;
  transportation_mode: string | null;
  metric_name: string;
  metric_description: string | null;
  metric_category: string | null;
  extracted_value: string | null;
  value_raw: string | null;
  value_numeric: number | null;
  unit: string | null;
  industry_segment: string | null;
  geography: string | null;
  percentile_label: string | null;
  reporting_period: string | null;
  period_label: string | null;
  page_number: number | null;
  table_number: number | null;
  confidence_score: number;
  extraction_method: string;
  data_quality_score: number;
  quality_issues: string[];
  review_status: ReviewStatus;
  staging_status: "pending";
}

interface PipelineStep {
  upload_id: string;
  step_number: number;
  step_name: string;
  step_status: "pending" | "running" | "completed" | "failed" | "skipped";
  started_at?: string;
  completed_at?: string;
  duration_ms?: number;
  records_in?: number;
  records_out?: number;
  error_message?: string;
  metadata?: Record<string, unknown>;
}

interface ColumnMap {
  metricName: string | null;
  value: string | null;
  unit: string | null;
  period: string | null;
  geography: string | null;
  transportMode: string | null;
  description: string | null;
  percentile: string | null;
  industry: string | null;
  page: string | null;
  table: string | null;
  sheetName: string | null;
  confidence: Record<string, number>;
  headersUnclear: boolean;
  unmappedHeaders: string[];
  detectionReport: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function now() { return new Date().toISOString(); }

async function logStep(
  admin: ReturnType<typeof createClient>,
  step: Omit<PipelineStep, "created_at">
) {
  await admin.from("pipeline_run_log").insert({ ...step, created_at: now() });
}

function qualityScore(issues: string[]): number {
  const highSeverity = issues.filter(i =>
    i.includes("required") || i.includes("missing_metric_name") || i.includes("no_value_column")
  ).length;
  if (highSeverity > 0) return 20 + Math.random() * 20;
  if (issues.length === 0) return 90 + Math.random() * 10;
  if (issues.length === 1) return 68 + Math.random() * 17;
  if (issues.length === 2) return 48 + Math.random() * 17;
  return 20 + Math.random() * 25;
}

// ── Column Detection ─────────────────────────────────────────────────────────

const COLUMN_PATTERNS: Record<keyof Omit<ColumnMap, "sheetName" | "confidence" | "headersUnclear" | "unmappedHeaders" | "detectionReport">, string[]> = {
  metricName:    ["metric_name", "metric", "kpi", "key_performance_indicator", "indicator", "benchmark_name", "measure", "label", "key", "name"],
  value:         ["benchmark_value", "value", "amount", "rate", "cost", "mean", "median", "avg", "average", "total", "result", "p50", "percentile_50", "benchmark"],
  unit:          ["unit", "uom", "unit_of_measure", "units", "measure", "metric_unit"],
  period:        ["reporting_period", "period", "year", "report_year", "fiscal_year", "quarter", "date", "month", "time_period", "survey_year"],
  geography:     ["geography", "geo", "region", "location", "state", "country", "area", "market", "territory", "locale"],
  transportMode: ["transportation_mode", "transport_mode", "mode", "carrier_type", "freight_type", "shipment_type", "service_type", "segment"],
  description:   ["metric_definition", "definition", "description", "desc", "notes", "note", "detail", "explanation"],
  percentile:    ["percentile", "percentile_label", "pct", "p25", "p50", "p75", "p90", "percentile_rank"],
  industry:      ["industry_segment", "industry", "sector", "vertical", "segment"],
  page:          ["page_number", "page", "page_ref"],
  table:         ["table_reference", "table_number", "table", "table_ref"],
};

function scoreHeader(header: string, patterns: string[]): number {
  const h = header.toLowerCase().replace(/[\s_.-]+/g, "");
  for (const p of patterns) {
    const norm = p.toLowerCase().replace(/[\s_.-]+/g, "");
    if (h === norm) return 1.0;
    if (h === norm.slice(0, -1) || norm === h.slice(0, -1)) return 0.9;
    if (h.includes(norm) || norm.includes(h)) return 0.75;
  }
  const hWords = header.toLowerCase().split(/[\s_.-]+/).filter(Boolean);
  const bestOverlap = patterns.reduce((best, p) => {
    const pWords = p.toLowerCase().split(/[\s_.-]+/).filter(Boolean);
    const overlap = hWords.filter(w => pWords.some(pw => pw.includes(w) || w.includes(pw))).length;
    return Math.max(best, overlap / Math.max(hWords.length, pWords.length));
  }, 0);
  return bestOverlap >= 0.5 ? 0.5 : 0;
}

function detectColumns(rawHeaders: string[], sheetName?: string): ColumnMap {
  const result: ColumnMap = {
    metricName: null, value: null, unit: null, period: null,
    geography: null, transportMode: null, description: null,
    percentile: null, industry: null, page: null, table: null,
    sheetName: sheetName ?? null,
    confidence: {}, headersUnclear: false, unmappedHeaders: [], detectionReport: "",
  };

  const assigned = new Set<string>();

  const scores: Record<string, Record<string, number>> = {};
  for (const h of rawHeaders) {
    scores[h] = {};
    for (const [colType, patterns] of Object.entries(COLUMN_PATTERNS)) {
      scores[h][colType] = scoreHeader(h, patterns);
    }
  }

  const assignments: Array<{ header: string; colType: string; score: number }> = [];
  for (const h of rawHeaders) {
    for (const [colType, score] of Object.entries(scores[h])) {
      if (score >= 0.5) assignments.push({ header: h, colType, score });
    }
  }
  assignments.sort((a, b) => b.score - a.score);

  for (const { header, colType, score } of assignments) {
    if (assigned.has(header)) continue;
    if ((result as Record<string, unknown>)[colType] !== null) continue;
    (result as Record<string, unknown>)[colType] = header;
    result.confidence[header] = score;
    assigned.add(header);
  }

  result.unmappedHeaders = rawHeaders.filter(h => !assigned.has(h));

  const metricConf = result.metricName ? (result.confidence[result.metricName] ?? 0) : 0;
  const valueConf = result.value ? (result.confidence[result.value] ?? 0) : 0;
  result.headersUnclear = metricConf < 0.7 || valueConf < 0.7;

  const lines: string[] = [`Detected columns in ${sheetName ? `sheet "${sheetName}"` : "file"}:`];
  for (const [colType, header] of Object.entries(result)) {
    if (header && typeof header === "string" && colType !== "sheetName" && colType !== "detectionReport") {
      const conf = result.confidence[header];
      if (conf !== undefined) lines.push(`  ${colType}: "${header}" (${Math.round(conf * 100)}% confidence)`);
    }
  }
  if (result.unmappedHeaders.length) lines.push(`  Unmapped: ${result.unmappedHeaders.join(", ")}`);
  if (result.headersUnclear) lines.push("  WARNING: Headers unclear — flagged for manual review");
  result.detectionReport = lines.join("\n");

  return result;
}

// ── Required Field Checker ────────────────────────────────────────────────────

interface RequiredCheck {
  reviewStatus: ReviewStatus;
  missingFields: string[];
}

function checkRequiredFields(
  metricName: string | null,
  benchmarkValue: string | null,
  unit: string | null,
  reportingPeriod: string | null,
  sourceName: string | null,
  headersUnclear: boolean
): RequiredCheck {
  const missing: string[] = [];
  if (!sourceName || sourceName.trim() === "") missing.push("source_name");
  if (!metricName || metricName.trim() === "" || /^row\s*\d+$/i.test(metricName)) missing.push("metric_name");
  if (!benchmarkValue || benchmarkValue.trim() === "") missing.push("benchmark_value");
  if (!unit || unit.trim() === "") missing.push("unit");
  if (!reportingPeriod || reportingPeriod.trim() === "") missing.push("reporting_period");

  const reviewStatus: ReviewStatus = (missing.length > 0 || headersUnclear) ? "needs_review" : "pending";
  return { reviewStatus, missingFields: missing };
}

// ── Claude Extraction Agent ──────────────────────────────────────────────────

type UploadCtx = Pick<StagingRecord, "upload_id" | "source_id" | "source_name" | "report_name" | "report_year" | "transportation_mode">;

async function extractWithClaude(
  admin: ReturnType<typeof createClient>,
  anthropic: Anthropic,
  fileData: Blob,
  fileType: string,
  upload: Record<string, unknown>,
  uploadCtx: UploadCtx
): Promise<StagingRecord[]> {
  const { data: agent } = await admin
    .from("ai_agents")
    .select("id, system_prompt, model, max_tokens, total_runs")
    .eq("agent_type", "benchmark_file_extraction")
    .single();

  if (!agent) throw new Error("Benchmark extraction agent not configured in ai_agents");

  const { data: runRow } = await admin.from("ai_agent_runs").insert({
    agent_id: agent.id,
    agent_type: "benchmark_file_extraction",
    status: "running",
    input_text: `File: ${upload.report_name} (${fileType}, ${Math.round(fileData.size / 1024)}KB)`,
    model_used: agent.model,
  }).select("id").single();

  const runId = runRow?.id;
  const startMs = Date.now();

  try {
    let userContent: Anthropic.MessageParam["content"];

    if (fileType === "pdf") {
      const arrayBuffer = await fileData.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const base64 = btoa(binary);

      userContent = [
        {
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data: base64 },
        } as unknown as Anthropic.DocumentBlockParam,
        {
          type: "text",
          text: `Source: ${upload.source_name}
Report: ${upload.report_name}
Year: ${upload.report_year ?? "unknown"}
Transportation mode: ${upload.transportation_mode ?? "general trucking"}

Extract all benchmark metrics from this PDF. For each metric include: source_name, report_name, report_year, metric_name, metric_definition, benchmark_value, unit, transportation_mode, industry_segment, geography, reporting_period, page_number, table_reference, confidence_score, notes.

Return ONLY a JSON array.`,
        },
      ];
    } else {
      userContent = `File type: ${fileType.toUpperCase()}
Source: ${upload.source_name}
Report: ${upload.report_name}
Year: ${upload.report_year ?? "unknown"}
Transportation mode: ${upload.transportation_mode ?? "truckload"}
File size: ${Math.round(fileData.size / 1024)}KB

For this ${fileType.toUpperCase()} file:
1. Identify likely sheet names and column structure (metric_name columns, value columns, unit columns, date/period columns, geography columns, transportation_mode columns).
2. For each sheet that likely contains benchmark data, describe which columns map to which field type.
3. Extract all benchmark metrics into the standard JSON array.
4. For metrics where column mapping was unclear, set confidence_score to 0.3 or lower and add "column_mapping_unclear" to notes.
5. For metrics missing unit or reporting_period, still include them but note the gap.

Return ONLY a JSON array — no explanation, no markdown.`;
    }

    const response = await anthropic.messages.create({
      model: agent.model ?? "claude-opus-4-7",
      max_tokens: agent.max_tokens ?? 8192,
      system: [
        {
          type: "text",
          text: agent.system_prompt,
          // @ts-expect-error cache_control is supported
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: userContent }],
    });

    const durationMs = Date.now() - startMs;
    const outputText = response.content
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { type: string; text?: string }) => (b as { type: string; text: string }).text)
      .join("\n");

    let metrics: Record<string, unknown>[] = [];
    try {
      const jsonMatch = outputText.match(/```json\n?([\s\S]*?)\n?```/) ??
                        outputText.match(/(\[[\s\S]*\])/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[1] ?? jsonMatch[0]);
        metrics = Array.isArray(parsed) ? parsed : [];
      }
    } catch { /* no parseable JSON */ }

    const usage = response.usage as {
      input_tokens: number; output_tokens: number;
      cache_read_input_tokens?: number; cache_creation_input_tokens?: number;
    };

    if (runId) {
      await admin.from("ai_agent_runs").update({
        status: "completed",
        output_text: outputText,
        structured_output: metrics,
        prompt_tokens: usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
        completion_tokens: usage.output_tokens,
        total_tokens: usage.input_tokens + usage.output_tokens,
        duration_ms: durationMs,
      }).eq("id", runId);
    }

    await admin.from("ai_agents").update({
      status: "idle",
      last_run_at: now(),
      total_runs: (agent.total_runs ?? 0) + 1,
    }).eq("id", agent.id);

    const extractionMethod = fileType === "pdf" ? "claude_pdf_extraction" : `claude_${fileType}_extraction`;

    return metrics.slice(0, 200).map((m): StagingRecord => {
      const valueRaw = String(m.benchmark_value ?? m.value ?? "");
      const valueNumeric = parseFloat(valueRaw.replace(/[,$%]/g, ""));
      const isValidNum = !isNaN(valueNumeric);
      const confidence = typeof m.confidence_score === "number" ? Math.min(1, Math.max(0, m.confidence_score)) : 0.7;
      const periodVal = m.reporting_period ? String(m.reporting_period) : null;
      const unitVal = m.unit ? String(m.unit) : null;
      const metricName = String(m.metric_name ?? "Unknown Metric");

      const issues: string[] = [];
      if (!isValidNum) issues.push("non_numeric_value");
      if (!unitVal) issues.push("missing_unit");
      if (!periodVal) issues.push("missing_period");
      const notes = m.notes ? String(m.notes) : "";
      if (notes.includes("column_mapping_unclear")) issues.push("column_mapping_unclear");

      const { reviewStatus, missingFields } = checkRequiredFields(
        metricName, valueRaw || null, unitVal, periodVal, uploadCtx.source_name, false
      );
      if (missingFields.length > 0) {
        issues.push(`required_fields_missing:${missingFields.join(",")}`);
      }

      const tableRef = m.table_reference ? String(m.table_reference) : null;
      const tableNumMatch = tableRef?.match(/(\d+)/);

      return {
        ...uploadCtx,
        metric_name: metricName,
        metric_description: m.metric_definition ? String(m.metric_definition) : null,
        metric_category: m.industry_segment ? String(m.industry_segment) : null,
        extracted_value: valueRaw || null,
        value_raw: valueRaw || null,
        value_numeric: isValidNum ? valueNumeric : null,
        unit: unitVal,
        industry_segment: m.industry_segment ? String(m.industry_segment) : null,
        geography: m.geography ? String(m.geography) : null,
        percentile_label: notes.match(/p\d{2}/i)?.[0] ?? null,
        reporting_period: periodVal,
        period_label: periodVal,
        page_number: m.page_number ? parseInt(String(m.page_number)) || null : null,
        table_number: tableNumMatch ? parseInt(tableNumMatch[1]) : null,
        confidence_score: confidence,
        extraction_method: extractionMethod,
        data_quality_score: Math.round(qualityScore(issues) * confidence),
        quality_issues: issues,
        review_status: reviewStatus,
        staging_status: "pending",
      };
    });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (runId) {
      await admin.from("ai_agent_runs").update({
        status: "failed", error_message: message, duration_ms: Date.now() - startMs,
      }).eq("id", runId);
    }
    await admin.from("ai_agents").update({ status: "error" }).eq("id", agent.id);
    throw err;
  }
}

// ── CSV Parser ────────────────────────────────────────────────────────────────

function parseCSV(text: string, ctx: UploadCtx, sheetName?: string): StagingRecord[] {
  const lines = text.trim().split("\n").filter(l => l.trim());
  if (lines.length < 2) return [];

  const rawHeaders = lines[0].split(",").map(h => h.trim().replace(/^["']|["']$/g, ""));
  if (rawHeaders.length === 0) return [];

  const colMap = detectColumns(rawHeaders, sheetName);
  const records: StagingRecord[] = [];

  for (let i = 1; i < Math.min(lines.length, 201); i++) {
    const cols = splitCSVRow(lines[i]);
    if (cols.length < 2) continue;

    const row: Record<string, string> = {};
    rawHeaders.forEach((h, idx) => { row[h] = (cols[idx] ?? "").trim(); });

    const metricName = colMap.metricName ? row[colMap.metricName] || `Row ${i}` : `Row ${i}`;
    const valueRaw = colMap.value ? row[colMap.value] || null : cols[1] || null;
    const unitVal = colMap.unit ? row[colMap.unit] || null : null;
    const periodVal = colMap.period ? row[colMap.period] || null : null;
    const geoVal = colMap.geography ? row[colMap.geography] || null : null;
    const modeVal = colMap.transportMode ? row[colMap.transportMode] || ctx.transportation_mode : ctx.transportation_mode;
    const descVal = colMap.description ? row[colMap.description] || null : null;
    const pctVal = colMap.percentile ? row[colMap.percentile] || null : null;
    const industryVal = colMap.industry ? row[colMap.industry] || null : null;
    const pageVal = colMap.page ? parseInt(row[colMap.page]) || null : null;
    const tableVal = colMap.table ? parseInt(row[colMap.table].replace(/\D/g, "")) || null : null;

    const valueNumeric = valueRaw ? parseFloat(valueRaw.replace(/[,$%]/g, "")) : null;
    const isValidNum = valueNumeric !== null && !isNaN(valueNumeric);

    const issues: string[] = [];

    if (colMap.headersUnclear) issues.push("headers_unclear");
    if (!colMap.metricName) issues.push("no_metric_name_column_detected");
    if (!colMap.value) issues.push("no_value_column_detected");
    if (!isValidNum) issues.push("non_numeric_value");
    if (valueNumeric !== null && (valueNumeric < 0 || valueNumeric > 1_000_000)) issues.push("outlier_value");

    const { reviewStatus, missingFields } = checkRequiredFields(
      colMap.metricName ? metricName : null,
      valueRaw,
      unitVal,
      periodVal,
      ctx.source_name,
      colMap.headersUnclear
    );
    if (missingFields.length > 0) {
      issues.push(`required_fields_missing:${missingFields.join(",")}`);
    }

    const confidence = isValidNum && !colMap.headersUnclear ? 0.85 : colMap.headersUnclear ? 0.45 : 0.6;

    records.push({
      ...ctx,
      transportation_mode: modeVal ?? ctx.transportation_mode,
      metric_name: metricName,
      metric_description: descVal,
      metric_category: row["category"] ?? row["type"] ?? null,
      extracted_value: valueRaw,
      value_raw: valueRaw,
      value_numeric: isValidNum ? valueNumeric : null,
      unit: unitVal,
      industry_segment: industryVal,
      geography: geoVal,
      percentile_label: pctVal,
      reporting_period: periodVal,
      period_label: periodVal,
      page_number: pageVal,
      table_number: tableVal,
      confidence_score: confidence,
      extraction_method: sheetName ? `csv_parse[sheet:${sheetName}]` : "csv_parse",
      data_quality_score: qualityScore(issues),
      quality_issues: issues,
      review_status: reviewStatus,
      staging_status: "pending",
    });
  }

  return records;
}

function splitCSVRow(line: string): string[] {
  const cols: string[] = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuote = !inQuote;
    } else if (ch === "," && !inQuote) {
      cols.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

// ── JSON Parser ────────────────────────────────────────────────────────────────

function parseJSON(text: string, ctx: UploadCtx): StagingRecord[] {
  const parsed = JSON.parse(text);
  const items: Record<string, unknown>[] = Array.isArray(parsed) ? parsed.slice(0, 200)
    : parsed.data ? (parsed.data as Record<string, unknown>[]).slice(0, 200)
    : parsed.metrics ? (parsed.metrics as Record<string, unknown>[]).slice(0, 200)
    : [parsed];

  return items.map((item, i) => {
    const metricName = String(item.metric_name ?? item.name ?? item.key ?? item.kpi ?? `Record ${i + 1}`);
    const valueRaw = String(item.benchmark_value ?? item.value ?? item.amount ?? item.rate ?? item.mean ?? item.median ?? "");
    const valueNumeric = parseFloat(valueRaw.replace(/[,$%]/g, ""));
    const isValidNum = !isNaN(valueNumeric);
    const periodVal = item.reporting_period ? String(item.reporting_period) : item.period ? String(item.period) : item.year ? String(item.year) : null;
    const unitVal = item.unit ? String(item.unit) : item.uom ? String(item.uom) : null;

    const issues: string[] = [];
    if (!metricName || metricName.startsWith("Record ")) issues.push("missing_metric_name");
    if (!isValidNum) issues.push("non_numeric_value");

    const { reviewStatus, missingFields } = checkRequiredFields(metricName, valueRaw || null, unitVal, periodVal, ctx.source_name, false);
    if (missingFields.length > 0) issues.push(`required_fields_missing:${missingFields.join(",")}`);

    return {
      ...ctx,
      metric_name: metricName,
      metric_description: item.metric_definition ? String(item.metric_definition) : item.description ? String(item.description) : null,
      metric_category: item.category ? String(item.category) : item.type ? String(item.type) : null,
      extracted_value: valueRaw || null,
      value_raw: valueRaw || null,
      value_numeric: isValidNum ? valueNumeric : null,
      unit: unitVal,
      industry_segment: item.industry_segment ? String(item.industry_segment) : item.industry ? String(item.industry) : null,
      geography: item.geography ? String(item.geography) : item.region ? String(item.region) : null,
      percentile_label: item.percentile ? String(item.percentile) : null,
      reporting_period: periodVal,
      period_label: periodVal,
      page_number: item.page_number ? Number(item.page_number) : null,
      table_number: item.table_number ? Number(item.table_number) : null,
      confidence_score: isValidNum ? 0.9 : 0.45,
      extraction_method: "json_parse",
      data_quality_score: qualityScore(issues),
      quality_issues: issues,
      review_status: reviewStatus,
      staging_status: "pending",
    };
  });
}

// ── XML Parser ────────────────────────────────────────────────────────────────

function parseXML(text: string, ctx: UploadCtx): StagingRecord[] {
  const rowPattern = /<(?:row|record|item|metric|entry)[^>]*>([\s\S]*?)<\/(?:row|record|item|metric|entry)>/gi;
  const tag = (content: string, ...names: string[]): string | null => {
    for (const name of names) {
      const m = content.match(new RegExp(`<${name}[^>]*>([^<]+)<\\/${name}>`, "i"));
      if (m) return m[1].trim();
    }
    return null;
  };

  const rows = [...text.matchAll(rowPattern)];
  if (rows.length === 0) {
    const { reviewStatus } = checkRequiredFields(null, null, null, null, ctx.source_name, true);
    return [{
      ...ctx,
      metric_name: "XML Document (bulk)",
      metric_description: null, metric_category: null,
      extracted_value: null, value_raw: null, value_numeric: null,
      unit: null, industry_segment: null, geography: null, percentile_label: null,
      reporting_period: null, period_label: null, page_number: null, table_number: null,
      confidence_score: 0.3,
      extraction_method: "xml_parse",
      data_quality_score: 30,
      quality_issues: ["no_row_elements_found", "required_fields_missing:metric_name,benchmark_value,unit,reporting_period"],
      review_status: reviewStatus,
      staging_status: "pending",
    }];
  }

  return rows.slice(0, 200).map((row, i) => {
    const c = row[1];
    const metricName = tag(c, "name", "metric_name", "kpi", "key", "indicator") ?? `XML Row ${i + 1}`;
    const valueRaw = tag(c, "value", "benchmark_value", "amount", "rate", "cost", "mean", "median");
    const unitVal = tag(c, "unit", "uom");
    const periodVal = tag(c, "period", "reporting_period", "year");
    const valueNumeric = valueRaw ? parseFloat(valueRaw.replace(/[,$%]/g, "")) : null;
    const isValidNum = valueNumeric !== null && !isNaN(valueNumeric);

    const issues: string[] = [];
    if (!tag(c, "name", "metric_name")) issues.push("missing_metric_name");
    if (!isValidNum) issues.push("non_numeric_value");
    const { reviewStatus, missingFields } = checkRequiredFields(metricName, valueRaw, unitVal, periodVal, ctx.source_name, false);
    if (missingFields.length > 0) issues.push(`required_fields_missing:${missingFields.join(",")}`);

    return {
      ...ctx,
      metric_name: metricName,
      metric_description: tag(c, "description", "desc"),
      metric_category: null,
      extracted_value: valueRaw,
      value_raw: valueRaw,
      value_numeric: isValidNum ? valueNumeric : null,
      unit: unitVal,
      industry_segment: tag(c, "industry", "segment", "sector"),
      geography: tag(c, "geography", "region", "location"),
      percentile_label: null,
      reporting_period: periodVal,
      period_label: periodVal,
      page_number: tag(c, "page") ? parseInt(tag(c, "page")!) || null : null,
      table_number: tag(c, "table") ? parseInt(tag(c, "table")!.replace(/\D/g, "")) || null : null,
      confidence_score: isValidNum ? 0.75 : 0.35,
      extraction_method: "xml_parse",
      data_quality_score: qualityScore(issues),
      quality_issues: issues,
      review_status: reviewStatus,
      staging_status: "pending",
    };
  });
}

// ── Fallback Skeleton (no Anthropic key) ─────────────────────────────────────

function generateSkeletonMetrics(upload: Record<string, unknown>, fileType: string, count: number, ctx: UploadCtx): StagingRecord[] {
  const transportMode = String(upload.transportation_mode ?? "truckload");
  const periodVal = String(upload.report_year ?? new Date().getFullYear());
  const skeletons = [
    { metric_name: "Cost Per Mile (Total)",     unit: "$/mile" },
    { metric_name: "Driver Pay (CPM)",          unit: "$/mile" },
    { metric_name: "Fuel Cost Per Mile",        unit: "$/mile" },
    { metric_name: "Equipment Cost Per Mile",   unit: "$/mile" },
    { metric_name: "Operating Ratio",           unit: "%" },
    { metric_name: "Revenue Per Mile",          unit: "$/mile" },
    { metric_name: "Empty Miles Percentage",    unit: "%" },
    { metric_name: "Driver Turnover Rate",      unit: "%" },
    { metric_name: "On-Time Delivery Rate",     unit: "%" },
    { metric_name: "Maintenance Cost Per Mile", unit: "$/mile" },
    { metric_name: "Load Factor",               unit: "%" },
    { metric_name: "Insurance Cost Per Mile",   unit: "$/mile" },
  ].slice(0, Math.min(count, 12));

  return skeletons.map(sk => ({
    ...ctx, ...sk,
    metric_description: null, metric_category: transportMode,
    extracted_value: null, value_raw: null, value_numeric: null,
    industry_segment: null, geography: null, percentile_label: null,
    reporting_period: periodVal, period_label: periodVal,
    page_number: null, table_number: null,
    confidence_score: 0.2,
    extraction_method: `${fileType}_skeleton`,
    data_quality_score: 30 + Math.random() * 15,
    quality_issues: ["value_requires_manual_entry", "skeleton_record_no_ai_key"],
    review_status: "needs_review" as ReviewStatus,
    staging_status: "pending" as const,
  }));
}

// ── Data Quality Agent ────────────────────────────────────────────────────────

function runDataQualityChecks(records: StagingRecord[]): StagingRecord[] {
  return records.map(r => {
    const issues = [...(r.quality_issues ?? [])];

    if (r.value_numeric !== null) {
      if (r.unit === "$/mile" && (r.value_numeric < 0.01 || r.value_numeric > 20)) issues.push("value_out_of_industry_range");
      if (r.unit === "%" && (r.value_numeric < 0 || r.value_numeric > 100)) issues.push("percentage_out_of_range");
      if (r.unit === "$/mile" && r.value_numeric > 10) issues.push("potential_unit_mismatch");
    }

    if (!r.reporting_period && !r.period_label && !issues.some(i => i.includes("missing_period"))) {
      issues.push("missing_period");
    }
    if (!r.unit && !issues.some(i => i.includes("missing_unit"))) issues.push("missing_unit");
    if (r.metric_name.length > 150) issues.push("metric_name_too_long");

    const deduped = [...new Set(issues)];

    const hasMissingRequired = deduped.some(i => i.startsWith("required_fields_missing"));
    const reviewStatus: ReviewStatus = (hasMissingRequired || r.review_status === "needs_review") ? "needs_review" : "pending";

    return { ...r, quality_issues: deduped, data_quality_score: qualityScore(deduped), review_status: reviewStatus };
  });
}

// ── Main Handler ─────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // Staff-only: benchmark file extraction writes to shared staging tables
  const auth = await requireStaff(req);
  if (auth instanceof Response) return auth;
  const { adminClient: admin } = auth;

  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  const anthropic = anthropicKey ? new Anthropic({ apiKey: anthropicKey }) : null;

  try {
    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const { upload_id } = rawBody as { upload_id?: unknown };
    if (!isUUID(upload_id)) return jsonError("upload_id must be a valid UUID", 400);

    // ── Step 1: Retrieve upload record ────────────────────────────────────────
    const s1 = Date.now();
    await logStep(admin, { upload_id, step_number: 1, step_name: "Retrieve File Record", step_status: "running", started_at: now() });

    const { data: upload, error: fetchErr } = await admin
      .from("benchmark_file_uploads").select("*").eq("id", upload_id).single();

    if (fetchErr || !upload) {
      await logStep(admin, { upload_id, step_number: 1, step_name: "Retrieve File Record", step_status: "failed", error_message: fetchErr?.message ?? "Not found", duration_ms: Date.now() - s1 });
      return json({ error: "Upload not found" }, 404);
    }
    await logStep(admin, { upload_id, step_number: 1, step_name: "Retrieve File Record", step_status: "completed", completed_at: now(), duration_ms: Date.now() - s1, metadata: { file_type: upload.file_type, source_name: upload.source_name } });
    await admin.from("benchmark_file_uploads").update({ extraction_status: "processing", updated_at: now() }).eq("id", upload_id);

    // ── Step 2: Download from storage ────────────────────────────────────────
    const s2 = Date.now();
    await logStep(admin, { upload_id, step_number: 2, step_name: "Download from Storage", step_status: "running", started_at: now() });

    const { data: fileData, error: downloadErr } = await admin.storage
      .from(upload.storage_bucket).download(upload.storage_path);

    if (downloadErr || !fileData) {
      await admin.from("benchmark_file_uploads").update({ extraction_status: "failed", extraction_error: downloadErr?.message, updated_at: now() }).eq("id", upload_id);
      await logStep(admin, { upload_id, step_number: 2, step_name: "Download from Storage", step_status: "failed", error_message: downloadErr?.message, duration_ms: Date.now() - s2 });
      return json({ error: "Storage download failed" }, 500);
    }
    await logStep(admin, { upload_id, step_number: 2, step_name: "Download from Storage", step_status: "completed", completed_at: now(), duration_ms: Date.now() - s2, metadata: { bytes: fileData.size } });

    // ── Step 3: Detect file type and column structure ─────────────────────────
    const s3 = Date.now();
    const fileType = upload.file_type as string;
    const usesClaudeExtraction = (fileType === "pdf" || fileType === "xlsx" || fileType === "xls" || fileType === "docx") && anthropic !== null;

    let columnDetectionMeta: Record<string, unknown> = {};
    if (fileType === "csv" || fileType === "txt") {
      try {
        const preview = await fileData.slice(0, 4096).text();
        const firstLine = preview.split("\n")[0];
        const headers = firstLine.split(",").map(h => h.trim().replace(/^["']|["']$/g, ""));
        const colMap = detectColumns(headers);
        columnDetectionMeta = {
          headers_found: headers,
          detected: {
            metric_name_col: colMap.metricName,
            value_col: colMap.value,
            unit_col: colMap.unit,
            period_col: colMap.period,
            geography_col: colMap.geography,
            transport_mode_col: colMap.transportMode,
            description_col: colMap.description,
          },
          headers_unclear: colMap.headersUnclear,
          unmapped_headers: colMap.unmappedHeaders,
        };
      } catch { /* ignore pre-scan errors */ }
    }

    await logStep(admin, { upload_id, step_number: 3, step_name: "Detect File Type & Column Structure", step_status: "completed", started_at: now(), completed_at: now(), duration_ms: Date.now() - s3, metadata: { detected_type: fileType, extraction_mode: usesClaudeExtraction ? "claude_ai" : "deterministic_parser", ...columnDetectionMeta } });

    // ── Steps 4–5: Extract metrics ─────────────────────────────────────────────
    const s4 = Date.now();
    const uploadCtx: UploadCtx = {
      upload_id,
      source_id: (upload.source_id as string | null) ?? null,
      source_name: upload.source_name,
      report_name: upload.report_name,
      report_year: upload.report_year ?? null,
      transportation_mode: upload.transportation_mode ?? null,
    };

    const agentStepName = usesClaudeExtraction
      ? `Claude AI Extraction — ${fileType.toUpperCase()}`
      : `Detect Columns & Parse ${fileType.toUpperCase()}`;

    await logStep(admin, { upload_id, step_number: 4, step_name: agentStepName, step_status: "running", started_at: now() });

    let rawRecords: StagingRecord[] = [];
    let extractionError: string | null = null;

    try {
      if (fileType === "csv" || fileType === "txt") {
        const text = await fileData.text();
        const pathParts = String(upload.storage_path ?? "").split("/");
        const fileName = pathParts[pathParts.length - 1]?.replace(/\.[^.]+$/, "") ?? undefined;
        rawRecords = parseCSV(text, uploadCtx, fileName);
      } else if (fileType === "json") {
        const text = await fileData.text();
        rawRecords = parseJSON(text, uploadCtx);
      } else if (fileType === "xml") {
        const text = await fileData.text();
        rawRecords = parseXML(text, uploadCtx);
      } else if (anthropic) {
        rawRecords = await extractWithClaude(admin, anthropic, fileData, fileType, upload, uploadCtx);
      } else {
        const estimatedCount = Math.min(Math.max(1, Math.round(fileData.size / 5000)), 12);
        rawRecords = generateSkeletonMetrics(upload, fileType, estimatedCount, uploadCtx);
        extractionError = "ANTHROPIC_API_KEY not configured — skeleton records generated for manual entry.";
      }
    } catch (parseErr: unknown) {
      extractionError = parseErr instanceof Error ? parseErr.message : String(parseErr);
      if (usesClaudeExtraction && rawRecords.length === 0) {
        const estimated = Math.min(Math.max(1, Math.round(fileData.size / 5000)), 12);
        rawRecords = generateSkeletonMetrics(upload, fileType, estimated, uploadCtx);
        extractionError = `Claude extraction failed — skeleton records generated.`;
      }
    }

    const needsReviewCount = rawRecords.filter(r => r.review_status === "needs_review").length;
    const pendingCount = rawRecords.filter(r => r.review_status === "pending").length;

    await logStep(admin, { upload_id, step_number: 4, step_name: agentStepName, step_status: rawRecords.length > 0 ? "completed" : "failed", completed_at: now(), duration_ms: Date.now() - s4, records_out: rawRecords.length, error_message: extractionError ?? undefined, metadata: { needs_review: needsReviewCount, ready_to_import: pendingCount, extraction_mode: usesClaudeExtraction ? "claude_ai" : "deterministic_parser" } });

    await logStep(admin, { upload_id, step_number: 5, step_name: "Extract Benchmark Metrics", step_status: "completed", started_at: now(), completed_at: now(), records_in: rawRecords.length, records_out: rawRecords.length });

    // ── Step 6: Store in benchmark_import_staging ─────────────────────────────
    const s6 = Date.now();
    await logStep(admin, { upload_id, step_number: 6, step_name: "Store Raw Values in Staging", step_status: "running", started_at: now() });

    let stagedCount = 0;
    if (rawRecords.length > 0) {
      const batchSize = 50;
      for (let i = 0; i < rawRecords.length; i += batchSize) {
        const batch = rawRecords.slice(i, i + batchSize).map(r => ({
          ...r,
          quality_issues: r.quality_issues.length > 0 ? r.quality_issues : null,
        }));
        const { error: insertErr } = await admin.from("benchmark_import_staging").insert(batch);
        if (!insertErr) stagedCount += batch.length;
      }
    }
    await logStep(admin, { upload_id, step_number: 6, step_name: "Store Raw Values in Staging", step_status: "completed", completed_at: now(), duration_ms: Date.now() - s6, records_in: rawRecords.length, records_out: stagedCount });

    // ── Step 7: Data Quality Agent ────────────────────────────────────────────
    const s7 = Date.now();
    await logStep(admin, { upload_id, step_number: 7, step_name: "Run Data Quality Agent", step_status: "running", started_at: now() });

    const { data: staged } = await admin.from("benchmark_import_staging").select("*").eq("upload_id", upload_id);
    if (staged && staged.length > 0) {
      const checked = runDataQualityChecks(staged as StagingRecord[]);
      for (const r of checked) {
        await admin.from("benchmark_import_staging").update({
          data_quality_score: r.data_quality_score,
          quality_issues: r.quality_issues.length > 0 ? r.quality_issues : null,
          review_status: r.review_status,
          updated_at: now(),
        }).eq("id", (r as Record<string, unknown>).id as string);
      }
    }

    const highQuality = (staged ?? []).filter((r: Record<string, unknown>) => (r.data_quality_score as number) >= 70).length;
    const finalNeedsReview = (staged ?? []).filter((r: Record<string, unknown>) => r.review_status === "needs_review").length;
    await logStep(admin, { upload_id, step_number: 7, step_name: "Run Data Quality Agent", step_status: "completed", completed_at: now(), duration_ms: Date.now() - s7, records_in: stagedCount, records_out: stagedCount, metadata: { high_quality: highQuality, needs_review: finalNeedsReview } });

    // ── Step 8: Send to Approval Queue ────────────────────────────────────────
    await logStep(admin, { upload_id, step_number: 8, step_name: "Send to Approval Queue", step_status: "completed", started_at: now(), completed_at: now(), records_in: stagedCount, records_out: stagedCount });

    // ── Step 9: Save audit trail ──────────────────────────────────────────────
    const auditSummary = {
      upload_id,
      source_name: upload.source_name,
      report_name: upload.report_name,
      pipeline_completed_at: now(),
      file_type: fileType,
      extraction_mode: usesClaudeExtraction ? "claude_ai" : "deterministic_parser",
      staged_records: stagedCount,
      high_quality_records: highQuality,
      needs_review_records: finalNeedsReview,
      column_detection: columnDetectionMeta,
      extraction_note: extractionError ?? "Full extraction complete",
    };
    const auditPath = `${String(upload.source_name).toLowerCase().replace(/\s+/g, "-")}/${upload_id}_pipeline_audit.json`;
    await admin.storage.from("extracted-benchmark-data").upload(auditPath, JSON.stringify(auditSummary, null, 2), { contentType: "application/json", upsert: true });
    await logStep(admin, { upload_id, step_number: 9, step_name: "Save Original File Reference (Audit Trail)", step_status: "completed", started_at: now(), completed_at: now(), metadata: { audit_path: auditPath } });

    // ── Final: update upload record ───────────────────────────────────────────
    await admin.from("benchmark_file_uploads").update({
      extraction_status: stagedCount > 0 ? "extracted" : "failed",
      extraction_error: extractionError,
      extracted_records: stagedCount,
      updated_at: now(),
    }).eq("id", upload_id);

    return json({
      upload_id,
      pipeline_status: "completed",
      extraction_mode: usesClaudeExtraction ? "claude_ai" : "deterministic_parser",
      staged_records: stagedCount,
      high_quality_records: highQuality,
      needs_review_records: finalNeedsReview,
      extraction_note: extractionError,
      steps_completed: 9,
    });

  } catch (err: unknown) {
    console.error("[extract-benchmark-file] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
