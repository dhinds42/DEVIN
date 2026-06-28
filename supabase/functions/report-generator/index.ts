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

const VALID_REPORT_TYPES = new Set(["health_check", "benchmark_report", "compliance", "safety", "financial", "fleet"]);

const COMMON_SCHEMA = `Return ONLY a valid JSON object with this exact structure — no markdown, no prose:
{
  "title": "string",
  "executive_summary": {
    "headline": "string — punchy 1-line summary",
    "statement": "string — 2-3 sentences",
    "key_findings": ["string (4-5 specific findings)"],
    "financial_impact": "string — estimated dollar or % impact"
  },
  "key_metrics": [
    {"label": "string", "value": "string", "context": "string", "status": "good|warning|critical|neutral"}
  ],
  "sections": [
    {
      "id": "string",
      "title": "string",
      "summary": "string",
      "items": [
        {"type": "finding|recommendation|checklist|action", "text": "string", "status": "pass|fail|warning|info", "detail": "string"}
      ]
    }
  ],
  "risk_items": [
    {"rank": number, "title": "string", "severity": "critical|high|medium|low", "description": "string", "mitigation": "string"}
  ],
  "recommendations": [
    {"rank": number, "action": "string", "category": "string", "timeline": "30|90|180", "owner": "string", "expected_impact": "string", "effort": "low|medium|high"}
  ],
  "confidence_score": number
}`;

const TYPE_PROMPTS: Record<string, string> = {
  benchmark_report: `You are a senior transportation industry analyst at TBHI.
Generate a Benchmark Comparison Report for a transportation company.
Focus on: how the company's TBHI scores compare to industry benchmarks, percentile rankings, gap analysis per category, and a prioritized roadmap to close performance gaps.
Produce 5-7 key_metrics (percentile, variance, top/bottom performers).
Produce 4 sections: Overall Benchmark Position, Category Performance Analysis, Competitive Gap Analysis, Benchmark Improvement Roadmap.
Produce 5 risk_items (categories most below benchmark).
Produce 7 ranked recommendations (highest ROI gap closures first).
${COMMON_SCHEMA}`,

  compliance: `You are a DOT/FMCSA compliance expert at TBHI.
Generate a Compliance Report for a transportation company.
Focus on: DOT/FMCSA regulatory compliance status, Hours of Service, Vehicle Inspection (DVIR), Drug & Alcohol testing, Insurance, Operating Authority, IFTA/IRP, ELD compliance.
Produce 6 key_metrics (compliance score per regulatory area).
Produce 5 sections: Regulatory Compliance Status, Hours of Service Compliance, Vehicle Safety & Inspection, Driver Qualification & Drug Testing, License & Insurance Compliance.
Each section should include checklist items with pass/fail/warning status.
Produce 5 risk_items for non-compliant or at-risk areas.
Produce 6 ranked recommendations to achieve full compliance.
${COMMON_SCHEMA}`,

  safety: `You are a transportation safety management expert at TBHI.
Generate a Safety Report for a transportation company.
Focus on: Safety Management System (SMS) maturity, driver behavior, vehicle safety, incident rates, near-miss culture, safety training, emergency procedures, and BASIC CSA scores.
Produce 6 key_metrics (incident rate, safety score, training completion %, CSA scores).
Produce 5 sections: Safety Culture Assessment, Driver Behavior & Performance, Vehicle Safety & Maintenance, Incident Analysis & Prevention, Safety Training Program.
Produce 5 risk_items for critical safety gaps.
Produce 7 ranked safety improvement recommendations.
${COMMON_SCHEMA}`,

  financial: `You are a transportation financial analyst at TBHI.
Generate a Financial Health Report for a transportation company.
Focus on: financial health score analysis, revenue per mile/load, operating ratio, cash flow health, EBITDA margin, cost structure (fuel, labor, maintenance, insurance), accounts receivable aging, and profitability trends.
Produce 7 key_metrics (operating ratio, revenue per mile, EBITDA %, cash days, DSO).
Produce 5 sections: Revenue Performance, Cost Structure Analysis, Cash Flow & Liquidity, Profitability Analysis, Financial Risk Factors.
Produce 5 risk_items for financial vulnerabilities.
Produce 7 ranked financial improvement recommendations.
${COMMON_SCHEMA}`,

  fleet: `You are a fleet management expert at TBHI.
Generate a Fleet Management Report for a transportation company.
Focus on: fleet utilization rates, preventive maintenance compliance, fleet age and efficiency, fuel economy, breakdown frequency, replacement planning, telematics adoption, and total cost of ownership.
Produce 6 key_metrics (fleet utilization %, maintenance compliance %, avg fleet age, fuel MPG, breakdown rate).
Produce 5 sections: Fleet Utilization Analysis, Preventive Maintenance Program, Fleet Age & Condition, Fuel Efficiency & Cost, Technology & Telematics.
Produce 5 risk_items for fleet vulnerabilities.
Produce 6 ranked fleet optimization recommendations.
${COMMON_SCHEMA}`,
};

