import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Organization } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { buildCacheKey, fetchWithCache } from '../lib/queryCache';

export function useOrganization() {
  const { profile } = useAuth();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrganization = useCallback(async () => {
    if (!profile?.organization_id) {
      setOrganization(null);
      setLoading(false);
      return;
    }

    const cacheKey = buildCacheKey('organizations', { id: profile.organization_id });
    try {
      const data = await fetchWithCache<Organization | null>(cacheKey, async () => {
        const { data: row, error } = await supabase
          .from('organizations')
          .select('*')
          .eq('id', profile.organization_id)
          .single();
        if (error) return null;
        return row as Organization;
      }, 2 * 60_000); // 2 min — org data changes infrequently
      setOrganization(data);
    } catch {
      setOrganization(null);
    }
    setLoading(false);
  }, [profile?.organization_id]);

  useEffect(() => {
    fetchOrganization();
  }, [fetchOrganization]);

  return { organization, loading, refetch: fetchOrganization };
}
