import { CheckCircle2, XCircle, Zap, Shield, Star, TrendingUp, ArrowRight, BadgeCheck, Loader2 } from 'lucide-react';
import type { PaymentProduct } from '../../hooks/usePayments';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(cents: number, currency = 'usd') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(cents / 100);
}

const TIER_STYLE: Record<string, { gradient: string; accent: string; iconColor: string }> = {
  starter:      { gradient: 'from-slate-700 to-slate-800',    accent: 'border-slate-200',   iconColor: 'text-slate-400' },
  professional: { gradient: 'from-primary-600 to-primary-800', accent: 'border-primary-300', iconColor: 'text-primary-400' },
  enterprise:   { gradient: 'from-amber-600 to-amber-800',    accent: 'border-amber-300',   iconColor: 'text-amber-400' },
  monitoring:   { gradient: 'from-emerald-600 to-emerald-800', accent: 'border-emerald-300', iconColor: 'text-emerald-400' },
};

const TIER_ICONS: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  starter:      Shield,
  professional: Zap,
  enterprise:   Star,
  monitoring:   TrendingUp,
};

function tierStyle(tier: string | null) {
  return TIER_STYLE[tier ?? 'starter'] ?? TIER_STYLE.starter;
}

// ── Single product card ───────────────────────────────────────────────────────

interface ProductCardProps {
  product: PaymentProduct;
  selected?: boolean;
  checkoutLoading?: boolean;
  onSelect?: (product: PaymentProduct) => void;
  onCheckout?: (product: PaymentProduct) => void;
  ctaLabel?: string;
  readOnly?: boolean;
}

export function ProductCard({
  product, selected, checkoutLoading, onSelect, onCheckout, ctaLabel, readOnly,
}: ProductCardProps) {
  const style = tierStyle(product.tier);
  const Icon = TIER_ICONS[product.tier ?? 'starter'] ?? Shield;
  const isMonthly = product.billing_type === 'monthly' || product.product_type === 'subscription';

  return (
    <div
      className={`relative flex flex-col rounded-2xl border-2 overflow-hidden transition-all duration-200 ${
        selected
          ? 'border-primary-500 shadow-lg shadow-primary-100 scale-[1.01]'
          : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
      } ${onSelect ? 'cursor-pointer' : ''}`}
      onClick={() => onSelect?.(product)}
    >
      {/* Featured badge */}
      {product.highlight_badge && (
        <div className="absolute top-4 right-4 z-10">
          <span className="flex items-center gap-1 bg-amber-400 text-amber-900 text-xs font-black px-2.5 py-1 rounded-full shadow-sm">
            <BadgeCheck size={11} />
            {product.highlight_badge}
          </span>
        </div>
      )}

      {/* Header */}
      <div className={`bg-gradient-to-br ${style.gradient} p-6 text-white`}>
        <Icon size={26} className="mb-3 opacity-80" />
        <h3 className="font-black text-lg leading-tight pr-20">{product.product_name ?? product.name}</h3>
        <div className="mt-3 flex items-end gap-1.5">
          <span className="text-4xl font-black">{fmt(product.amount_cents, product.currency)}</span>
          {isMonthly && <span className="text-sm opacity-70 mb-1">/month</span>}
          {!isMonthly && <span className="text-sm opacity-70 mb-1">one-time</span>}
        </div>
        {product.billing_type === 'monthly' && (
          <p className="text-xs opacity-60 mt-0.5">Billed monthly · Cancel anytime</p>
        )}
      </div>

      {/* Body */}
      <div className="bg-white flex-1 flex flex-col p-5 gap-4">
        {product.description && (
          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>
        )}

        {/* Feature list */}
        <ul className="space-y-2 flex-1">
          {(product.included_features ?? []).map((f, i) => (
            <li key={i} className={`flex items-start gap-2 text-sm ${f.included ? 'text-slate-800' : 'text-slate-400'}`}>
              {f.included
                ? <CheckCircle2 size={15} className={f.highlight ? 'text-emerald-500 shrink-0 mt-0.5' : 'text-emerald-400 shrink-0 mt-0.5'} />
                : <XCircle size={15} className="text-slate-300 shrink-0 mt-0.5" />}
              <span className={f.highlight && f.included ? 'font-semibold' : ''}>{f.label}</span>
            </li>
          ))}
        </ul>

        {/* CTA */}
        {!readOnly && onCheckout && (
          <button
            onClick={e => { e.stopPropagation(); onCheckout(product); }}
            disabled={checkoutLoading}
            className={`w-full flex items-center justify-center gap-2 font-bold text-sm py-3 rounded-xl transition-all ${
              product.is_featured
                ? 'bg-primary-600 hover:bg-primary-700 text-white shadow-md shadow-primary-200'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            {checkoutLoading
              ? <><Loader2 size={15} className="animate-spin" /> Processing…</>
              : <>{ctaLabel ?? 'Get Started'} <ArrowRight size={15} /></>}
          </button>
        )}

        {selected && !onCheckout && (
          <div className="flex items-center justify-center gap-1.5 text-primary-600 text-sm font-semibold">
            <CheckCircle2 size={15} /> Selected
          </div>
        )}
      </div>
    </div>
  );
}

// ── Product grid ──────────────────────────────────────────────────────────────

interface PaymentProductRendererProps {
  products: PaymentProduct[];
  loading?: boolean;
  selectedId?: string;
  checkoutLoadingId?: string;
  onSelect?: (product: PaymentProduct) => void;
  onCheckout?: (product: PaymentProduct) => void;
  ctaLabel?: string;
  readOnly?: boolean;
  columns?: 2 | 3 | 4;
}

export function PaymentProductRenderer({
  products,
  loading,
  selectedId,
  checkoutLoadingId,
  onSelect,
  onCheckout,
  ctaLabel,
  readOnly,
  columns = 4,
}: PaymentProductRendererProps) {
  if (loading) {
    return (
      <div className={`grid gap-5 grid-cols-1 sm:grid-cols-2 ${columns >= 4 ? 'xl:grid-cols-4' : columns === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="rounded-2xl overflow-hidden border border-slate-200 animate-pulse">
            <div className="h-36 bg-slate-200" />
            <div className="p-5 space-y-3">
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-full" />
              <div className="h-3 bg-slate-100 rounded w-5/6" />
              <div className="h-10 bg-slate-100 rounded-xl mt-4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400 text-sm">
        No products available.
      </div>
    );
  }

  return (
    <div className={`grid gap-5 grid-cols-1 sm:grid-cols-2 ${columns >= 4 ? 'xl:grid-cols-4' : columns === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
      {products.map(p => (
        <ProductCard
          key={p.id}
          product={p}
          selected={selectedId === p.id}
          checkoutLoading={checkoutLoadingId === p.id}
          onSelect={onSelect}
          onCheckout={onCheckout}
          ctaLabel={ctaLabel}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}
