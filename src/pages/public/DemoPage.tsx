import { Play, CheckCircle, ArrowRight, Monitor, BarChart3, FileBarChart } from 'lucide-react';
import { Link } from 'react-router-dom';

const STEPS = [
  { icon: Monitor,      step: '01', title: 'Submit Your Data',       desc: 'Complete our structured intake questionnaire covering all 12 health categories in under 30 minutes.' },
  { icon: BarChart3,    step: '02', title: 'AI Analysis Runs',       desc: 'Our scoring engine benchmarks your responses against thousands of industry data points automatically.' },
  { icon: FileBarChart, step: '03', title: 'Receive Your Report',    desc: 'Get a comprehensive TBHI report with scores, rankings, and prioritized recommendations within 3 days.' },
];

const HIGHLIGHTS = [
  'Full 12-category assessment walkthrough',
  'Live benchmark comparison preview',
  'Sample TBHI executive report',
  'Q&A with a TBHI consultant',
];

export default function DemoPage() {
  return (
    <div>
      {/* Hero */}
      <section className="py-20 px-4 bg-gradient-to-br from-blue-950 to-slate-900 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-sm text-blue-200 font-medium mb-6">
            <Play size={13} className="fill-blue-200" />
            See TBHI in action
          </div>
          <h1 className="text-5xl font-bold mb-6">Request a Live Demo</h1>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto">
            Watch how TBHI transforms raw transportation data into actionable performance intelligence — in under 45 minutes.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">The Process</p>
            <h2 className="text-4xl font-bold text-slate-900">How the Assessment Works</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="relative bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-md transition">
                  <div className="absolute -top-4 left-8 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                    Step {s.step}
                  </div>
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-5 mt-2">
                    <Icon size={22} className="text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-3">{s.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo request form */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm">
            <div className="grid md:grid-cols-2 gap-10">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-4">What You'll See</h2>
                <ul className="space-y-3">
                  {HIGHLIGHTS.map((h, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm text-slate-700">
                      <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                  <p className="text-sm text-blue-800 font-medium">45-minute session · No commitment required</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="input-label">Full Name</label>
                  <input type="text" className="input-field" placeholder="Jane Smith" />
                </div>
                <div>
                  <label className="input-label">Work Email</label>
                  <input type="email" className="input-field" placeholder="jane@company.com" />
                </div>
                <div>
                  <label className="input-label">Company</label>
                  <input type="text" className="input-field" placeholder="Acme Transport LLC" />
                </div>
                <div>
                  <label className="input-label">Fleet Size</label>
                  <select className="input-field">
                    <option value="">Select range</option>
                    <option>1 – 10 vehicles</option>
                    <option>11 – 50 vehicles</option>
                    <option>51 – 200 vehicles</option>
                    <option>200+ vehicles</option>
                  </select>
                </div>
                <Link
                  to="/register"
                  className="block w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-center font-semibold rounded-xl transition"
                >
                  Schedule Demo <ArrowRight size={14} className="inline ml-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
