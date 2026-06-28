import { ClipboardList, CheckCircle, ArrowRight, Clock, Star, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

const CATEGORIES = [
  'Financial Performance', 'Fleet Management', 'Safety & Compliance',
  'Operational Efficiency', 'Workforce & HR', 'Technology Adoption',
  'Customer Satisfaction', 'Growth Strategy', 'Leadership & Culture',
  'Market Position', 'Risk Management', 'Sustainability',
];

const BENEFITS = [
  { icon: Clock,        title: 'Fast Turnaround',    desc: 'Receive your full TBHI report within 3 business days of completing the intake.' },
  { icon: Star,         title: 'Benchmarked Results', desc: 'Every score is benchmarked against verified peer data from your transport mode and revenue tier.' },
  { icon: Shield,       title: 'Secure & Confidential', desc: 'Your data is encrypted, never shared, and governed by our strict confidentiality policy.' },
];

export default function AssessmentInfoPage() {
  return (
    <div>
      {/* Hero */}
      <section className="py-20 px-4 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <ClipboardList size={26} className="text-blue-600" />
          </div>
          <h1 className="text-5xl font-bold text-slate-900 mb-6">The TBHI Assessment</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
            A comprehensive 12-category business health evaluation that benchmarks your transportation company against industry peers and delivers a prioritized improvement roadmap.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/register" className="inline-flex items-center gap-2 px-7 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition">
              Start Free Assessment <ArrowRight size={16} />
            </Link>
            <Link to="/demo" className="inline-flex items-center gap-2 px-7 py-3.5 border border-slate-300 text-slate-700 hover:border-blue-300 hover:text-blue-600 font-semibold rounded-xl transition">
              Request Demo
            </Link>
          </div>
        </div>
      </section>

      {/* 12 Categories */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Coverage</p>
            <h2 className="text-4xl font-bold text-slate-900 mb-4">12 Assessment Categories</h2>
            <p className="text-slate-600 max-w-xl mx-auto">
              Every dimension of your transportation business — from financials to sustainability — scored and benchmarked.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {CATEGORIES.map((cat, i) => (
              <div key={i} className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-200 hover:shadow-sm transition">
                <CheckCircle size={16} className="text-blue-500 flex-shrink-0" />
                <span className="text-sm font-medium text-slate-700">{cat}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Why TBHI</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {BENEFITS.map((b, i) => {
              const Icon = b.icon;
              return (
                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-8 text-center hover:shadow-md transition">
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-5">
                    <Icon size={22} className="text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">{b.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-br from-blue-950 to-slate-900">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to get your TBHI score?</h2>
          <p className="text-slate-300 text-lg mb-8">Create your account and start your assessment today — first one is complimentary.</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-blue-500 hover:bg-blue-400 text-white font-semibold rounded-xl transition">
            Get Started Free <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
