import { ChevronRight, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useTransportationModes } from '../../hooks/useEngineData';
import { QuestionnaireEngine } from '../../components/engines/QuestionnaireEngine';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function ClientHealthCheckPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { data: modes, loading: modesLoading } = useTransportationModes();
  const [selectedMode, setSelectedMode] = useState<string | undefined>();
  const [assessmentId, setAssessmentId] = useState<string | undefined>();
  const [creating, setCreating] = useState(false);

  const startAssessment = async (modeId: string) => {
    if (!profile?.organization_id) return;
    setCreating(true);
    const mode = modes.find(m => m.id === modeId);
    const { data } = await supabase.from('assessments').insert({
      organization_id: profile.organization_id,
      consultant_id: profile.id,
      status: 'in_progress',
      transportation_mode: mode?.code ?? modeId,
      assessment_type: 'health_check',
    }).select().single();
    if (data) {
      setAssessmentId(data.id);
      setSelectedMode(modeId);
    }
    setCreating(false);
  };

  const handleComplete = () => {
    navigate('/portal/assessments');
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <span>Portal</span><ChevronRight size={11} /><span className="text-slate-600 font-medium">Health Check Intake</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Health Check Intake</h1>
        <p className="text-slate-500 mt-1 text-sm">
          Answer questions about your operations — all questions are powered by the question bank.
        </p>
      </div>

      {/* Step 1 — select mode */}
      {!assessmentId && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList size={16} className="text-primary-600" />
            <p className="text-sm font-bold text-slate-800">Select your transportation mode to begin</p>
          </div>
          {modesLoading ? (
            <div className="grid grid-cols-2 gap-2">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />)}</div>
          ) : modes.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No transportation modes configured. Add entries to the <code className="bg-slate-100 px-1 rounded">transportation_modes</code> table.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {modes.map(m => (
                <button
                  key={m.id}
                  onClick={() => startAssessment(m.id)}
                  disabled={creating}
                  className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 hover:border-primary-400 hover:bg-primary-50 text-left transition-all text-sm font-semibold text-slate-700 hover:text-primary-700 disabled:opacity-50"
                >
                  <span className="truncate">{m.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 2 — questionnaire engine */}
      {assessmentId && selectedMode && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <QuestionnaireEngine
            assessmentId={assessmentId}
            modeId={selectedMode}
            onComplete={handleComplete}
          />
        </div>
      )}
    </div>
  );
}
