import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { logBillingEvent } from '../utils/serverLogger';
import { buildCacheKey, fetchWithCache } from '../lib/queryCache';

export interface PaymentProduct {
  id: string;
  name: string;
  product_name: string | null;
  slug: string;
  product_type: 'one_time' | 'subscription';
  billing_type: string;
  stripe_product_id: string | null;
  stripe_price_id: string | null;
  amount_cents: number;
  currency: string;
  billing_interval: string | null;
  description: string | null;
  features: string[];
  included_features: IncludedFeature[];
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  highlight_badge: string | null;
  assessment_limit: number | null;
  monitoring_months: number | null;
  tier: string | null;
}

export interface IncludedFeature {
  label: string;
  included: boolean;
  highlight: boolean;
}

export interface PaymentIntent {
  id: string;
  organization_id: string | null;
  profile_id: string | null;
  product_id: string;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
  amount_cents: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled' | 'refunded';
  metadata: Record<string, unknown>;
  assessment_id: string | null;
  portal_unlocked_at: string | null;
  consultant_notified_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface CheckoutResult {
  mode: 'stripe' | 'simulated';
  checkoutUrl?: string;
  sessionId?: string;
  paymentIntentId?: string;
  simulatedSuccessUrl?: string;
  message?: string;
  error?: string;
}

export function usePaymentProducts() {
  const [products, setProducts] = useState<PaymentProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cacheKey = buildCacheKey('billing_products', { is_active: true, _order: 'sort_order' });
      const data = await fetchWithCache<PaymentProduct[]>(cacheKey, async () => {
        const { data: rows, error: err } = await supabase
          .from('billing_products')
          .select('*')
          .eq('is_active', true)
          .order('sort_order');
        if (err) throw new Error(err.message);
        return (rows ?? []) as PaymentProduct[];
      }, 5 * 60_000); // 5 min — product list rarely changes
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { products, loading, error, refresh: load };
}

export function usePaymentIntent(intentId: string | null) {
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [loading, setLoading] = useState(!!intentId);

  useEffect(() => {
    if (!intentId) { setLoading(false); return; }
    setLoading(true);
    supabase.from('payment_intents').select('*').eq('id', intentId).single()
      .then(({ data }) => { setIntent(data as PaymentIntent | null); setLoading(false); });
  }, [intentId]);

  const poll = useCallback(async () => {
    if (!intentId) return null;
    const { data } = await supabase.from('payment_intents').select('*').eq('id', intentId).single();
    setIntent(data as PaymentIntent | null);
    return data as PaymentIntent | null;
  }, [intentId]);

  return { intent, loading, poll };
}

export function useCheckout() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = useCallback(async (params: {
    productId: string;
    organizationId: string;
    profileId: string;
    organizationName?: string;
    customerEmail?: string;
  }): Promise<CheckoutResult> => {
    setLoading(true);
    setError(null);
    logBillingEvent('checkout_started', 'info', `Checkout started for product ${params.productId}`, {
      organization_id: params.organizationId,
      metadata: { productId: params.productId, profileId: params.profileId },
    });
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('stripe-checkout', { body: params });
      if (fnErr) {
        setError(fnErr.message);
        logBillingEvent('checkout_failed', 'error', `Stripe checkout invocation failed: ${fnErr.message}`, {
          organization_id: params.organizationId,
          metadata: { productId: params.productId },
        });
        return { mode: 'simulated', error: fnErr.message };
      }
      const result = data as CheckoutResult;
      if (result.error) {
        setError(result.error);
        logBillingEvent('checkout_failed', 'error', `Checkout returned error: ${result.error}`, {
          organization_id: params.organizationId,
          metadata: { productId: params.productId },
        });
        return result;
      }

      if (result.mode === 'stripe' && result.checkoutUrl) {
        logBillingEvent('checkout_success', 'info', `Stripe checkout session created`, {
          organization_id: params.organizationId,
          metadata: { productId: params.productId, sessionId: result.sessionId },
        });
        window.location.href = result.checkoutUrl;
      } else {
        logBillingEvent('checkout_success', 'info', `Simulated checkout initiated`, {
          organization_id: params.organizationId,
          metadata: { productId: params.productId, mode: result.mode },
        });
      }
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed';
      setError(msg);
      logBillingEvent('checkout_failed', 'error', `Checkout exception: ${msg}`, {
        organization_id: params.organizationId,
        metadata: { productId: params.productId },
      });
      return { mode: 'simulated', error: msg };
    } finally {
      setLoading(false);
    }
  }, []);

  // Simulate a successful payment — ONLY available in development builds.
  // Calls the authenticated simulate_success action (never the webhook endpoint).
  // In production this always returns a no-op so payment state can never be
  // manipulated without a real Stripe confirmation.
  const simulateSuccess = useCallback(async (paymentIntentId: string) => {
    if (!import.meta.env.DEV) {
      console.warn('simulateSuccess is disabled in production');
      return { success: false };
    }
    setLoading(true);
    const { data, error: fnErr } = await supabase.functions.invoke('stripe-checkout', {
      body: { action: 'simulate_success', paymentIntentId },
    });
    setLoading(false);
    if (fnErr) return { success: false, error: fnErr.message };
    return (data as { success?: boolean }) ?? { success: false };
  }, []);

  return { startCheckout, simulateSuccess, loading, error };
}
