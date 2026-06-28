import { useState, useRef, useEffect } from 'react';
import {
  Shield, Upload, ArrowRight, AlertTriangle, CheckCircle2,
  FileUp, Loader, AlertCircle, Copy, Clock, X, Cpu,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCrashFacts, useBasicFacts, useImportProfiles, useCSVUpload, type UploadResult, type DQIssue } from '../../hooks/useFMCSA';
import { useDetectionRules, useFileDetector } from '../../hooks/useDatasetDetection';

export default function FMCSAImportDashboardPage() {
  const navigate = useNavigate();
  const { profiles, loading: profilesLoading } = useImportProfiles();
  const { stats: crashStats, insert: insertCrash } = useCrashFacts();
  const { stats: basicStats, insert: insertBasic } = useBasicFacts();
  const { uploading, processFile } = useCSVUpload(insertCrash, insertBasic);
  const { rules } = useDetectionRules();
  const { detecting, result: detectionResult, detectFile, reset: resetDetection } = useFileDetector(rules);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [recentIssues, setRecentIssues] = useState<DQIssue[]>([]);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropZoneRef.current) {
      dropZoneRef.current.classList.add('bg-blue-50', 'border-blue-300');
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropZoneRef.current) {
      dropZoneRef.current.classList.remove('bg-blue-50', 'border-blue-300');
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (dropZoneRef.current) {
      dropZoneRef.current.classList.remove('bg-blue-50', 'border-blue-300');
    }
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await processUpload(files[0]);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files && files.length > 0) {
      await processUpload(files[0]);
    }
  };

  const processUpload = async (file: File) => {
    await detectFile(file);
    const result = await processFile(file);
    setUploadResult(result);
    setRecentIssues(result.issues.slice(0, 20));
  };

  const dqTotal = crashStats.dqIssues + basicStats.total;
  const activeProfiles = profiles.filter(p => p.active_status).length;

  const workflowSteps = [
    'Upload CSV',
    'Detect Dataset Type',
    'Map Fields',
    'Validate DOT Numbers',
    'Check Numeric Fields',
    'Flag DQ Issues',
    'Store Records',
    'Compute Indicators',
  ];

  const datasetTypeColors: Record<string, { bg: string; text: string }> = {
    crash: { bg: 'bg-red-100', text: 'text-red-700' },
    basic_measure: { bg: 'bg-orange-100', text: 'text-orange-700' },
    inspection_summary: { bg: 'bg-blue-100', text: 'text-blue-700' },
    violation_safety: { bg: 'bg-amber-100', text: 'text-amber-700' },
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield size={24} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">FMCSA Import Dashboard</h1>
          </div>
          <p className="text-slate-500 text-sm">Upload and manage FMCSA safety datasets — Phase 29</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total Crash Records</p>
          <p className="text-2xl font-bold text-slate-900">{crashStats.total}</p>
          <p className="text-xs text-slate-400 mt-1">{crashStats.fatal} fatal</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Total BASIC Records</p>
          <p className="text-2xl font-bold text-slate-900">{basicStats.total}</p>
          <p className="text-xs text-slate-400 mt-1">Safety measures</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">DQ Issues</p>
          <p className="text-2xl font-bold text-red-600">{dqTotal}</p>
          <p className="text-xs text-slate-400 mt-1">Data quality flags</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-1">Active Import Profiles</p>
          <p className="text-2xl font-bold text-emerald-600">{activeProfiles}</p>
          <p className="text-xs text-slate-400 mt-1">Dataset types</p>
        </div>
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

      {profiles.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Import Profiles</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Dataset Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Transportation Mode</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">TBHI Category</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {profiles.map(p => {
                  const typeInfo = datasetTypeColors[p.dataset_type] || { bg: 'bg-slate-100', text: 'text-slate-700' };
                  return (
                    <tr key={p.profile_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-slate-900 font-medium">{p.dataset_name}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium ${typeInfo.bg} ${typeInfo.text}`}>
                          {p.dataset_type.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-700">{p.transportation_mode || '—'}</td>
                      <td className="px-6 py-4 text-slate-700">{p.tbhi_category || '—'}</td>
                      <td className="px-6 py-4 text-slate-900 font-medium">{p.import_priority}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">CSV Upload</h2>
        </div>
        <div className="p-6">
          <div
            ref={dropZoneRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center transition-colors cursor-pointer hover:border-blue-400"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileUp size={32} className="mx-auto mb-3 text-slate-400" />
            <p className="text-slate-700 font-medium">Drag & drop a FMCSA CSV file here, or click to browse</p>
            <p className="text-slate-500 text-sm mt-1">CSV format with DOT numbers and safety metrics</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {uploading && (
            <div className="mt-6 flex items-center justify-center gap-2 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <Loader size={18} className="text-blue-600 animate-spin" />
              <span className="text-blue-700 text-sm font-medium">Processing upload...</span>
            </div>
          )}

          {uploadResult && !uploading && (
            <div className={`mt-6 p-4 rounded-lg border ${uploadResult.error ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <div className="flex items-start gap-3">
                {uploadResult.error ? (
                  <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 size={20} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className={`font-semibold text-sm ${uploadResult.error ? 'text-red-900' : 'text-emerald-900'}`}>
                    {uploadResult.error ? 'Upload Error' : 'Upload Complete'}
                  </h3>
                  {uploadResult.error ? (
                    <p className="text-red-800 text-sm mt-1">{uploadResult.error}</p>
                  ) : (
                    <div className="text-emerald-800 text-sm mt-2 space-y-1">
                      <p>Detected type: <span className="font-medium">{uploadResult.datasetType?.replace(/_/g, ' ')}</span></p>
                      <p>Rows processed: <span className="font-medium">{uploadResult.rowsProcessed}</span></p>
                      <p>Rows imported: <span className="font-medium">{uploadResult.rowsImported}</span></p>
                      {uploadResult.issues.length > 0 && (
                        <p>Issues found: <span className="font-medium">{uploadResult.issues.length}</span></p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Processing Workflow</h2>
        </div>
        <div className="p-6 overflow-x-auto">
          <div className="flex items-center justify-between min-w-full gap-2">
            {workflowSteps.map((step, idx) => (
              <div key={idx} className="flex items-center gap-2 flex-1 last:flex-0">
                <div className="flex-1">
                  <div className="bg-blue-100 text-blue-700 rounded-full w-8 h-8 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                    {idx + 1}
                  </div>
                </div>
                <div className="text-xs text-slate-600 font-medium text-center whitespace-nowrap px-1">
                  {step}
                </div>
                {idx < workflowSteps.length - 1 && (
                  <ArrowRight size={16} className="text-slate-300 flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {recentIssues.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-600" />
            <h2 className="text-base font-semibold text-slate-900">Recent Data Quality Issues</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Row</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Field</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Message</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recentIssues.map((issue, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-slate-900 font-medium">{issue.row}</td>
                    <td className="px-6 py-4 text-slate-700 font-mono text-xs">{issue.field}</td>
                    <td className="px-6 py-4 text-slate-700">{issue.message}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium ${issue.severity === 'error' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                        {issue.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
