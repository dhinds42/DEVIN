import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Activity, Menu, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const NAV_LINKS = [
  { label: 'Home',     to: '/'         },
  { label: 'Features', to: '/features' },
  { label: 'Pricing',  to: '/pricing'  },
  { label: 'About',    to: '/about'    },
];

function PublicNav() {
  const { user, profile } = useAuth();
  const [open, setOpen] = useState(false);

  const portalHref =
    profile?.role === 'admin' || profile?.role === 'consultant'
      ? '/dashboard'
      : '/portal';

  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
              <Activity size={16} className="text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900">TBHI</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to={portalHref}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition"
              >
                Go to Portal
              </Link>
            ) : (
              <>
                <Link to="/signin" className="text-sm text-slate-600 hover:text-blue-600 font-medium transition">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button onClick={() => setOpen(o => !o)} className="md:hidden p-1 text-slate-600">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden border-t border-slate-100 py-3 space-y-1">
            {NAV_LINKS.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <div className="pt-2 space-y-2 border-t border-slate-100 mt-2">
              {user ? (
                <Link
                  to={portalHref}
                  onClick={() => setOpen(false)}
                  className="block px-3 py-2 text-center bg-blue-600 text-white rounded-lg font-semibold text-sm"
                >
                  Go to Portal
                </Link>
              ) : (
                <>
                  <Link
                    to="/signin"
                    onClick={() => setOpen(false)}
                    className="block px-3 py-2 text-center border border-slate-200 text-slate-700 rounded-lg font-medium text-sm"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="block px-3 py-2 text-center bg-blue-600 text-white rounded-lg font-semibold text-sm"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}

function PublicFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-slate-950 text-slate-400 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
                <Activity size={13} className="text-white" />
              </div>
              <span className="text-white font-bold text-lg">TBHI</span>
            </div>
            <p className="text-sm leading-relaxed">
              Transportation Business Health Index — the enterprise standard for transportation performance intelligence.
            </p>
          </div>
          <div>
            <h5 className="text-white font-semibold mb-3 text-sm uppercase tracking-wide">Product</h5>
            <ul className="space-y-2 text-sm">
              <li><Link to="/features" className="hover:text-white transition">Features</Link></li>
              <li><Link to="/pricing"  className="hover:text-white transition">Pricing</Link></li>
              <li><Link to="/about"    className="hover:text-white transition">About</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="text-white font-semibold mb-3 text-sm uppercase tracking-wide">Platform</h5>
            <ul className="space-y-2 text-sm">
              <li><Link to="/signin"   className="hover:text-white transition">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Get Started</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="text-white font-semibold mb-3 text-sm uppercase tracking-wide">Legal</h5>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition">Terms of Service</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="text-sm">&copy; {year} Transportation Business Health Index. All rights reserved.</p>
          <div className="flex gap-5 text-sm">
            <a href="#" className="hover:text-white transition">Twitter</a>
            <a href="#" className="hover:text-white transition">LinkedIn</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <PublicNav />
      <main className="flex-1 pt-16">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
