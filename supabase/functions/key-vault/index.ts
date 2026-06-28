import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  // Only POST allowed
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  // Require Authorization header (JWT from authenticated user)
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Missing Authorization header" }, 401);

  // Create user-context client to validate JWT + check admin role
  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error: authErr } = await userClient.auth.getUser();
  if (authErr || !user) return json({ error: "Unauthorized" }, 401);

  // Check admin role via profiles table
  const { data: profile } = await userClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    return json({ error: "Admin access required" }, 403);
  }

  // Service-role client for privileged operations
  const adminClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let body: { operation: string; keyId?: string; plainKey?: string; payload?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const { operation, keyId, plainKey, payload } = body;

  // ── Operations ────────────────────────────────────────────────────────────

  switch (operation) {
    // Store (encrypt) a new key
    case "store": {
      if (!keyId || !plainKey) return json({ error: "keyId and plainKey required" }, 400);
      const { error } = await adminClient.rpc("store_api_key", {
        p_key_id: keyId,
        p_plain_key: plainKey,
      });
      if (error) return json({ error: error.message }, 500);
      return json({ success: true, message: "Key encrypted and stored." });
    }

    // Create a new row and immediately encrypt the key
    case "create": {
      if (!plainKey || !payload) return json({ error: "plainKey and payload required" }, 400);
      const { data: row, error: insertErr } = await adminClient
        .from("api_key_manager")
        .insert({
          ...payload,
          api_key_encrypted: null,
          key_hint: plainKey.length >= 4 ? plainKey.slice(-4) : "****",
        })
        .select("id")
        .single();
      if (insertErr || !row) return json({ error: insertErr?.message ?? "Insert failed" }, 500);

      const { error: encErr } = await adminClient.rpc("store_api_key", {
        p_key_id: row.id,
        p_plain_key: plainKey,
      });
      if (encErr) {
        // Rollback: delete the row
        await adminClient.from("api_key_manager").delete().eq("id", row.id);
        return json({ error: encErr.message }, 500);
      }
      return json({ success: true, keyId: row.id });
    }

    // Test a key: retrieve & make a lightweight HEAD request to base_url
    case "test": {
      if (!keyId) return json({ error: "keyId required" }, 400);

      // Fetch the source row (safe view)
      const { data: keyRow } = await adminClient
        .from("api_key_manager_safe")
        .select("*")
        .eq("id", keyId)
        .single();
      if (!keyRow) return json({ error: "Key not found" }, 404);

      // Decrypt
      const { data: plainDecrypted, error: decErr } = await adminClient.rpc("retrieve_api_key", { p_key_id: keyId });
      if (decErr) return json({ error: "Decryption failed: " + decErr.message }, 500);

      const start = Date.now();
      let testStatus: "pass" | "fail" | "timeout" = "fail";
      let testMessage = "Connection failed";

      try {
        const url = keyRow.base_url ?? "https://httpbin.org/get";
        const headerName = keyRow.key_parameter_name ?? "X-API-Key";
        const loc = keyRow.api_key_location ?? "header";

        const testUrl = loc === "query" ? `${url}?${headerName}=${plainDecrypted}` : url;
        const headers: Record<string, string> = loc === "header" && plainDecrypted
          ? { [headerName]: plainDecrypted as string }
          : {};

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const resp = await fetch(testUrl, { method: "GET", headers, signal: controller.signal });
        clearTimeout(timer);

        if (resp.status < 500) {
          testStatus = "pass";
          testMessage = `HTTP ${resp.status} (${Date.now() - start}ms)`;
        } else {
          testMessage = `HTTP ${resp.status} — server error`;
        }
      } catch (e: unknown) {
        if (e instanceof Error && e.name === "AbortError") {
          testStatus = "timeout";
          testMessage = "Connection timed out after 8s";
        } else {
          testMessage = e instanceof Error ? e.message : "Unknown error";
        }
      }

      // Record result
      await adminClient.rpc("record_key_test", {
        p_key_id: keyId,
        p_status: testStatus,
        p_message: testMessage,
      });

      return json({ success: true, status: testStatus, message: testMessage, durationMs: Date.now() - start });
    }

    // Rotate: accept new plain key, re-encrypt, update rotation metadata
    case "rotate": {
      if (!keyId || !plainKey) return json({ error: "keyId and plainKey required" }, 400);
      const { error: encErr } = await adminClient.rpc("store_api_key", {
        p_key_id: keyId,
        p_plain_key: plainKey,
      });
      if (encErr) return json({ error: encErr.message }, 500);

      await adminClient
        .from("api_key_manager")
        .update({
          last_rotated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", keyId);

      return json({ success: true, message: "Key rotated successfully." });
    }

    // Revoke a key
    case "revoke": {
      if (!keyId) return json({ error: "keyId required" }, 400);
      const { error } = await adminClient
        .from("api_key_manager")
        .update({ status: "revoked", updated_at: new Date().toISOString() })
        .eq("id", keyId);
      if (error) return json({ error: error.message }, 500);
      return json({ success: true, message: "Key revoked." });
    }

    // Increment usage counter
    case "increment_usage": {
      if (!keyId) return json({ error: "keyId required" }, 400);
      await adminClient.rpc("record_key_test", { p_key_id: keyId, p_status: "pass" });
      return json({ success: true });
    }

    default:
      return json({ error: `Unknown operation: ${operation}` }, 400);
  }
});
