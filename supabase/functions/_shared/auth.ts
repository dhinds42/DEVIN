import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

export interface AuthContext {
  userId: string;
  organizationId: string;
  role: string;
  userClient: SupabaseClient;
  adminClient: SupabaseClient;
}

export interface AuthError {
  error: string;
  status: number;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

export function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

/**
 * Validates the JWT in the Authorization header and returns the authenticated
 * user's context. Returns a Response error if auth fails — caller should
 * return it immediately.
 *
 * Never trusts userId or organizationId from the request body.
 */
export async function requireAuth(req: Request): Promise<AuthContext | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonError("Missing or invalid Authorization header", 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: authErr } = await userClient.auth.getUser();
  if (authErr || !user) {
    return jsonError("Unauthorized", 401);
  }

  // Use admin client to read profile (bypasses RLS for the lookup itself,
  // but we're looking up the authenticated user's own row — not cross-tenant)
  const adminClient = createClient(supabaseUrl, serviceKey);

  const { data: profile, error: profileErr } = await adminClient
    .from("profiles")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .single();

  if (profileErr || !profile?.organization_id) {
    return jsonError("User profile not found", 403);
  }

  return {
    userId: user.id,
    organizationId: profile.organization_id,
    role: profile.role ?? "client",
    userClient,
    adminClient,
  };
}

/**
 * Like requireAuth but additionally verifies the caller is admin or consultant.
 */
export async function requireStaff(req: Request): Promise<AuthContext | Response> {
  const ctx = await requireAuth(req);
  if (ctx instanceof Response) return ctx;
  if (!["admin", "consultant"].includes(ctx.role)) {
    return jsonError("Staff access required", 403);
  }
  return ctx;
}

/**
 * Verifies that a given assessmentId belongs to the caller's organization.
 * Returns the assessment row or a Response error.
 */
export async function verifyAssessmentOwnership(
  adminClient: SupabaseClient,
  assessmentId: string,
  organizationId: string,
): Promise<Record<string, unknown> | Response> {
  if (!isUUID(assessmentId)) return jsonError("Invalid assessmentId", 400);

  const { data, error } = await adminClient
    .from("assessments")
    .select("id, organization_id, transportation_mode, overall_score, status, created_at")
    .eq("id", assessmentId)
    .single();

  if (error || !data) return jsonError("Assessment not found", 404);
  if ((data as Record<string, unknown>).organization_id !== organizationId) {
    return jsonError("Access denied", 403);
  }
  return data as Record<string, unknown>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUUID(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}
