import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { requireAuth, verifyAssessmentOwnership, isUUID, jsonError } from "../_shared/auth.ts";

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

const SYSTEM_PROMPT = `You are a senior transportation industry analyst at TBHI (Transportation Business Health Index).
Compare a client's TBHI assessment category scores against peer group benchmarks (or industry averages when no peer group is available) and produce a structured analysis.

You will receive:
- The client's overall and category scores
- Their matched peer group (if available) with P25/P50/P75/P90 benchmark values per domain
- General industry benchmark metrics from the database

When a peer group is provided, use the peer group's P50 (median) as the primary benchmark_score for each category.
When no peer group data exists for a category, fall back to the industry_benchmark value provided.

Return ONLY a valid JSON object — no markdown, no prose — with this exact shape:

{
  "overall_variance": number,
  "overall_percentile": number,
  "priority_impact_summary": "1-2 sentence executive summary of the biggest opportunity",
  "peer_group_context": "string — describe the peer group used (or note that general industry benchmarks were used)",
  "categories": [
    {
      "category": "snake_case_key",
      "label": "Human Readable",
      "client_score": number,
      "benchmark_score": number,
      "benchmark_source": "peer_group|industry",
      "peer_group_p25": number or null,
      "peer_group_p75": number or null,
      "variance": number,
      "percentile": number,
      "risk_level": "excellent|healthy|stable|at_risk|high_risk|critical",
      "gap_priority": "critical|high|medium|low",
      "revenue_impact_pct": number,
      "impact_description": "string",
      "findings": ["string","string","string"],
      "recommendations": ["string","string","string"]
    }
  ],
  "top_findings": ["string (max 5)"],
  "priority_recommendations": [
    {
      "rank": number,
      "category": "string",
      "action": "string",
      "estimated_impact": "string",
      "timeframe": "30_days|90_days|6_months|12_months",
      "effort": "low|medium|high",
      "roi_estimate": "string"
    }
  ],
  "benchmark_notes": "string",
  "confidence_score": number
}

Rules:
- variance = client_score - benchmark_score (negative = below benchmark)
- When peer group P50 is used as benchmark_score, set benchmark_source to "peer_group"
- When falling back to industry average, set benchmark_source to "industry"
- Include peer_group_p25 and peer_group_p75 when peer group data is available (null otherwise)
- percentile = where client stands within the peer group distribution (0–100)
- Provide exactly 3 specific findings and 3 actionable recommendations per category
- Sort priority_recommendations by highest ROI / lowest effort first
- Return ONLY valid JSON`;

