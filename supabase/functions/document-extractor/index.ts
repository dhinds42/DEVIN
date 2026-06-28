import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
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

const EXTRACTION_SYSTEM_PROMPT = `You are an expert transportation industry analyst specializing in benchmark data extraction.
Your task is to review uploaded transportation benchmark reports and extract structured quantitative data.

When given a document, extract ALL available metrics and return a single JSON object with this exact structure:

{
  "document_title": "string — title of the report",
  "reporting_year": number | null,
  "transportation_mode": "trucking|logistics|freight_brokerage|warehousing|nemt|last_mile_delivery|transit|school_transportation|rail|maritime|aviation|all",
  "industry_segment": "string — e.g. 'For-hire Trucking', 'LTL Carriers', 'Owner-Operators'",
  "source_reference": "string — publication, author, or data source",
  "summary": "string — 2-3 sentence summary of the report",
  "extraction_notes": "string — any caveats, missing data, or assumptions made",
  "metrics": [
    {
      "category": "cost_metrics|safety_metrics|compliance_metrics|workforce_metrics|financial_metrics|fleet_metrics|operations_metrics|customer_metrics",
      "metric_key": "snake_case_unique_key",
      "metric_name": "Human Readable Name",
      "metric_description": "Brief description of what this metric measures",
      "unit": "string — e.g. 'USD/mile', '%', 'incidents per million miles', 'days'",
      "data_type": "numeric|percentage|ratio|currency|boolean|text",
      "higher_is_better": true | false,
      "industry_average": number | null,
      "industry_median": number | null,
      "percentile_25": number | null,
      "percentile_50": number | null,
      "percentile_75": number | null,
      "percentile_90": number | null,
      "performance_range_min": number | null,
      "performance_range_max": number | null,
      "healthy_range_min": number | null,
      "healthy_range_max": number | null,
      "watch_range_min": number | null,
      "watch_range_max": number | null,
      "high_risk_threshold": number | null,
      "sample_size": number | null,
      "confidence_score": number (0-100),
      "notes": "string | null"
    }
  ]
}

Extract every metric mentioned in the document — cost, safety, compliance, workforce, fleet, financial, operations, and customer metrics.
Where exact percentile values are not given but averages or ranges are mentioned, use those and note the limitation.
Set confidence_score based on how directly the value was stated (90-100 = direct quote, 70-89 = calculated from data, 50-69 = inferred, <50 = estimated).
Return ONLY valid JSON, no markdown fences.`;

async function ensureDefaultSource(db: ReturnType<typeof createClient>): Promise<string> {
  const { data: existing } = await db
    .from("benchmark_sources")
    .select("id")
    .eq("code", "document_upload")
    .maybeSingle();

  if (existing) return existing.id as string;

  const { data: created, error } = await db
    .from("benchmark_sources")
    .insert({
      name: "Document Upload (AI Extraction)",
      code: "document_upload",
      description: "Benchmark data extracted from uploaded research reports and PDFs using AI",
      source_type: "research_report",
      license_type: "proprietary",
      update_frequency: "on_demand",
      status: "active",
      data_format: "pdf",
    })
    .select("id")
    .single();

  if (error || !created) throw new Error(`Failed to create default source: ${error?.message}`);
  return created.id as string;
}

