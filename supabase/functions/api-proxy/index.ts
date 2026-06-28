import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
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

// ── Canonical raw record shape for raw_data_ingestion ────────────────────────

interface RawIngestRow {
  source_id: string;
  kpi_name: string;
  raw_value: number | null;
  numerator?: number | null;
  denominator?: number | null;
  transportation_mode: string;
  period_end: string;
  directionality: string;
  weight: number;
  missing_flag: boolean;
  status: "pending";
  batch_id: string;
}

// ── API Handlers ──────────────────────────────────────────────────────────────

async function testFMCSA(apiKey: string, baseUrl: string) {
  const url = `${baseUrl}/carriers/1039895?webKey=${apiKey}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`FMCSA responded ${res.status}`);
  const data = await res.json();
  return { endpoint: url, preview: data, rows: [] as RawIngestRow[] };
}

async function syncFMCSA(apiKey: string, baseUrl: string, sourceId: string, batchId: string) {
  const url = `${baseUrl}/carriers?webKey=${apiKey}&start=1&size=25`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`FMCSA responded ${res.status}`);
  const data = await res.json();
  const items: Record<string, unknown>[] = data?.content ?? [];
  const period = new Date().toISOString().split("T")[0];

  const rows: RawIngestRow[] = items.flatMap(c => {
    const results: RawIngestRow[] = [];
    if (c.driverOosInspTotal != null && c.driverInspTotal != null && Number(c.driverInspTotal) > 0) {
      results.push({
        source_id: sourceId,
        kpi_name: "Driver Out-of-Service Rate",
        raw_value: null,
        numerator: Number(c.driverOosInspTotal),
        denominator: Number(c.driverInspTotal),
        transportation_mode: "Truckload (TL)",
        period_end: period,
        directionality: "lower_is_better",
        weight: 1,
        missing_flag: false,
        status: "pending",
        batch_id: batchId,
      });
    }
    if (c.vehicleOosInspTotal != null && c.vehicleInspTotal != null && Number(c.vehicleInspTotal) > 0) {
      results.push({
        source_id: sourceId,
        kpi_name: "Vehicle Out-of-Service Rate",
        raw_value: null,
        numerator: Number(c.vehicleOosInspTotal),
        denominator: Number(c.vehicleInspTotal),
        transportation_mode: "Truckload (TL)",
        period_end: period,
        directionality: "lower_is_better",
        weight: 1,
        missing_flag: false,
        status: "pending",
        batch_id: batchId,
      });
    }
    return results;
  });

  return { endpoint: url, records: rows.length, preview: data, rows };
}

async function testBLS(apiKey: string, baseUrl: string) {
  const url = `${baseUrl}/timeseries/data/`;
  const body = JSON.stringify({
    seriesid: ["CES4300000001"],
    startyear: "2023",
    endyear: "2024",
    registrationkey: apiKey,
  });
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  if (!res.ok) throw new Error(`BLS responded ${res.status}`);
  const data = await res.json();
  if (data.status !== "REQUEST_SUCCEEDED") throw new Error(data.message || "BLS request failed");
  return { endpoint: url, preview: data, rows: [] as RawIngestRow[] };
}

async function syncBLS(apiKey: string, baseUrl: string, sourceId: string, batchId: string) {
  const seriesMap: Record<string, { kpi: string; directionality: string; mode: string }> = {
    CES4300000001: { kpi: "Transportation Employment", directionality: "higher_is_better", mode: "All Modes" },
    CEU4300000003: { kpi: "Average Hourly Earnings - Transportation", directionality: "higher_is_better", mode: "All Modes" },
    CES4348300001: { kpi: "Trucking Employment", directionality: "higher_is_better", mode: "Truckload (TL)" },
    CEU4349200001: { kpi: "Courier/Delivery Employment", directionality: "higher_is_better", mode: "Last Mile" },
    CES4300000008: { kpi: "Average Weekly Hours - Transportation", directionality: "higher_is_better", mode: "All Modes" },
  };

  const url = `${baseUrl}/timeseries/data/`;
  const body = JSON.stringify({
    seriesid: Object.keys(seriesMap),
    startyear: "2023",
    endyear: "2024",
    calculations: true,
    registrationkey: apiKey,
  });
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  if (!res.ok) throw new Error(`BLS responded ${res.status}`);
  const data = await res.json();
  if (data.status !== "REQUEST_SUCCEEDED") throw new Error(data.message || "BLS request failed");

  const rows: RawIngestRow[] = [];
  for (const series of (data.Results?.series ?? []) as Array<{ seriesID: string; data: Array<{ year: string; period: string; value: string }> }>) {
    const meta = seriesMap[series.seriesID];
    if (!meta) continue;
    for (const obs of (series.data ?? []).slice(0, 12)) {
      const month = obs.period.replace("M", "").padStart(2, "0");
      rows.push({
        source_id: sourceId,
        kpi_name: meta.kpi,
        raw_value: parseFloat(obs.value) || null,
        transportation_mode: meta.mode,
        period_end: `${obs.year}-${month}-01`,
        directionality: meta.directionality,
        weight: 1,
        missing_flag: obs.value === "-" || obs.value === ".",
        status: "pending",
        batch_id: batchId,
      });
    }
  }

  return { endpoint: url, records: rows.length, preview: data, rows };
}

async function testFRED(apiKey: string, baseUrl: string) {
  const url = `${baseUrl}/series?series_id=GASREGCOVW&api_key=${apiKey}&file_type=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`FRED responded ${res.status}`);
  const data = await res.json();
  if (data.error_code) throw new Error(data.error_message || "FRED error");
  return { endpoint: url, preview: data, rows: [] as RawIngestRow[] };
}

