import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ScoringMode = 'fuel_only' | 'fuel_co2' | 'fuel_co2_nox_pm';

export interface FuelBenchmarkSource {
  source_id: string;
  source_name: string;
  publisher: string;
  website_url: string | null;
  api_url: string | null;
  api_key_required: boolean;
  access_type: string | null;
  fuel_types_supported: string[] | null;
  transportation_modes: string[] | null;
  update_frequency: string | null;
  data_format: string | null;
  tbhi_category: string | null;
  active_status: boolean;
  notes: string | null;
  created_at: string;
}

export interface FuelEnergyFactor {
  factor_id: string;
  fuel_type: string;
  region: string;
  energy_basis: string | null;
  lhv_value: number | null;
  hhv_value: number | null;
  unit: string;
  source_name: string;
  source_version: string | null;
  effective_year: number;
  is_active: boolean;
}

export interface FuelEmissionFactor {
  factor_id: string;
  fuel_type: string;
  region: string;
  co2_factor: number | null;
  ch4_factor: number | null;
  n2o_factor: number | null;
  nox_factor: number | null;
  pm_factor: number | null;
  tank_to_wheel_flag: boolean;
  well_to_wheel_flag: boolean;
  source_name: string;
  source_version: string | null;
  effective_year: number;
  unit_basis: string;
  is_active: boolean;
}

export interface FuelBaseline {
  baseline_id: string;
  vehicle_class: string;
  powertrain_class: string;
  fuel_type: string;
  route_category: string | null;
  season: string | null;
  metric_name: string;
  p50_value: number | null;
  p75_value: number | null;
  p80_value: number | null;
  p90_value: number | null;
  unit: string;
  source_name: string;
  confidence_score: number;
  effective_year: number;
  is_active: boolean;
}

export interface FuelPerformanceMetric {
  metric_id: string;
  company_id: string | null;
  assessment_id: string | null;
  vehicle_id: string | null;
  route_id: string | null;
  fuel_type: string;
  gallons_used: number | null;
  energy_used: number | null;
  miles_traveled: number | null;
  operating_hours: number | null;
  payload_weight: number | null;
  fuel_intensity: number | null;
  energy_intensity: number | null;
  co2_intensity: number | null;
  nox_proxy: number | null;
  pm_proxy: number | null;
  period_start: string | null;
  period_end: string | null;
  mode: string | null;
  data_confidence: string;
  created_at: string;
}

// ── Scoring calculator ────────────────────────────────────────────────────────

export interface FuelScoreInput {
  totalGallons: number;
  totalMiles: number;
  totalFuelCostUsd?: number;
  fuelType?: string;
  vehicleClass?: string;
  routeCategory?: string;
  mode?: ScoringMode;
}

export interface FuelScoreResult {
  fuelIntensity: number | null;
  co2Intensity: number | null;
  noxProxy: number | null;
  pmProxy: number | null;
  fuelCostPerMile: number | null;
  fuelVariance: number | null;
  fuelScore: number;
  co2Score: number;
  noxScore: number;
  pmScore: number;
  compositeScore: number;
  mode: ScoringMode;
  benchmarkP50: number | null;
  confidence: 'high' | 'medium' | 'low' | 'estimated';
}

const DEFAULT_EMISSION_FACTORS: Record<string, { co2: number; nox: number; pm: number }> = {
  diesel:           { co2: 10.180, nox: 0.001620, pm: 0.0000320 },
  renewable_diesel: { co2:  2.640, nox: 0.001540, pm: 0.0000280 },
  gasoline:         { co2:  8.780, nox: 0.001020, pm: 0.0000180 },
  cng:              { co2:  5.670, nox: 0.000820, pm: 0.0000050 },
  lng:              { co2:  4.500, nox: 0.000700, pm: 0.0000040 },
  electricity:      { co2:  0.386, nox: 0.000210, pm: 0.0000030 },
};

function scoreFromThresholds(value: number, benchmarkP50: number, higherIsBetter: boolean): number {
  const variance = higherIsBetter
    ? (benchmarkP50 - value) / benchmarkP50
    : (value - benchmarkP50) / benchmarkP50;
  const pct = variance * 100;
  if (pct <= -30) return higherIsBetter ? 10  : 100;
  if (pct <= -15) return higherIsBetter ? 25  : 85;
  if (pct <=   0) return higherIsBetter ? 50  : 75;
  if (pct <=  10) return higherIsBetter ? 70  : 60;
  if (pct <=  20) return higherIsBetter ? 85  : 45;
  return higherIsBetter ? 100 : 30;
}

const BENCHMARK_P50_FUEL_INTENSITY = 0.158; // gal/mile Class 8 long haul
const BENCHMARK_P50_CO2_INTENSITY  = 1.608; // kg CO2/mile
const BENCHMARK_P50_NOX            = 0.000256;
const BENCHMARK_P50_PM             = 0.0000051;

