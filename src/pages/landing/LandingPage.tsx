import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  Truck, Warehouse, Ship, Plane, Train, Package, Zap, BarChart3,
  Shield, Users, TrendingUp, CheckCircle, ArrowRight, Menu, X,
  AlertTriangle, BrainCircuit, Target, FileBarChart, Wrench,
  DollarSign, UserCog, Monitor, HeartPulse, Rocket, Building2,
  MapPin, Bus, Activity, Navigation, Gauge, Star, Lock, CreditCard,
  ClipboardCheck, BarChart2, FileText, Award, BadgeCheck, Quote,
} from 'lucide-react';

// ─── Data ──────────────────────────────────────────────────────────────────────

const CATEGORIES: { icon: LucideIcon; label: string; bg: string; color: string }[] = [
  { icon: Zap,          label: 'Operations',          bg: 'bg-blue-50',    color: 'text-blue-600'   },
  { icon: DollarSign,   label: 'Financial Performance',bg: 'bg-emerald-50', color: 'text-emerald-600'},
  { icon: Truck,        label: 'Fleet Management',     bg: 'bg-orange-50',  color: 'text-orange-600' },
  { icon: Shield,       label: 'Safety & Compliance',  bg: 'bg-sky-50',     color: 'text-sky-600'    },
  { icon: AlertTriangle,label: 'Risk Management',      bg: 'bg-amber-50',   color: 'text-amber-600'  },
  { icon: Users,        label: 'Workforce',            bg: 'bg-violet-50',  color: 'text-violet-600' },
  { icon: Monitor,      label: 'Technology',           bg: 'bg-cyan-50',    color: 'text-cyan-600'   },
  { icon: TrendingUp,   label: 'Customer Performance', bg: 'bg-green-50',   color: 'text-green-600'  },
  { icon: BarChart3,    label: 'Profitability',         bg: 'bg-blue-50',    color: 'text-blue-700'   },
  { icon: UserCog,      label: 'Leadership',           bg: 'bg-rose-50',    color: 'text-rose-600'   },
  { icon: Rocket,       label: 'Growth Readiness',     bg: 'bg-fuchsia-50', color: 'text-fuchsia-600'},
  { icon: HeartPulse,   label: 'Business Resilience',  bg: 'bg-teal-50',    color: 'text-teal-600'   },
];

const TRANSPORT_MODES: { name: string; icon: LucideIcon }[] = [
  { name: 'Trucking (TL/LTL)',      icon: Truck        },
  { name: 'Logistics & 3PL',        icon: Package      },
  { name: 'Freight Brokerage',      icon: BarChart3    },
  { name: 'Warehousing',            icon: Warehouse    },
  { name: 'NEMT',                   icon: Activity     },
  { name: 'Last Mile Delivery',     icon: Navigation   },
  { name: 'Transit & Paratransit',  icon: Bus          },
  { name: 'School Transportation',  icon: MapPin       },
  { name: 'Rail',                   icon: Train        },
  { name: 'Maritime',               icon: Ship         },
  { name: 'Aviation',               icon: Plane        },
  { name: 'Intermodal',             icon: Gauge        },
];

const FEATURES: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: BrainCircuit,
    title: 'AI-Powered Findings',
    description: 'Advanced analytics identify critical gaps and opportunities across your entire transportation operation.',
  },
  {
    icon: Target,
    title: 'Benchmark Comparison',
    description: 'Compare performance against industry standards and peer companies segmented by mode and revenue tier.',
  },
  {
    icon: FileBarChart,
    title: 'Comprehensive Scoring',
    description: 'Detailed TBHI scores across 12 assessment categories with visual dashboards and trend tracking.',
  },
  {
    icon: Wrench,
    title: 'Actionable Reports',
    description: 'Prioritized recommendations with clear action items, timelines, and ROI estimates.',
  },
];

const PRICING = [
  {
    name: 'Starter',
    price: '299',
    description: 'Perfect for small transportation companies',
    features: ['Single assessment', 'Basic TBHI reporting', 'Email support', 'Score tracking'],
    cta: 'Get Started',
    href: '/register',
    highlighted: false,
  },
  {
    name: 'Professional',
    price: '799',
    description: 'For growing transportation businesses',
    features: ['Quarterly assessments', 'Advanced analytics', 'Priority support', 'Benchmark comparison', 'Custom reports'],
    cta: 'Get Started',
    href: '/register',
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'Tailored solutions for large organizations',
    features: ['Unlimited assessments', 'White-label platform', 'Dedicated account manager', 'Custom integrations', 'Advanced security'],
    cta: 'Contact Sales',
    href: '/register',
    highlighted: false,
  },
];

