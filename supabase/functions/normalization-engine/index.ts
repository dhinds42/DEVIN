import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { requireAuth, requireStaff, jsonError } from "../_shared/auth.ts";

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

// ── Internal service-to-service auth ─────────────────────────────────────────
// normalization-engine is called by api-proxy using the service role key as Bearer.
// Accept that pattern alongside normal staff JWT auth.

async function requireAuthOrInternal(req: Request): Promise<{ db: ReturnType<typeof createClient> } | Response> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;

  // Internal service-to-service call from api-proxy
  if (authHeader === `Bearer ${serviceKey}`) {
    return { db: createClient(supabaseUrl, serviceKey) };
  }

  // Otherwise require a staff JWT
  const auth = await requireStaff(req);
  if (auth instanceof Response) return auth;
  return { db: auth.adminClient };
}

// ── Math helpers ──────────────────────────────────────────────────────────────

function mean(vals: number[]): number {
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function stdDev(vals: number[], mu?: number): number {
  if (vals.length < 2) return 0;
  const m = mu ?? mean(vals);
  const variance = vals.reduce((acc, v) => acc + (v - m) ** 2, 0) / (vals.length - 1);
  return Math.sqrt(variance);
}

function percentileValue(sorted: number[], pct: number): number {
  if (!sorted.length) return 0;
  const idx = (pct / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function percentileRank(sorted: number[], value: number): number {
  const below = sorted.filter(v => v <= value).length;
  return (below / sorted.length) * 100;
}

function linearScale(value: number, lo: number, hi: number): number {
  if (hi === lo) return 50;
  return Math.max(0, Math.min(100, ((value - lo) / (hi - lo)) * 100));
}

function pctToScore(pct: number, directionality: string): number {
  if (directionality === "lower_is_better") return 100 - pct;
  if (directionality === "neutral") return 50 + (pct - 50) * 0.5;
  return pct;
}

function zToScore(z: number, directionality: string): number {
  const raw = 50 + z * 12.5;
  const clamped = Math.max(0, Math.min(100, raw));
  if (directionality === "lower_is_better") return 100 - clamped;
  return clamped;
}

// ── Core normalization pipeline ───────────────────────────────────────────────

interface RawRecord {
  raw_data_id: string;
  kpi_name: string;
  raw_value: number | null;
  numerator: number | null;
  denominator: number | null;
  exposure_value: number | null;
  directionality: string;
  weight: number;
  missing_flag: boolean;
  peer_group_id: string | null;
  entity_id: string;
  transportation_mode: string;
  submode: string | null;
  period_end: string | null;
}

interface PeerStats {
  mean_value: number;
  std_dev: number;
  p5_value: number;
  p25_value: number;
  p75_value: number;
  p95_value: number;
  winsor_low: number;
  winsor_high: number;
  sample_count: number;
}

interface NormResult {
  raw_data_id: string;
  entity_id: string;
  transportation_mode: string;
  submode: string | null;
  period_end: string | null;
  raw_value: number | null;
  exposure_rate: number | null;
  winsor_low: number | null;
  winsor_high: number | null;
  winsorized_rate: number | null;
  peer_mean: number | null;
  peer_standard_deviation: number | null;
  z_score: number | null;
  percentile_rank: number | null;
  score_0_100: number | null;
  missing_penalty: number;
  final_kpi_score: number | null;
  z_flag: boolean;
  low_sample_flag: boolean;
  rolling_3m: number | null;
  rolling_6m: number | null;
  rolling_12m: number | null;
  domain: string | null;
  normalization_method: string;
  peer_group_id: string | null;
}

function normalizeRecord(
  rec: RawRecord,
  peerStats: PeerStats | null,
  indicatorDomain: string | null,
  peerValues: number[],
): NormResult {
  const result: NormResult = {
    raw_data_id: rec.raw_data_id,
    entity_id: rec.entity_id,
    transportation_mode: rec.transportation_mode,
    submode: rec.submode,
    period_end: rec.period_end,
    raw_value: rec.raw_value,
    exposure_rate: null,
    winsor_low: null,
    winsor_high: null,
    winsorized_rate: null,
    peer_mean: null,
    peer_standard_deviation: null,
    z_score: null,
    percentile_rank: null,
    score_0_100: null,
    missing_penalty: 0,
    final_kpi_score: null,
    z_flag: false,
    low_sample_flag: false,
    rolling_3m: null,
    rolling_6m: null,
    rolling_12m: null,
    domain: indicatorDomain,
    normalization_method: "z_score",
    peer_group_id: rec.peer_group_id,
  };

  if (rec.missing_flag || rec.raw_value == null) {
    result.missing_penalty = 10;
    result.final_kpi_score = 40;
    result.normalization_method = "missing_penalty";
    return result;
  }

  let workingValue = rec.raw_value;

  if (rec.numerator != null && rec.denominator != null && rec.denominator !== 0) {
    workingValue = rec.numerator / rec.denominator;
    result.exposure_rate = workingValue;
    result.normalization_method = "exposure_rate";
  } else if (rec.exposure_value != null && rec.exposure_value > 0) {
    workingValue = rec.raw_value / rec.exposure_value;
    result.exposure_rate = workingValue;
    result.normalization_method = "exposure_rate";
  }

  let winsorizedValue = workingValue;
  if (peerStats && peerStats.sample_count >= 5) {
    result.winsor_low = peerStats.winsor_low;
    result.winsor_high = peerStats.winsor_high;
    winsorizedValue = Math.max(peerStats.winsor_low, Math.min(peerStats.winsor_high, workingValue));
    result.winsorized_rate = winsorizedValue;
    result.normalization_method = "winsorized_z";
  }

  if (peerStats && peerStats.std_dev > 0 && peerStats.sample_count >= 5) {
    result.peer_mean = peerStats.mean_value;
    result.peer_standard_deviation = peerStats.std_dev;

    const z = (winsorizedValue - peerStats.mean_value) / peerStats.std_dev;
    result.z_score = Math.round(z * 10000) / 10000;
    result.z_flag = Math.abs(z) > 3;

    if (peerValues.length > 0) {
      const sorted = [...peerValues].sort((a, b) => a - b);
      result.percentile_rank = Math.round(percentileRank(sorted, winsorizedValue) * 100) / 100;
      result.score_0_100 = Math.round(pctToScore(result.percentile_rank, rec.directionality) * 100) / 100;
      result.normalization_method = "percentile";
    } else {
      result.score_0_100 = Math.round(zToScore(z, rec.directionality) * 100) / 100;
      result.normalization_method = "z_score";
    }

    result.low_sample_flag = peerStats.sample_count < 10;
  } else {
    if (peerValues.length >= 2) {
      const sorted = [...peerValues].sort((a, b) => a - b);
      const lo = sorted[0];
      const hi = sorted[sorted.length - 1];
      const scaled = linearScale(winsorizedValue, lo, hi);
      result.score_0_100 = Math.round(
        (rec.directionality === "lower_is_better" ? 100 - scaled : scaled) * 100
      ) / 100;
      result.normalization_method = "min_max";
    } else {
      const refMax = Math.max(Math.abs(workingValue) * 2, 100);
      const scaled = linearScale(Math.abs(workingValue), 0, refMax);
      result.score_0_100 = Math.round(
        (rec.directionality === "lower_is_better" ? 100 - scaled : scaled) * 100
      ) / 100;
    }
    result.low_sample_flag = true;
  }

  if (result.low_sample_flag) result.missing_penalty = 3;

  result.final_kpi_score = Math.max(0, Math.min(100,
    (result.score_0_100 ?? 50) - result.missing_penalty
  ));

  return result;
}

// ── Edge Function ─────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const authResult = await requireAuthOrInternal(req);
  if (authResult instanceof Response) return authResult;
  const { db } = authResult;

  try {
    const url = new URL(req.url);
    const action = url.pathname.split("/").pop();

    // ── Ingest batch ─────────────────────────────────────────────────────────
    if (action === "ingest") {
      let rawBody: unknown;
      try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }
      const body = rawBody as { records?: unknown; batch_id?: unknown };
      if (!Array.isArray(body.records)) return jsonError("records must be an array", 400);
      const batchId = (typeof body.batch_id === "string") ? body.batch_id : crypto.randomUUID();
      const toInsert = (body.records as Partial<RawRecord>[]).map(r => ({ ...r, batch_id: batchId, status: "pending" }));
      const { data, error } = await db.from("raw_data_ingestion").insert(toInsert).select("raw_data_id");
      if (error) return json({ error: "Failed to insert records" }, 400);
      return json({ success: true, batch_id: batchId, count: data?.length ?? 0 });
    }

    // ── Run normalization ─────────────────────────────────────────────────────
    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as {
      entityId?: string;
      peerGroupId?: string;
      periodEnd?: string;
      batchId?: string;
      batchSize?: number;
    };

    const { entityId, peerGroupId, periodEnd, batchId } = body;
    const batchSize = (typeof body.batchSize === "number" && body.batchSize > 0 && body.batchSize <= 1000)
      ? body.batchSize : 500;

    const { data: runRow } = await db.from("normalization_runs").insert({
      entity_id: entityId ?? null,
      transportation_mode: null,
      peer_group_id: peerGroupId ?? null,
      period_end: periodEnd ?? null,
      status: "running",
      triggered_by: "api",
      started_at: new Date().toISOString(),
    }).select("run_id").single();

    const runId = runRow?.run_id;

    let query = db
      .from("raw_data_ingestion")
      .select("*")
      .eq("status", "pending")
      .limit(batchSize);

    if (entityId) query = query.eq("entity_id", entityId);
    if (peerGroupId) query = query.eq("peer_group_id", peerGroupId);
    if (periodEnd) query = query.eq("period_end", periodEnd);
    if (batchId) query = query.eq("batch_id", batchId);

    const { data: rawRecords, error: fetchErr } = await query;
    if (fetchErr || !rawRecords) {
      await db.from("normalization_runs").update({ status: "failed", error_log: { message: fetchErr?.message } }).eq("run_id", runId);
      return json({ error: "Failed to fetch records" }, 400);
    }

    if (!rawRecords.length) {
      await db.from("normalization_runs").update({ status: "completed", records_ingested: 0, completed_at: new Date().toISOString() }).eq("run_id", runId);
      return json({ success: true, run_id: runId, normalized: 0, message: "No pending records found" });
    }

    const { data: indicators } = await db
      .from("indicator_dictionary")
      .select("id, indicator_name, indicator_code, scoring_domain, directionality");

    const indicatorByName: Record<string, { id: string; domain: string }> = {};
    for (const ind of (indicators ?? [])) {
      indicatorByName[ind.indicator_name?.toLowerCase()] = { id: ind.id, domain: ind.scoring_domain };
      indicatorByName[ind.indicator_code?.toLowerCase()] = { id: ind.id, domain: ind.scoring_domain };
    }

    const peerGroupKpiPairs = new Set<string>();
    for (const r of rawRecords) {
      if (r.peer_group_id) peerGroupKpiPairs.add(`${r.peer_group_id}::${r.kpi_name}`);
    }

    const peerStatsCache: Record<string, PeerStats | null> = {};
    const peerValuesCache: Record<string, number[]> = {};

    for (const pair of peerGroupKpiPairs) {
      const [pgId, kpiName] = pair.split("::");

      const { data: cached } = await db
        .from("normalization_peer_stats")
        .select("*")
        .eq("peer_group_id", pgId)
        .eq("kpi_name", kpiName)
        .order("computed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cached) {
        peerStatsCache[pair] = {
          mean_value: Number(cached.mean_value),
          std_dev: Number(cached.std_dev),
          p5_value: Number(cached.p5_value),
          p25_value: Number(cached.p25_value),
          p75_value: Number(cached.p75_value),
          p95_value: Number(cached.p95_value),
          winsor_low: Number(cached.winsor_low ?? cached.p5_value),
          winsor_high: Number(cached.winsor_high ?? cached.p95_value),
          sample_count: cached.sample_count,
        };
        continue;
      }

      const { data: pgBench } = await db
        .from("peer_group_benchmarks")
        .select("p25_value, p50_value, p75_value, mean_value, std_dev, sample_size")
        .eq("peer_group_id", pgId)
        .limit(1)
        .maybeSingle();

      if (pgBench?.mean_value) {
        const p25 = Number(pgBench.p25_value ?? 0);
        const p50 = Number(pgBench.p50_value ?? 0);
        const p75 = Number(pgBench.p75_value ?? 0);
        const mu = Number(pgBench.mean_value);
        const sd = Number(pgBench.std_dev ?? (p75 - p25) / 1.35);
        const wLow = p25 - 1.5 * (p75 - p25);
        const wHigh = p75 + 1.5 * (p75 - p25);
        peerStatsCache[pair] = {
          mean_value: mu, std_dev: sd,
          p5_value: p25 - 1.645 * sd, p25_value: p25, p75_value: p75,
          p95_value: p75 + 1.645 * sd,
          winsor_low: wLow, winsor_high: wHigh,
          sample_count: Number(pgBench.sample_size ?? 50),
        };
        peerValuesCache[pair] = [
          peerStatsCache[pair]!.p5_value, p25, p50, p75, peerStatsCache[pair]!.p95_value,
        ];
      } else {
        peerStatsCache[pair] = null;
      }
    }

    const normResults: Record<string, unknown>[] = [];
    const rawDataUpdates: { id: string; status: string }[] = [];
    let failed = 0;
    let flagged = 0;
    const methodsUsed = new Set<string>();

    for (const rec of rawRecords) {
      try {
        const cacheKey = rec.peer_group_id ? `${rec.peer_group_id}::${rec.kpi_name}` : "";
        const peerStats = peerStatsCache[cacheKey] ?? null;
        const peerValues = peerValuesCache[cacheKey] ?? [];

        const indKey = rec.kpi_name?.toLowerCase();
        const indicatorInfo = indicatorByName[indKey] ?? null;
        const domain = indicatorInfo?.domain ?? null;

        const norm = normalizeRecord(
          {
            raw_data_id: rec.raw_data_id,
            kpi_name: rec.kpi_name,
            raw_value: rec.raw_value != null ? Number(rec.raw_value) : null,
            numerator: rec.numerator != null ? Number(rec.numerator) : null,
            denominator: rec.denominator != null ? Number(rec.denominator) : null,
            exposure_value: rec.exposure_value != null ? Number(rec.exposure_value) : null,
            directionality: rec.directionality ?? "higher_is_better",
            weight: Number(rec.weight ?? 1),
            missing_flag: !!rec.missing_flag,
            peer_group_id: rec.peer_group_id ?? null,
            entity_id: rec.entity_id,
            transportation_mode: rec.transportation_mode ?? "trucking",
            submode: rec.submode ?? null,
            period_end: rec.period_end ?? null,
          },
          peerStats,
          domain,
          peerValues,
        );

        normResults.push({
          raw_data_id: norm.raw_data_id,
          indicator_id: indicatorInfo?.id ?? null,
          entity_id: norm.entity_id,
          transportation_mode: norm.transportation_mode,
          submode: norm.submode,
          period_end: norm.period_end,
          raw_value: norm.raw_value,
          exposure_rate: norm.exposure_rate,
          winsor_low: norm.winsor_low,
          winsor_high: norm.winsor_high,
          winsorized_rate: norm.winsorized_rate,
          peer_mean: norm.peer_mean,
          peer_standard_deviation: norm.peer_standard_deviation,
          z_score: norm.z_score,
          percentile_rank: norm.percentile_rank,
          score_0_100: norm.score_0_100,
          missing_penalty: norm.missing_penalty,
          final_kpi_score: norm.final_kpi_score,
          z_flag: norm.z_flag,
          low_sample_flag: norm.low_sample_flag,
          rolling_3m: null,
          rolling_6m: null,
          rolling_12m: null,
          domain: norm.domain,
          normalization_method: norm.normalization_method,
          peer_group_id: norm.peer_group_id,
          run_id: runId,
        });

        methodsUsed.add(norm.normalization_method);
        if (norm.z_flag) flagged++;
        rawDataUpdates.push({ id: rec.raw_data_id, status: "normalized" });
      } catch {
        failed++;
        rawDataUpdates.push({ id: rec.raw_data_id, status: "failed" });
      }
    }

    if (entityId) {
      const { data: history } = await db
        .from("normalized_indicator_values")
        .select("entity_id, domain, final_kpi_score, period_end")
        .eq("entity_id", entityId)
        .gte("period_end", new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0])
        .order("period_end", { ascending: true });

      if (history?.length) {
        const byDomain: Record<string, number[]> = {};
        for (const h of history) {
          if (h.domain && h.final_kpi_score != null) {
            byDomain[h.domain] = byDomain[h.domain] ?? [];
            byDomain[h.domain].push(Number(h.final_kpi_score));
          }
        }
        for (const nr of normResults) {
          const domainHistory = byDomain[nr.domain as string] ?? [];
          if (domainHistory.length >= 3) nr.rolling_3m = Math.round(mean(domainHistory.slice(-3)) * 100) / 100;
          if (domainHistory.length >= 6) nr.rolling_6m = Math.round(mean(domainHistory.slice(-6)) * 100) / 100;
          if (domainHistory.length >= 12) nr.rolling_12m = Math.round(mean(domainHistory.slice(-12)) * 100) / 100;
          if (domainHistory.length > 0) methodsUsed.add("rolling_avg");
        }
      }
    }

    if (normResults.length > 0) {
      await db.from("normalized_indicator_values").insert(normResults);
    }

    for (let i = 0; i < rawDataUpdates.length; i += 100) {
      const chunk = rawDataUpdates.slice(i, i + 100);
      const normalizedIds = chunk.filter(u => u.status === "normalized").map(u => u.id);
      const failedIds = chunk.filter(u => u.status === "failed").map(u => u.id);
      if (normalizedIds.length) await db.from("raw_data_ingestion").update({ status: "normalized" }).in("raw_data_id", normalizedIds);
      if (failedIds.length) await db.from("raw_data_ingestion").update({ status: "failed" }).in("raw_data_id", failedIds);
    }

    await db.from("normalization_runs").update({
      status: "completed",
      records_ingested: rawRecords.length,
      records_normalized: normResults.length,
      records_failed: failed,
      records_flagged: flagged,
      methods_used: [...methodsUsed],
      completed_at: new Date().toISOString(),
    }).eq("run_id", runId);

    const domainScores: Record<string, { total: number; weight: number }> = {};
    for (let i = 0; i < normResults.length; i++) {
      const nr = normResults[i];
      const rr = rawRecords[i];
      if (nr.domain && nr.final_kpi_score != null) {
        domainScores[nr.domain as string] = domainScores[nr.domain as string] ?? { total: 0, weight: 0 };
        const w = Number(rr.weight ?? 1);
        domainScores[nr.domain as string].total += (nr.final_kpi_score as number) * w;
        domainScores[nr.domain as string].weight += w;
      }
    }

    const domainRollup: Record<string, number> = {};
    for (const [domain, { total, weight }] of Object.entries(domainScores)) {
      domainRollup[domain] = Math.round((weight > 0 ? total / weight : 0) * 100) / 100;
    }

    try {
      const kpiAgg: Record<string, { scores: number[]; sourceId: string | null }> = {};
      for (let i = 0; i < normResults.length; i++) {
        const nr = normResults[i];
        const rr = rawRecords[i];
        if (nr.final_kpi_score != null && rr.kpi_name) {
          kpiAgg[rr.kpi_name] = kpiAgg[rr.kpi_name] ?? { scores: [], sourceId: rr.source_id ?? null };
          kpiAgg[rr.kpi_name].scores.push(nr.final_kpi_score as number);
        }
      }

      for (const [kpiName, { scores, sourceId }] of Object.entries(kpiAgg)) {
        if (scores.length === 0) continue;
        const sorted = [...scores].sort((a, b) => a - b);
        const mu = sorted.reduce((s, v) => s + v, 0) / sorted.length;
        const p50 = percentileValue(sorted, 50);
        const confidence = Math.min(100, Math.round(40 + (scores.length / 50) * 60));

        const { data: existing } = await db
          .from("benchmark_metrics")
          .select("id, reporting_year")
          .ilike("metric_name", kpiName)
          .eq("is_published", true)
          .maybeSingle();

        if (existing) {
          await db.from("benchmark_metrics").update({
            benchmark_value: Math.round(p50 * 100) / 100,
            confidence_score: confidence,
            updated_at: new Date().toISOString(),
          }).eq("id", existing.id);
        } else if (sourceId) {
          const metricKey = kpiName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 80) + "_" + Date.now();
          await db.from("benchmark_metrics").insert({
            metric_name: kpiName,
            metric_key: metricKey,
            benchmark_value: Math.round(p50 * 100) / 100,
            confidence_score: confidence,
            source_id: sourceId,
            reporting_year: new Date().getFullYear(),
            is_published: true,
            published_at: new Date().toISOString(),
            status: "active",
            data_type: "numeric",
          });
        }

        if (scores.length >= 3) {
          const sd = scores.length >= 2
            ? Math.sqrt(scores.reduce((acc, v) => acc + (v - mu) ** 2, 0) / (scores.length - 1))
            : 0;
          const p5  = percentileValue(sorted, 5);
          const p25 = percentileValue(sorted, 25);
          const p75 = percentileValue(sorted, 75);
          const p95 = percentileValue(sorted, 95);
          const pgId = rawRecords.find(r => r.kpi_name === kpiName)?.peer_group_id ?? null;
          if (pgId) {
            await db.from("normalization_peer_stats").upsert({
              peer_group_id: pgId,
              kpi_name: kpiName,
              mean_value: Math.round(mu * 10000) / 10000,
              std_dev: Math.round(sd * 10000) / 10000,
              p5_value: Math.round(p5 * 10000) / 10000,
              p25_value: Math.round(p25 * 10000) / 10000,
              p75_value: Math.round(p75 * 10000) / 10000,
              p95_value: Math.round(p95 * 10000) / 10000,
              winsor_low: Math.round((p25 - 1.5 * (p75 - p25)) * 10000) / 10000,
              winsor_high: Math.round((p75 + 1.5 * (p75 - p25)) * 10000) / 10000,
              sample_count: scores.length,
              computed_at: new Date().toISOString(),
            }, { onConflict: "peer_group_id,kpi_name" });
          }
        }
      }
    } catch {
      // Peer stat sync is best-effort — don't fail the run
    }

    return json({
      success: true,
      run_id: runId,
      normalized: normResults.length,
      failed,
      flagged,
      methods_used: [...methodsUsed],
      domain_rollup: domainRollup,
    });
  } catch (err: unknown) {
    console.error("[normalization-engine] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
