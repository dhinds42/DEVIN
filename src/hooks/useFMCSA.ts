import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface FMCSAImportProfile {
  profile_id: string;
  source_name: string;
  dataset_name: string;
  file_pattern: string | null;
  expected_columns_json: string[] | null;
  dataset_type: 'crash' | 'basic_measure' | 'inspection_summary' | 'violation_safety';
  transportation_mode: string | null;
  tbhi_category: string | null;
  import_priority: number;
  active_status: boolean;
  created_at: string;
}

export interface FMCSACrashFact {
  crash_id: string;
  source_file_id: string | null;
  report_state: string | null;
  report_number: string | null;
  dot_number: string;
  report_date: string | null;
  hazmat_released: boolean | null;
  citation_issued_desc: string | null;
  tow_away: boolean | null;
  injuries: number | null;
  fatalities: number | null;
  light_condition_desc: string | null;
  weather_condition_desc: string | null;
  road_surface_condition_desc: string | null;
  access_control_desc: string | null;
  trafficway_desc: string | null;
  time_weight: number | null;
  severity_weight: number | null;
  not_preventable: boolean | null;
  vehicle_license_state: string | null;
  vehicle_id_number: string | null;
  dq_dot_missing: boolean;
  dq_date_missing: boolean;
  dq_duplicate_flag: boolean;
  created_at: string;
}

export interface FMCSABasicFact {
  measure_id: string;
  source_file_id: string | null;
  dot_number: string;
  veh_maint_ac: number | null;
  veh_maint_measure: number | null;
  contr_subst_ac: number | null;
  contr_subst_measure: number | null;
  driv_fit_ac: number | null;
  driv_fit_measure: number | null;
  hos_driv_ac: number | null;
  hos_driv_measure: number | null;
  unsafe_driv_ac: number | null;
  unsafe_driv_measure: number | null;
  insp_total: number | null;
  driver_insp_total: number | null;
  vehicle_insp_total: number | null;
  driver_oos_insp_total: number | null;
  vehicle_oos_insp_total: number | null;
  hos_driv_insp_w_viol: number | null;
  unsafe_driv_insp_w_viol: number | null;
  driv_fit_insp_w_viol: number | null;
  contr_subst_insp_w_viol: number | null;
  veh_maint_insp_w_viol: number | null;
  dq_dot_missing: boolean;
  dq_oos_exceeds_insp: boolean;
  dq_viol_exceeds_insp: boolean;
  dq_missing_denominator: boolean;
  created_at: string;
}

// ── CSV Parser ────────────────────────────────────────────────────────────────

function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim().split('\n');
  if (!lines.length) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toUpperCase());
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? '']));
  }).filter(r => Object.values(r).some(v => v !== ''));
  return { headers, rows };
}

export function detectDatasetType(headers: string[]): FMCSAImportProfile['dataset_type'] | null {
  const has = (col: string) => headers.includes(col.toUpperCase());
  if (has('REPORT_NUMBER') || has('FATALITIES') || has('TOW_AWAY')) return 'crash';
  if (has('VEH_MAINT_MEASURE') || has('UNSAFE_DRIV_MEASURE') || has('HOS_DRIV_MEASURE')) return 'basic_measure';
  if (has('VEH_MAINT_INSP_W_VIOL') || has('UNSAFE_DRIV_INSP_W_VIOL')) return 'violation_safety';
  if (has('INSP_TOTAL') && has('DRIVER_INSP_TOTAL') && has('VEHICLE_INSP_TOTAL')) return 'inspection_summary';
  return null;
}

// ── Validation ────────────────────────────────────────────────────────────────

