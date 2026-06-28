import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard, FileText, TrendingUp, CheckCircle,
  Clock, ExternalLink, AlertCircle, ShoppingCart,
  X, Save, GitBranch, Webhook, CheckCircle2,
  ChevronDown, ChevronUp, Database,
} from 'lucide-react';
import { useBillingAdmin } from '../../hooks/useBilling';
import { usePaymentProducts } from '../../hooks/usePayments';
import { PaymentProductRenderer } from '../../components/payments/PaymentProductRenderer';
import { supabase } from '../../lib/supabase';
import type { BillingProduct } from '../../hooks/useBilling';

const STATUS_CLS: Record<string, string> = {
  active:    'text-emerald-700 bg-emerald-50 border-emerald-200',
  trialing:  'text-blue-700 bg-blue-50 border-blue-200',
  past_due:  'text-red-700 bg-red-50 border-red-200',
  cancelled: 'text-slate-500 bg-slate-50 border-slate-200',
  unpaid:    'text-red-700 bg-red-50 border-red-200',
  paused:    'text-amber-700 bg-amber-50 border-amber-200',
  draft:     'text-slate-500 bg-slate-50 border-slate-200',
  open:      'text-amber-700 bg-amber-50 border-amber-200',
  paid:      'text-emerald-700 bg-emerald-50 border-emerald-200',
  void:      'text-slate-400 bg-slate-50 border-slate-200',
};

function fmt(cents: number, currency = 'usd') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: 0 }).format(cents / 100);
}

