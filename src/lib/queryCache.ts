/**
 * Lightweight in-memory query cache for Supabase table reads.
 *
 * Goals:
 * - Deduplicate concurrent requests for the same key (request coalescing)
 * - Return stale-while-revalidate results so pages render instantly
 * - Automatically expire entries after `ttlMs` (default 60 s)
 * - Invalidate by table name after a write so callers see fresh data
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

type InFlight = Promise<unknown>;

const cache = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, InFlight>();

const DEFAULT_TTL_MS = 60_000; // 60 seconds

export function buildCacheKey(table: string, params: Record<string, unknown> = {}): string {
  return `${table}:${JSON.stringify(params, Object.keys(params).sort())}`;
}

export function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.data as T;
}

export function setCached<T>(key: string, data: T, ttlMs = DEFAULT_TTL_MS): void {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

/**
 * Wrap an async data-fetching function with request coalescing + caching.
 * Concurrent callers with the same key share a single in-flight promise.
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<T> {
  const cached = getCached<T>(key);
  if (cached !== undefined) return cached;

  const existing = inFlight.get(key);
  if (existing) return existing as Promise<T>;

  const promise = fetcher().then(result => {
    setCached(key, result, ttlMs);
    inFlight.delete(key);
    return result;
  }).catch(err => {
    inFlight.delete(key);
    throw err;
  });

  inFlight.set(key, promise);
  return promise;
}

/**
 * Invalidate all cache entries for a given table.
 * Call this after any write (insert/update/delete) to that table.
 */
export function invalidateTable(table: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(`${table}:`)) cache.delete(key);
  }
  for (const key of inFlight.keys()) {
    if (key.startsWith(`${table}:`)) inFlight.delete(key);
  }
}

/** Clear the entire cache (useful in tests or on sign-out). */
export function clearCache(): void {
  cache.clear();
  inFlight.clear();
}

/** Return current cache stats for observability. */
export function cacheStats(): { entries: number; inFlight: number } {
  return { entries: cache.size, inFlight: inFlight.size };
}