const HEALTH_CHECK_PROMPT = `You are a senior transportation industry consultant at TBHI generating a comprehensive Transportation Business Health Check Report.

Return ONLY a valid JSON object — no markdown, no prose — with this exact structure:

{
  "executive_summary": {
    "headline": "string — punchy 1-line summary",
    "overall_health_statement": "string — 2-3 sentences",
    "key_strengths": ["string (3-4 strengths)"],
    "critical_concerns": ["string (2-3 concerns)"],
    "primary_opportunity": "string",
    "financial_impact_estimate": "string"
  },
  "tbhi_score": {
    "overall_score": number,
    "risk_level": "excellent|healthy|stable|at_risk|high_risk|critical",
    "percentile": number,
    "score_interpretation": "string",
    "completion_pct": number,
    "score_trend": "improving|stable|declining"
  },
  "category_scores": [{"category":"string","label":"string","score":number,"weight_pct":number,"risk_level":"string","summary":"string"}],
  "risk_heat_map": [{"category":"string","label":"string","risk_level":"critical|high|medium|low","impact":"high|medium|low","likelihood":"high|medium|low","description":"string"}],
  "benchmark_comparison": {
    "summary": "string",
    "overall_variance": number,
    "percentile": number,
    "above_benchmark": ["string"],
    "below_benchmark": ["string"],
    "categories": [{"category":"string","label":"string","client_score":number,"benchmark_score":number,"variance":number,"gap_priority":"critical|high|medium|low"}]
  },
  "top_risks": [{"rank":number,"title":"string","category":"string","severity":"critical|high|medium","description":"string","potential_impact":"string","mitigation":"string"}],
  "top_opportunities": [{"rank":number,"title":"string","category":"string","potential_value":"string","description":"string","quick_win":boolean,"timeframe":"string"}],
  "plan_30_day": [{"priority":number,"action":"string","category":"string","owner":"string","expected_outcome":"string","effort":"low|medium|high","kpi":"string"}],
  "plan_90_day": [{"priority":number,"action":"string","category":"string","expected_outcome":"string","dependencies":["string"],"effort":"low|medium|high","kpi":"string"}],
  "roadmap_12_month": [{"quarter":"Q1|Q2|Q3|Q4","theme":"string","initiatives":[{"title":"string","description":"string","expected_outcome":"string","category":"string"}]}],
  "confidence_score": number
}

Rules: 5 risks, 5 opportunities, 5 items each plan, all 4 quarters in roadmap, all 12 categories in heat map.
Return ONLY valid JSON.`;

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

    const body = rawBody as { assessmentId?: unknown; reportType?: unknown; templateConfig?: unknown };
    const { assessmentId, templateConfig } = body;
    const reportType = typeof body.reportType === "string" && VALID_REPORT_TYPES.has(body.reportType)
      ? body.reportType
      : "health_check";

    if (!isUUID(assessmentId)) return jsonError("assessmentId must be a valid UUID", 400);

    // Verify ownership
    const assessment = await verifyAssessmentOwnership(db, assessmentId, organizationId);
    if (assessment instanceof Response) return assessment;

    const { data: org } = await db
      .from("organizations").select("name, transportation_mode, employee_count, annual_revenue_range")
      .eq("id", organizationId).maybeSingle();

    const { data: scores } = await db
      .from("tbhi_scores").select("*")
      .eq("assessment_id", assessmentId).eq("status", "active");
    if (!scores?.length) return json({ error: "No TBHI scores found — calculate the score first" }, 400);

    const overallScore = scores.find((r: Record<string, unknown>) => r.is_overall);
    const catScores = scores.filter((r: Record<string, unknown>) => !r.is_overall);

    const { data: bcomp } = await db
      .from("benchmark_comparisons").select("comparison_data, overall_variance, overall_percentile")
      .eq("assessment_id", assessmentId).neq("status", "archived")
      .order("generated_at", { ascending: false }).limit(1).maybeSingle();

    const { data: intake } = await db
      .from("intake_submissions").select("section_data")
      .eq("assessment_id", assessmentId).maybeSingle();

    const orgName = org?.name ?? "Client Organization";
    const mode = (assessment as Record<string, unknown>).transportation_mode ?? org?.transportation_mode ?? "trucking";

    const context = {
      organization: { name: orgName, mode, employee_count: org?.employee_count, revenue_range: org?.annual_revenue_range },
      overall_score: Number(overallScore?.overall_score ?? 0),
      overall_risk_level: overallScore?.risk_level ?? "stable",
      completion_pct: (overallScore?.calculation_details as Record<string, unknown>)?.completionPct ?? 0,
      category_scores: catScores.map((r: Record<string, unknown>) => ({
        category: r.category,
        raw_score: Number(r.raw_score),
        weight: Number(r.weight),
        risk_level: r.risk_level,
      })),
      benchmark_data: bcomp?.comparison_data ?? null,
      benchmark_variance: bcomp?.overall_variance ?? null,
      benchmark_percentile: bcomp?.overall_percentile ?? null,
      company_profile: (intake?.section_data as Record<string, unknown>)?.company_profile ?? {},
      template_config: (templateConfig && typeof templateConfig === "object") ? templateConfig : null,
    };

    const systemPrompt = reportType === "health_check"
      ? HEALTH_CHECK_PROMPT
      : (TYPE_PROMPTS[reportType] ?? TYPE_PROMPTS.benchmark_report);

    const TITLES: Record<string, string> = {
      health_check:      `${orgName} — Transportation Business Health Check`,
      benchmark_report:  `${orgName} — Benchmark Comparison Report`,
      compliance:        `${orgName} — Compliance Report`,
      safety:            `${orgName} — Safety Report`,
      financial:         `${orgName} — Financial Health Report`,
      fleet:             `${orgName} — Fleet Management Report`,
    };

    await db.from("reports")
      .update({ status: "failed" })
      .eq("assessment_id", assessmentId)
      .eq("report_type", reportType)
      .eq("status", "generating");

    const { data: reportRow } = await db.from("reports").insert({
      assessment_id: assessmentId,
      organization_id: organizationId,
      report_type: reportType,
      title: TITLES[reportType] ?? `${orgName} — Report`,
      transportation_mode: mode,
      status: "generating",
    }).select("id").single();

    const reportId = reportRow?.id;

    const response = await anthropic.messages.create({
      model: "claude-opus-4-7",
      max_tokens: reportType === "health_check" ? 12000 : 8000,
      thinking: { type: "adaptive" },
      system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } } as never],
      messages: [{ role: "user", content: JSON.stringify(context, null, 2) }],
    });

    const rawText = response.content
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { type: string; text?: string }) => (b as { type: string; text: string }).text)
      .join("\n");

    let reportData: Record<string, unknown>;
    try {
      reportData = JSON.parse(rawText.replace(/^```json\n?|\n?```$/g, "").trim());
    } catch {
      const m = rawText.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Claude returned invalid JSON");
      reportData = JSON.parse(m[0]);
    }

    reportData.generated_at = new Date().toISOString();
    reportData.assessment_id = assessmentId;
    reportData.report_type = reportType;
    reportData.organization_name = orgName;
    reportData.transportation_mode = mode;

    await db.from("reports").update({
      report_data: reportData,
      status: "ready",
      updated_at: new Date().toISOString(),
    }).eq("id", reportId);

    const usage = response.usage as { input_tokens: number; output_tokens: number };

    return json({
      success: true,
      reportId,
      reportData,
      tokens: { input: usage.input_tokens, output: usage.output_tokens },
    });
  } catch (err: unknown) {
    console.error("[report-generator] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
