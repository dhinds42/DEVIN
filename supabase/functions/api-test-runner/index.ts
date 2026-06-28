import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  // Staff-only: API key testing exposes key material and writes audit records
  const auth = await requireStaff(req);
  if (auth instanceof Response) return auth;
  const { adminClient: admin } = auth;

  try {
    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as {
      api_key_id?: unknown;
      endpoint_path?: unknown;
      http_method?: unknown;
      request_body?: unknown;
      request_params?: unknown;
    };

    const { api_key_id } = body;
    if (!isUUID(api_key_id)) return jsonError("api_key_id must be a valid UUID", 400);

    const endpoint_path = typeof body.endpoint_path === "string" ? body.endpoint_path : "";
    const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
    const http_method = (typeof body.http_method === "string" && ALLOWED_METHODS.has(body.http_method.toUpperCase()))
      ? body.http_method.toUpperCase()
      : "GET";
    const request_body = (body.request_body && typeof body.request_body === "object") ? body.request_body : null;
    const request_params = (body.request_params && typeof body.request_params === "object") ? body.request_params : null;

    // Fetch the full key row — service role only (bypasses RLS to read encrypted key)
    const { data: keyRow, error: keyErr } = await admin
      .from("api_key_manager")
      .select("id, source_name, provider_name, api_key_encrypted, auth_type, base_url, api_version, api_key_location, key_parameter_name, status")
      .eq("id", api_key_id)
      .single();

    if (keyErr || !keyRow) return json({ error: "API key not found" }, 404);

    if (keyRow.status !== "active") {
      return json({ error: `API key is ${keyRow.status}` }, 400);
    }

    const base = keyRow.base_url ?? "";
    let url = base + endpoint_path;

    const headers: Record<string, string> = { "Content-Type": "application/json" };

    if (keyRow.api_key_location === "header") {
      const paramName = keyRow.key_parameter_name ?? "Authorization";
      headers[paramName] = keyRow.auth_type === "bearer"
        ? `Bearer ${keyRow.api_key_encrypted}`
        : keyRow.api_key_encrypted;
    } else if (keyRow.api_key_location === "query") {
      const paramName = keyRow.key_parameter_name ?? "api_key";
      const sep = url.includes("?") ? "&" : "?";
      url += `${sep}${paramName}=${encodeURIComponent(keyRow.api_key_encrypted)}`;
    }

    if (request_params && typeof request_params === "object") {
      const sep = url.includes("?") ? "&" : "?";
      const qs = Object.entries(request_params as Record<string, unknown>)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join("&");
      if (qs) url += sep + qs;
    }

    const startMs = Date.now();
    let testStatus: "passed" | "failed" | "timeout" | "error" = "passed";
    let responseTimeMs: number | null = null;
    let recordsReturned: number | null = null;
    let sampleResponseJson: unknown = null;
    let errorMessage: string | null = null;
    let httpStatusCode: number | null = null;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      const fetchOpts: RequestInit = {
        method: http_method,
        headers,
        signal: controller.signal,
      };
      if (request_body && http_method !== "GET") {
        fetchOpts.body = JSON.stringify(request_body);
      }

      const res = await fetch(url, fetchOpts);
      clearTimeout(timeout);
      responseTimeMs = Date.now() - startMs;
      httpStatusCode = res.status;

      if (res.ok) {
        const contentType = res.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          const responseJson = await res.json();
          const raw = JSON.stringify(responseJson);
          sampleResponseJson = raw.length > 2048 ? JSON.parse(raw.slice(0, 2048) + '"..."}') : responseJson;
          if (Array.isArray(responseJson)) recordsReturned = responseJson.length;
          else if (responseJson?.results) recordsReturned = Array.isArray(responseJson.results) ? responseJson.results.length : null;
          else if (responseJson?.data) recordsReturned = Array.isArray(responseJson.data) ? responseJson.data.length : null;
        } else {
          sampleResponseJson = { content_type: contentType, status: res.status };
        }
        testStatus = "passed";
      } else {
        const text = await res.text().catch(() => "");
        errorMessage = `HTTP ${res.status}: ${text.slice(0, 200)}`;
        testStatus = "failed";
      }
    } catch (fetchErr: unknown) {
      responseTimeMs = Date.now() - startMs;
      if (fetchErr instanceof Error && fetchErr.name === "AbortError") {
        testStatus = "timeout";
        errorMessage = "Connection timed out after 30s";
      } else {
        testStatus = "error";
        errorMessage = fetchErr instanceof Error ? fetchErr.message : "Connection failed";
      }
    }

    const { data: result, error: insertErr } = await admin
      .from("api_test_results")
      .insert({
        api_id: api_key_id,
        source_name: keyRow.source_name,
        test_status: testStatus,
        response_time_ms: responseTimeMs,
        records_returned: recordsReturned,
        sample_response_json: sampleResponseJson ?? undefined,
        error_message: errorMessage,
        tested_by: "edge_function",
      })
      .select("id, test_date")
      .single();

    if (insertErr) {
      console.error("[api-test-runner] Failed to insert test result:", insertErr.message);
    }

    await admin
      .from("api_key_manager")
      .update({
        last_tested: new Date().toISOString(),
        last_test_status: testStatus === "passed" ? "pass" : "fail",
      })
      .eq("id", api_key_id);

    return json({
      test_id: result?.id ?? null,
      source_name: keyRow.source_name,
      provider_name: keyRow.provider_name,
      test_status: testStatus,
      http_status_code: httpStatusCode,
      response_time_ms: responseTimeMs,
      records_returned: recordsReturned,
      sample_response: sampleResponseJson,
      error_message: errorMessage,
      tested_at: result?.test_date ?? new Date().toISOString(),
    });

  } catch (err: unknown) {
    console.error("[api-test-runner] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});
