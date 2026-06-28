/**
 * Server-side event logger for TBHI™ production diagnostics.
 *
 * All writes are fire-and-forget: a logging failure never propagates to the
 * caller. Sensitive fields are stripped before any data is persisted.
 *
 * Never logs: API keys, JWT tokens, Stripe card data, service-role keys,
 * OpenAI/Grok keys, or raw document contents.
 */

import { supabase } from '../lib/supabase';
import { redactSecrets } from './debug';

// ── Types ─────────────────────────────────────────────────────────────────────

export type LogSeverity = 'debug' | 'info' | 'warning' | 'error' | 'critical';

export interface ServerLogPayload {
  module_name:          string;
  event_name:           string;
  severity:             LogSeverity;
  message:              string;
  metadata?:            Record<string, unknown>;
  user_id?:             string;
  organization_id?:     string;
  tenant_id?:           string;
  related_entity_type?: string;
  related_entity_id?:   string;
  request_id?:          string;
  environment?:         string;
}

// ── Secret redaction ──────────────────────────────────────────────────────────

const TOP_LEVEL_STRIP = new Set([
  'api_key', 'apiKey', 'token', 'access_token', 'refresh_token',
  'jwt', 'password', 'secret', 'authorization', 'bearer',
  'stripe_key', 'stripe_secret', 'service_role', 'anon_key',
  'private_key', 'credit_card', 'card_number', 'cvv',
  'openai_key', 'grok_key', 'document_content', 'file_content',
]);

/**
 * Deep-redacts any value whose key matches a sensitive pattern.
 * Exported as the canonical helper for callers that need to sanitize
 * data before passing it to any logging function.
 */
export function redactSensitiveData<T>(data: T): T {
  return redactSecrets(data);
}

function safeMetadata(raw?: Record<string, unknown>): Record<string, unknown> {
  if (!raw) return {};
  const stripped: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!TOP_LEVEL_STRIP.has(k)) stripped[k] = v;
  }
  return redactSecrets(stripped) as Record<string, unknown>;
}

// ── Core insert ───────────────────────────────────────────────────────────────

async function insert(payload: ServerLogPayload): Promise<void> {
  try {
    await supabase.from('server_logs').insert({
      module_name:          payload.module_name,
      event_name:           payload.event_name,
      severity:             payload.severity,
      message:              payload.message,
      metadata_json:        safeMetadata(payload.metadata),
      user_id:              payload.user_id   ?? null,
      organization_id:      payload.organization_id ?? null,
      tenant_id:            payload.tenant_id ?? null,
      related_entity_type:  payload.related_entity_type ?? null,
      related_entity_id:    payload.related_entity_id ?? null,
      request_id:           payload.request_id ?? null,
      environment:          payload.environment ?? (import.meta.env.DEV ? 'development' : 'production'),
    });
  } catch {
    // Intentionally swallowed — logging failures must never bubble up.
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/** Generic server event. Use the typed helpers below for specific modules. */
export async function logServerEvent(payload: ServerLogPayload): Promise<void> {
  await insert(payload);
}

/** Auth events: login, logout, password reset, unauthorized access. */
export async function logSecurityEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'Security', event_name, severity, message, ...opts });
}

/** API integration events: sync, rate limit, key expiry, test runs. */
export async function logApiEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'API Integration', event_name, severity, message, ...opts });
}

/** AI agent events: run start/complete/fail, prompt version, token usage, model errors. */
export async function logAiEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'AI Agent', event_name, severity, message, ...opts });
}

/** Workflow engine events: started/completed/failed/retry. */
export async function logWorkflowEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'Workflow Engine', event_name, severity, message, ...opts });
}

/** Benchmark import events: upload, extraction, approval, rejection, DQ failures. */
export async function logBenchmarkEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'Benchmark Import', event_name, severity, message, ...opts });
}

/** Report engine events: generation start/complete/fail, approval, release. */
export async function logReportEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'Report Engine', event_name, severity, message, ...opts });
}

/** Stripe billing events: checkout, payment, subscription, webhook failures. */
export async function logBillingEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'Stripe Billing', event_name, severity, message, ...opts });
}

/** RBAC events: permission denied, admin access, role changes. */
export async function logRbacEvent(
  event_name: string,
  severity: LogSeverity,
  message: string,
  opts: Omit<ServerLogPayload, 'module_name' | 'event_name' | 'severity' | 'message'> = {}
): Promise<void> {
  await insert({ module_name: 'RBAC', event_name, severity, message, ...opts });
}
