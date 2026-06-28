import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  ClipboardCheck, Plus, ArrowRight, Truck, Warehouse, Package,
  Ship, Plane, Train, MapPin, GraduationCap, Route, Loader2,
  CheckCircle2, Clock, FileEdit, ChevronDown, ChevronUp, BarChart2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { TRANSPORTATION_MODE_LABELS, type TransportationMode } from '../../types';
import { INTAKE_SECTIONS } from './intakeDefinitions';
import { RiskBadge } from '../../components/scoring/ScoreComponents';

const MODE_ICONS: Record<TransportationMode, LucideIcon> = {
  trucking: Truck, logistics: Package, freight_brokerage: Route,
  warehousing: Warehouse, nemt: MapPin, last_mile_delivery: Package,
  transit: Train, school_transportation: GraduationCap,
  rail: Train, maritime: Ship, aviation: Plane,
};

const STATUS_STYLES = {
  draft: 'bg-navy-100 text-navy-700',
  in_progress: 'bg-warning-100 text-warning-800',
  completed: 'bg-success-100 text-success-800',
  reviewed: 'bg-primary-100 text-primary-800',
};

const STATUS_LABELS = {
  draft: 'Draft', in_progress: 'In Progress',
  completed: 'Completed', reviewed: 'Reviewed',
};

interface IntakeRow {
  id: string;
  transportation_mode: TransportationMode;
  status: 'draft' | 'in_progress';
  completed_sections: string[];
  current_section: string;
  last_saved_at: string | null;
  created_at: string;
}

interface AssessmentRow {
  id: string;
  transportation_mode: TransportationMode;
  status: 'draft' | 'in_progress' | 'completed' | 'reviewed';
  overall_score: number | null;
  created_at: string;
  completed_at: string | null;
}