async function lookupCategoryId(db: ReturnType<typeof createClient>, category: string): Promise<string | null> {
  const catMap: Record<string, string> = {
    cost_metrics: "financial_performance",
    financial_metrics: "financial_performance",
    safety_metrics: "safety",
    compliance_metrics: "compliance",
    workforce_metrics: "workforce",
    fleet_metrics: "fleet_management",
    operations_metrics: "operations",
    customer_metrics: "customer_performance",
  };
  const categoryKey = catMap[category] ?? category;

  const { data } = await db
    .from("benchmark_categories")
    .select("id")
    .eq("category", categoryKey)
    .maybeSingle();

  return data?.id ?? null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // Staff-only: document extraction writes benchmark data to shared tables
  const auth = await requireStaff(req);
  if (auth instanceof Response) return auth;
  const { userId, adminClient: db } = auth;

  try {
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!anthropicKey) return json({ error: "ANTHROPIC_API_KEY not configured" }, 500);
    const anthropic = new Anthropic({ apiKey: anthropicKey });

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as { documentId?: unknown; sourceId?: unknown };
    const { documentId } = body;

    if (!isUUID(documentId)) return jsonError("documentId must be a valid UUID", 400);

    // Load document — verified via service role client; staff can access all docs
    const { data: doc, error: docErr } = await db
      .from("documents")
      .select("id, file_name, file_path, mime_type, organization_id, category, ai_status")
      .eq("id", documentId)
      .single();

    if (docErr || !doc) return json({ error: "Document not found" }, 404);
    if (doc.ai_status === "processing") return json({ error: "Document is already being processed" }, 409);

    // Mark as processing
    await db.from("documents").update({ ai_status: "processing" }).eq("id", documentId);

    // Resolve source — never trust client-provided sourceId for a new source creation
    const sourceId = (isUUID(body.sourceId) ? body.sourceId : null) ?? await ensureDefaultSource(db);

    // Create import job — record who initiated it using server-side userId
    const { data: jobRow } = await db.from("benchmark_import_jobs").insert({
      source_id: sourceId,
      document_id: documentId,
      initiated_by: userId,
      organization_id: doc.organization_id ?? null,
      import_type: "file_upload",
      source_type: "research_report",
      file_name: doc.file_name,
      file_path: doc.file_path,
      mime_type: doc.mime_type,
      status: "running",
      started_at: new Date().toISOString(),
      requires_approval: true,
    }).select("id").single();

    const jobId = jobRow?.id as string | undefined;
    const startMs = Date.now();

    try {
      // Download file from Storage
      const { data: fileData, error: dlErr } = await db.storage
        .from("documents")
        .download(doc.file_path);

      if (dlErr || !fileData) throw new Error(`Failed to download document: ${dlErr?.message ?? "no data"}`);

      const fileBytes = await fileData.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(fileBytes)));

      const mimeType = (doc.mime_type ?? "application/pdf") as string;
      const isPdf = mimeType === "application/pdf";
      const isCsvOrText = mimeType.startsWith("text/") || mimeType === "application/csv";

      type ContentBlock =
        | { type: "text"; text: string }
        | { type: "document"; source: { type: "base64"; media_type: string; data: string } };

      const userContent: ContentBlock[] = [];

      if (isPdf) {
        userContent.push({
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data: base64 },
        });
        userContent.push({ type: "text", text: `Extract all benchmark metrics from this transportation industry report: "${doc.file_name}". Return the complete JSON structure as specified.` });
      } else if (isCsvOrText) {
        const textContent = new TextDecoder().decode(fileBytes);
        userContent.push({ type: "text", text: `Extract all benchmark metrics from the following transportation industry data:\n\nFilename: ${doc.file_name}\n\n${textContent}\n\nReturn the complete JSON structure as specified.` });
      } else {
        const textContent = new TextDecoder("utf-8", { fatal: false }).decode(fileBytes);
        userContent.push({ type: "text", text: `Extract all benchmark metrics from this document:\n\nFilename: ${doc.file_name}\n\n${textContent.slice(0, 100000)}\n\nReturn the complete JSON structure as specified.` });
      }

      const response = await anthropic.messages.create({
        model: "claude-opus-4-7",
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        system: [
          {
            type: "text",
            text: EXTRACTION_SYSTEM_PROMPT,
            // @ts-expect-error cache_control is supported
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: [{ role: "user", content: userContent as never[] }],
      });

      const durationMs = Date.now() - startMs;

      const rawText = response.content
        .filter((b: { type: string }) => b.type === "text")
        .map((b: { type: string; text?: string }) => (b as { type: "text"; text: string }).text)
        .join("\n");

      let extracted: {
        document_title?: string;
        reporting_year?: number | null;
        transportation_mode?: string;
        industry_segment?: string;
        source_reference?: string;
        summary?: string;
        extraction_notes?: string;
        metrics?: Array<Record<string, unknown>>;
      } | null = null;

      try {
        const cleaned = rawText.replace(/^```json\n?|\n?```$/g, "").trim();
        extracted = JSON.parse(cleaned);
      } catch {
        const match = rawText.match(/\{[\s\S]*\}/);
        if (match) {
          try { extracted = JSON.parse(match[0]); } catch { /* ignore */ }
        }
      }

      if (!extracted || !Array.isArray(extracted.metrics)) {
        throw new Error("Claude did not return valid structured JSON with a metrics array");
      }

      const metrics = extracted.metrics as Array<Record<string, unknown>>;
      const usage = response.usage as {
        input_tokens: number; output_tokens: number;
        cache_read_input_tokens?: number; cache_creation_input_tokens?: number;
      };

      let metricsInserted = 0;
      let metricsSkipped = 0;
      const insertWarnings: string[] = [];

      const reportingYear = typeof extracted.reporting_year === "number"
        ? extracted.reporting_year : new Date().getFullYear();
      const transMode = (extracted.transportation_mode ?? "all") as string;

      for (const m of metrics) {
        const metricKey = String(m.metric_key ?? "").trim();
        if (!metricKey) { metricsSkipped++; continue; }

        const categoryId = await lookupCategoryId(db, String(m.category ?? ""));

        const benchmarkValue = (m.industry_median ?? m.percentile_50 ?? m.industry_average) as number | null;

        const healthyRange = (m.healthy_range_min != null || m.healthy_range_max != null)
          ? { min: m.healthy_range_min ?? null, max: m.healthy_range_max ?? null } : null;
        const watchRange = (m.watch_range_min != null || m.watch_range_max != null)
          ? { min: m.watch_range_min ?? null, max: m.watch_range_max ?? null } : null;
        const highRiskRange = m.high_risk_threshold != null
          ? { threshold: m.high_risk_threshold } : null;

        const { error: insErr } = await db.from("benchmark_metrics").upsert({
          metric_key: metricKey,
          metric_name: String(m.metric_name ?? metricKey),
          metric_description: (m.metric_description as string | null) ?? null,
          description: (m.metric_description as string | null) ?? null,
          unit: (m.unit as string | null) ?? null,
          data_type: (m.data_type as string | null) ?? "numeric",
          higher_is_better: (m.higher_is_better as boolean | null) ?? null,
          transportation_mode: transMode === "all" ? null : transMode,
          industry_segment: (extracted.industry_segment as string | null) ?? null,
          benchmark_value: benchmarkValue ?? null,
          healthy_range: healthyRange,
          watch_range: watchRange,
          high_risk_range: highRiskRange,
          reporting_year: reportingYear,
          source_reference: (extracted.source_reference as string | null) ?? doc.file_name,
          confidence_score: (m.confidence_score as number | null) ?? null,
          is_published: false,
          status: "pending",
          source_id: sourceId,
          category_id: categoryId ?? null,
        }, { onConflict: "metric_key", ignoreDuplicates: false });

        if (insErr) {
          insertWarnings.push(`${metricKey}: ${insErr.message}`);
          metricsSkipped++;
          continue;
        }

        const { data: metricRow } = await db
          .from("benchmark_metrics")
          .select("id")
          .eq("metric_key", metricKey)
          .single();

        if (metricRow) {
          await db.from("benchmark_history").upsert({
            metric_id: metricRow.id,
            period_year: reportingYear,
            period_quarter: null,
            percentile_25: (m.percentile_25 as number | null) ?? null,
            percentile_50: (m.percentile_50 ?? m.industry_median) as number | null ?? null,
            percentile_75: (m.percentile_75 as number | null) ?? null,
            percentile_90: (m.percentile_90 as number | null) ?? null,
            mean_value: (m.industry_average as number | null) ?? null,
            sample_size: (m.sample_size as number | null) ?? null,
            source_reference: (extracted.source_reference as string | null) ?? doc.file_name,
            status: "pending",
            version_number: 1,
            is_current: true,
            confidence_score: (m.confidence_score as number | null) ?? null,
            import_job_id: jobId ?? null,
          }, { onConflict: "metric_id,period_year", ignoreDuplicates: false });
        }

        metricsInserted++;
      }

      const scores = metrics
        .map(m => m.confidence_score as number | null)
        .filter((s): s is number => typeof s === "number");
      const avgConfidence = scores.length > 0
        ? scores.reduce((a, b) => a + b, 0) / scores.length : null;

      if (jobId) {
        await db.from("benchmark_import_jobs").update({
          status: metricsInserted > 0 ? "awaiting_approval" : "failed",
          completed_at: new Date().toISOString(),
          processing_time_ms: durationMs,
          records_attempted: metrics.length,
          records_imported: metricsInserted,
          records_skipped: metricsSkipped,
          records_pending: metricsInserted,
          ai_model_used: "claude-opus-4-7",
          ai_prompt_tokens: usage.input_tokens,
          ai_completion_tokens: usage.output_tokens,
          ai_extracted_data: extracted,
          ai_confidence_avg: avgConfidence,
          warning_messages: insertWarnings.length > 0 ? insertWarnings : null,
        }).eq("id", jobId);
      }

      await db.from("documents").update({
        ai_status: "complete",
        last_extraction_job_id: jobId ?? null,
        extraction_metrics_count: metricsInserted,
      }).eq("id", documentId);

      return json({
        success: true,
        jobId,
        metricsInserted,
        metricsSkipped,
        warnings: insertWarnings,
        documentTitle: extracted.document_title,
        transportationMode: transMode,
        reportingYear,
        tokens: {
          input: usage.input_tokens,
          output: usage.output_tokens,
          cacheRead: usage.cache_read_input_tokens ?? 0,
          cacheWrite: usage.cache_creation_input_tokens ?? 0,
        },
        durationMs,
      });

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Extraction failed";
      const durationMs = Date.now() - startMs;

      if (jobId) {
        await db.from("benchmark_import_jobs").update({
          status: "failed",
          completed_at: new Date().toISOString(),
          processing_time_ms: durationMs,
          error_message: message,
        }).eq("id", jobId);
      }

      await db.from("documents").update({ ai_status: "failed" }).eq("id", documentId);
      return json({ success: false, error: "Extraction failed", jobId });
    }

  } catch (err: unknown) {
    console.error("[document-extractor] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
