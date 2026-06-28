import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { requireAuth, requireStaff, verifyAssessmentOwnership, isUUID, jsonError } from "../_shared/auth.ts";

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

const CATEGORY_TO_FIELD: Record<string, string> = {
  financial_health:           "financial_score",
  operations:                 "operations_score",
  fleet_management:           "fleet_score",
  safety:                     "safety_score",
  compliance:                 "compliance_score",
  workforce:                  "workforce_score",
  technology:                 "technology_score",
  customer_performance:       "customer_score",
  growth_readiness:           "strategy_score",
  profitability_intelligence: "profitability_score",
  leadership:                 "leadership_score",
  business_resilience:        "resilience_score",
};

const DEFAULT_WEIGHTS: Record<string, number> = {
  financial_health:           0.10,
  operations:                 0.10,
  fleet_management:           0.10,
  safety:                     0.10,
  compliance:                 0.10,
  workforce:                  0.10,
  technology:                 0.08,
  customer_performance:       0.08,
  growth_readiness:           0.08,
  profitability_intelligence: 0.08,
  leadership:                 0.05,
  business_resilience:        0.03,
};

function riskFlag(score: number): string {
  if (score >= 90) return "excellent";
  if (score >= 80) return "healthy";
  if (score >= 70) return "stable";
  if (score >= 60) return "at_risk";
  if (score >= 50) return "high";
  return "critical";
}

interface TBHIScoreRow {
  category: string;
  raw_score: number;
  overall_score: number;
  is_overall: boolean;
  risk_level: string;
  questions_answered: number;
  questions_total: number;
  weight: number;
}

interface PeerMapping {
  peer_group_id: string;
  peer_group: { peer_group_name: string } | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // ── Auth: staff only (publish action) or regular auth (build) ───────────────
  const url = new URL(req.url);
  const action = url.pathname.split("/").pop();

  if (action === "publish") {
    // Publishing requires staff role
    const auth = await requireStaff(req);
    if (auth instanceof Response) return auth;
    const { adminClient: db } = auth;

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }
    const { scorecardId } = rawBody as { scorecardId?: unknown };
    if (!isUUID(scorecardId)) return jsonError("scorecardId must be a valid UUID", 400);

