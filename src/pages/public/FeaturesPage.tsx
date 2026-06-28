import {
  BrainCircuit, Target, FileBarChart, Wrench, Shield, BarChart3,
  TrendingUp, Users, Monitor, HeartPulse, DollarSign, Truck,
  ArrowRight, CheckCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const FEATURES = [
  { icon: BrainCircuit,  title: 'AI-Powered Findings',       desc: 'Advanced analytics identify critical gaps and opportunities across your entire transportation operation.' },
  { icon: Target,        title: 'Benchmark Comparison',       desc: 'Compare performance against industry standards and peer companies segmented by mode and revenue tier.' },
  { icon: FileBarChart,  title: 'Comprehensive Scoring',      desc: 'Detailed TBHI scores across 12 assessment categories with visual dashboards and trend tracking.' },
  { icon: Wrench,        title: 'Actionable Reports',         desc: 'Prioritized recommendations with clear action items, timelines, and ROI estimates.' },
  { icon: Shield,        title: 'HIPAA-Grade Security',       desc: 'Enterprise security with end-to-end encryption, audit logs, and role-based access control.' },
  { icon: BarChart3,     title: 'Real-Time Dashboards',       desc: 'Live performance dashboards with drill-down analytics for every category and metric.' },
];

const CATEGORIES = [
  { icon: DollarSign,  label: 'Financial Performance', bg: 'bg-emerald-50', color: 'text-emerald-600' },
  { icon: Truck,       label: 'Fleet Management',      bg: 'bg-orange-50',  color: 'text-orange-600'  },
  { icon: Shield,      label: 'Safety & Compliance',   bg: 'bg-sky-50',     color: 'text-sky-600'     },
  { icon: Users,       label: 'Workforce',             bg: 'bg-violet-50',  color: 'text-violet-600'  },
  { icon: Monitor,     label: 'Technology',            bg: 'bg-cyan-50',    color: 'text-cyan-600'    },
  { icon: TrendingUp,  label: 'Growth Readiness',      bg: 'bg-fuchsia-50', color: 'text-fuchsia-600' },
  { icon: HeartPulse,  label: 'Business Resilience',   bg: 'bg-teal-50',    color: 'text-teal-600'    },
  { icon: BarChart3,   label: 'Profitability',         bg: 'bg-blue-50',    color: 'text-blue-700'    },
];

export default function FeaturesPage() {
  return (
    <div>
      {/* Hero */}
      <section className="py-20 px-4 bg-gradient-to-br from-blue-950 to-slate-900 text-white text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold mb-6">Platform Features</h1>
          <p className="text-lg text-slate-300 mb-8">
            Everything you need to assess, benchmark, and improve your transportation business — in one powerful platform.
          </p>
          <Link to="/register" className="inline-flex items-center gap-2 px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition">
            Start Free Assessment <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Feature grid */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Powerful Tools for Real Results</h2>
            <p className="text-lg text-slate-600">Designed by transportation industry experts</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              const bgs = ['bg-blue-50','bg-emerald-50','bg-orange-50','bg-violet-50','bg-sky-50','bg-amber-50'];
              const colors = ['text-blue-600','text-emerald-600','text-orange-600','text-violet-600','text-sky-600','text-amber-600'];
              return (
                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-7 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                  <div className={`w-11 h-11 rounded-xl ${bgs[i]} flex items-center justify-center mb-4`}>
                    <Icon size={22} className={colors[i]} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{f.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12 Categories */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">12 Health Categories</h2>
            <p className="text-lg text-slate-600">Comprehensive coverage of every critical business dimension</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {CATEGORIES.map((cat, i) => {
              const Icon = cat.icon;
              return (
                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-md transition">
                  <div className={`w-12 h-12 ${cat.bg} rounded-xl flex items-center justify-center mx-auto mb-3`}>
                    <Icon size={22} className={cat.color} />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">{cat.label}</p>
                </div>
              );
            })}
            <div className="bg-blue-600 border border-blue-600 rounded-2xl p-6 text-center col-span-2 md:col-span-2 flex items-center justify-center gap-4">
              <CheckCircle size={28} className="text-white flex-shrink-0" />
              <div className="text-left">
                <p className="text-white font-bold">+ 4 More Categories</p>
                <p className="text-blue-100 text-sm">Operations, Risk, Leadership & Customer Performance</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">Ready to see it in action?</h2>
          <p className="text-lg text-slate-600 mb-8">Start your TBHI assessment today — no credit card required.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="px-7 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition inline-flex items-center justify-center gap-2">
              Get Started Free <ArrowRight size={18} />
            </Link>
            <Link to="/pricing" className="px-7 py-3.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-semibold rounded-xl transition">
              View Pricing
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
