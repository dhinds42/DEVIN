import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface BillingProduct {
  id: string;
  name: string;
  slug: string;
  product_type: 'one_time' | 'subscription';
  stripe_product_id: string | null;
  stripe_price_id: string | null;
  amount_cents: number;
  currency: string;
  billing_interval: string | null;
  description: string | null;
  features: string[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BillingSubscription {
  id: string;
  organization_id: string;
  product_id: string;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  trial_end: string | null;
  cancel_at: string | null;
  cancelled_at: string | null;
  amount_cents: number;
  currency: string;
  billing_interval: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  product?: BillingProduct;
  organization_name?: string;
}

export interface BillingInvoice {
  id: string;
  organization_id: string;
  product_id: string | null;
  subscription_id: string | null;
  stripe_invoice_id: string | null;
  invoice_number: string | null;
  status: string;
  amount_cents: number;
  amount_paid_cents: number;
  currency: string;
  description: string | null;
  due_date: string | null;
  paid_at: string | null;
  invoice_pdf_url: string | null;
  line_items: unknown[];
  notes: string | null;
  created_at: string;
  updated_at: string;
  organization_name?: string;
  product_name?: string;
}

export function useBilling(organizationId: string | null) {
  const [products, setProducts] = useState<BillingProduct[]>([]);
  const [subscriptions, setSubscriptions] = useState<BillingSubscription[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [pRes, sRes, iRes] = await Promise.all([
      supabase.from('billing_products').select('*').order('sort_order'),
      organizationId
        ? supabase.from('billing_subscriptions')
            .select('*, billing_products(name,slug,product_type)')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      organizationId
        ? supabase.from('billing_invoices')
            .select('*, billing_products(name)')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);
    setProducts((pRes.data ?? []) as BillingProduct[]);
    setSubscriptions(((sRes.data ?? []) as Record<string, unknown>[]).map(s => ({
      ...s,
      product: s.billing_products as BillingProduct,
    })) as BillingSubscription[]);
    setInvoices(((iRes.data ?? []) as Record<string, unknown>[]).map(i => ({
      ...i,
      product_name: (i.billing_products as Record<string, unknown> | null)?.name as string,
    })) as BillingInvoice[]);
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { load(); }, [load]);

  const createSubscription = useCallback(async (sub: Omit<BillingSubscription, 'id' | 'created_at' | 'updated_at' | 'product' | 'organization_name'>) => {
    setSaving(true);
    const { error } = await supabase.from('billing_subscriptions').insert(sub);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const updateSubscription = useCallback(async (id: string, updates: Partial<BillingSubscription>) => {
    setSaving(true);
    const { error } = await supabase.from('billing_subscriptions').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const createInvoice = useCallback(async (inv: Omit<BillingInvoice, 'id' | 'created_at' | 'updated_at' | 'organization_name' | 'product_name'>) => {
    setSaving(true);
    const { error } = await supabase.from('billing_invoices').insert(inv);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const updateInvoice = useCallback(async (id: string, updates: Partial<BillingInvoice>) => {
    setSaving(true);
    const { error } = await supabase.from('billing_invoices').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const updateProduct = useCallback(async (id: string, updates: Partial<BillingProduct>) => {
    setSaving(true);
    const { error } = await supabase.from('billing_products').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  return {
    products, subscriptions, invoices,
    loading, saving,
    createSubscription, updateSubscription,
    createInvoice, updateInvoice, updateProduct,
    refresh: load,
  };
}

export function useBillingAdmin() {
  const [products, setProducts] = useState<BillingProduct[]>([]);
  const [subscriptions, setSubscriptions] = useState<(BillingSubscription & { org_name?: string })[]>([]);
  const [invoices, setInvoices] = useState<(BillingInvoice & { org_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [pRes, sRes, iRes] = await Promise.all([
      supabase.from('billing_products').select('*').order('sort_order'),
      supabase.from('billing_subscriptions')
        .select('*, billing_products(name,product_type,amount_cents), organizations(name)')
        .order('created_at', { ascending: false }),
      supabase.from('billing_invoices')
        .select('*, billing_products(name), organizations(name)')
        .order('created_at', { ascending: false }),
    ]);
    setProducts((pRes.data ?? []) as BillingProduct[]);
    setSubscriptions(((sRes.data ?? []) as Record<string, unknown>[]).map(s => ({
      ...s,
      product: s.billing_products,
      org_name: (s.organizations as Record<string, unknown> | null)?.name as string,
    })) as (BillingSubscription & { org_name?: string })[]);
    setInvoices(((iRes.data ?? []) as Record<string, unknown>[]).map(i => ({
      ...i,
      product_name: (i.billing_products as Record<string, unknown> | null)?.name as string,
      org_name: (i.organizations as Record<string, unknown> | null)?.name as string,
    })) as (BillingInvoice & { org_name?: string })[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { products, subscriptions, invoices, loading, refresh: load };
}
