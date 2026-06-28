import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { requireAuth, isUUID, jsonError } from "../_shared/auth.ts";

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // ── Auth ────────────────────────────────────────────────────────────────────
  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;
  const { userId, organizationId, adminClient: db } = auth;

  try {
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!anthropicKey) return json({ error: "ANTHROPIC_API_KEY not configured" }, 500);

    const anthropic = new Anthropic({ apiKey: anthropicKey });

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as {
      agentId?: unknown;
      promptId?: unknown;
      inputText?: unknown;
      assessmentId?: unknown;
    };

    const { agentId, promptId, inputText, assessmentId } = body;

    if (!isUUID(agentId)) return jsonError("agentId must be a valid UUID", 400);
    if (typeof inputText !== "string" || !inputText.trim()) return jsonError("inputText is required", 400);
    if (assessmentId !== undefined && !isUUID(assessmentId)) return jsonError("assessmentId must be a valid UUID", 400);

    // Verify assessment belongs to caller's org (if provided)
    if (isUUID(assessmentId)) {
      const { data: assessment } = await db
        .from("assessments")
        .select("organization_id")
        .eq("id", assessmentId)
        .single();
      if (!assessment || assessment.organization_id !== organizationId) {
        return jsonError("Assessment not found or access denied", 403);
      }
    }

    // Load agent config
    const { data: agent, error: agentErr } = await db
      .from("ai_agents")
      .select("*")
      .eq("id", agentId)
      .single();
    if (agentErr || !agent) return jsonError("Agent not found", 404);
    if (!agent.is_enabled) return jsonError("Agent is disabled", 400);

    // Load prompt
    let promptText = "{{input}}";
    let resolvedPromptId: string | null = null;
    if (isUUID(promptId)) {
      const { data: prompt } = await db
        .from("ai_prompt_library")
        .select("id, prompt_text")
        .eq("id", promptId)
        .single();
      if (prompt) {
        promptText = prompt.prompt_text;
        resolvedPromptId = prompt.id;
      }
    } else {
      const { data: defaultPrompt } = await db
        .from("ai_prompt_library")
        .select("id, prompt_text")
        .eq("agent_type", agent.agent_type)
        .eq("is_default", true)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      if (defaultPrompt) {
        promptText = defaultPrompt.prompt_text;
        resolvedPromptId = defaultPrompt.id;
      }
    }

    const userContent = promptText.replace("{{input}}", inputText as string);

    await db.from("ai_agents").update({ status: "running" }).eq("id", agentId);

    const { data: runRow } = await db.from("ai_agent_runs").insert({
      agent_id: agentId,
      agent_type: agent.agent_type,
      prompt_id: resolvedPromptId,
      status: "running",
      input_text: inputText,
      model_used: agent.model,
      assessment_id: isUUID(assessmentId) ? assessmentId : null,
      organization_id: organizationId,
      initiated_by: userId,
    }).select("id").single();

    const runId = runRow?.id;
    const startMs = Date.now();

    try {
      const response = await anthropic.messages.create({
        model: agent.model,
        max_tokens: agent.max_tokens,
        thinking: { type: "adaptive" },
        system: [
          {
            type: "text",
            text: agent.system_prompt,
            // @ts-ignore — cache_control is supported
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

      let structuredOutput: unknown = null;
      try {
        const jsonMatch = outputText.match(/```json\n?([\s\S]*?)\n?```/) ??
                          outputText.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
        if (jsonMatch) structuredOutput = JSON.parse(jsonMatch[1] ?? jsonMatch[0]);
      } catch { /* not JSON */ }

      const usage = response.usage as {
        input_tokens: number;
        output_tokens: number;
        cache_read_input_tokens?: number;
        cache_creation_input_tokens?: number;
      };

      if (runId) {
        await db.from("ai_agent_runs").update({
          status: "completed",
          output_text: outputText,
          structured_output: structuredOutput ?? undefined,
          prompt_tokens: usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
          completion_tokens: usage.output_tokens,
          total_tokens: usage.input_tokens + usage.output_tokens,
          duration_ms: durationMs,
        }).eq("id", runId);

        const outputType = (["recommendation", "executive_report"].includes(agent.agent_type) ? "report" :
                            agent.agent_type === "benchmark_extraction" ? "extraction" :
                            agent.agent_type === "document_extraction" ? "extraction" : "analysis") as string;

        await db.from("ai_agent_outputs").insert({
          run_id: runId,
          agent_type: agent.agent_type,
          output_type: outputType,
          title: `${agent.display_name} — ${new Date().toLocaleDateString()}`,
          content: outputText,
          structured_data: structuredOutput ?? undefined,
          assessment_id: isUUID(assessmentId) ? assessmentId : null,
          organization_id: organizationId,
        });
      }

      const newTotal = (agent.total_runs ?? 0) + 1;
      const prevAvg = agent.avg_duration_ms ?? durationMs;
      const newAvg = Math.round((prevAvg * (newTotal - 1) + durationMs) / newTotal);
      await db.from("ai_agents").update({
        status: "idle",
        last_run_at: new Date().toISOString(),
        total_runs: newTotal,
        avg_duration_ms: newAvg,
      }).eq("id", agentId);

      return json({
        success: true,
        runId,
        output: outputText,
        structuredOutput,
        tokens: {
          input: usage.input_tokens,
          output: usage.output_tokens,
          cacheRead: usage.cache_read_input_tokens ?? 0,
          cacheWrite: usage.cache_creation_input_tokens ?? 0,
        },
        durationMs,
      });

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "AI execution failed";
      const durationMs = Date.now() - startMs;

      if (runId) {
        await db.from("ai_agent_runs").update({
          status: "failed",
          error_message: message,
          duration_ms: durationMs,
        }).eq("id", runId);
      }

      await db.from("ai_agents").update({ status: "error" }).eq("id", agentId);
      return json({ success: false, error: message, runId }, 200);
    }

  } catch (err: unknown) {
    console.error("[agent-runner] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