export interface DQIssue {
  row: number;
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

function safeInt(v: string): number | null { const n = parseInt(v, 10); return isNaN(n) ? null : n; }
function safeFloat(v: string): number | null { const n = parseFloat(v); return isNaN(n) ? null : n; }
function safeBool(v: string): boolean | null {
  const lower = v.toLowerCase().trim();
  if (lower === '1' || lower === 'y' || lower === 'yes' || lower === 'true') return true;
  if (lower === '0' || lower === 'n' || lower === 'no' || lower === 'false') return false;
  return null;
}

function validateAndMapCrash(row: Record<string, string>, idx: number, seenKeys: Set<string>) {
  const issues: DQIssue[] = [];
  const dot = row['DOT_NUMBER']?.trim() ?? '';
  const reportNum = row['REPORT_NUMBER']?.trim() ?? '';
  const reportDate = row['REPORT_DATE']?.trim() ?? '';

  if (!dot) issues.push({ row: idx, field: 'DOT_NUMBER', message: 'DOT number is required', severity: 'error' });
  if (!reportDate) issues.push({ row: idx, field: 'REPORT_DATE', message: 'Report date is required', severity: 'error' });

  const dedupeKey = `${dot}::${reportNum}`;
  const isDuplicate = reportNum !== '' && seenKeys.has(dedupeKey);
  if (isDuplicate) issues.push({ row: idx, field: 'REPORT_NUMBER', message: `Duplicate crash report ${reportNum} for DOT ${dot}`, severity: 'warning' });
  if (reportNum) seenKeys.add(dedupeKey);

  const record: Omit<FMCSACrashFact, 'crash_id' | 'created_at'> = {
    source_file_id: null,
    dot_number: dot || 'MISSING',
    report_state: row['REPORT_STATE'] || null,
    report_number: reportNum || null,
    report_date: reportDate || null,
    hazmat_released: safeBool(row['HAZMAT_RELEASED'] ?? ''),
    citation_issued_desc: row['CITATION_ISSUED_DESC'] || null,
    tow_away: safeBool(row['TOW_AWAY'] ?? ''),
    injuries: safeInt(row['INJURIES'] ?? ''),
    fatalities: safeInt(row['FATALITIES'] ?? ''),
    light_condition_desc: row['LIGHT_CONDITION_DESC'] || null,
    weather_condition_desc: row['WEATHER_CONDITION_DESC'] || null,
    road_surface_condition_desc: row['ROAD_SURFACE_CONDITION_DESC'] || null,
    access_control_desc: row['ACCESS_CONTROL_DESC'] || null,
    trafficway_desc: row['TRAFFICWAY_DESC'] || null,
    time_weight: safeFloat(row['TIME_WEIGHT'] ?? ''),
    severity_weight: safeFloat(row['SEVERITY_WEIGHT'] ?? ''),
    not_preventable: safeBool(row['NOT_PREVENTABLE'] ?? ''),
    vehicle_license_state: row['VEHICLE_LICENSE_STATE'] || null,
    vehicle_id_number: row['VEHICLE_ID_NUMBER'] || null,
    dq_dot_missing: !dot,
    dq_date_missing: !reportDate,
    dq_duplicate_flag: isDuplicate,
  };

  return { record, issues };
}

function validateAndMapBasic(row: Record<string, string>, idx: number) {
  const issues: DQIssue[] = [];
  const dot = row['DOT_NUMBER']?.trim() ?? '';
  if (!dot) issues.push({ row: idx, field: 'DOT_NUMBER', message: 'DOT number is required', severity: 'error' });

  const driverInsp = safeInt(row['DRIVER_INSP_TOTAL'] ?? '');
  const vehicleInsp = safeInt(row['VEHICLE_INSP_TOTAL'] ?? '');
  const driverOos = safeInt(row['DRIVER_OOS_INSP_TOTAL'] ?? '');
  const vehicleOos = safeInt(row['VEHICLE_OOS_INSP_TOTAL'] ?? '');
  const hosViol = safeInt(row['HOS_DRIV_INSP_W_VIOL'] ?? '');
  const unsafeViol = safeInt(row['UNSAFE_DRIV_INSP_W_VIOL'] ?? '');
  const drivFitViol = safeInt(row['DRIV_FIT_INSP_W_VIOL'] ?? '');
  const contrSubstViol = safeInt(row['CONTR_SUBST_INSP_W_VIOL'] ?? '');
  const vehMaintViol = safeInt(row['VEH_MAINT_INSP_W_VIOL'] ?? '');

  const oosExceeds = (driverOos != null && driverInsp != null && driverOos > driverInsp) ||
    (vehicleOos != null && vehicleInsp != null && vehicleOos > vehicleInsp);
  if (oosExceeds) issues.push({ row: idx, field: 'OOS_COUNTS', message: 'OOS counts exceed inspection totals', severity: 'error' });

  const violExceeds = (hosViol != null && driverInsp != null && hosViol > driverInsp) ||
    (unsafeViol != null && driverInsp != null && unsafeViol > driverInsp) ||
    (vehMaintViol != null && vehicleInsp != null && vehMaintViol > vehicleInsp);
  if (violExceeds) issues.push({ row: idx, field: 'VIOL_COUNTS', message: 'Violation counts exceed inspection totals', severity: 'error' });

  const missingDenom = (driverInsp == null || driverInsp === 0) && (vehicleInsp == null || vehicleInsp === 0);
  if (missingDenom) issues.push({ row: idx, field: 'DENOMINATORS', message: 'Missing or zero inspection denominators', severity: 'warning' });

  const record: Omit<FMCSABasicFact, 'measure_id' | 'created_at'> = {
    source_file_id: null,
    dot_number: dot || 'MISSING',
    veh_maint_ac: safeFloat(row['VEH_MAINT_AC'] ?? ''),
    veh_maint_measure: safeFloat(row['VEH_MAINT_MEASURE'] ?? ''),
    contr_subst_ac: safeFloat(row['CONTR_SUBST_AC'] ?? ''),
    contr_subst_measure: safeFloat(row['CONTR_SUBST_MEASURE'] ?? ''),
    driv_fit_ac: safeFloat(row['DRIV_FIT_AC'] ?? ''),
    driv_fit_measure: safeFloat(row['DRIV_FIT_MEASURE'] ?? ''),
    hos_driv_ac: safeFloat(row['HOS_DRIV_AC'] ?? ''),
    hos_driv_measure: safeFloat(row['HOS_DRIV_MEASURE'] ?? ''),
    unsafe_driv_ac: safeFloat(row['UNSAFE_DRIV_AC'] ?? ''),
    unsafe_driv_measure: safeFloat(row['UNSAFE_DRIV_MEASURE'] ?? ''),
    insp_total: safeInt(row['INSP_TOTAL'] ?? ''),
    driver_insp_total: driverInsp,
    vehicle_insp_total: vehicleInsp,
    driver_oos_insp_total: driverOos,
    vehicle_oos_insp_total: vehicleOos,
    hos_driv_insp_w_viol: hosViol,
    unsafe_driv_insp_w_viol: unsafeViol,
    driv_fit_insp_w_viol: drivFitViol,
    contr_subst_insp_w_viol: contrSubstViol,
    veh_maint_insp_w_viol: vehMaintViol,
    dq_dot_missing: !dot,
    dq_oos_exceeds_insp: oosExceeds,
    dq_viol_exceeds_insp: violExceeds,
    dq_missing_denominator: missingDenom,
  };

  return { record, issues };
}

// ── FMCSA Risk Score ──────────────────────────────────────────────────────────

export interface FMCSARiskScore {
  dot_number: string;
  crash_count: number;
  fatal_crash_count: number;
  injury_crash_count: number;
  tow_away_count: number;
  hazmat_release_count: number;
  preventable_crash_count: number;
  not_preventable_crash_count: number;
  inspection_count: number;
  driver_oos_count: number;
  vehicle_oos_count: number;
  driver_oos_rate: number | null;
  vehicle_oos_rate: number | null;
  hos_violation_rate: number | null;
  unsafe_driving_violation_rate: number | null;
  veh_maint_violation_rate: number | null;
  veh_maint_measure: number | null;
  risk_score: number | null;
}

function computeRiskScore(score: Omit<FMCSARiskScore, 'risk_score'>): number | null {
  const { driver_oos_rate, vehicle_oos_rate, hos_violation_rate, unsafe_driving_violation_rate, veh_maint_violation_rate, veh_maint_measure } = score;
  if (driver_oos_rate == null && vehicle_oos_rate == null) return null;
  const oor = driver_oos_rate ?? 0;
  const vor = vehicle_oos_rate ?? 0;
  const hosr = hos_violation_rate ?? 0;
  const unsafr = unsafe_driving_violation_rate ?? 0;
  const vmvr = veh_maint_violation_rate ?? 0;
  const vmm = (veh_maint_measure ?? 0) / 100;
  const oor_norm = Math.min(oor * 5, 1);
  const vor_norm = Math.min(vor * 5, 1);
  const raw = (0.20 * oor_norm + 0.20 * vor_norm + 0.15 * Math.min(hosr * 5, 1) + 0.15 * Math.min(unsafr * 5, 1) + 0.15 * Math.min(vmvr * 5, 1) + 0.15 * vmm);
  return Math.round(raw * 100);
}

export function computeCarrierRiskScores(crashes: FMCSACrashFact[], basics: FMCSABasicFact[]): FMCSARiskScore[] {
  const allDots = new Set([...crashes.map(c => c.dot_number), ...basics.map(b => b.dot_number)]);
  return Array.from(allDots).map(dot => {
    const dotCrashes = crashes.filter(c => c.dot_number === dot);
    const dotBasics = basics.filter(b => b.dot_number === dot);
    const latestBasic = dotBasics[dotBasics.length - 1] ?? null;

    const driverInsp = latestBasic?.driver_insp_total ?? 0;
    const vehicleInsp = latestBasic?.vehicle_insp_total ?? 0;

    const scoreBase: Omit<FMCSARiskScore, 'risk_score'> = {
      dot_number: dot,
      crash_count: dotCrashes.length,
      fatal_crash_count: dotCrashes.filter(c => (c.fatalities ?? 0) > 0).length,
      injury_crash_count: dotCrashes.filter(c => (c.injuries ?? 0) > 0).length,
      tow_away_count: dotCrashes.filter(c => c.tow_away).length,
      hazmat_release_count: dotCrashes.filter(c => c.hazmat_released).length,
      preventable_crash_count: dotCrashes.filter(c => c.not_preventable === false).length,
      not_preventable_crash_count: dotCrashes.filter(c => c.not_preventable === true).length,
      inspection_count: latestBasic?.insp_total ?? 0,
      driver_oos_count: latestBasic?.driver_oos_insp_total ?? 0,
      vehicle_oos_count: latestBasic?.vehicle_oos_insp_total ?? 0,
      driver_oos_rate: driverInsp > 0 ? (latestBasic?.driver_oos_insp_total ?? 0) / driverInsp : null,
      vehicle_oos_rate: vehicleInsp > 0 ? (latestBasic?.vehicle_oos_insp_total ?? 0) / vehicleInsp : null,
      hos_violation_rate: driverInsp > 0 ? (latestBasic?.hos_driv_insp_w_viol ?? 0) / driverInsp : null,
      unsafe_driving_violation_rate: driverInsp > 0 ? (latestBasic?.unsafe_driv_insp_w_viol ?? 0) / driverInsp : null,
      veh_maint_violation_rate: vehicleInsp > 0 ? (latestBasic?.veh_maint_insp_w_viol ?? 0) / vehicleInsp : null,
      veh_maint_measure: latestBasic?.veh_maint_measure ?? null,
    };

    return { ...scoreBase, risk_score: computeRiskScore(scoreBase) };
  }).sort((a, b) => (b.risk_score ?? -1) - (a.risk_score ?? -1));
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useImportProfiles() {
  const [profiles, setProfiles] = useState<FMCSAImportProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('fmcsa_import_profiles').select('*').eq('active_status', true).order('import_priority');
    setProfiles((data ?? []) as FMCSAImportProfile[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  return { profiles, loading, refresh: load };
}

export function useCrashFacts(limit = 500) {
  const [facts, setFacts] = useState<FMCSACrashFact[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('fmcsa_crash_facts').select('*').order('report_date', { ascending: false }).limit(limit);
    setFacts((data ?? []) as FMCSACrashFact[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  const insert = useCallback(async (records: Omit<FMCSACrashFact, 'crash_id' | 'created_at'>[]) => {
    const { error } = await supabase.from('fmcsa_crash_facts').insert(records);
    if (!error) await load();
    return { error };
  }, [load]);

  const stats = useMemo(() => ({
    total: facts.length,
    fatal: facts.filter(f => (f.fatalities ?? 0) > 0).length,
    injury: facts.filter(f => (f.injuries ?? 0) > 0).length,
    towAway: facts.filter(f => f.tow_away).length,
    hazmat: facts.filter(f => f.hazmat_released).length,
    dqIssues: facts.filter(f => f.dq_dot_missing || f.dq_date_missing || f.dq_duplicate_flag).length,
  }), [facts]);

  return { facts, loading, stats, insert, refresh: load };
}

export function useBasicFacts(limit = 500) {
  const [facts, setFacts] = useState<FMCSABasicFact[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('fmcsa_basic_measure_facts').select('*').order('created_at', { ascending: false }).limit(limit);
    setFacts((data ?? []) as FMCSABasicFact[]);
    setLoading(false);
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  const insert = useCallback(async (records: Omit<FMCSABasicFact, 'measure_id' | 'created_at'>[]) => {
    const { error } = await supabase.from('fmcsa_basic_measure_facts').insert(records);
    if (!error) await load();
    return { error };
  }, [load]);

  const stats = useMemo(() => ({
    total: facts.length,
    dqOosExceeds: facts.filter(f => f.dq_oos_exceeds_insp).length,
    dqViolExceeds: facts.filter(f => f.dq_viol_exceeds_insp).length,
    dqMissingDenom: facts.filter(f => f.dq_missing_denominator).length,
  }), [facts]);

  return { facts, loading, stats, insert, refresh: load };
}

// ── CSV Upload Processor ──────────────────────────────────────────────────────

export interface UploadResult {
  datasetType: FMCSAImportProfile['dataset_type'] | null;
  rowsProcessed: number;
  rowsImported: number;
  issues: DQIssue[];
  error?: string;
}

export function useCSVUpload(
  insertCrash: (r: Omit<FMCSACrashFact, 'crash_id' | 'created_at'>[]) => Promise<{ error: unknown }>,
  insertBasic: (r: Omit<FMCSABasicFact, 'measure_id' | 'created_at'>[]) => Promise<{ error: unknown }>,
) {
  const [uploading, setUploading] = useState(false);

  const processFile = useCallback(async (file: File): Promise<UploadResult> => {
    setUploading(true);
    try {
      const text = await file.text();
      const { headers, rows } = parseCSV(text);
      const datasetType = detectDatasetType(headers);

      if (!datasetType) {
        setUploading(false);
        return { datasetType: null, rowsProcessed: rows.length, rowsImported: 0, issues: [], error: 'Could not detect dataset type from CSV headers.' };
      }

      const allIssues: DQIssue[] = [];

      if (datasetType === 'crash') {
        const seenKeys = new Set<string>();
        const records: Omit<FMCSACrashFact, 'crash_id' | 'created_at'>[] = [];
        rows.forEach((row, idx) => {
          const { record, issues } = validateAndMapCrash(row, idx + 2, seenKeys);
          records.push(record);
          allIssues.push(...issues);
        });
        const { error } = await insertCrash(records);
        setUploading(false);
        return { datasetType, rowsProcessed: rows.length, rowsImported: error ? 0 : records.length, issues: allIssues, error: error ? String(error) : undefined };
      }

      if (datasetType === 'basic_measure' || datasetType === 'inspection_summary' || datasetType === 'violation_safety') {
        const records: Omit<FMCSABasicFact, 'measure_id' | 'created_at'>[] = [];
        rows.forEach((row, idx) => {
          const { record, issues } = validateAndMapBasic(row, idx + 2);
          records.push(record);
          allIssues.push(...issues);
        });
        const { error } = await insertBasic(records);
        setUploading(false);
        return { datasetType, rowsProcessed: rows.length, rowsImported: error ? 0 : records.length, issues: allIssues, error: error ? String(error) : undefined };
      }

      setUploading(false);
      return { datasetType, rowsProcessed: 0, rowsImported: 0, issues: [] };
    } catch (err) {
      setUploading(false);
      return { datasetType: null, rowsProcessed: 0, rowsImported: 0, issues: [], error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [insertCrash, insertBasic]);

  return { uploading, processFile };
}
