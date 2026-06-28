import { useNavigate } from 'react-router-dom';
import { FileText, Clock, CheckCircle, AlertCircle, ChevronRight, BarChart3 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrgReports } from '../../hooks/useHealthReport';

const STATUS_CFG = {
  ready:      { label: 'Ready',      cls: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle },
  approved:   { label: 'Approved',   cls: 'text-blue-700 bg-blue-50 border-blue-200',         icon: CheckCircle },
  generating: { label: 'Generating', cls: 'text-amber-700 bg-amber-50 border-amber-200',      icon: Clock },
  failed:     { label: 'Failed',     cls: 'text-red-700 bg-red-50 border-red-200',            icon: AlertCircle },
} as const;

export default function ReportsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { reports, loading } = useOrgReports(profile?.organization_id ?? null);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Reports</h1>
        <p className="text-navy-500 mt-1">Transportation Business Health Check reports for your organization.</p>
      </div>

      {loading && (
        <div className="flex items-center justify-center h-32 gap-3">
          <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-navy-500 text-sm">Loading reports…</span>
        </div>
      )}

      {!loading && reports.length === 0 && (
        <div className="card p-12 text-center space-y-4">
          <FileText size={48} className="mx-auto text-navy-300" />
          <div>
            <h3 className="text-lg font-semibold text-navy-700">No Reports Generated</h3>
            <p className="text-navy-500 mt-2 max-w-md mx-auto text-sm">
              Open a completed assessment and click <strong>Generate Report</strong> to create a
              Transportation Business Health Check report.
            </p>
          </div>
          <button onClick={() => navigate('/assessments')} className="btn-primary gap-2 mx-auto">
            <BarChart3 size={15} />Go to Assessments
          </button>
        </div>
      )}

      {!loading && reports.length > 0 && (
        <div className="space-y-3">
          {reports.map(r => {
            const scfg = STATUS_CFG[r.status as keyof typeof STATUS_CFG] ?? STATUS_CFG.generating;
            const Icon = scfg.icon;
            return (
              <button
                key={r.id}
                onClick={() => navigate(`/assessments/${r.assessment_id}/report`)}
                className="card w-full text-left p-5 hover:shadow-md hover:border-primary-200 transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary-50 border border-primary-100 flex items-center justify-center flex-shrink-0">
                    <FileText size={18} className="text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-navy-900 truncate">{r.title ?? 'Health Check Report'}</p>
                    <p className="text-xs text-navy-400 mt-0.5">
                      {r.transportation_mode ?? 'Transportation'} · {new Date(r.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      {r.approved_at && ` · Approved ${new Date(r.approved_at).toLocaleDateString()}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${scfg.cls}`}>
                      <Icon size={11} />{scfg.label}
                    </span>
                    <ChevronRight size={16} className="text-navy-300 group-hover:text-navy-500 transition-colors" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