async function syncFRED(apiKey: string, baseUrl: string, config: Record<string, unknown>, sourceId: string, batchId: string) {
  const seriesMap: Record<string, { kpi: string; directionality: string }> = {
    GASREGCOVW: { kpi: "National Average Retail Gas Price", directionality: "lower_is_better" },
    DCOILWTICO:  { kpi: "WTI Crude Oil Price", directionality: "lower_is_better" },
    CPIAUCSL:    { kpi: "Consumer Price Index (All Urban)", directionality: "neutral" },
    UNRATE:      { kpi: "National Unemployment Rate", directionality: "lower_is_better" },
    TRFVOLUSM227SFWA: { kpi: "Truck Tonnage Index", directionality: "higher_is_better" },
  };
  const series: string[] = (config.default_series as string[]) ?? Object.keys(seriesMap);
  const rows: RawIngestRow[] = [];

  for (const id of series) {
    const meta = seriesMap[id] ?? { kpi: id, directionality: "neutral" };
    const url = `${baseUrl}/series/observations?series_id=${id}&api_key=${apiKey}&file_type=json&sort_order=desc&limit=12`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const d = await res.json();
    for (const obs of (d.observations ?? []) as Array<{ date: string; value: string }>) {
      if (obs.value === "." || obs.value === "") continue;
      rows.push({
        source_id: sourceId,
        kpi_name: meta.kpi,
        raw_value: parseFloat(obs.value) || null,
        transportation_mode: "All Modes",
        period_end: obs.date,
        directionality: meta.directionality,
        weight: 1,
        missing_flag: false,
        status: "pending",
        batch_id: batchId,
      });
    }
  }

  return { endpoint: `${baseUrl}/series/observations`, records: rows.length, preview: { series: series.length }, rows };
}

async function testCensus(apiKey: string, baseUrl: string) {
  const url = `${baseUrl}/2021/ecnbasic?get=NAICS2017_LABEL,EMP,PAYANN,RCPTOT&for=us:*&NAICS2017=484&key=${apiKey}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Census responded ${res.status}`);
  const data = await res.json();
  return { endpoint: url, preview: data, rows: [] as RawIngestRow[] };
}