export default function AssessmentsPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const [showModeSelect, setShowModeSelect] = useState(false);
  const [intakes, setIntakes] = useState<IntakeRow[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(
    (location.state as { submitted?: boolean } | null)?.submitted ?? false
  );
  const submittedAssessmentId = (location.state as { assessmentId?: string } | null)?.assessmentId ?? null;

  const modes = Object.keys(TRANSPORTATION_MODE_LABELS) as TransportationMode[];

  useEffect(() => {
    if (!profile?.organization_id) {
      setLoading(false);
      return;
    }
    const orgId = profile.organization_id;

    Promise.all([
      supabase
        .from('intake_submissions')
        .select('id, transportation_mode, status, completed_sections, current_section, last_saved_at, created_at')
        .eq('organization_id', orgId)
        .in('status', ['draft', 'in_progress'])
        .order('created_at', { ascending: false }),
      supabase
        .from('assessments')
        .select('id, transportation_mode, status, overall_score, created_at, completed_at')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false }),
    ]).then(([intakeRes, assessRes]) => {
      setIntakes((intakeRes.data as IntakeRow[]) || []);
      setAssessments((assessRes.data as AssessmentRow[]) || []);
      setLoading(false);
    });
  }, [profile?.organization_id]);

  const hasAny = intakes.length > 0 || assessments.length > 0;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">

      {/* Success toast */}
      {submitted && (
        <div className="flex items-center gap-3 p-4 bg-success-50 border border-success-200 rounded-xl animate-fade-in">
          <CheckCircle2 size={20} className="text-success-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-success-800">Intake submitted! Your TBHI score has been computed.</p>
            <p className="text-xs text-success-600">Your assessment has been created and your consultant will be in touch.</p>
          </div>
          <div className="flex items-center gap-2">
            {submittedAssessmentId && (
              <Link
                to={`/assessments/${submittedAssessmentId}/score`}
                className="flex items-center gap-1 px-3 py-1.5 bg-success-600 text-white text-xs font-semibold rounded-lg hover:bg-success-700 transition-colors"
              >
                <BarChart2 size={13} /> View Score
              </Link>
            )}
            <button onClick={() => setSubmitted(false)} className="text-success-500 hover:text-success-700 text-lg leading-none">&times;</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Assessments</h1>
          <p className="text-navy-500 mt-1 text-sm">
            Evaluate your transportation business health across 12 critical categories.
          </p>
        </div>
        <button
          onClick={() => setShowModeSelect(p => !p)}
          className="btn-primary gap-2"
        >
          <Plus size={18} />
          New Assessment
          {showModeSelect ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Mode selection */}
      {showModeSelect && (
        <div className="card p-6 animate-fade-in">
          <h2 className="text-lg font-semibold text-navy-900 mb-1">Select Transportation Mode</h2>
          <p className="text-sm text-navy-500 mb-5">
            Each mode has tailored questions and industry benchmarks.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {modes.map(m => {
              const Icon = MODE_ICONS[m];
              return (
                <Link
                  key={m}
                  to={`/assessments/new?mode=${m}`}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-navy-100 hover:border-primary-300 hover:bg-primary-50 transition-all group"
                >
                  <Icon size={22} className="text-navy-400 group-hover:text-primary-600 transition-colors" />
                  <span className="text-xs font-semibold text-navy-700 group-hover:text-primary-700 text-center leading-tight">
                    {TRANSPORTATION_MODE_LABELS[m]}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="card p-12 flex items-center justify-center gap-3">
          <Loader2 size={24} className="text-primary-500 animate-spin" />
          <span className="text-navy-500 font-medium">Loading assessments…</span>
        </div>
      ) : !hasAny ? (
        <EmptyState onStart={() => setShowModeSelect(true)} />
      ) : (
        <div className="space-y-6">
          {/* In-progress intakes */}
          {intakes.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-navy-700 mb-3 flex items-center gap-2">
                <FileEdit size={16} className="text-warning-500" /> Drafts &amp; In Progress
              </h2>
              <div className="card overflow-hidden divide-y divide-navy-100">
                {intakes.map(intake => {
                  const Icon = MODE_ICONS[intake.transportation_mode];
                  const sectPct = Math.round((intake.completed_sections.length / INTAKE_SECTIONS.length) * 100);
                  return (
                    <Link
                      key={intake.id}
                      to={`/assessments/intake/${intake.id}`}
                      className="flex items-center justify-between px-5 py-4 hover:bg-navy-50 transition-colors group"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="p-2.5 bg-warning-50 text-warning-600 rounded-lg flex-shrink-0">
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-navy-900">
                            {TRANSPORTATION_MODE_LABELS[intake.transportation_mode]} — Intake Form
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-24 h-1.5 bg-navy-100 rounded-full overflow-hidden">
                              <div className="h-full bg-warning-400 rounded-full" style={{ width: `${sectPct}%` }} />
                            </div>
                            <span className="text-xs text-navy-400">
                              {intake.completed_sections.length}/{INTAKE_SECTIONS.length} sections
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          intake.status === 'draft' ? 'bg-navy-100 text-navy-600' : 'bg-warning-100 text-warning-800'
                        }`}>
                          {intake.status === 'draft' ? 'Draft' : 'In Progress'}
                        </span>
                        <span className="text-sm font-bold text-warning-600">{sectPct}%</span>
                        <ArrowRight size={16} className="text-navy-300 group-hover:text-primary-500 transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Completed / reviewed assessments */}
          {assessments.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-navy-700 mb-3 flex items-center gap-2">
                <Clock size={16} className="text-navy-400" /> Assessment History
              </h2>
              <div className="card overflow-hidden divide-y divide-navy-100">
                {assessments.map(a => {
                  const Icon = MODE_ICONS[a.transportation_mode];
                  return (
                    <Link
                      key={a.id}
                      to={`/assessments/${a.id}`}
                      className="flex items-center justify-between px-5 py-4 hover:bg-navy-50 transition-colors group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2.5 bg-primary-50 text-primary-600 rounded-lg flex-shrink-0">
                          <Icon size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-navy-900">
                            {TRANSPORTATION_MODE_LABELS[a.transportation_mode]} Assessment
                          </p>
                          <p className="text-xs text-navy-400 mt-0.5">
                            {a.completed_at
                              ? `Completed ${new Date(a.completed_at).toLocaleDateString()}`
                              : `Started ${new Date(a.created_at).toLocaleDateString()}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 flex-shrink-0">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[a.status]}`}>
                          {STATUS_LABELS[a.status]}
                        </span>
                        {a.overall_score !== null && (
                          <div className="flex items-center gap-2">
                            <RiskBadge score={a.overall_score} size="sm" />
                            <span className="text-lg font-bold text-navy-900">{Math.round(a.overall_score)}</span>
                          </div>
                        )}
                        <Link
                          to={`/assessments/${a.id}/score`}
                          onClick={e => e.stopPropagation()}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
                        >
                          <BarChart2 size={13} /> Score
                        </Link>
                        <ArrowRight size={16} className="text-navy-300 group-hover:text-primary-500 transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyState({ onStart }: { onStart: () => void }) {
  return (
    <div className="card p-14 text-center">
      <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <ClipboardCheck size={32} className="text-primary-500" />
      </div>
      <h3 className="text-xl font-bold text-navy-900">No Assessments Yet</h3>
      <p className="text-navy-500 mt-2 mb-6 max-w-sm mx-auto text-sm">
        Start your first Transportation Health Check to get a comprehensive score across 12 business categories.
      </p>
      <button onClick={onStart} className="btn-primary gap-2">
        <Plus size={18} /> Start Your First Assessment
      </button>
    </div>
  );
}
