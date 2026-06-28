import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { setRuntimeDebugEnabled } from '../utils/debug';

const SETTING_KEY = 'debug_mode';

export interface DebugSettingsState {
  debugEnabled: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  setDebugEnabled: (value: boolean) => Promise<void>;
}

export function useDebugSettings(): DebugSettingsState {
  const [debugEnabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', SETTING_KEY)
      .maybeSingle();

    if (err) {
      setError(err.message);
    } else {
      const enabled = data?.value === true || data?.value === 'true';
      setEnabled(enabled);
      setRuntimeDebugEnabled(enabled);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const setDebugEnabled = useCallback(async (value: boolean) => {
    setSaving(true);
    setError(null);
    const { error: err } = await supabase
      .from('system_settings')
      .update({ value: value, updated_at: new Date().toISOString() })
      .eq('key', SETTING_KEY);

    if (err) {
      setError(err.message);
    } else {
      setEnabled(value);
      setRuntimeDebugEnabled(value);
    }
    setSaving(false);
  }, []);

  return { debugEnabled, loading, saving, error, setDebugEnabled };
}