const INDUSTRY_BENCHMARKS: Record<string, number> = {
  financial_health: 72, operations: 70, fleet_management: 68, fleet_asset_management: 68,
  safety: 75, compliance: 78, workforce: 65, technology: 60,
  customer_performance: 74, growth_readiness: 62,
  profitability_intelligence: 66, leadership: 71, business_resilience: 64,
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // ── Auth ────────────────────────────────────────────────────────────────────
  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;
  const { organizationId, adminClient: db } = auth;

  try {
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!anthropicKey) return json({ error: "ANTHROPIC_API_KEY not configured" }, 500);
    const anthropic = new Anthropic({ apiKey: anthropicKey });

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const { assessmentId } = rawBody as { assessmentId?: unknown };
    if (!isUUID(assessmentId)) return jsonError("assessmentId must be a valid UUID", 400);

    // Verify ownership
    const assessment = await verifyAssessmentOwnership(db, assessmentId, organizationId);
    if (assessment instanceof Response) return assessment;

    // Load TBHI scores
    const { data: scores } = await db
      .from("tbhi_scores")
      .select("*")
      .eq("assessment_id", assessmentId)
      .eq("status", "active");
    if (!scores?.length) return json({ error: "No TBHI scores found — calculate the score first" }, 400);

    const overall = scores.find((r: Record<string, unknown>) => r.is_overall);
    const cats = scores.filter((r: Record<string, unknown>) => !r.is_overall);
    if (!overall) return json({ error: "Overall score missing" }, 400);

    // Load general benchmark metrics
    const { data: dbBenchmarks } = await db
      .from("benchmark_metrics")
      .select("metric_key, metric_name, benchmark_value, transportation_mode")
      .eq("is_published", true)
      .limit(80);

    // Peer Group Lookup
    const { data: mapping } = await db
      .from("peer_group_mappings")
      .select("peer_group_id, confidence_score, is_primary, peer_group:peer_groups(peer_group_name, transportation_mode, submode, service_type, fleet_size_min, fleet_size_max)")
      .eq("company_id", organizationId)
      .eq("is_primary", true)
      .limit(1)
      .maybeSingle();

    let peerGroupData: null | {
      peer_group_id: string;
      peer_group_name: string;
      confidence_score: number;
      benchmarks: Record<string, { p25: number | null; p50: number | null; p75: number | null; p90: number | null }>;
    } = null;

    if (mapping?.peer_group_id) {
      const { data: pgBenchmarks } = await db
        .from("peer_group_benchmarks")
        .select("scoring_domain, p25_value, p50_value, p75_value, p90_value")
        .eq("peer_group_id", mapping.peer_group_id);

      if (pgBenchmarks?.length) {
        const benchmarksByDomain: Record<string, { p25: number | null; p50: number | null; p75: number | null; p90: number | null }> = {};
        for (const b of pgBenchmarks) {
          benchmarksByDomain[b.scoring_domain] = {
            p25: b.p25_value, p50: b.p50_value, p75: b.p75_value, p90: b.p90_value,
          };
        }
        peerGroupData = {
          peer_group_id: mapping.peer_group_id,
          peer_group_name: (mapping.peer_group as Record<string, unknown>)?.peer_group_name as string ?? "Unknown",
          confidence_score: mapping.confidence_score,
          benchmarks: benchmarksByDomain,
        };
      }
    }

    const categoriesWithBenchmarks = cats.map((r: Record<string, unknown>) => {
      const domainKey = r.category as string;
      const pgDomain = peerGroupData?.benchmarks[domainKey];
      const industryBenchmark = INDUSTRY_BENCHMARKS[domainKey] ?? 70;
      return {
        category: domainKey,
        raw_score: Number(r.raw_score),
        risk_level: r.risk_level,
        questions_answered: r.questions_answered,
        questions_total: r.questions_total,
        industry_benchmark: industryBenchmark,
        peer_group_p25: pgDomain?.p25 ?? null,
        peer_group_p50: pgDomain?.p50 ?? null,
        peer_group_p75: pgDomain?.p75 ?? null,
        peer_group_p90: pgDomain?.p90 ?? null,
        use_peer_benchmark: pgDomain?.p50 != null,
      };
    });

    const payload = {
      overall_score: Number(overall.overall_score),
      overall_risk_level: overall.risk_level,
      transportation_mode: (assessment as Record<string, unknown>).transportation_mode ?? "trucking",
      peer_group: peerGroupData ? {
        name: peerGroupData.peer_group_name,
        confidence: peerGroupData.confidence_score,
        has_benchmarks: true,
      } : null,
      categories: categoriesWithBenchmarks,
      db_benchmarks: dbBenchmarks ?? [],
    };

    const response = await anthropic.messages.create({
      model: "claude-opus-4-7",
      max_tokens: 6000,
      thinking: { type: "adaptive" },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } } as never],
      messages: [{ role: "user", content: JSON.stringify(payload) }],
    });

    const rawText = response.content
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { type: string; text?: string }) => (b as { type: string; text: string }).text).join("\n");

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(rawText.replace(/^```json\n?|\n?```$/g, "").trim());
    } catch {
      const m = rawText.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Claude returned invalid JSON");
      data = JSON.parse(m[0]);
    }

    const usage = response.usage as { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number };

    await db.from("benchmark_comparisons")
      .update({ status: "archived" }).eq("assessment_id", assessmentId).neq("status", "archived");

    const { data: saved } = await db.from("benchmark_comparisons").insert({
      assessment_id: assessmentId,
      organization_id: organizationId,
      transportation_mode: (assessment as Record<string, unknown>).transportation_mode ?? "trucking",
      overall_score: Number(overall.overall_score),
      overall_variance: data.overall_variance ?? 0,
      overall_percentile: data.overall_percentile ?? null,
      overall_risk_level: overall.risk_level,
      comparison_data: {
        ...data,
        peer_group_id: peerGroupData?.peer_group_id ?? null,
        peer_group_name: peerGroupData?.peer_group_name ?? null,
      },
      ai_model_used: "claude-opus-4-7",
      ai_prompt_tokens: usage.input_tokens,
      ai_completion_tokens: usage.output_tokens,
      ai_confidence_score: data.confidence_score ?? null,
      status: "draft",
    }).select("id").single();

    return json({
      success: true,
      comparisonId: saved?.id,
      data,
      peer_group_used: peerGroupData ? {
        name: peerGroupData.peer_group_name,
        id: peerGroupData.peer_group_id,
        confidence: peerGroupData.confidence_score,
      } : null,
      tokens: {
        input: usage.input_tokens,
        output: usage.output_tokens,
        cacheRead: usage.cache_read_input_tokens ?? 0,
      },
    });
  } catch (err: unknown) {
    console.error("[benchmark-comparison] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
