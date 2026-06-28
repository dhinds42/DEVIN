import { debug, type DebugModule } from './debug';

/**
 * Returns a `wrap` helper bound to a specific debug module.
 * Use it to time any async operation and emit structured start/end/error logs.
 *
 * Usage:
 *   const { wrap } = createDebugHook('AuditLogs');
 *   const data = await wrap('Fetch Audit Logs', () => supabase.from(...).select());
 *
 * Console output (DEV only):
 *   [AuditLogs] Fetch Audit Logs → start
 *   [AuditLogs] Fetch Audit Logs → end (12.41ms)
 */
export function createDebugHook(module: DebugModule) {
  /**
   * Execute `fn`, emitting start / end / error timing logs via the unified
   * debug utility.  In production all logs are silently skipped by debug.ts.
   *
   * The function always re-throws any error so caller error-handling is
   * unaffected.
   */
  async function wrap<T>(label: string, fn: () => Promise<T>): Promise<T> {
    debug.log(module, `${label} → start`);
    const t0 = performance.now();
    try {
      const result = await fn();
      const ms = (performance.now() - t0).toFixed(2);
      debug.log(module, `${label} → end (${ms}ms)`);
      return result;
    } catch (err) {
      const ms = (performance.now() - t0).toFixed(2);
      debug.error(module, `${label} → error (${ms}ms)`, err);
      throw err;
    }
  }

  /**
   * Time a realtime subscription from setup call to first SUBSCRIBED callback.
   * Returns a cleanup function that removes the channel.
   *
   * Usage:
   *   const { channel, cleanup } = wrapSubscription('Subscribe Audit Logs', () => {
   *     return supabase.channel('...').on(...).on(...);
   *   });
   *   channel.subscribe((status, err) => { ... });
   */
  function startSubscriptionTimer(label: string): { markConnected: () => void; markError: (err?: Error) => void } {
    const t0 = performance.now();
    debug.log(module, `${label} → start`);
    return {
      markConnected: () => {
        const ms = (performance.now() - t0).toFixed(2);
        debug.log(module, `${label} → end (${ms}ms)`);
      },
      markError: (err?: Error) => {
        const ms = (performance.now() - t0).toFixed(2);
        debug.error(module, `${label} → error (${ms}ms)`, err?.message ?? 'unknown');
      },
    };
  }

  return { wrap, startSubscriptionTimer };
}
