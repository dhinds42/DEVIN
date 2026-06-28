import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, Loader2, AlertCircle, ArrowRight, ClipboardList, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { PaymentIntent } from '../../hooks/usePayments';

type Stage = 'loading' | 'confirming' | 'success' | 'error';

export default function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const intentId = searchParams.get('intent');
  const sessionId = searchParams.get('session_id');
  const simulated = searchParams.get('simulated') === 'true';

  const [stage, setStage] = useState<Stage>('loading');
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [productName, setProductName] = useState('');
  const pollingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!intentId) { setStage('error'); return; }

    const confirm = async () => {
      setStage('confirming');

      // For simulated mode (dev only), trigger the workflow via the authenticated
      // simulate_success action. Never call the webhook endpoint directly.
      if (simulated && import.meta.env.DEV) {
        await supabase.functions.invoke('stripe-checkout', {
          body: { action: 'simulate_success', paymentIntentId: intentId },
        });
      }

      // Poll until payment_intent status is 'succeeded' or portal is unlocked.
      // Do not accept 'pending'/'processing' as success — the server must confirm.
      let attempts = 0;
      const poll = async () => {
        attempts++;
        const { data } = await supabase
          .from('payment_intents')
          .select('*, billing_products(name)')
          .eq('id', intentId)
          .single();

        if (data) {
          const row = data as PaymentIntent & { billing_products?: { name: string } };
          setIntent(row);
          setProductName(row.billing_products?.name ?? '');

          if (row.status === 'succeeded' || row.portal_unlocked_at) {
            setStage('success');
            return;
          }
          if (row.status === 'failed') {
            setStage('error');
            return;
          }
        }

        if (attempts < 16) {
          pollingRef.current = setTimeout(poll, 2500);
        } else {
          // After 40s of polling, show error — do not fake success
          setStage('error');
        }
      };

      await poll();
    };

    confirm();
    return () => { if (pollingRef.current) clearTimeout(pollingRef.current); };
  }, [intentId, simulated]);

  if (stage === 'loading' || stage === 'confirming') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary-50 border border-primary-100 flex items-center justify-center mx-auto">
            <Loader2 size={28} className="text-primary-600 animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Confirming your payment…</h2>
          <p className="text-slate-500 text-sm">Setting up your portal and assessment. This takes a few seconds.</p>
        </div>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 shadow-sm p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto">
            <AlertCircle size={26} className="text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Payment could not be confirmed</h2>
          <p className="text-slate-500 text-sm">
            Your payment may still be processing. Please check your email for a confirmation, or contact your TBHI consultant.
          </p>
          <div className="flex gap-3 justify-center pt-2">
            <button onClick={() => navigate('/checkout')} className="btn-secondary text-sm">Try Again</button>
            <Link to="/portal" className="btn-primary text-sm">Go to Portal</Link>
          </div>
        </div>
      </div>
    );
  }

  // Success!
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-slate-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-emerald-200 shadow-lg p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
          <CheckCircle2 size={32} className="text-emerald-600" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900">Payment Confirmed!</h2>
          <p className="text-slate-600 mt-1 text-sm">
            {productName ? `Thank you for purchasing ${productName}.` : 'Thank you for your purchase.'}
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm space-y-2 text-left">
          <p className="flex items-center gap-2 text-emerald-800 font-semibold">
            <CheckCircle2 size={14} /> Payment recorded
          </p>
          <p className="flex items-center gap-2 text-emerald-800 font-semibold">
            <CheckCircle2 size={14} /> Assessment created
          </p>
          <p className="flex items-center gap-2 text-emerald-800 font-semibold">
            <CheckCircle2 size={14} /> Client portal activated
          </p>
          <p className="flex items-center gap-2 text-emerald-800 font-semibold">
            <CheckCircle2 size={14} /> Consultant notified
          </p>
        </div>

        <p className="text-slate-500 text-sm">
          Your TBHI consultant has been notified and will be in touch within 1 business day to schedule your assessment review call.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            to="/portal/intake"
            className="flex-1 flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm py-3 rounded-xl transition-colors"
          >
            <ClipboardList size={15} /> Start Health Check <ArrowRight size={14} />
          </Link>
          <Link
            to="/portal"
            className="flex-1 flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm py-3 rounded-xl transition-colors"
          >
            <FileText size={15} /> Go to Portal
          </Link>
        </div>

        {simulated && (
          <p className="text-xs text-slate-400 pt-2">
            Development mode — payment simulated. Connect Stripe for live payments.
          </p>
        )}
      </div>
    </div>
  );
}