async function syncCensus(apiKey: string, baseUrl: string, sourceId: string, batchId: string) {
  const queries = [
    { year: "2021", naics: "484", label: "Trucking", mode: "Truckload (TL)" },
    { year: "2021", naics: "493", label: "Warehousing", mode: "All Modes" },
    { year: "2021", naics: "481", label: "Aviation", mode: "Air Freight" },
    { year: "2021", naics: "483", label: "Water Transport", mode: "Ocean Freight" },
  ];
  const rows: RawIngestRow[] = [];

  for (const q of queries) {
    const url = `${baseUrl}/${q.year}/ecnbasic?get=NAICS2017_LABEL,EMP,PAYANN,RCPTOT&for=us:*&NAICS2017=${q.naics}&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const data: string[][] = await res.json();
    if (!Array.isArray(data) || data.length < 2) continue;
    const headers = data[0];
    const empIdx = headers.indexOf("EMP");
    const payIdx = headers.indexOf("PAYANN");
    const rcpIdx = headers.indexOf("RCPTOT");
    for (const row of data.slice(1)) {
      const period = `${q.year}-12-31`;
      if (empIdx >= 0 && row[empIdx]) {
        rows.push({ source_id: sourceId, kpi_name: `${q.label} Employment`, raw_value: Number(row[empIdx]) || null, transportation_mode: q.mode, period_end: period, directionality: "higher_is_better", weight: 1, missing_flag: false, status: "pending", batch_id: batchId });
      }
      if (payIdx >= 0 && row[payIdx]) {
        rows.push({ source_id: sourceId, kpi_name: `${q.label} Annual Payroll ($000)`, raw_value: Number(row[payIdx]) || null, transportation_mode: q.mode, period_end: period, directionality: "higher_is_better", weight: 1, missing_flag: false, status: "pending", batch_id: batchId });
      }
      if (rcpIdx >= 0 && row[rcpIdx]) {
        rows.push({ source_id: sourceId, kpi_name: `${q.label} Annual Revenue ($000)`, raw_value: Number(row[rcpIdx]) || null, transportation_mode: q.mode, period_end: period, directionality: "higher_is_better", weight: 1, missing_flag: false, status: "pending", batch_id: batchId });
      }
    }
  }

  return { endpoint: `${baseUrl}/ecnbasic`, records: rows.length, preview: { datasets: queries.length }, rows };
}

async function testBEA(apiKey: string, baseUrl: string) {
  const url = `${baseUrl}?UserID=${apiKey}&method=GetParameterList&DataSetName=Regional&ResultFormat=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`BEA responded ${res.status}`);
  const data = await res.json();
  if (data.BEAAPI?.Results?.Error) throw new Error(data.BEAAPI.Results.Error.ErrorDetail?.Description ?? "BEA error");
  return { endpoint: url, preview: data, rows: [] as RawIngestRow[] };
}

async function syncBEA(apiKey: string, baseUrl: string, sourceId: string, batchId: string) {
  const url = `${baseUrl}?UserID=${apiKey}&method=GetData&DataSetName=GDPbyIndustry&Year=2021,2022,2023&Frequency=A&Industry=481,483,484,485,492,493&TableID=1&ResultFormat=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`BEA responded ${res.status}`);
  const data = await res.json();
  const rawRows: Record<string, string>[] = data.BEAAPI?.Results?.Data ?? [];
  const modeMap: Record<string, string> = { "484": "Truckload (TL)", "485": "All Modes", "481": "Air Freight", "483": "Ocean Freight", "492": "All Modes", "493": "All Modes" };
  const rows: RawIngestRow[] = rawRows.map(r => ({
    source_id: sourceId,
    kpi_name: `GDP by Industry - ${r.IndustrYDescription ?? r.IndustryId}`,
    raw_value: parseFloat(r.DataValue?.replace(",", "") ?? "") || null,
    transportation_mode: modeMap[r.IndustryId ?? ""] ?? "All Modes",
    period_end: `${r.Year}-12-31`,
    directionality: "higher_is_better",
    weight: 1,
    missing_flag: false,
    status: "pending",
    batch_id: batchId,
  }));
  return { endpoint: url, records: rows.length, preview: data, rows };
}

async function testNHTSA(baseUrl: string) {
  const url = `${baseUrl}/vehicles/GetModelsForMake/Ford`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`NHTSA responded ${res.status}`);
  const data = await res.json();
  return { endpoint: url, preview: data, rows: [] as RawIngestRow[] };
}

async function syncNHTSA(baseUrl: string, sourceId: string, batchId: string) {
  const year = new Date().getFullYear() - 1;
  const url = `${baseUrl}/SafetyRatings/modelyear/${year}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`NHTSA responded ${res.status}`);
  const data = await res.json();
  const results: Record<string, string>[] = data.Results ?? [];
  const period = `${year}-12-31`;
  const rows: RawIngestRow[] = results.map(r => ({
    source_id: sourceId,
    kpi_name: `NHTSA Safety Rating - ${r.VehicleDescription ?? r.ModelId}`,
    raw_value: r.OverallRating ? Number(r.OverallRating) : null,
    transportation_mode: "All Modes",
    period_end: period,
    directionality: "higher_is_better",
    weight: 0.5,
    missing_flag: !r.OverallRating || r.OverallRating === "Not Rated",
    status: "pending",
    batch_id: batchId,
  }));
  return { endpoint: url, records: rows.length, preview: data, rows };
}

