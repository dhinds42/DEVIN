import { useEffect, useRef } from 'react';
import { useAuditLogs, EMPTY_FILTERS, type AuditLog } from './useAuditLogs';
import { debug } from '../utils/debug';

/**
 * Wraps useAuditLogs and emits structured ChangeTracking debug groups for
 * every new change event that arrives — either from the initial fetch or via
 * the realtime subscription.
 *
 * Re-export the same shape as useAuditLogs so callers can switch transparently.
 */
export function useChangeTracking(limit = 50) {
  const result = useAuditLogs(EMPTY_FILTERS, limit);
  const prevCountRef = useRef(0);

  useEffect(() => {
    const { logs, loading } = result;
    if (loading) return;

    const currentCount = logs.length;
    const prevCount = prevCountRef.current;

    if (currentCount === prevCount) return;

    // New entries arrived (prepended at the front by the realtime handler)
    const newCount = currentCount - prevCount;
    if (newCount > 0 && prevCount > 0) {
      const newEntries = logs.slice(0, newCount);
      newEntries.forEach((entry: AuditLog) => {
        debug.group('ChangeTracking', 'Change event detected');
        debug.log('ChangeTracking', `Action: ${entry.action}`);
        debug.log('ChangeTracking', `Entity type: ${entry.entity_type ?? entry.table_name}`);
        debug.log('ChangeTracking', `Entity ID: ${entry.record_id ?? 'n/a'}`);
        debug.log('ChangeTracking', `Changed fields: ${entry.changed_fields?.join(', ') ?? 'none'}`);
        if (entry.old_data) {
          debug.log('ChangeTracking', 'Old value', entry.old_data);
        }
        if (entry.new_data) {
          debug.log('ChangeTracking', 'New value', entry.new_data);
        }
        debug.groupEnd();
      });
    } else if (prevCount === 0 && currentCount > 0) {
      // Initial load
      debug.group('ChangeTracking', `Initial load — ${currentCount} change events`);
      debug.log('ChangeTracking', `Most recent action: ${logs[0]?.action ?? 'n/a'}`);
      debug.log('ChangeTracking', `Most recent entity type: ${logs[0]?.entity_type ?? logs[0]?.table_name ?? 'n/a'}`);
      debug.log('ChangeTracking', `Most recent entity ID: ${logs[0]?.record_id ?? 'n/a'}`);
      debug.groupEnd();
    }

    prevCountRef.current = currentCount;
  }, [result.logs, result.loading]);

  return result;
}