export function calculateFuelScore(input: FuelScoreInput, emissionFactors?: typeof DEFAULT_EMISSION_FACTORS): FuelScoreResult {
  const { totalGallons, totalMiles, fuelType = 'diesel', mode = 'fuel_co2' } = input;
  const factors = emissionFactors ?? DEFAULT_EMISSION_FACTORS;
  const ef = factors[fuelType] ?? factors.diesel;

  const fuelIntensity  = totalMiles > 0 ? totalGallons / totalMiles : null;
  const co2Intensity   = fuelIntensity != null ? fuelIntensity * ef.co2 : null;
  const noxProxy       = fuelIntensity != null ? fuelIntensity * ef.nox : null;
  const pmProxy        = fuelIntensity != null ? fuelIntensity * ef.pm  : null;
  const fuelCostPerMile = input.totalFuelCostUsd && totalMiles > 0 ? input.totalFuelCostUsd / totalMiles : null;
  const fuelVariance   = fuelIntensity != null ? fuelIntensity - BENCHMARK_P50_FUEL_INTENSITY : null;

  const fuelScore = fuelIntensity != null ? scoreFromThresholds(fuelIntensity, BENCHMARK_P50_FUEL_INTENSITY, false) : 50;
  const co2Score  = co2Intensity  != null ? scoreFromThresholds(co2Intensity,  BENCHMARK_P50_CO2_INTENSITY,  false) : 50;
  const noxScore  = noxProxy      != null ? scoreFromThresholds(noxProxy,      BENCHMARK_P50_NOX,            false) : 50;
  const pmScore   = pmProxy       != null ? scoreFromThresholds(pmProxy,       BENCHMARK_P50_PM,             false) : 50;

  // Composite — weighted geometric mean with renormalization by mode
  const weights: Record<ScoringMode, Record<string, number>> = {
    fuel_only:       { fuel: 1.0 },
    fuel_co2:        { fuel: 0.60, co2: 0.40 },
    fuel_co2_nox_pm: { fuel: 0.45, co2: 0.30, nox: 0.15, pm: 0.10 },
  };
  const w = weights[mode];
  const scoreMap: Record<string, number> = { fuel: fuelScore, co2: co2Score, nox: noxScore, pm: pmScore };
  const totalW = Object.values(w).reduce((a, b) => a + b, 0);
  let compositeLog = 0;
  for (const [k, weight] of Object.entries(w)) {
    compositeLog += (weight / totalW) * Math.log(Math.max(scoreMap[k], 1));
  }
  const compositeScore = Math.round(Math.exp(compositeLog));

  const confidence: FuelScoreResult['confidence'] = totalGallons > 0 && totalMiles > 0 ? 'high' : 'estimated';

  return {
    fuelIntensity, co2Intensity, noxProxy, pmProxy, fuelCostPerMile, fuelVariance,
    fuelScore, co2Score, noxScore, pmScore, compositeScore,
    mode, benchmarkP50: BENCHMARK_P50_FUEL_INTENSITY, confidence,
  };
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useFuelBenchmarkSources() {
  const [sources, setSources] = useState<FuelBenchmarkSource[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('fuel_benchmark_sources').select('*').order('source_name');
    setSources((data ?? []) as FuelBenchmarkSource[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = useCallback(async (id: string, payload: Partial<FuelBenchmarkSource>) => {
    await supabase.from('fuel_benchmark_sources').update(payload).eq('source_id', id);
    await load();
  }, [load]);

  return { sources, loading, update, refresh: load };
}

export function useFuelFactors() {
  const [energyFactors, setEnergyFactors]     = useState<FuelEnergyFactor[]>([]);
  const [emissionFactors, setEmissionFactors] = useState<FuelEmissionFactor[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: ef }, { data: emf }] = await Promise.all([
      supabase.from('fuel_energy_factors').select('*').eq('is_active', true).order('fuel_type'),
      supabase.from('fuel_emission_factors').select('*').eq('is_active', true).order('fuel_type'),
    ]);
    setEnergyFactors((ef ?? []) as FuelEnergyFactor[]);
    setEmissionFactors((emf ?? []) as FuelEmissionFactor[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { energyFactors, emissionFactors, loading, refresh: load };
}

export function useFuelBaselines() {
  const [baselines, setBaselines] = useState<FuelBaseline[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('fuel_baselines')
      .select('*')
      .eq('is_active', true)
      .order('vehicle_class')
      .order('metric_name');
    setBaselines((data ?? []) as FuelBaseline[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const byClass = useMemo(() => {
    const map: Record<string, FuelBaseline[]> = {};
    for (const b of baselines) {
      if (!map[b.vehicle_class]) map[b.vehicle_class] = [];
      map[b.vehicle_class].push(b);
    }
    return map;
  }, [baselines]);

  return { baselines, byClass, loading, refresh: load };
}

export function useFuelPerformanceMetrics() {
  const [metrics, setMetrics] = useState<FuelPerformanceMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('fuel_performance_metrics')
      .select('*')
      .order('period_start', { ascending: false })
      .limit(200);
    setMetrics((data ?? []) as FuelPerformanceMetric[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (payload: Partial<FuelPerformanceMetric>) => {
    setSaving(true);
    const { error } = await supabase.from('fuel_performance_metrics').insert(payload);
    setSaving(false);
    if (!error) await load();
    return { error };
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await supabase.from('fuel_performance_metrics').delete().eq('metric_id', id);
    await load();
  }, [load]);

  return { metrics, loading, saving, create, remove, refresh: load };
}