    await db.from("tbhi_scorecards")
      .update({ status: "published", published_at: new Date().toISOString() })
      .eq("scorecard_id", scorecardId);
    return json({ success: true });
  }

  // Build scorecard — requires auth + org ownership of assessment
  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;
  const { organizationId, adminClient: db } = auth;

  try {
    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as { assessmentId?: unknown; companyId?: unknown; periodEnd?: unknown };
    const { assessmentId } = body;

    if (!isUUID(assessmentId)) return jsonError("assessmentId must be a valid UUID", 400);

    // Validate periodEnd format if provided
    const periodEnd = (typeof body.periodEnd === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.periodEnd))
      ? body.periodEnd
      : new Date().toISOString().split("T")[0];

    // Verify ownership — companyId always derived from org, not trusted from client
    const assessment = await verifyAssessmentOwnership(db, assessmentId, organizationId);
    if (assessment instanceof Response) return assessment;

    const companyId = organizationId; // always use server-side org, never trust body.companyId

    const { data: scores } = await db
      .from("tbhi_scores")
      .select("category, raw_score, overall_score, is_overall, risk_level, questions_answered, questions_total, weight")
      .eq("assessment_id", assessmentId)
      .eq("status", "active");

    if (!scores?.length) return json({ error: "No active TBHI scores — run scoring first" }, 400);

    const overall = scores.find((r: TBHIScoreRow) => r.is_overall);
    const catScores = scores.filter((r: TBHIScoreRow) => !r.is_overall) as TBHIScoreRow[];
    if (!overall) return json({ error: "Overall score missing" }, 400);

    const { data: formulaWeights } = await db
      .from("formula_weights")
      .select("category, weight, formula_id");

    const dbWeightMap: Record<string, number> = { ...DEFAULT_WEIGHTS };
    const formulaLibraryIds: string[] = [];
    if (formulaWeights?.length) {
      for (const fw of formulaWeights) {
        if (fw.category && fw.weight != null) {
          dbWeightMap[fw.category] = DEFAULT_WEIGHTS[fw.category] ?? fw.weight;
        }
        if (fw.formula_id) formulaLibraryIds.push(fw.formula_id);
      }
    }

    let weightedSum = 0;
    let totalWeight = 0;
    for (const cat of catScores) {
      const w = dbWeightMap[cat.category] ?? DEFAULT_WEIGHTS[cat.category] ?? 0;
      weightedSum += Number(cat.raw_score) * w;
      totalWeight += w;
    }
    const compositeScore = totalWeight > 0 ? weightedSum / totalWeight : Number(overall.overall_score);

    const categoryFields: Record<string, number | null> = {};
    for (const cat of catScores) {
      const field = CATEGORY_TO_FIELD[cat.category];
      if (field) categoryFields[field] = Math.round(Number(cat.raw_score) * 100) / 100;
    }

    const totalQ = catScores.reduce((a: number, r: TBHIScoreRow) => a + (r.questions_total ?? 0), 0);
    const answeredQ = catScores.reduce((a: number, r: TBHIScoreRow) => a + (r.questions_answered ?? 0), 0);
    const confidence = totalQ > 0 ? Math.round((answeredQ / totalQ) * 100 * 100) / 100 : 0;

    const { data: prevCard } = await db
      .from("tbhi_scorecards")
      .select("tbhi_score, period_end, safety_score, compliance_score, operations_score, financial_score, workforce_score, technology_score, customer_score, strategy_score")
      .eq("company_id", companyId)
      .in("status", ["published", "draft"])
      .lt("period_end", periodEnd)
      .order("period_end", { ascending: false })
      .limit(1)
      .maybeSingle();

    const trendScore = prevCard?.tbhi_score != null
      ? Math.round((compositeScore - Number(prevCard.tbhi_score)) * 100) / 100
      : null;

    const topImproving: { category: string; delta: number; score: number }[] = [];
    const topDeclining: { category: string; delta: number; score: number }[] = [];

    if (prevCard) {
      const prevFieldMap: Record<string, number> = {
        financial_score:   prevCard.financial_score,
        operations_score:  prevCard.operations_score,
        safety_score:      prevCard.safety_score,
        compliance_score:  prevCard.compliance_score,
        workforce_score:   prevCard.workforce_score,
        technology_score:  prevCard.technology_score,
        customer_score:    prevCard.customer_score,
        strategy_score:    prevCard.strategy_score,
      };
      const movers: { category: string; field: string; delta: number; score: number }[] = [];
      for (const [field, score] of Object.entries(categoryFields)) {
        if (score == null) continue;
        const prev = prevFieldMap[field];
        if (prev != null) {
          movers.push({
            category: Object.entries(CATEGORY_TO_FIELD).find(([, v]) => v === field)?.[0] ?? field,
            field,
            delta: Math.round((score - Number(prev)) * 100) / 100,
            score,
          });
        }
      }
      movers.sort((a, b) => b.delta - a.delta);
      topImproving.push(...movers.filter(m => m.delta > 0).slice(0, 3).map(({ category, delta, score }) => ({ category, delta, score })));
      topDeclining.push(...movers.filter(m => m.delta < 0).slice(-3).reverse().map(({ category, delta, score }) => ({ category, delta, score })));
    }

    const { data: peerMapping } = await db
      .from("peer_group_mappings")
      .select("peer_group_id, peer_group:peer_groups(peer_group_name)")
      .eq("company_id", companyId)
      .eq("is_primary", true)
      .limit(1)
      .maybeSingle() as { data: PeerMapping | null };

    let peerPercentile: number | null = null;
    let peerGroupMedian: number | null = null;

    if (peerMapping?.peer_group_id) {
      const { data: peerBench } = await db
        .from("peer_group_benchmarks")
        .select("p50_value, p25_value, p75_value")
        .eq("peer_group_id", peerMapping.peer_group_id)
        .limit(1)
        .maybeSingle();

      if (peerBench?.p50_value) {
        peerGroupMedian = Number(peerBench.p50_value);
        const p25 = Number(peerBench.p25_value ?? 0);
        const p50 = Number(peerBench.p50_value);
        const p75 = Number(peerBench.p75_value ?? 100);
        if (compositeScore >= p75) {
          peerPercentile = 75 + ((compositeScore - p75) / (100 - p75)) * 25;
        } else if (compositeScore >= p50) {
          peerPercentile = 50 + ((compositeScore - p50) / (p75 - p50)) * 25;
        } else if (compositeScore >= p25) {
          peerPercentile = 25 + ((compositeScore - p25) / (p50 - p25)) * 25;
        } else {
          peerPercentile = (compositeScore / p25) * 25;
        }
        peerPercentile = Math.max(0, Math.min(100, Math.round(peerPercentile * 100) / 100));
      }
    }

    await db.from("tbhi_scorecards")
      .update({ status: "archived" })
      .eq("company_id", companyId)
      .eq("period_end", periodEnd)
      .eq("status", "draft");

    const scorecardPayload = {
      entity_id: companyId,
      company_id: companyId,
      assessment_id: assessmentId,
      period_end: periodEnd,
      tbhi_score: Math.round(compositeScore * 100) / 100,
      trend_score: trendScore,
      risk_flag: riskFlag(compositeScore),
      source_confidence: confidence,
      questions_answered: answeredQ,
      questions_total: totalQ,
      peer_group_id: peerMapping?.peer_group_id ?? null,
      peer_percentile: peerPercentile,
      peer_group_median: peerGroupMedian,
      top_improving: topImproving,
      top_declining: topDeclining,
      formula_library_ids: [...new Set(formulaLibraryIds)],
      scoring_version: "1.0",
      status: "draft",
      ...categoryFields,
    };

    const { data: newCard, error: insertErr } = await db
      .from("tbhi_scorecards")
      .insert(scorecardPayload)
      .select("scorecard_id")
      .single();

    if (insertErr) return json({ error: "Failed to save scorecard" }, 400);

    return json({
      success: true,
      scorecard_id: newCard?.scorecard_id,
      tbhi_score: compositeScore,
      risk_flag: riskFlag(compositeScore),
      trend_score: trendScore,
      source_confidence: confidence,
      peer_percentile: peerPercentile,
      domain_scores: categoryFields,
      top_improving: topImproving,
      top_declining: topDeclining,
    });

  } catch (err: unknown) {
    console.error("[scorecard-engine] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
