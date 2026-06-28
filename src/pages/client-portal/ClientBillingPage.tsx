import {
  CreditCard, CheckCircle2, AlertCircle, Download,
  Clock, ArrowRight, Shield, Zap, Star, Calendar,
} from 'lucide-react';
import { useClientPortalData } from '../../hooks/useClientPortal';

const TIER_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  starter:      { label: 'Starter',      color: 'bg-slate-100 text-slate-600',    icon: Shield },
  professional: { label: 'Professional', color: 'bg-primary-100 text-primary-700', icon: Zap },
  enterprise:   { label: 'Enterprise',   color: 'bg-accent-100 text-accent-700',   icon: Star },
};

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  active:    { label: 'Active',    cls: 'bg-success-100 text-success-700' },
  trialing:  { label: 'Trial',     cls: 'bg-primary-100 text-primary-700' },
  past_due:  { label: 'Past Due',  cls: 'bg-error-100 text-error-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-500' },
  unpaid:    { label: 'Unpaid',    cls: 'bg-error-100 text-error-700' },
};

function formatAmount(cents: number, currency = 'usd') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
  }).format(cents / 100);
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function ClientBillingPage() {
  const { subscription, payments, loading } = useClientPortalData();

  const tierCfg = subscription ? (TIER_CONFIG[subscription.tier] ?? TIER_CONFIG.starter) : null;
  const statusCfg = subscription ? (STATUS_CONFIG[subscription.status] ?? { label: subscription.status, cls: 'bg-slate-100 text-slate-500' }) : null;
  const TierIcon = tierCfg?.icon ?? Shield;

  const usagePct = subscription?.assessment_limit
    ? Math.min((subscription.assessments_used / subscription.assessment_limit) * 100, 100)
    : 0;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Billing</h1>
        <p className="text-slate-500 mt-1 text-sm">Manage your subscription and payment history</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <>
          {/* Subscription card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${tierCfg?.color ?? 'bg-slate-100'}`}>
                  <TierIcon size={20} />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {subscription
                      ? `${subscription.tier.charAt(0).toUpperCase() + subscription.tier.slice(1)} Plan`
                      : 'No Active Subscription'}
                  </h3>
                  {subscription && (
                    <p className="text-xs text-slate-500 capitalize">{subscription.billing_cycle} billing</p>
                  )}
                </div>
              </div>
              {statusCfg && (
                <span className={`text-sm font-semibold px-3 py-1 rounded-full ${statusCfg.cls}`}>
                  {statusCfg.label}
                </span>
              )}
            </div>

            {subscription ? (
              <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Amount</p>
                  <p className="text-2xl font-black text-slate-900">
                    {formatAmount(subscription.amount_cents, subscription.currency)}
                  </p>
                  <p className="text-xs text-slate-400 capitalize">
                    per {subscription.billing_cycle === 'monthly' ? 'month' : 'year'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Current Period</p>
                  <p className="text-sm font-semibold text-slate-800">{formatDate(subscription.current_period_start)}</p>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                    <Calendar size={11} /> Renews {formatDate(subscription.current_period_end)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Assessment Usage</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {subscription.assessments_used} / {subscription.assessment_limit ?? '∞'}
                  </p>
                  {subscription.assessment_limit && (
                    <div className="mt-2 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${usagePct >= 90 ? 'bg-error-500' : usagePct >= 70 ? 'bg-warning-500' : 'bg-success-500'}`}
                        style={{ width: `${usagePct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center">
                <CreditCard size={36} className="mx-auto text-slate-300 mb-3" />
                <p className="text-sm text-slate-500">No active subscription found.</p>
                <p className="text-xs text-slate-400 mt-1">Contact your TBHI consultant to set up billing.</p>
              </div>
            )}

            {subscription?.features && Object.keys(subscription.features).length > 0 && (
              <div className="px-5 pb-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Included Features</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(subscription.features)
                    .filter(([, enabled]) => enabled)
                    .map(([feature]) => (
                      <span key={feature} className="inline-flex items-center gap-1.5 text-xs bg-success-50 text-success-700 px-2.5 py-1 rounded-full">
                        <CheckCircle2 size={11} /> {feature.replace(/_/g, ' ')}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {subscription?.cancel_at && (
              <div className="mx-5 mb-5 p-3 bg-warning-50 border border-warning-200 rounded-xl flex items-center gap-2">
                <AlertCircle size={16} className="text-warning-600 shrink-0" />
                <p className="text-xs text-warning-700">
                  Subscription cancels on <strong>{formatDate(subscription.cancel_at)}</strong>
                </p>
              </div>
            )}

            <div className="px-5 pb-5 flex gap-3 flex-wrap">
              <button className="btn-secondary text-sm py-2 px-4 gap-2 opacity-50 cursor-not-allowed" disabled>
                <ArrowRight size={15} /> Upgrade Plan
              </button>
              <button className="btn-ghost text-sm py-2 px-4 gap-2 opacity-50 cursor-not-allowed" disabled>
                Manage Billing
              </button>
            </div>
          </div>

          {/* Payment History */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Payment History</h3>
              <CreditCard size={16} className="text-slate-400" />
            </div>

            {payments.length === 0 ? (
              <div className="p-10 text-center">
                <Clock size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="text-sm text-slate-500">No payment history yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {payments.map(payment => (
                  <div key={payment.id} className="px-5 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                    <div className={`p-2 rounded-xl shrink-0 ${
                      payment.status === 'paid' ? 'bg-success-100' :
                      payment.status === 'failed' ? 'bg-error-100' : 'bg-slate-100'
                    }`}>
                      {payment.status === 'paid'
                        ? <CheckCircle2 size={16} className="text-success-600" />
                        : payment.status === 'failed'
                        ? <AlertCircle size={16} className="text-error-600" />
                        : <Clock size={16} className="text-slate-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800">
                        {payment.description ?? 'Subscription payment'}
                      </p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-slate-400">
                          {payment.paid_at ? formatDate(payment.paid_at) : formatDate(payment.created_at)}
                        </span>
                        {payment.payment_method && (
                          <span className="text-xs text-slate-400 capitalize">
                            {payment.payment_method.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-slate-900">
                        {formatAmount(payment.amount_cents, payment.currency)}
                      </p>
                      <span className={`text-xs font-semibold capitalize ${
                        payment.status === 'paid' ? 'text-success-600' :
                        payment.status === 'failed' ? 'text-error-600' : 'text-slate-500'
                      }`}>
                        {payment.status}
                      </span>
                    </div>
                    {(payment.receipt_url || payment.invoice_url) && (
                      <a
                        href={payment.receipt_url ?? payment.invoice_url ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors shrink-0"
                        title="Download Receipt"
                      >
                        <Download size={14} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Note */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex items-start gap-3">
            <Shield size={18} className="text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Billing managed by TBHI</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Your subscription and billing are managed directly by your TBHI consultant.
                For billing changes, plan upgrades, or payment issues, please contact your account manager.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