function fmtDate(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function scfg(status: string) { return STATUS_CLS[status] ?? STATUS_CLS.active; }

// ── Billing Workflow types & hook ─────────────────────────────

interface BillingWorkflow {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  trigger_type: string;
  trigger_config: Record<string, unknown>;
  workflow_json: { steps: WorkflowStep[] } | null;
  is_active: boolean;
  run_count: number;
  last_run_at: string | null;
  last_run_status: string | null;
}

interface WorkflowStep {
  id: string;
  name: string;
  type: string;
  description?: string;
  table?: string;
  condition?: string;
}

function useBillingWorkflows() {
  const [workflows, setWorkflows] = useState<BillingWorkflow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('workflow_definitions')
      .select('id,name,slug,category,description,trigger_type,trigger_config,workflow_json,is_active,run_count,last_run_at,last_run_status')
      .eq('category', 'Billing')
      .order('name');
    setWorkflows((data ?? []) as BillingWorkflow[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  return { workflows, loading };
}

// ── Workflow card ─────────────────────────────────────────────

function WorkflowCard({ wf }: { wf: BillingWorkflow }) {
  const [open, setOpen] = useState(false);
  const steps = wf.workflow_json?.steps ?? [];

  const EVENT_COLOR: Record<string, string> = {
    'checkout.session.completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'invoice.payment_succeeded':  'bg-blue-50 text-blue-700 border-blue-200',
    'invoice.payment_failed':     'bg-red-50 text-red-700 border-red-200',
    'customer.subscription.deleted': 'bg-amber-50 text-amber-700 border-amber-200',
  };

  const event = wf.trigger_config.event as string ?? wf.trigger_type;
  const eventColor = EVENT_COLOR[event] ?? 'bg-navy-50 text-navy-600 border-navy-200';

  return (
    <div className="card overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${wf.is_active ? 'bg-emerald-50' : 'bg-navy-50'}`}>
              <Webhook size={16} className={wf.is_active ? 'text-emerald-600' : 'text-navy-400'} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-navy-900">{wf.name}</h3>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${wf.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-navy-50 text-navy-500 border-navy-200'}`}>
                  {wf.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-navy-500 mt-1 leading-relaxed">{wf.description}</p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border ${eventColor}`}>
            <Webhook size={9} /> {event}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-500 px-2 py-0.5 rounded">
            <GitBranch size={9} /> {steps.length} steps
          </span>
          {wf.run_count > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] bg-primary-50 border border-primary-100 text-primary-700 px-2 py-0.5 rounded">
              {wf.run_count} runs
            </span>
          )}
        </div>

        <button
          onClick={() => setOpen(p => !p)}
          className="mt-3 flex items-center gap-1.5 text-xs text-navy-500 hover:text-navy-800 transition-colors font-medium"
        >
          {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {open ? 'Hide' : 'Show'} workflow steps
        </button>
      </div>

      {open && steps.length > 0 && (
        <div className="border-t border-navy-100 px-5 pb-5 pt-4">
          <div className="relative">
            <div className="absolute left-3 top-0 bottom-0 w-px bg-navy-100" />
            <div className="space-y-3">
              {steps.map((step, idx) => (
                <div key={step.id} className="flex items-start gap-3 pl-8 relative">
                  <div className="absolute left-0 w-6 h-6 rounded-full bg-white border-2 border-navy-200 flex items-center justify-center text-[10px] font-bold text-navy-500 flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-navy-800">{step.name}</p>
                      {step.table && (
                        <span className="text-[10px] font-mono bg-navy-50 border border-navy-200 text-navy-500 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Database size={8} /> {step.table}
                        </span>
                      )}
                    </div>
                    {step.description && (
                      <p className="text-[10px] text-navy-500 mt-0.5 leading-relaxed">{step.description}</p>
                    )}
                    {step.condition && (
                      <p className="text-[10px] font-mono text-amber-600 mt-0.5">if {step.condition}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────

type Tab = 'products' | 'subscriptions' | 'invoices' | 'workflows';

export default function BillingPage() {
  const navigate = useNavigate();
  const { subscriptions, invoices, loading, refresh } = useBillingAdmin();
  const { products, loading: productsLoading } = usePaymentProducts();
  const { workflows, loading: workflowsLoading } = useBillingWorkflows();
  const [tab, setTab] = useState<Tab>('products');
  const [editingProduct, setEditingProduct] = useState<BillingProduct | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const stripeConfigured = false;

  const mrr = subscriptions
    .filter(s => s.status === 'active' && s.billing_interval)
    .reduce((sum, s) => sum + s.amount_cents, 0);
  const revenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount_paid_cents, 0);
  const pending = invoices.filter(i => i.status === 'open').reduce((sum, i) => sum + i.amount_cents, 0);

  const openEdit = (p: BillingProduct) => {
    setEditingProduct(p);
    setEditPrice(String(p.amount_cents / 100));
  };

  const saveProduct = async () => {
    if (!editingProduct) return;
    setSaving(true);
    await supabase.from('billing_products').update({
      amount_cents: Math.round(parseFloat(editPrice) * 100),
      updated_at: new Date().toISOString(),
    }).eq('id', editingProduct.id);
    setSaving(false);
    setEditingProduct(null);
    await refresh();
  };

  const TABS: { key: Tab; label: string }[] = [
    { key: 'products',      label: 'Products' },
    { key: 'subscriptions', label: 'Subscriptions' },
    { key: 'invoices',      label: 'Invoices' },
    { key: 'workflows',     label: 'Workflows' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Billing & Subscriptions</h1>
          <p className="text-navy-500 text-sm mt-1">Manage TBHI products, client subscriptions, and invoices.</p>
        </div>
        <div className="flex items-center gap-3">
          {!stripeConfigured && (
            <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
              <AlertCircle size={14} />
              <span>Stripe not configured</span>
            </div>
          )}
          <button onClick={() => navigate('/checkout')} className="btn-primary gap-2 text-sm">
            <ShoppingCart size={15} /> Buy Assessment
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Revenue',        value: fmt(revenue), icon: TrendingUp,  color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'MRR',                  value: fmt(mrr),     icon: CreditCard,  color: 'text-primary-600', bg: 'bg-primary-50' },
          { label: 'Active Subscriptions', value: subscriptions.filter(s => s.status === 'active').length, icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Pending Invoices',     value: fmt(pending), icon: FileText,    color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.bg}`}>
                <Icon size={18} className={s.color} />
              </div>
              <div>
                <p className="text-xl font-black text-navy-900">{s.value}</p>
                <p className="text-xs text-navy-400">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="border-b border-navy-100">
        <div className="flex gap-1">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === t.key ? 'border-primary-500 text-primary-700' : 'border-transparent text-navy-400 hover:text-navy-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Products — prices from DB, zero hardcoding */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-navy-500">
              {products.filter(p => p.is_active).length} active products · all pricing from <code className="font-mono text-xs bg-navy-50 px-1 rounded">billing_products</code>
            </p>
            {!stripeConfigured && (
              <p className="text-xs text-amber-600">Connect Stripe to enable live checkout</p>
            )}
          </div>
          <PaymentProductRenderer
            products={products}
            loading={productsLoading}
            onCheckout={p => openEdit({ ...p } as unknown as BillingProduct)}
            ctaLabel="Edit Price"
            columns={4}
          />
        </div>
      )}

      {/* Subscriptions */}
      {tab === 'subscriptions' && !loading && (
        <div className="space-y-2">
          {subscriptions.length === 0 ? (
            <div className="card p-10 text-center space-y-2">
              <CreditCard size={36} className="mx-auto text-navy-300" />
              <p className="font-bold text-navy-700">No subscriptions yet</p>
              <p className="text-sm text-navy-500">Subscriptions appear here once clients are billed.</p>
            </div>
          ) : subscriptions.map(s => (
            <div key={s.id} className="card p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-navy-900 text-sm">{(s as Record<string, unknown>).org_name as string ?? s.organization_id}</p>
                <p className="text-xs text-navy-400">{(s as Record<string, unknown>).product?.name as string ?? s.product_id} · {fmtDate(s.created_at)}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-navy-900 text-sm">{fmt(s.amount_cents, s.currency)}</p>
                <p className="text-xs text-navy-400">{s.billing_interval ? `/${s.billing_interval}` : 'one-time'}</p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border flex-shrink-0 capitalize ${scfg(s.status)}`}>
                {s.status}
              </span>
              <p className="text-xs text-navy-400 flex-shrink-0 hidden md:block">Renews {fmtDate(s.current_period_end)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Invoices */}
      {tab === 'invoices' && !loading && (
        <div className="space-y-2">
          {invoices.length === 0 ? (
            <div className="card p-10 text-center space-y-2">
              <FileText size={36} className="mx-auto text-navy-300" />
              <p className="font-bold text-navy-700">No invoices yet</p>
              <p className="text-sm text-navy-500">Invoices appear here once generated via Stripe or manually.</p>
            </div>
          ) : invoices.map(inv => (
            <div key={inv.id} className="card p-4 flex items-center gap-4">
              <div className={`p-2 rounded-xl flex-shrink-0 ${inv.status === 'paid' ? 'bg-emerald-100' : inv.status === 'open' ? 'bg-amber-100' : 'bg-slate-100'}`}>
                {inv.status === 'paid'
                  ? <CheckCircle size={16} className="text-emerald-600" />
                  : inv.status === 'open'
                  ? <Clock size={16} className="text-amber-600" />
                  : <AlertCircle size={16} className="text-slate-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-navy-900 text-sm">{(inv as Record<string, unknown>).org_name as string ?? 'Client'}</p>
                <p className="text-xs text-navy-400">{inv.description ?? inv.product_name ?? 'Invoice'} · {inv.invoice_number ?? fmtDate(inv.created_at)}</p>
              </div>
              <p className="font-bold text-navy-900 text-sm flex-shrink-0">{fmt(inv.amount_cents, inv.currency)}</p>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border flex-shrink-0 capitalize ${scfg(inv.status)}`}>
                {inv.status}
              </span>
              {inv.invoice_pdf_url && (
                <a href={inv.invoice_pdf_url} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400 flex-shrink-0">
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Billing Workflows */}
      {tab === 'workflows' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-navy-800">{workflows.length} billing workflow definitions</p>
              <p className="text-xs text-navy-500 mt-0.5">Stripe webhook events trigger these automated workflows. All steps execute inside the stripe-checkout Edge Function.</p>
            </div>
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
              <CheckCircle2 size={13} className="text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">Edge Function Active</span>
            </div>
          </div>

          {/* Workflow flow diagram */}
          <div className="card p-5 bg-slate-900 text-white">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4">Purchase → Portal Activation Flow</p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {[
                { label: 'Client selects plan', color: 'bg-blue-600' },
                { label: 'Stripe checkout', color: 'bg-violet-600' },
                { label: 'Payment verified', color: 'bg-emerald-600' },
                { label: 'Assessment created', color: 'bg-teal-600' },
                { label: 'Portal unlocked', color: 'bg-primary-600' },
                { label: 'Consultant notified', color: 'bg-amber-600' },
              ].map((step, i, arr) => (
                <div key={step.label} className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-lg font-semibold text-white text-[11px] ${step.color}`}>
                    {step.label}
                  </span>
                  {i < arr.length - 1 && <span className="text-slate-500">→</span>}
                </div>
              ))}
            </div>
          </div>

          {workflowsLoading ? (
            <div className="space-y-3">
              {[1,2,3,4].map(i => <div key={i} className="h-24 bg-navy-50 rounded-2xl animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {workflows.map(wf => <WorkflowCard key={wf.id} wf={wf} />)}
            </div>
          )}
        </div>
      )}

      {loading && tab !== 'products' && tab !== 'workflows' && (
        <div className="h-48 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Edit price modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-navy-900">Edit Price</h3>
              <button onClick={() => setEditingProduct(null)} className="p-1.5 hover:bg-navy-100 rounded-lg text-navy-400">
                <X size={16} />
              </button>
            </div>
            <p className="text-sm text-navy-600">{editingProduct.name}</p>
            <div>
              <label className="block text-xs font-semibold text-navy-600 mb-1.5">Price (USD)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 font-semibold">$</span>
                <input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)}
                  className="input pl-7" step="0.01" min="0" />
              </div>
            </div>
            {!stripeConfigured && (
              <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 p-2 rounded-lg">
                Connect Stripe to sync prices with your Stripe product catalog.
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEditingProduct(null)} className="btn-secondary text-sm">Cancel</button>
              <button onClick={saveProduct} disabled={saving} className="btn-primary text-sm gap-2">
                {saving ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save size={14} />}
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
