import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Check, Save, Loader2, CheckCircle2,
  Building2, DollarSign, Settings, Truck, ShieldCheck, Scale,
  Users, Cpu, Star, TrendingUp, Crown, Shield, Clock, AlertCircle,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import { INTAKE_SECTIONS, isSectionComplete, type SectionData } from './intakeDefinitions';
import { useIntakeForm } from '../../hooks/useIntakeForm';
import QuestionField from '../../components/intake/QuestionField';
import { TRANSPORTATION_MODE_LABELS, type TransportationMode } from '../../types';

const SECTION_ICONS = [
  Building2, DollarSign, Settings, Truck, ShieldCheck,
  Scale, Users, Cpu, Star, TrendingUp, Crown, Shield,
];

function formatSavedTime(d: Date): string {
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 5) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function IntakeFormPage() {
  const { id } = useParams<{ id: string }>();
  const {
    formData,
    currentSection,
    completedSections,
    saving,
    loading,
    lastSaved,
    error,
    updateField,
    navigateToSection,
    submitIntake,
  } = useIntakeForm(id!);

  const sectionIndex = INTAKE_SECTIONS.findIndex(s => s.key === currentSection);
  const section = INTAKE_SECTIONS[sectionIndex];
  const sectionData = (formData[currentSection] || {}) as SectionData;
  const totalSections = INTAKE_SECTIONS.length;
  const completedCount = completedSections.length;
  const overallPct = Math.round((completedCount / totalSections) * 100);

  const isLastSection = sectionIndex === totalSections - 1;
  const isFirstSection = sectionIndex === 0;

  const canGoNext = !isLastSection;
  const canGoPrev = !isFirstSection;

  const handleNext = () => {
    if (canGoNext) navigateToSection(INTAKE_SECTIONS[sectionIndex + 1].key);
  };
  const handlePrev = () => {
    if (canGoPrev) navigateToSection(INTAKE_SECTIONS[sectionIndex - 1].key);
  };

  // ── Loading / Error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50">
        <div className="text-center">
          <Loader2 size={40} className="mx-auto text-primary-600 animate-spin mb-4" />
          <p className="text-navy-600 font-medium">Loading your intake form…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-50 p-4">
        <div className="card p-8 max-w-md text-center">
          <AlertCircle size={40} className="mx-auto text-error-500 mb-4" />
          <h2 className="text-lg font-bold text-navy-900 mb-2">Something went wrong</h2>
          <p className="text-navy-500 mb-6">{error}</p>
          <Link to="/assessments" className="btn-primary">Back to Assessments</Link>
        </div>
      </div>
    );
  }

  const Icon = SECTION_ICONS[sectionIndex];

  return (
    <div className="min-h-screen flex flex-col bg-navy-50">

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-navy-100 px-4 md:px-6 py-3 flex items-center justify-between gap-4 flex-shrink-0 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/assessments" className="p-1.5 rounded-lg hover:bg-navy-50 text-navy-500 transition-colors flex-shrink-0">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <p className="text-xs text-navy-400 font-medium">Transportation Health Check</p>
            <p className="text-sm font-bold text-navy-900 truncate">Intake Form</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="hidden sm:flex flex-1 items-center gap-3 max-w-sm mx-4">
          <div className="flex-1 h-2 bg-navy-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-500 rounded-full transition-all duration-500"
              style={{ width: `${overallPct}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-navy-600 whitespace-nowrap">
            {completedCount}/{totalSections} sections
          </span>
        </div>

        {/* Save indicator */}
        <div className="flex items-center gap-2 text-xs text-navy-400 flex-shrink-0">
          {saving ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span className="hidden sm:inline">Saving…</span>
            </>
          ) : lastSaved ? (
            <>
              <Check size={13} className="text-success-500" />
              <span className="hidden sm:inline">Saved {formatSavedTime(lastSaved)}</span>
            </>
          ) : (
            <>
              <Clock size={13} />
              <span className="hidden sm:inline">Draft</span>
            </>
          )}
        </div>
      </header>

      <div className="flex flex-1 min-h-0">

        {/* ── Sidebar (desktop) ─────────────────────────────────────────────── */}
        <aside className="hidden lg:flex flex-col w-72 bg-navy-900 flex-shrink-0 overflow-y-auto">
          <div className="px-6 pt-6 pb-4 border-b border-navy-700">
            <p className="text-xs font-semibold text-navy-400 uppercase tracking-wider mb-1">Progress</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-navy-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-400 rounded-full transition-all duration-500"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
              <span className="text-sm font-bold text-white">{overallPct}%</span>
            </div>
            <p className="text-xs text-navy-400 mt-1">{completedCount} of {totalSections} sections complete</p>
          </div>

          <nav className="flex-1 py-4">
            {INTAKE_SECTIONS.map((s, i) => {
              const SIcon = SECTION_ICONS[i];
              const isComplete = completedSections.includes(s.key);
              const isCurrent = s.key === currentSection;
              return (
                <button
                  key={s.key}
                  onClick={() => navigateToSection(s.key)}
                  className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-all group ${
                    isCurrent
                      ? 'bg-primary-600/20 text-white'
                      : 'text-navy-400 hover:bg-navy-800 hover:text-navy-200'
                  }`}
                >
                  {/* Status indicator */}
                  <span className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border ${
                    isComplete
                      ? 'bg-success-500 border-success-500'
                      : isCurrent
                      ? 'border-primary-400 bg-primary-400/20'
                      : 'border-navy-600 bg-transparent'
                  }`}>
                    {isComplete
                      ? <Check size={11} className="text-white" strokeWidth={3} />
                      : <span className={`text-[9px] font-bold ${isCurrent ? 'text-primary-300' : 'text-navy-500'}`}>{i + 1}</span>
                    }
                  </span>

                  <SIcon size={15} className={`flex-shrink-0 ${isCurrent ? 'text-primary-400' : ''}`} />
                  <span className={`text-sm font-medium truncate ${isCurrent ? 'text-white' : ''}`}>{s.title}</span>

                  {isCurrent && <ChevronRight size={14} className="ml-auto text-primary-400 flex-shrink-0" />}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ── Mobile section tabs ───────────────────────────────────────────── */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-navy-100 z-20 px-4 py-2">
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={handlePrev}
              disabled={isFirstSection}
              className="p-2 rounded-lg text-navy-500 disabled:opacity-30 hover:bg-navy-50 transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="text-center flex-1">
              <p className="text-xs text-navy-400">Section {sectionIndex + 1} of {totalSections}</p>
              <p className="text-sm font-bold text-navy-900">{section?.title}</p>
            </div>
            {isLastSection ? (
              <button
                onClick={submitIntake}
                className="px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 transition-colors"
              >
                Submit
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="p-2 rounded-lg text-navy-500 hover:bg-navy-50 transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        </div>

        {/* ── Main form area ─────────────────────────────────────────────────── */}
        <main className="flex-1 overflow-y-auto pb-24 lg:pb-0">
          <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8">

            {/* Section header */}
            <div className="flex items-start gap-4 mb-8">
              <div className="p-3 rounded-2xl bg-primary-100 text-primary-600 flex-shrink-0">
                <Icon size={28} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-navy-400 uppercase tracking-wider">
                    Section {sectionIndex + 1} of {totalSections}
                  </span>
                  {completedSections.includes(currentSection) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-100 text-success-700 text-xs font-semibold">
                      <CheckCircle2 size={11} strokeWidth={2.5} /> Complete
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-navy-900">{section?.title}</h2>
                <p className="text-navy-500 mt-1 text-sm">{section?.description}</p>
              </div>
            </div>

            {/* Questions */}
            {section && (
              <div className="space-y-7">
                {section.questions.map(q => (
                  <div key={q.id} className="bg-white rounded-xl border border-navy-100 p-5 shadow-sm">
                    <QuestionField
                      question={q}
                      value={sectionData[q.id]}
                      sectionData={sectionData}
                      onChange={(id, val) => updateField(currentSection, id, val)}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Desktop navigation */}
            <div className="hidden lg:flex items-center justify-between mt-10 pt-6 border-t border-navy-100">
              <button
                onClick={handlePrev}
                disabled={isFirstSection}
                className="btn-ghost gap-2 disabled:opacity-30"
              >
                <ArrowLeft size={16} /> Previous
              </button>

              <div className="flex items-center gap-3">
                {/* Save draft */}
                <button
                  onClick={() => navigateToSection(currentSection)}
                  disabled={saving}
                  className="btn-secondary gap-2 py-2.5 px-4 text-sm"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save Draft
                </button>

                {isLastSection ? (
                  <button
                    onClick={submitIntake}
                    disabled={saving}
                    className="btn-primary gap-2"
                  >
                    <CheckCircle2 size={16} />
                    Submit Intake
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    className="btn-primary gap-2"
                  >
                    Next Section <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Completion hint on last section */}
            {isLastSection && (
              <div className="mt-6 p-4 bg-primary-50 rounded-xl border border-primary-200">
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={20} className="text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-primary-800">Ready to submit?</p>
                    <p className="text-xs text-primary-600 mt-0.5">
                      Submitting will create your assessment and allow your consultant to begin the full health check analysis.
                      Completed {completedCount} of {totalSections} sections.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