// ── Main handler ──────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // Staff-only: syncing external government APIs writes to shared ingestion tables
  const auth = await requireStaff(req);
  if (auth instanceof Response) return auth;
  const { userId, adminClient: db } = auth;

  try {
    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as {
      integrationId?: unknown;
      operation?: unknown;
      autoNormalize?: unknown;
    };

    const { integrationId, autoNormalize = true } = body;
    const operation = (typeof body.operation === "string" && ["test", "sync"].includes(body.operation))
      ? body.operation as "test" | "sync"
      : null;

    if (!isUUID(integrationId)) return jsonError("integrationId must be a valid UUID", 400);
    if (!operation) return jsonError("operation must be 'test' or 'sync'", 400);

    // Load integration
    const { data: integration, error: intErr } = await db
      .from("api_integrations")
      .select("*")
      .eq("id", integrationId)
      .single();

    if (intErr || !integration) return json({ error: "Integration not found" }, 404);

    const config = (integration.config ?? {}) as Record<string, unknown>;
    const apiKey = (config.api_key as string) ?? "";
    const baseUrl = integration.api_base_url as string;
    const sourceCode = integration.source_code as string;
    const sourceId = integration.id as string;

    const { data: catalogSource } = await db
      .from("data_source_catalog")
      .select("id")
      .ilike("source_code", sourceCode)
      .maybeSingle();
    const resolvedSourceId = catalogSource?.id ?? sourceId;

    const { data: logRow } = await db.from("api_sync_logs").insert({
      integration_id: integrationId,
      source_code: sourceCode,
      operation: operation === "test" ? "test" : "manual_sync",
      status: "running",
      started_at: new Date().toISOString(),
      initiated_by: userId,
    }).select("id").single();

    const logId = logRow?.id;
    const startMs = Date.now();

    try {
      let result: { endpoint: string; records?: number; preview: unknown; rows: RawIngestRow[] };
      const batchId = crypto.randomUUID();

      if (operation === "test") {
        if (sourceCode === "FMCSA")  result = await testFMCSA(apiKey, baseUrl);
        else if (sourceCode === "BLS")   result = await testBLS(apiKey, baseUrl);
        else if (sourceCode === "FRED")  result = await testFRED(apiKey, baseUrl);
        else if (sourceCode === "CENSUS") result = await testCensus(apiKey, baseUrl);
        else if (sourceCode === "BEA")   result = await testBEA(apiKey, baseUrl);
        else if (sourceCode === "NHTSA") result = await testNHTSA(baseUrl);
        else throw new Error(`Unknown source: ${sourceCode}`);

        await db.from("api_integrations").update({
          last_tested_at: new Date().toISOString(),
          last_test_status: "success",
          last_test_message: "Connection successful",
          status: "active",
          error_message: null,
        }).eq("id", integrationId);
      } else {
        if (sourceCode === "FMCSA")  result = await syncFMCSA(apiKey, baseUrl, resolvedSourceId, batchId);
        else if (sourceCode === "BLS")   result = await syncBLS(apiKey, baseUrl, resolvedSourceId, batchId);
        else if (sourceCode === "FRED")  result = await syncFRED(apiKey, baseUrl, config, resolvedSourceId, batchId);
        else if (sourceCode === "CENSUS") result = await syncCensus(apiKey, baseUrl, resolvedSourceId, batchId);
        else if (sourceCode === "BEA")   result = await syncBEA(apiKey, baseUrl, resolvedSourceId, batchId);
        else if (sourceCode === "NHTSA") result = await syncNHTSA(baseUrl, resolvedSourceId, batchId);
        else throw new Error(`Unknown source: ${sourceCode}`);

        const records = result.records ?? 0;

        let ingested = 0;
        if (result.rows.length > 0) {
          for (let i = 0; i < result.rows.length; i += 100) {
            const chunk = result.rows.slice(i, i + 100);
            const { error: insErr } = await db.from("raw_data_ingestion").insert(chunk);
            if (!insErr) ingested += chunk.length;
          }
        }

        await db.from("api_integrations").update({
          last_synced_at: new Date().toISOString(),
          status: "active",
          error_message: null,
          total_records_synced: (integration.total_records_synced ?? 0) + ingested,
        }).eq("id", integrationId);

        await db.from("api_schedules").update({
          last_run: new Date().toISOString(),
          run_count: db.rpc("coalesce_increment", { table_name: "api_schedules", col_name: "run_count", row_id: integrationId }),
        }).eq("api_id", integrationId).eq("status", "active");

        // Auto-trigger normalization using internal service-to-service call
        let normRunId: string | null = null;
        if (autoNormalize && ingested > 0) {
          const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
          const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
          try {
            const normRes = await fetch(`${supabaseUrl}/functions/v1/normalization-engine`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${serviceKey}`,
              },
              body: JSON.stringify({ batchId }),
            });
            if (normRes.ok) {
              const normData = await normRes.json() as { run_id?: string };
              normRunId = normData.run_id ?? null;
            }
          } catch {
            // Normalization failure is non-fatal — data is safely stored in raw_data_ingestion
          }
        }

        const durationMs = Date.now() - startMs;
        if (logId) {
          await db.from("api_sync_logs").update({
            status: "success",
            completed_at: new Date().toISOString(),
            duration_ms: durationMs,
            endpoint_called: result.endpoint,
            records_fetched: records,
            records_stored: ingested,
          }).eq("id", logId);
        }

        return json({ success: true, operation, source: sourceCode, records, ingested, batchId, normRunId, durationMs, preview: result.preview });
      }

      const durationMs = Date.now() - startMs;
      if (logId) {
        await db.from("api_sync_logs").update({
          status: "success",
          completed_at: new Date().toISOString(),
          duration_ms: durationMs,
          endpoint_called: result.endpoint,
          records_fetched: 0,
          records_stored: 0,
        }).eq("id", logId);
      }

      return json({ success: true, operation, source: sourceCode, records: 0, durationMs, preview: result.preview });

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Operation failed";
      const durationMs = Date.now() - startMs;

      if (logId) {
        await db.from("api_sync_logs").update({
          status: "failed",
          completed_at: new Date().toISOString(),
          duration_ms: durationMs,
          error_message: message,
        }).eq("id", logId);
      }

      if (operation === "test") {
        await db.from("api_integrations").update({
          last_tested_at: new Date().toISOString(),
          last_test_status: "failed",
          last_test_message: message,
          status: "error",
          error_message: message,
        }).eq("id", integrationId);
      } else {
        await db.from("api_integrations").update({ status: "error", error_message: message }).eq("id", integrationId);
      }

      return json({ success: false, error: "Operation failed" }, 200);
    }

  } catch (err: unknown) {
    console.error("[api-proxy] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
