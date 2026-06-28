import { createContext, useContext, useEffect, useState, useCallback, useMemo, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  category: string;
  roles: string[];
  metadata: Record<string, unknown>;
}

interface ConfigState {
  flags: Record<string, boolean>;
  flagList: FeatureFlag[];
  loading: boolean;
  isEnabled: (key: string) => boolean;
  refresh: () => Promise<void>;
}

const ConfigContext = createContext<ConfigState>({
  flags: {},
  flagList: [],
  loading: true,
  isEnabled: () => true,
  refresh: async () => {},
});

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [flagList, setFlagList] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase.from('feature_flags').select('*').order('category').order('name');
    setFlagList((data ?? []) as FeatureFlag[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const flags = useMemo(() =>
    flagList.reduce<Record<string, boolean>>((acc, f) => {
      acc[f.key] = f.is_enabled;
      return acc;
    }, {}),
    [flagList]
  );

  const isEnabled = useCallback((key: string) => flags[key] ?? true, [flags]);

  const value = useMemo(() => ({ flags, flagList, loading, isEnabled, refresh: load }),
    [flags, flagList, loading, isEnabled, load]);

  return (
    <ConfigContext.Provider value={value}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}

export function useFeatureFlag(key: string): boolean {
  const { isEnabled } = useConfig();
  return isEnabled(key);
}