// Placeholder logos for "Trusted By" — icon + company-type name
const TRUSTED_LOGOS: { icon: LucideIcon; name: string }[] = [
  { icon: Truck,     name: 'AmeriFreight'    },
  { icon: Warehouse, name: 'StoreSmart'      },
  { icon: Package,   name: 'SwiftLogistics'  },
  { icon: Train,     name: 'RailBridge'      },
  { icon: Building2, name: 'TransGroup'      },
];

// ─── Additional Data ──────────────────────────────────────────────────────────

const WHO_FOR = [
  { icon: Truck,    title: 'Owner-Operators',        desc: 'Understand exactly where you stand and what to fix before scaling.' },
  { icon: Building2,title: 'Mid-Market Carriers',    desc: 'Identify operational gaps holding back growth and profitability.' },
  { icon: Package,  title: 'Logistics Companies',    desc: 'Benchmark service performance and uncover competitive positioning.' },
  { icon: Award,    title: 'PE-Backed Fleets',       desc: 'Due diligence and portfolio health monitoring at scale.' },
  { icon: Users,    title: 'Management Teams',       desc: 'Align leadership around a shared, objective view of company health.' },
  { icon: BadgeCheck,title: 'Consultants & Advisors',desc: 'Deliver credible, data-backed assessments to your clients.' },
];

const BENEFITS = [
  { icon: Target,      title: 'Identify Hidden Gaps',    desc: 'Surface operational and financial weaknesses before they become crises.' },
  { icon: BarChart2,   title: 'Benchmark vs. Peers',     desc: 'See exactly how you compare against companies of similar size and mode.' },
  { icon: ClipboardCheck,title: 'Prioritized Action Plan',desc: 'Get a ranked, executable roadmap with ROI estimates for every action.' },
  { icon: FileText,    title: 'Board-Ready Reports',     desc: 'Export professional PDF reports with executive summaries and data visuals.' },
  { icon: TrendingUp,  title: 'Track Progress Over Time',desc: 'Quarterly reassessment shows how your score improves with each initiative.' },
  { icon: Shield,      title: 'Risk Mitigation',         desc: 'Compliance and safety scores flag regulatory exposure before audits.' },
];

const TESTIMONIALS = [
  {
    name: 'Marcus T.',
    title: 'CEO, Regional LTL Carrier',
    quote: 'TBHI identified three critical gaps we had no idea existed. We fixed them and saw a 12% improvement in OTD within 90 days.',
    rating: 5,
  },
  {
    name: 'Sandra K.',
    title: 'COO, Final-Mile Delivery Co.',
    quote: 'The benchmark comparison alone was worth the price. We finally had objective data to take to our investors.',
    rating: 5,
  },
  {
    name: 'James R.',
    title: 'VP Operations, NEMT Provider',
    quote: 'Our consultant delivered the TBHI report in week two. By week eight, we had a full remediation roadmap in place.',
    rating: 5,
  },
];

