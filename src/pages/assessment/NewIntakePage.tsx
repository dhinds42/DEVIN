import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  Truck, Package, Route, Warehouse, MapPin,
  Train, GraduationCap, Ship, Plane, Loader2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { TRANSPORTATION_MODE_LABELS, type TransportationMode } from '../../types';

const MODE_ICONS: Record<TransportationMode, LucideIcon> = {
  trucking: Truck,
  logistics: Package,
  freight_brokerage: Route,
  warehousing: Warehouse,
  nemt: MapPin,
  last_mile_delivery: Package,
  transit: Train,
  school_transportation: GraduationCap,
  rail: Train,
  maritime: Ship,
  aviation: Plane,
};

const MODE_DESCRIPTIONS: Record<TransportationMode, string> = {
  trucking: 'Full truckload, LTL, regional & OTR',
  logistics: '3PL, supply chain management',
  freight_brokerage: 'Freight brokerage & forwarding',
  warehousing: 'Warehousing & distribution',
  nemt: 'Non-Emergency Medical Transport',
  last_mile_delivery: 'Final-mile & parcel delivery',
  transit: 'Public transit & bus operations',
  school_transportation: 'Student transportation',
  rail: 'Rail freight & passenger',
  maritime: 'Water transportation & ports',
  aviation: 'Air cargo & charter',
};

export default function NewIntakePage() {
  const [searchParams] = useSearchParams();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mode = searchParams.get('mode') as TransportationMode | null;

  useEffect(() => {
    if (!mode || !profile) return;

    if (!profile.organization_id) {
      setError('Your account is not linked to an organization. Please contact your administrator.');
      return;
    }

    const create = async () => {
      setCreating(true);
      const { data, error: err } = await supabase
        .from('intake_submissions')
        .insert({
          organization_id: profile.organization_id,
          created_by: profile.id,
          transportation_mode: mode,
          status: 'draft',
          section_data: {},
          completed_sections: [],
          current_section: 'company_profile',
        })
        .select('id')
        .single();

      if (err || !data) {
        setError('Failed to create intake. Please try again.');
        setCreating(false);
        return;
      }

      navigate(`/assessments/intake/${data.id}`, { replace: true });
    };

    create();
  }, [mode, profile, navigate]);

  // Show loading while creating
  if (mode && creating && !error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50">
        <div className="text-center">
          <Loader2 size={40} className="mx-auto text-primary-600 animate-spin mb-4" />
          <p className="text-navy-700 font-medium">Preparing your intake form…</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50 p-4">
        <div className="card p-8 max-w-md w-full text-center">
          <AlertCircle size={40} className="mx-auto text-error-500 mb-4" />
          <h2 className="text-lg font-bold text-navy-900 mb-2">Unable to Start</h2>
          <p className="text-navy-500 mb-6">{error}</p>
          <Link to="/assessments" className="btn-primary">Back to Assessments</Link>
        </div>
      </div>
    );
  }

  // Mode selection (no ?mode= param)
  const modes = Object.keys(TRANSPORTATION_MODE_LABELS) as TransportationMode[];

  return (
    <div className="min-h-screen bg-navy-50">
      {/* Header */}
      <div className="bg-white border-b border-navy-100 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-navy-900">New Health Check</h1>
            <p className="text-sm text-navy-500 mt-0.5">Select your primary transportation mode to begin</p>
          </div>
          <Link to="/assessments" className="btn-ghost text-sm">Cancel</Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-navy-900">What type of transportation business are you?</h2>
          <p className="text-navy-500 mt-2">Each mode has tailored questions and industry-specific benchmarks.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modes.map((m) => {
            const Icon = MODE_ICONS[m];
            return (
              <Link
                key={m}
                to={`/assessments/new?mode=${m}`}
                className="group card p-6 flex items-start gap-4 hover:border-primary-300 hover:shadow-md transition-all cursor-pointer no-underline"
              >
                <div className="p-3 rounded-xl bg-primary-50 text-primary-600 group-hover:bg-primary-100 transition-colors flex-shrink-0">
                  <Icon size={24} />
                </div>
                <div>
                  <p className="font-semibold text-navy-900 group-hover:text-primary-700 transition-colors">
                    {TRANSPORTATION_MODE_LABELS[m]}
                  </p>
                  <p className="text-sm text-navy-500 mt-0.5">{MODE_DESCRIPTIONS[m]}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
