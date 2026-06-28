import { CheckCircle, ArrowRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

const TIERS = [
  {
    name: 'Starter',
    price: '299',
    period: '/month',
    description: 'Perfect for small transportation companies',
    features: [
      'Single assessment',
      'Basic TBHI scoring',
      'Email support',
      'Score tracking',
      '12-category health report',
    ],
    cta: 'Get Started',
    href: '/register',
    highlighted: false,
  },
  {
    name: 'Professional',
    price: '799',
    period: '/month',
    description: 'For growing transportation businesses',
    features: [
      'Quarterly assessments',
      'Advanced analytics',
      'Priority support',
      'Benchmark comparison',
      'Custom reports',
      'Client portal access',
    ],
    cta: 'Get Started',
    href: '/register',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'Tailored solutions for large organizations',
    features: [
      'Unlimited assessments',
      'White-label platform',
      'Dedicated account manager',
      'Custom integrations',
      'Advanced security & RBAC',
      'SLA guarantees',
    ],
    cta: 'Contact Sales',
    href: '/register',
    highlighted: false,
  },
];

const FAQ = [
  { q: 'Is there a free trial?',         a: 'Yes — every new account includes one complimentary assessment at no cost.' },
  { q: 'Can I change plans?',            a: 'Absolutely. Upgrade or downgrade at any time from your billing settings.' },
  { q: 'What payment methods are accepted?', a: 'All major credit cards via Stripe. Invoicing available for Enterprise.' },
  { q: 'Is my data secure?',             a: 'All data is encrypted in transit and at rest. We are HIPAA and SOC 2 aligned.' },
];

export default function PricingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="py-20 px-4 text-center bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-4 py-1.5 text-sm text-blue-700 font-medium mb-6">
            <Zap size={13} />
            Simple, transparent pricing
          </div>
          <h1 className="text-5xl font-bold text-slate-900 mb-4">Plans for Every Business</h1>
          <p className="text-lg text-slate-600">
            From owner-operators to enterprise fleets — TBHI scales with your business.
          </p>
        </div>
      </section>

      {/* Pricing cards */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 items-start">
            {TIERS.map((tier, i) => (
              <div
                key={i}
                className={`rounded-2xl overflow-hidden transition ${
                  tier.highlighted
                    ? 'bg-gradient-to-br from-blue-700 to-blue-900 text-white shadow-2xl shadow-blue-900/30 scale-105'
                    : 'bg-white border border-slate-200 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="p-8">
                  {tier.highlighted && (
                    <div className="inline-block mb-3 px-3 py-1 bg-white/20 rounded-full text-xs font-bold text-blue-100 uppercase tracking-wide">
                      Most Popular
                    </div>
                  )}
                  <h3 className={`text-2xl font-bold mb-1 ${tier.highlighted ? 'text-white' : 'text-slate-900'}`}>
                    {tier.name}
                  </h3>
                  <p className={`text-sm mb-6 ${tier.highlighted ? 'text-blue-200' : 'text-slate-500'}`}>
                    {tier.description}
                  </p>
                  <div className="mb-6">
                    <span className={`text-4xl font-black ${tier.highlighted ? 'text-white' : 'text-slate-900'}`}>
                      {tier.price === 'Custom' ? '' : '$'}{tier.price}
                    </span>
                    {tier.period && (
                      <span className={`text-sm ml-1 ${tier.highlighted ? 'text-blue-200' : 'text-slate-500'}`}>
                        {tier.period}
                      </span>
                    )}
                  </div>
                  <Link
                    to={tier.href}
                    className={`block w-full py-3 rounded-xl font-semibold text-center transition mb-8 ${
                      tier.highlighted
                        ? 'bg-white text-blue-700 hover:bg-blue-50'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {tier.cta} <ArrowRight size={14} className="inline ml-1" />
                  </Link>
                  <ul className="space-y-3">
                    {tier.features.map((f, fi) => (
                      <li key={fi} className="flex items-center gap-3 text-sm">
                        <CheckCircle size={16} className={tier.highlighted ? 'text-blue-300 flex-shrink-0' : 'text-emerald-500 flex-shrink-0'} />
                        <span className={tier.highlighted ? 'text-blue-100' : 'text-slate-600'}>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {FAQ.map(({ q, a }, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-semibold text-slate-900 mb-2">{q}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
