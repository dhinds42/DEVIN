/**
 * Unified development debug utility for the TBHI™ platform.
 *
 * Gate logic (applied in order):
 *  1. In production (import.meta.env.DEV === false): all methods are no-ops
 *     UNLESS an admin has explicitly enabled debug_mode via the Admin Settings UI.
 *     Even then, sensitive field values are always redacted — secrets never reach
 *     the console regardless of the toggle.
 *  2. In development: all methods are active automatically.
 *
 * Call `setRuntimeDebugEnabled(true)` (used by useDebugSettings) to enable
 * admin-level diagnostics in a production build.
 */

// ── Module registry ────────────────────────────────────────────────────────────

export type DebugModule =
  | 'Auth'
  | 'RBAC'
  | 'AuditLogs'
  | 'VersionHistory'
  | 'ChangeTracking'
  | 'SecurityModule'
  | 'API'
  | 'Supabase'
  | 'Benchmark'
  | 'Reports'
  | 'Workflow';

// ── Per-module colour palette (CSS colour strings) ────────────────────────────

const MODULE_COLORS: Record<DebugModule, string> = {
  Auth:            '#6366f1',
  RBAC:            '#0ea5e9',
  AuditLogs:       '#10b981',
  VersionHistory:  '#14b8a6',
  ChangeTracking:  '#84cc16',
  SecurityModule:  '#f43f5e',
  API:             '#f97316',
  Supabase:        '#3ecf8e',
  Benchmark:       '#8b5cf6',
  Reports:         '#06b6d4',
  Workflow:        '#eab308',
};

// ── Secret redaction ──────────────────────────────────────────────────────────

const SECRET_PATTERNS = [
  /key/i,
  /token/i,
  /secret/i,
  /password/i,
  /credential/i,
  /auth/i,
  /bearer/i,
  /jwt/i,
  /stripe/i,
  /openai/i,
  /grok/i,
  /anthropic/i,
  /service_role/i,
  /anon_key/i,
  /api_key/i,
  /access_key/i,
  /private/i,
];

/**
 * Recursively walk a plain value and redact any string values whose
 * parent key matches a secret pattern. Returns a deep-cloned safe copy.
 */
export function redactSecrets<T>(data: T, parentKey = ''): T {
  if (data === null || data === undefined) return data;

  if (Array.isArray(data)) {
    return data.map(item => redactSecrets(item, parentKey)) as unknown as T;
  }

  if (typeof data === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      const isSensitiveKey = SECRET_PATTERNS.some(p => p.test(key));
      if (isSensitiveKey && typeof value === 'string' && value.length > 0) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = redactSecrets(value, key);
      }
    }
    return result as unknown as T;
  }

  if (typeof data === 'string') {
    const isSensitiveParent = SECRET_PATTERNS.some(p => p.test(parentKey));
    if (isSensitiveParent && data.length > 0) return '[REDACTED]' as unknown as T;
  }

  return data;
}

// ── Runtime toggle ────────────────────────────────────────────────────────────

const DEV = import.meta.env.DEV;

/**
 * Whether admin debug mode is currently enabled at runtime.
 * Mutated by `setRuntimeDebugEnabled` which is called by `useDebugSettings`.
 */
let _runtimeEnabled = false;

/**
 * Called by `useDebugSettings` when the admin toggles Debug Mode.
 * In development this is a no-op (dev logging is always on).
 * In production this gates whether any console output is produced.
 */
export function setRuntimeDebugEnabled(enabled: boolean): void {
  _runtimeEnabled = enabled;
}

/** Returns true when logging should be active. */
function isActive(): boolean {
  return DEV || _runtimeEnabled;
}

// ── Internal helpers ──────────────────────────────────────────────────────────

function moduleTag(module: DebugModule): string {
  return `[${module}]`;
}

function tagStyle(module: DebugModule): string {
  return `color: ${MODULE_COLORS[module]}; font-weight: 600;`;
}

const RESET_STYLE = 'color: inherit; font-weight: normal;';

// ── Public API ────────────────────────────────────────────────────────────────

function log(module: DebugModule, message: string, data?: unknown): void {
  if (!isActive()) return;
  const safe = data !== undefined ? redactSecrets(data) : undefined;
  if (safe !== undefined) {
    console.log(`%c${moduleTag(module)}%c ${message}`, tagStyle(module), RESET_STYLE, safe);
  } else {
    console.log(`%c${moduleTag(module)}%c ${message}`, tagStyle(module), RESET_STYLE);
  }
}

function error(module: DebugModule, message: string, err?: unknown): void {
  if (!isActive()) return;
  const safe = err !== undefined ? redactSecrets(err) : undefined;
  if (safe !== undefined) {
    console.error(`%c${moduleTag(module)}%c ${message}`, tagStyle(module), RESET_STYLE, safe);
  } else {
    console.error(`%c${moduleTag(module)}%c ${message}`, tagStyle(module), RESET_STYLE);
  }
}

function warn(module: DebugModule, message: string, data?: unknown): void {
  if (!isActive()) return;
  const safe = data !== undefined ? redactSecrets(data) : undefined;
  if (safe !== undefined) {
    console.warn(`%c${moduleTag(module)}%c ${message}`, tagStyle(module), RESET_STYLE, safe);
  } else {
    console.warn(`%c${moduleTag(module)}%c ${message}`, tagStyle(module), RESET_STYLE);
  }
}

function group(module: DebugModule, label: string, data?: unknown): void {
  if (!isActive()) return;
  const safe = data !== undefined ? redactSecrets(data) : undefined;
  if (safe !== undefined) {
    console.groupCollapsed(`%c${moduleTag(module)}%c ${label}`, tagStyle(module), RESET_STYLE, safe);
  } else {
    console.groupCollapsed(`%c${moduleTag(module)}%c ${label}`, tagStyle(module), RESET_STYLE);
  }
}

function groupEnd(): void {
  if (!isActive()) return;
  console.groupEnd();
}

export const debug = {
  log,
  error,
  warn,
  group,
  groupEnd,
} as const;
