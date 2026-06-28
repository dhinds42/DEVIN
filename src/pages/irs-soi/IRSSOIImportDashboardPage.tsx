import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Upload, CheckCircle2, AlertTriangle, XCircle,
  FileText, ArrowRight, RefreshCw, Cpu, X,
} from 'lucide-react';
import { useSOIFinancialFacts, useSOICSVUpload } from '../../hooks/useIRSSOI';
import { useDetectionRules, useFileDetector } from '../../hooks/useDatasetDetection';

const WORKFLOW_STEPS = [
  'CSV Upload',
  'Header Detection',
  'Format Detection',
  'Row Parsing',
  'DQ Validation',
  'Data Mapping',
  'Conflict Check',
  'DB Insert',
];

export default function IRSSOIImportDashboardPage() {
  const navigate = useNavigate();
  const { facts, stats, loading, insert, refresh } = useSOIFinancialFacts(500);
  const { uploading, processFile, lastResult } = useSOICSVUpload(insert);
  const { rules } = useDetectionRules();
  const { result: detectionResult, detectFile, reset: resetDetection } = useFileDetector(rules);
  const [dragging, setDragging] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) return;
    await detectFile(file);
    setCurrentStep(0);
    const interval = setInterval(() => {
      setCurrentStep(s => {
        if (s >= WORKFLOW_STEPS.length - 2) { clearInterval(interval); return s; }
        return s + 1;
      });
    }, 300);
    await processFile(file);
    clearInterval(interval);
    setCurrentStep(WORKFLOW_STEPS.length - 1);
    await refresh();
    setTimeout(() => setCurrentStep(-1), 2000);
  }, [processFile, refresh]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookOpen size={22} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">IRS SOI Import Dashboard</h1>
          </div>
          <p className="text-slate-500 text-sm">Phase 30 · IRS Statistics of Income Financial Benchmark Ingestion</p>
        </div>
        <button onClick={refresh} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:border-blue-300 transition-colors">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Facts', value: stats.total, color: 'text-slate-900', bg: 'bg-white border-slate-200' },
          { label: 'Approved', value: stats.approved, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
          { label: 'Historical', value: stats.historical, color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
          { label: 'DQ Issues', value: stats.dqIssues, color: stats.dqIssues > 0 ? 'text-amber-700' : 'text-emerald-700', bg: stats.dqIssues > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200' },
        ].map(s => (
          <div key={s.label} className={`border rounded-xl p-4 ${s.bg}`}>
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Detection result banner */}
      {detectionResult && (
        <div className={`flex items-start justify-between gap-4 p-4 rounded-xl border ${
          detectionResult.auto_route ? 'bg-emerald-50 border-emerald-300' :
          detectionResult.status === 'low_confidence' ? 'bg-amber-50 border-amber-300' :
          'bg-slate-50 border-slate-300'
        }`}>
          <div className="flex items-start gap-3">
            <Cpu size={16} className={`mt-0.5 flex-shrink-0 ${detectionResult.auto_route ? 'text-emerald-600' : 'text-amber-600'}`} />
            <div>
              <p className={`font-semibold text-sm ${detectionResult.auto_route ? 'text-emerald-800' : 'text-amber-800'}`}>
                {detectionResult.auto_route
                  ? `Auto-detected: ${detectionResult.dataset_family} / ${detectionResult.dataset_type?.replace(/_/g, ' ')} (${detectionResult.confidence_score.toFixed(0)}% confidence)`
                  : `Low confidence detection: ${detectionResult.confidence_score.toFixed(0)}% — manual review recommended`}
              </p>
              {detectionResult.file_name && (
                <p className="text-xs text-slate-500 mt-0.5">{detectionResult.file_name}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => navigate('/detection')}
              className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-medium">
              <Cpu size={12} /> Detection Engine
            </button>
            <button onClick={resetDetection} className="text-slate-400 hover:text-slate-600">
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Upload zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
          dragging ? 'border-blue-400 bg-blue-50' : 'border-slate-300 hover:border-blue-300 hover:bg-slate-50'
        }`}>
        <input ref={fileRef} type="file" accept=".csv" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
        <Upload size={32} className="mx-auto text-slate-400 mb-3" />
        <p className="font-semibold text-slate-700 mb-1">Drop IRS SOI CSV file here</p>
        <p className="text-sm text-slate-500">Supports wide-format (year columns) and long-format (YEAR + VALUE columns)</p>
      </div>

      {/* Workflow steps */}
      {currentStep >= 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-sm font-semibold text-slate-700 mb-4">Processing Pipeline</p>
          <div className="flex items-center gap-1 flex-wrap">
            {WORKFLOW_STEPS.map((step, i) => (
              <div key={step} className="flex items-center gap-1">
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  i < currentStep ? 'bg-emerald-100 text-emerald-700' :
                  i === currentStep ? 'bg-blue-100 text-blue-700 animate-pulse' :
                  'bg-slate-100 text-slate-400'
                }`}>
                  {i < currentStep ? <CheckCircle2 size={12} /> : null}
                  {step}
                </div>
                {i < WORKFLOW_STEPS.length - 1 && <ArrowRight size={12} className="text-slate-300" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Last result */}
      {lastResult && (
        <div className={`border rounded-xl p-5 ${lastResult.errors > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className="flex items-center gap-2 mb-2">
            {lastResult.errors > 0 ? <AlertTriangle size={16} className="text-amber-600" /> : <CheckCircle2 size={16} className="text-emerald-600" />}
            <p className="font-semibold text-slate-800">Import Complete — {lastResult.fileName}</p>
          </div>
          <div className="flex gap-6 text-sm mb-3">
            <span className="text-emerald-700"><strong>{lastResult.inserted}</strong> inserted</span>
            {lastResult.errors > 0 && <span className="text-red-700"><strong>{lastResult.errors}</strong> errors</span>}
            {lastResult.dqIssues.length > 0 && <span className="text-amber-700"><strong>{lastResult.dqIssues.length}</strong> DQ issues</span>}
          </div>
          {lastResult.dqIssues.length > 0 && (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {lastResult.dqIssues.slice(0, 20).map((issue, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-800 bg-amber-100 px-3 py-1.5 rounded-lg">
                  <XCircle size={12} className="mt-0.5 flex-shrink-0" />
                  <span>Row {issue.row} · {issue.industry || 'Unknown'} · {issue.year} · {issue.metric} = "{issue.value}" [{issue.flags.join(', ')}]</span>
                </div>
              ))}
              {lastResult.dqIssues.length > 20 && (
                <p className="text-xs text-amber-600 text-center pt-1">+{lastResult.dqIssues.length - 20} more issues</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recent facts */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <p className="font-semibold text-slate-800">Recent Facts</p>
        </div>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : facts.length === 0 ? (
          <div className="p-8 text-center">
            <FileText size={24} className="mx-auto text-slate-300 mb-2" />
            <p className="text-slate-500 text-sm">No data imported yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Industry</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Year</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Metric</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Value</th>
                  <th className="px-4 py-2.5 text-center font-semibold">DQ</th>
                  <th className="px-4 py-2.5 text-center font-semibold">Approved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facts.slice(0, 50).map(f => {
                  const hasDQ = f.dq_year_missing || f.dq_metric_name_missing || f.dq_non_numeric_value;
                  return (
                    <tr key={f.fact_id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-800">{f.industry_classification ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-600">{f.year ?? '—'}</td>
                      <td className="px-4 py-2.5 text-slate-700">{f.metric_name}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                        {f.metric_value !== null ? f.metric_value.toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {hasDQ
                          ? <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded"><AlertTriangle size={10} /> DQ</span>
                          : <span className="text-xs text-emerald-600">OK</span>}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {f.is_approved
                          ? <CheckCircle2 size={14} className="mx-auto text-emerald-600" />
                          : <XCircle size={14} className="mx-auto text-slate-300" />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
