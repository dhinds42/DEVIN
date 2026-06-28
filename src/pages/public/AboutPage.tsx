import { Users, Target, Award, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const TEAM = [
  { initials: 'JM', name: 'James Morrison',   title: 'Founder & CEO',             bio: '20+ years in transportation strategy and operational excellence for Fortune 500 carriers.' },
  { initials: 'SK', name: 'Sandra Kowalski',  title: 'Chief Analytics Officer',   bio: 'Former McKinsey partner specializing in logistics benchmarking and performance transformation.' },
  { initials: 'RT', name: 'Robert Tanaka',    title: 'Head of Engineering',        bio: 'Built data platforms for NEMT, freight brokerage, and last-mile delivery at scale.' },
];

const VALUES = [
  { icon: Target, title: 'Data-Driven Clarity', desc: 'We replace gut-feel decisions with objective, benchmarked intelligence built on real transportation data.' },
  { icon: Users,  title: 'Client Partnership',  desc: 'We succeed when our clients succeed. Every assessment is reviewed by a senior consultant before delivery.' },
  { icon: Award,  title: 'Industry Expertise',  desc: 'Built by operators, for operators. Our team has lived the challenges transportation companies face every day.' },
];

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="py-20 px-4 bg-gradient-to-br from-blue-950 to-slate-900 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-6">About TBHI</h1>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto">
            The Transportation Business Health Index was built by operators, for operators — with one mission:
            give every transportation company access to the same performance intelligence that Fortune 500 fleets use.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Our Mission</p>
            <h2 className="text-4xl font-bold text-slate-900 mb-6">Democratizing Transportation Intelligence</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              For too long, comprehensive business health assessments have been available only to the largest carriers
              with the budget to hire Big 4 consultants. TBHI changes that.
            </p>
            <p className="text-slate-600 leading-relaxed mb-6">
              We built a platform that delivers institutional-quality diagnostics — benchmarked against real peer data
              across 12 categories — at a price every operator can afford.
            </p>
            <Link to="/register" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition">
              Start Your Assessment <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[['500+','Assessments Delivered'],['98%','Client Satisfaction'],['12','Health Categories'],['11','Transport Modes'],['20+','Years Experience'],['3','Day Report Delivery']].map(([val, lbl]) => (
              <div key={lbl} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center">
                <p className="text-3xl font-black text-blue-600">{val}</p>
                <p className="text-xs text-slate-500 mt-1">{lbl}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">What We Stand For</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {VALUES.map((v, i) => {
              const Icon = v.icon;
              const bgs = ['bg-blue-50','bg-emerald-50','bg-orange-50'];
              const colors = ['text-blue-600','text-emerald-600','text-orange-600'];
              return (
                <div key={i} className="bg-white border border-slate-200 rounded-2xl p-7 hover:shadow-md transition">
                  <div className={`w-12 h-12 ${bgs[i]} rounded-xl flex items-center justify-center mb-5`}>
                    <Icon size={22} className={colors[i]} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">{v.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Leadership Team</h2>
            <p className="text-lg text-slate-600">Operators, analysts, and engineers who have lived the problem</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {TEAM.map((member, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl p-7 text-center hover:shadow-md transition">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold mx-auto mb-4">
                  {member.initials}
                </div>
                <h3 className="font-bold text-slate-900 mb-1">{member.name}</h3>
                <p className="text-xs text-blue-600 font-semibold mb-3">{member.title}</p>
                <p className="text-sm text-slate-500 leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-br from-blue-950 to-slate-900">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to transform your transportation business?</h2>
          <p className="text-lg text-slate-300 mb-8">Join leading carriers who rely on TBHI to drive performance.</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition">
            Start Free Assessment <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
