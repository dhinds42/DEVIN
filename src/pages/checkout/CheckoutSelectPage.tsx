import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePaymentProducts, useCheckout } from '../../hooks/usePayments';
import { PaymentProductRenderer } from '../../components/payments/PaymentProductRenderer';
import type { PaymentProduct } from '../../hooks/usePayments';

export default function CheckoutSelectPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { products, loading } = usePaymentProducts();
  const { startCheckout, loading: checkoutLoading, error } = useCheckout();
  const [checkoutingId, setCheckoutingId] = useState<string | null>(null);

  const handleCheckout = async (product: PaymentProduct) => {
    if (!profile?.id || !profile?.organization_id) return;
    setCheckoutingId(product.id);
    const result = await startCheckout({
      productId: product.id,
      organizationId: profile.organization_id,
      profileId: profile.id,
      organizationName: profile.organization_name ?? undefined,
      customerEmail: profile.email ?? undefined,
    });

    // Stripe redirects automatically; simulated mode gives us a URL
    if (result.mode === 'simulated' && result.simulatedSuccessUrl) {
      navigate(`/checkout/success?intent=${result.paymentIntentId}&simulated=true`);
    } else if (result.mode === 'simulated' && result.paymentIntentId) {
      navigate(`/checkout/success?intent=${result.paymentIntentId}&simulated=true`);
    }

    setCheckoutingId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors mb-2">
            <ArrowLeft size={15} /> Back
          </button>
          <h1 className="text-3xl font-black text-slate-900">Choose Your TBHI™ Plan</h1>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Select the assessment package that best fits your organization. All plans include your TBHI Score, category benchmarks, and a priority action plan.
          </p>
        </div>

        {error && (
          <div className="max-w-lg mx-auto p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 text-center">
            {error}
          </div>
        )}

        <PaymentProductRenderer
          products={products}
          loading={loading}
          checkoutLoadingId={checkoutingId ?? undefined}
          onCheckout={handleCheckout}
          ctaLabel="Purchase Now"
          columns={4}
        />

        {/* Trust badges */}
        <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-slate-400">
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500" /> Secure Stripe Checkout</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500" /> No hidden fees</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500" /> Instant portal access on payment</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500" /> TBHI-certified analysts</span>
        </div>
      </div>
    </div>
  );
}
