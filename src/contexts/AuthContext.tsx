import {
  createContext, useContext, useEffect, useState, useCallback, useRef,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import type { Profile, UserRole } from '../types';
import type { User, Session } from '@supabase/supabase-js';
import { logSecurityEvent } from '../utils/serverLogger';
import { clearCache } from '../lib/queryCache';

// ── Types ─────────────────────────────────────────────────────────────────────

interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
}

interface AuthContextType extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, firstName: string, lastName: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  role: UserRole | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ── Helpers ───────────────────────────────────────────────────────────────────

async function loadProfile(userId: string): Promise<Profile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No row — create one
        const { data: userData } = await supabase.auth.getUser();
        const email = userData?.user?.email ?? '';
        const { data: created } = await supabase
          .from('profiles')
          .upsert(
            { user_id: userId, role: 'client' as UserRole, first_name: '', last_name: '', email, status: 'active' },
            { onConflict: 'user_id' }
          )
          .select('*')
          .single();
        return created as Profile | null;
      }
      console.error('[Auth] loadProfile:', error.message);
      return null;
    }
    return data as Profile;
  } catch {
    return null;
  }
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null, profile: null, session: null, loading: true,
  });

  // Resolvers waiting for the next auth state to settle
  const pendingResolvers = useRef<Array<() => void>>([]);

  const settle = useCallback((user: User | null, profile: Profile | null, session: Session | null) => {
    setState({ user, profile, session, loading: false });
    // Unblock any awaiting signIn() callers
    const resolvers = pendingResolvers.current.splice(0);
    resolvers.forEach(r => r());
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Initial session check
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return;
      if (!session?.user) {
        settle(null, null, null);
        return;
      }
      const profile = await loadProfile(session.user.id);
      if (!cancelled) settle(session.user, profile, session);
    });

    // Auth state changes (sign-in, sign-out, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (cancelled) return;

      if (event === 'SIGNED_OUT') {
        clearCache(); // flush all cached queries on logout
        settle(null, null, null);
        return;
      }

      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') && session?.user) {
        setState(s => ({ ...s, loading: true }));
        const profile = await loadProfile(session.user.id);
        if (!cancelled) settle(session.user, profile, session);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [settle]);

  // signIn resolves only after onAuthStateChange has settled (profile loaded)
  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      logSecurityEvent('login_failure', 'warning', `Login failed for ${email}: ${error.message}`, {
        metadata: { email_domain: email.split('@')[1] ?? 'unknown', error_code: error.status },
      });
      throw error;
    }
    // Wait for onAuthStateChange → settle to fire
    await new Promise<void>(resolve => {
      pendingResolvers.current.push(resolve);
    });
    logSecurityEvent('login_success', 'info', `Successful login`, {
      metadata: { email_domain: email.split('@')[1] ?? 'unknown' },
    });
  }, []);

  const signUp = useCallback(async (email: string, password: string, firstName: string, lastName: string) => {
    const { error } = await supabase.auth.signUp({
      email, password, options: { data: { first_name: firstName, last_name: lastName } },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    logSecurityEvent('logout', 'info', 'User signed out', {
      user_id: user?.id,
    });
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      logSecurityEvent('password_reset_failed', 'warning', `Password reset failed for ${email}`);
      throw error;
    }
    logSecurityEvent('password_reset_request', 'info', `Password reset requested`, {
      metadata: { email_domain: email.split('@')[1] ?? 'unknown' },
    });
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const profile = await loadProfile(user.id);
    setState(s => ({ ...s, profile }));
  }, []);

  return (
    <AuthContext.Provider value={{
      ...state,
      signIn, signUp, signOut, resetPassword, updatePassword, refreshProfile,
      role: state.profile?.role ?? null,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