const PROCESS_STEPS = [
  { step: '01', icon: ClipboardCheck, title: 'Complete Assessment',    desc: 'Answer our structured questionnaire covering all 12 health dimensions. Takes ~45 minutes.', color: 'text-blue-600', bg: 'bg-blue-50' },
  { step: '02', icon: BrainCircuit,   title: 'AI Analysis',            desc: 'Our AI engine scores your responses, cross-references benchmarks, and generates insights.',    color: 'text-violet-600', bg: 'bg-violet-50' },
  { step: '03', icon: BarChart2,      title: 'Benchmark Comparison',   desc: 'Your TBHI score is compared against peers in your transportation mode and revenue band.',    color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { step: '04', icon: FileText,       title: 'Receive Your Report',    desc: 'A detailed, board-ready PDF report with findings, scores, and prioritized recommendations.',  color: 'text-orange-600', bg: 'bg-orange-50' },
];

// ─── Health Score Gauge ────────────────────────────────────────────────────────

function HealthScoreGauge({ score = 78 }: { score?: number }) {
  const r = 70;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;

  const color = score >= 75 ? '#10b981' : score >= 50 ? '#3b82f6' : '#f59e0b';
  const label = score >= 75 ? 'Strong' : score >= 50 ? 'Moderate' : 'Needs Work';

  return (
    <div className="relative w-56 h-56 flex items-center justify-center mx-auto">
      <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
        <circle cx="90" cy="90" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
        <circle
          cx="90" cy="90" r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-5xl font-bold leading-none">{score}</span>
        <span className="text-sm text-slate-300 mt-1">TBHI Score</span>
        <span className="text-xs mt-1 font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: color + '33', color }}>
          {label}
        </span>
      </div>
    </div>
  );
}

// ─── Score Breakdown Card (hero side panel) ────────────────────────────────────

function ScoreBreakdown() {
  const items = [
    { label: 'Operations',    score: 82, color: '#3b82f6' },
    { label: 'Financial',     score: 74, color: '#10b981' },
    { label: 'Fleet',         score: 68, color: '#f59e0b' },
    { label: 'Safety',        score: 91, color: '#10b981' },
    { label: 'Workforce',     score: 71, color: '#3b82f6' },
  ];
  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-5 space-y-3">
      <p className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-4">Category Breakdown</p>
      {items.map(item => (
        <div key={item.label}>
          <div className="flex justify-between text-sm text-white mb-1">
            <span>{item.label}</span>
            <span className="font-semibold">{item.score}</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${item.score}%`, backgroundColor: item.color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-white">

      {/* ── Navigation ───────────────────────────────────────────────────────── */}
      <nav className="fixed w-full bg-white/95 backdrop-blur-sm shadow-sm z-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
                <Activity size={16} className="text-white" />
              </div>
              <span className="text-xl font-bold text-slate-900">TBHI</span>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features"   className="text-sm text-slate-600 hover:text-blue-600 transition font-medium">Features</a>
              <a href="#categories" className="text-sm text-slate-600 hover:text-blue-600 transition font-medium">Categories</a>
              <a href="#pricing"    className="text-sm text-slate-600 hover:text-blue-600 transition font-medium">Pricing</a>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <Link to="/signin" className="text-sm text-slate-600 hover:text-blue-600 font-medium transition">Sign In</Link>
              <Link to="/register" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition">Get Started</Link>
            </div>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-slate-600 p-1">
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 space-y-1 border-t border-slate-100 pt-3">
              <a href="#features"   className="block px-3 py-2 text-slate-600 hover:text-blue-600 rounded-lg hover:bg-slate-50 font-medium">Features</a>
              <a href="#categories" className="block px-3 py-2 text-slate-600 hover:text-blue-600 rounded-lg hover:bg-slate-50 font-medium">Categories</a>
              <a href="#pricing"    className="block px-3 py-2 text-slate-600 hover:text-blue-600 rounded-lg hover:bg-slate-50 font-medium">Pricing</a>
              <div className="pt-2 flex flex-col gap-2">
                <Link to="/signin"   className="block px-3 py-2 text-center text-slate-700 border border-slate-200 rounded-lg font-medium">Sign In</Link>
                <Link to="/register" className="block px-3 py-2 text-center bg-blue-600 text-white rounded-lg font-semibold">Get Started Free</Link>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="pt-24 pb-20 px-4 bg-gradient-to-br from-blue-950 via-slate-900 to-slate-800 overflow-hidden relative">
        {/* Decorative blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto relative">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left copy */}
            <div className="text-white">
              <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-1.5 text-sm text-blue-300 font-medium mb-6">
                <Activity size={13} />
                Transportation Business Health Index
              </div>
              <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
                Know the True Health of Your Transportation Business
              </h1>
              <p className="text-lg text-slate-300 mb-8 leading-relaxed">
                Comprehensive assessments across 12 critical categories. Benchmark your performance, identify gaps, and accelerate growth with AI-powered insights tailored for transportation.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/register" className="px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition inline-flex items-center justify-center gap-2 shadow-lg shadow-blue-900/40">
                  Start Your Assessment <ArrowRight size={18} />
                </Link>
                <Link to="/signin" className="px-7 py-3.5 bg-white/10 hover:bg-white/15 text-white font-semibold rounded-xl transition border border-white/20 inline-flex items-center justify-center gap-2">
                  View Platform Demo
                </Link>
              </div>
              <div className="mt-8 flex items-center gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">12</p>
                  <p className="text-xs text-slate-400">Health Categories</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">500+</p>
                  <p className="text-xs text-slate-400">Data Points</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">11</p>
                  <p className="text-xs text-slate-400">Transport Modes</p>
                </div>
              </div>
            </div>

            {/* Right: gauge + score breakdown */}
            <div className="space-y-4">
              <HealthScoreGauge score={78} />
              <ScoreBreakdown />
            </div>
          </div>
        </div>
      </section>

      {/* ── Trusted By ───────────────────────────────────────────────────────── */}
      <section className="py-12 bg-slate-50 px-4 border-b border-slate-100">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-sm text-slate-500 font-semibold uppercase tracking-widest mb-8">
            Trusted by leading transportation companies
          </p>
          <div className="flex justify-center items-center gap-6 flex-wrap">
            {TRUSTED_LOGOS.map(({ icon: Icon, name }) => (
              <div key={name} className="flex items-center gap-2.5 px-5 py-3 bg-white border border-slate-200 rounded-xl shadow-sm opacity-70 hover:opacity-100 transition">
                <Icon size={18} className="text-slate-500" />
                <span className="text-sm font-semibold text-slate-600">{name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 12 Category Cards ────────────────────────────────────────────────── */}
      <section id="categories" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              12 Categories of Transportation Health
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Comprehensive assessment across all critical business dimensions — from operations and finances to leadership and resilience.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {CATEGORIES.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <div
                  key={idx}
                  className="group p-6 bg-white border border-slate-200 rounded-2xl hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 text-center cursor-default"
                >
                  <div className="flex justify-center mb-4">
                    <div className={`w-14 h-14 rounded-xl ${cat.bg} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                      <Icon size={26} className={cat.color} />
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800 leading-tight">{cat.label}</h3>
                  <div className={`mt-2 mx-auto w-8 h-0.5 rounded-full ${cat.bg} ${cat.color} opacity-50`} />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────────────────── */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">How TBHI Works</h2>
            <p className="text-lg text-slate-600">Three steps to transform your transportation business</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connector line (desktop) */}
            <div className="hidden md:block absolute top-16 left-1/3 right-1/3 h-0.5 bg-blue-200" />

            {[
              { step: '01', title: 'Assess', description: 'Complete our comprehensive questionnaire covering all 12 health categories — takes about 45 minutes.', icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50' },
              { step: '02', title: 'Benchmark', description: 'Compare your TBHI scores against industry standards and peer companies in your transport mode.', icon: BarChart3, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { step: '03', title: 'Improve', description: 'Get AI-powered recommendations with clear action items, prioritized ROI, and progress tracking.', icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition text-center relative">
                  <div className={`mx-auto w-14 h-14 rounded-full ${item.bg} flex items-center justify-center mb-5`}>
                    <Icon size={26} className={item.color} />
                  </div>
                  <div className="text-5xl font-black text-slate-100 mb-2 leading-none">{item.step}</div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3 -mt-2">{item.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Transportation Modes ─────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              Supporting All Transportation Modes
            </h2>
            <p className="text-lg text-slate-600">TBHI assessments tailored for every transportation and logistics business type</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {TRANSPORT_MODES.map((mode, idx) => {
              const Icon = mode.icon;
              return (
                <div
                  key={idx}
                  className="group flex items-center gap-3 p-4 bg-gradient-to-br from-blue-50 to-slate-50 border border-slate-200 rounded-xl hover:shadow-md hover:border-blue-200 transition-all duration-200"
                >
                  <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Icon size={20} className="text-blue-600" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">{mode.name}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Key Features ─────────────────────────────────────────────────────── */}
      <section id="features" className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              Powerful Features for Real Results
            </h2>
            <p className="text-lg text-slate-600">Everything you need to optimize your transportation operations</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {FEATURES.map((feature, idx) => {
              const Icon = feature.icon;
              const bgs = ['bg-blue-50', 'bg-emerald-50', 'bg-orange-50', 'bg-violet-50'];
              const colors = ['text-blue-600', 'text-emerald-600', 'text-orange-600', 'text-violet-600'];
              return (
                <div key={idx} className="group bg-white p-8 rounded-2xl border border-slate-200 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
                  <div className="flex items-start gap-5">
                    <div className={`w-12 h-12 rounded-xl ${bgs[idx]} flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform`}>
                      <Icon size={22} className={colors[idx]} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 mb-2">{feature.title}</h3>
                      <p className="text-slate-600 leading-relaxed">{feature.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────────────── */}
      <section id="pricing" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Simple, Transparent Pricing</h2>
            <p className="text-lg text-slate-600">Choose the plan that fits your transportation business</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 items-start">
            {PRICING.map((tier, idx) => (
              <div
                key={idx}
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
                    {tier.price !== 'Custom' && (
                      <span className={`text-sm ml-1 ${tier.highlighted ? 'text-blue-200' : 'text-slate-500'}`}>/month</span>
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
                    {tier.cta}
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

      {/* ── Who It's For ─────────────────────────────────────────────────── */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Who TBHI Is For</h2>
            <p className="text-lg text-slate-600">Built for every stakeholder in the transportation ecosystem</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHO_FOR.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
                    <Icon size={22} className="text-blue-600" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Benefits & Outcomes ──────────────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">Benefits & Outcomes</h2>
            <p className="text-lg text-slate-600">What you gain from a TBHI assessment</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map((b, idx) => {
              const Icon = b.icon;
              const bgs = ['bg-blue-50','bg-emerald-50','bg-violet-50','bg-orange-50','bg-teal-50','bg-rose-50'];
              const colors = ['text-blue-600','text-emerald-600','text-violet-600','text-orange-600','text-teal-600','text-rose-600'];
              return (
                <div key={idx} className="flex gap-4">
                  <div className={`w-11 h-11 rounded-xl ${bgs[idx]} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <Icon size={20} className={colors[idx]} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1">{b.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Process Overview ─────────────────────────────────────────────────── */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">How the Assessment Works</h2>
            <p className="text-lg text-slate-600">From questionnaire to board-ready report in four steps</p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="relative">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-md transition text-center h-full">
                    <div className={`mx-auto w-12 h-12 rounded-xl ${step.bg} flex items-center justify-center mb-4`}>
                      <Icon size={22} className={step.color} />
                    </div>
                    <div className="text-3xl font-black text-slate-100 mb-1 leading-none">{step.step}</div>
                    <h3 className="font-bold text-slate-900 mb-2 -mt-1">{step.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
                  </div>
                  {idx < PROCESS_STEPS.length - 1 && (
                    <div className="hidden md:flex absolute top-1/2 -right-3 transform -translate-y-1/2 z-10">
                      <ArrowRight size={18} className="text-slate-300" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Social Proof / Testimonials ──────────────────────────────────────── */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">What Transportation Leaders Say</h2>
            <p className="text-lg text-slate-600">Real results from companies that took the TBHI assessment</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-7 hover:shadow-md transition relative">
                <Quote size={28} className="text-slate-100 absolute top-5 right-5" />
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} size={14} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed mb-6 italic">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600">
                    {t.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.title}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Consultant Bio ───────────────────────────────────────────────────── */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid md:grid-cols-5 gap-0">
              {/* Avatar side */}
              <div className="md:col-span-2 bg-gradient-to-br from-blue-950 to-slate-900 p-10 flex flex-col items-center justify-center text-center">
                <div className="w-24 h-24 rounded-2xl bg-white/20 border-2 border-white/30 flex items-center justify-center mb-4">
                  <UserCog size={40} className="text-white" />
                </div>
                <h3 className="text-xl font-bold text-white">TBHI Certified Consultants</h3>
                <p className="text-sm text-blue-200 mt-2">Transportation Performance Specialists</p>
                <div className="flex gap-2 mt-4 flex-wrap justify-center">
                  {['TBHI™ Certified','20+ Yrs Experience','500+ Assessments'].map(badge => (
                    <span key={badge} className="text-[11px] px-2.5 py-1 bg-white/15 border border-white/20 rounded-full text-white font-medium">{badge}</span>
                  ))}
                </div>
              </div>
              {/* Bio side */}
              <div className="md:col-span-3 p-8 md:p-10 flex flex-col justify-center">
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">About Your Assessment Team</p>
                <h4 className="text-2xl font-bold text-slate-900 mb-4">Expert-Led, Data-Driven</h4>
                <p className="text-slate-600 leading-relaxed mb-4">
                  Every TBHI assessment is backed by consultants with deep domain expertise in transportation operations, regulatory compliance, fleet management, and financial performance.
                </p>
                <p className="text-slate-600 leading-relaxed mb-6">
                  Your report is not just software output — it's reviewed and validated by a senior consultant before delivery, ensuring the insights are actionable and context-relevant to your business.
                </p>
                <div className="grid grid-cols-3 gap-4">
                  {[['500+','Assessments Delivered'],['98%','Client Satisfaction'],['12','Vertical Specialties']].map(([val, lbl]) => (
                    <div key={lbl} className="text-center">
                      <p className="text-2xl font-black text-blue-600">{val}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{lbl}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Secure Payment Section ───────────────────────────────────────────── */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-10 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative">
              <div className="w-14 h-14 bg-emerald-500/20 border border-emerald-500/30 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <Lock size={24} className="text-emerald-400" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3">Secure, Simple Payment</h2>
              <p className="text-slate-300 mb-8 max-w-xl mx-auto">
                All transactions are encrypted and processed through Stripe. No contracts. No auto-renewals. Pay once, receive your full TBHI report within 5 business days.
              </p>
              <div className="flex flex-wrap justify-center gap-4 mb-8">
                {[
                  { icon: Shield,      label: 'SSL Encrypted' },
                  { icon: CreditCard,  label: 'Stripe Payments' },
                  { icon: Lock,        label: 'PCI Compliant' },
                  { icon: BadgeCheck,  label: 'Money-Back Guarantee' },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/10 rounded-xl text-sm text-white font-medium">
                    <Icon size={15} className="text-emerald-400" />
                    {label}
                  </div>
                ))}
              </div>
              <Link to="/checkout" className="inline-flex items-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-semibold rounded-xl transition shadow-lg shadow-emerald-900/30">
                <CreditCard size={18} />
                Purchase Your Assessment — Starting at $299
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────────── */}
      <section id="contact" className="py-24 px-4 bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-3xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-1.5 text-sm text-blue-300 font-medium mb-6">
            <Rocket size={13} />
            Start today — free assessment available
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Ready to Transform Your Transportation Business?
          </h2>
          <p className="text-lg text-slate-300 mb-10 max-w-xl mx-auto">
            Join leading transportation companies using TBHI to optimize operations, benchmark performance, and drive sustained growth.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition shadow-lg shadow-blue-900/40 inline-flex items-center justify-center gap-2">
              Start Your Assessment <ArrowRight size={18} />
            </Link>
            <Link to="/signin" className="px-8 py-4 bg-white/10 hover:bg-white/15 text-white font-semibold rounded-xl transition border border-white/20 inline-flex items-center justify-center">
              Sign In to Platform
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="bg-slate-950 text-slate-400 py-14 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
                  <Activity size={13} className="text-white" />
                </div>
                <span className="text-white font-bold text-lg">TBHI</span>
              </div>
              <p className="text-sm leading-relaxed">Transportation Business Health Index — the enterprise standard for transportation performance intelligence.</p>
            </div>
            <div>
              <h5 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Product</h5>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#features"   className="hover:text-white transition">Features</a></li>
                <li><a href="#pricing"    className="hover:text-white transition">Pricing</a></li>
                <li><a href="#categories" className="hover:text-white transition">Categories</a></li>
              </ul>
            </div>
            <div>
              <h5 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Platform</h5>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/signin"   className="hover:text-white transition">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-white transition">Get Started</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="text-white font-semibold mb-4 text-sm uppercase tracking-wide">Legal</h5>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#" className="hover:text-white transition">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition">Terms of Service</a></li>
                <li><a href="#" className="hover:text-white transition">Compliance</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 mb-6">
            <p className="text-xs text-slate-500 leading-relaxed max-w-4xl">
              <span className="font-semibold text-slate-400">Disclaimer:</span> The Transportation Business Health Index (TBHI™) assessment and all associated reports, scores, and recommendations are provided for informational and benchmarking purposes only. TBHI™ scores do not constitute legal, financial, investment, accounting, or regulatory compliance advice. Results reflect data submitted by the assessed entity at a point in time and should not be relied upon as a definitive evaluation of business value, creditworthiness, or regulatory standing. TBHI LLC and its affiliates accept no liability for decisions made on the basis of TBHI™ output. Users should consult qualified legal, financial, and compliance professionals before making material business decisions.
            </p>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm">&copy; {year} Transportation Business Health Index. All rights reserved.</p>
            <div className="flex gap-6 text-sm">
              <a href="#" className="hover:text-white transition">Twitter</a>
              <a href="#" className="hover:text-white transition">LinkedIn</a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
