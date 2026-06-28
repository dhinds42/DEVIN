import { describe, it, expect } from 'vitest';
import {
  calculateTBHIScore,
  getRiskBand,
  getRiskLevel,
  calculateBenchmarkVariance,
  buildDbWeightMap,
  buildScoreInsertRows,
  CATEGORY_WEIGHTS,
  TBHI_CATEGORIES,
  type CategoryScoreResult,
  type QuestionScoreDetail,
} from '../services/scoringEngine';
import {
  perfectFormData,
  worstFormData,
  emptyFormData,
  ASSESSMENT_ID,
  ORG_ID_A,
} from './fixtures';

describe('calculateTBHIScore', () => {
  describe('with perfect data', () => {
    it('produces a score close to 100', () => {
      const result = calculateTBHIScore(perfectFormData);
      expect(result.overallScore).toBeGreaterThan(90);
    });

    it('assigns excellent risk level', () => {
      const result = calculateTBHIScore(perfectFormData);
      expect(result.riskLevel).toBe('excellent');
    });

    it('returns all 12 categories', () => {
      const result = calculateTBHIScore(perfectFormData);
      expect(result.categories.length).toBe(TBHI_CATEGORIES.length);
    });

    it('sets completionPct to near 100 when all primary questions answered', () => {
      const result = calculateTBHIScore(perfectFormData);
      expect(result.completionPct).toBeGreaterThan(95);
    });
  });

  describe('with worst data', () => {
    it('produces a very low score', () => {
      const result = calculateTBHIScore(worstFormData);
      expect(result.overallScore).toBeLessThan(30);
    });

    it('assigns critical or high_risk level', () => {
      const result = calculateTBHIScore(worstFormData);
      expect(['critical', 'high_risk']).toContain(result.riskLevel);
    });
  });

  describe('with empty data', () => {
    it('returns zero overall score', () => {
      const result = calculateTBHIScore(emptyFormData);
      expect(result.overallScore).toBe(0);
    });

    it('sets completionPct to 0', () => {
      const result = calculateTBHIScore(emptyFormData);
      expect(result.completionPct).toBe(0);
    });

    it('assigns critical risk level', () => {
      const result = calculateTBHIScore(emptyFormData);
      expect(result.riskLevel).toBe('critical');
    });
  });

  describe('score bounds', () => {
    it('overall score is always between 0 and 100', () => {
      const datasets = [perfectFormData, worstFormData, emptyFormData];
      for (const data of datasets) {
        const result = calculateTBHIScore(data);
        expect(result.overallScore).toBeGreaterThanOrEqual(0);
        expect(result.overallScore).toBeLessThanOrEqual(100);
      }
    });

    it('each category raw score is between 0 and 100', () => {
      const result = calculateTBHIScore(perfectFormData);
      for (const cat of result.categories) {
        expect(cat.rawScore).toBeGreaterThanOrEqual(0);
        expect(cat.rawScore).toBeLessThanOrEqual(100);
      }
    });

    it('overall score is the sum of weighted category scores', () => {
      const result = calculateTBHIScore(perfectFormData);
      const sumOfWeighted = result.categories.reduce((s: number, c: CategoryScoreResult) => s + c.weightedScore, 0);
      expect(Math.abs(result.overallScore - Math.round(sumOfWeighted * 100) / 100)).toBeLessThan(0.1);
    });
  });

  describe('CATEGORY_WEIGHTS sum to 1.0', () => {
    it('canonical weights sum to exactly 1.0', () => {
      const total = Object.values(CATEGORY_WEIGHTS).reduce((s: number, w: number) => s + w, 0);
      expect(total).toBeCloseTo(1.0, 5);
    });
  });

  describe('specific category logic', () => {
    it('safety: zero accidents scores higher than many accidents', () => {
      const good = calculateTBHIScore({ safety: { accidents_12mo: 0 } });
      const bad  = calculateTBHIScore({ safety: { accidents_12mo: 20 } });
      const goodCat = good.categories.find((c: CategoryScoreResult) => c.category === 'safety')!;
      const badCat  = bad.categories.find((c: CategoryScoreResult) => c.category === 'safety')!;
      expect(goodCat.rawScore).toBeGreaterThan(badCat.rawScore);
    });

    it('compliance: eld_compliant=false drops score to zero for that question', () => {
      const result = calculateTBHIScore({ compliance: { eld_compliant: false } });
      const cat = result.categories.find((c: CategoryScoreResult) => c.category === 'compliance')!;
      const detail = cat.details.find((d: QuestionScoreDetail) => d.questionId === 'eld_compliant')!;
      expect(detail.score).toBe(0);
    });

    it('compliance: filings_current=false drops score to zero for that question', () => {
      const result = calculateTBHIScore({ compliance: { filings_current: false } });
      const cat = result.categories.find((c: CategoryScoreResult) => c.category === 'compliance')!;
      const detail = cat.details.find((d: QuestionScoreDetail) => d.questionId === 'filings_current')!;
      expect(detail.score).toBe(0);
    });

    it('financial_health: negative profit margin scores 10 (floor, not negative)', () => {
      const result = calculateTBHIScore({ financial_health: { net_profit_margin: -50 } });
      const cat = result.categories.find((c: CategoryScoreResult) => c.category === 'financial_health')!;
      const detail = cat.details.find((d: QuestionScoreDetail) => d.questionId === 'net_profit_margin')!;
      expect(detail.score).toBe(10);
      expect(detail.score).toBeGreaterThanOrEqual(0);
    });

    it('operations: on_time_rate=99 scores 100', () => {
      const result = calculateTBHIScore({ operations: { on_time_rate: 99 } });
      const cat = result.categories.find((c: CategoryScoreResult) => c.category === 'operations')!;
      const detail = cat.details.find((d: QuestionScoreDetail) => d.questionId === 'on_time_rate')!;
      expect(detail.score).toBe(100);
    });
  });

  describe('calculated_at', () => {
    it('returns a valid ISO date string', () => {
      const result = calculateTBHIScore(emptyFormData);
      expect(() => new Date(result.calculatedAt)).not.toThrow();
      expect(new Date(result.calculatedAt).getTime()).toBeGreaterThan(0);
    });
  });
});

describe('getRiskBand / getRiskLevel', () => {
  const cases: Array<[number, string]> = [
    [100, 'excellent'],
    [95,  'excellent'],
    [90,  'excellent'],
    [89,  'healthy'],
    [80,  'healthy'],
    [79,  'stable'],
    [70,  'stable'],
    [69,  'at_risk'],
    [60,  'at_risk'],
    [59,  'high_risk'],
    [50,  'high_risk'],
    [49,  'critical'],
    [0,   'critical'],
  ];

  it.each(cases)('score %d → %s', (score, expectedLevel) => {
    expect(getRiskLevel(score)).toBe(expectedLevel);
  });

  it('getRiskBand returns correct band object', () => {
    const band = getRiskBand(95);
    expect(band.level).toBe('excellent');
    expect(band.min).toBe(90);
    expect(band.max).toBe(100);
  });

  it('covers all scores from 0 to 100 without returning undefined', () => {
    for (let s = 0; s <= 100; s++) {
      expect(getRiskBand(s)).toBeDefined();
      expect(getRiskLevel(s)).toBeTruthy();
    }
  });
});

describe('calculateBenchmarkVariance', () => {
  const metric = {
    id: 'metric-1',
    name: 'On-Time Rate',
    percentile_25: 80,
    percentile_50: 90,
    percentile_75: 97,
    percentile_90: 99,
    benchmark_value: 90,
  };

  it('returns null when no percentile_50', () => {
    const result = calculateBenchmarkVariance(95, { ...metric, percentile_50: null } as never);
    expect(result).toBeNull();
  });

  it('calculates correct variance percentage', () => {
    const result = calculateBenchmarkVariance(99, metric as never);
    expect(result).not.toBeNull();
    expect(result!.variancePct).toBeCloseTo(10, 0); // (99-90)/90*100 ≈ 10
  });

  it('assigns above_p75 when value >= p75', () => {
    const result = calculateBenchmarkVariance(98, metric as never);
    expect(result!.percentileBracket).toBe('above_p75');
  });

  it('assigns below_p25 when value < p25', () => {
    const result = calculateBenchmarkVariance(75, metric as never);
    expect(result!.percentileBracket).toBe('below_p25');
  });

  it('assigns p25_to_p50 when between p25 and p50', () => {
    const result = calculateBenchmarkVariance(85, metric as never);
    expect(result!.percentileBracket).toBe('p25_to_p50');
  });

  it('assigns p50_to_p75 when between p50 and p75', () => {
    const result = calculateBenchmarkVariance(92, metric as never);
    expect(result!.percentileBracket).toBe('p50_to_p75');
  });
});

describe('buildDbWeightMap', () => {
  it('returns canonical weights for categories present in DB weights', () => {
    const formulaWeights = [
      { category: 'financial_health', weight: 0.5, id: '1', formula_key: 'a', name: 'a', status: 'active' },
      { category: 'safety',           weight: 0.3, id: '2', formula_key: 'b', name: 'b', status: 'active' },
    ];
    const map = buildDbWeightMap(formulaWeights as never);
    expect(map.financial_health).toBe(CATEGORY_WEIGHTS.financial_health);
    expect(map.safety).toBe(CATEGORY_WEIGHTS.safety);
  });

  it('ignores unknown categories', () => {
    const formulaWeights = [
      { category: 'not_a_real_category', weight: 0.5, id: '1', formula_key: 'x', name: 'x', status: 'active' },
    ];
    const map = buildDbWeightMap(formulaWeights as never);
    expect(Object.keys(map).length).toBe(0);
  });

  it('returns empty map for empty input', () => {
    expect(buildDbWeightMap([])).toEqual({});
  });
});

describe('buildScoreInsertRows', () => {
  it('returns N category rows + 1 overall row', () => {
    const result = calculateTBHIScore(perfectFormData);
    const rows = buildScoreInsertRows(result, ASSESSMENT_ID, ORG_ID_A);
    expect(rows.length).toBe(TBHI_CATEGORIES.length + 1);
  });

  it('last row is the overall row', () => {
    const result = calculateTBHIScore(perfectFormData);
    const rows = buildScoreInsertRows(result, ASSESSMENT_ID, ORG_ID_A);
    const overall = rows[rows.length - 1];
    expect(overall.is_overall).toBe(true);
    expect(overall.category).toBeNull();
    expect(overall.weight).toBe(1);
  });

  it('all rows have correct assessment_id and organization_id', () => {
    const result = calculateTBHIScore(perfectFormData);
    const rows = buildScoreInsertRows(result, ASSESSMENT_ID, ORG_ID_A);
    for (const row of rows) {
      expect(row.assessment_id).toBe(ASSESSMENT_ID);
      expect(row.organization_id).toBe(ORG_ID_A);
    }
  });

  it('category rows have is_overall=false', () => {
    const result = calculateTBHIScore(perfectFormData);
    const rows = buildScoreInsertRows(result, ASSESSMENT_ID, ORG_ID_A);
    const catRows = rows.filter((r: (typeof rows)[number]) => !r.is_overall);
    expect(catRows.every((r: (typeof rows)[number]) => r.is_overall === false)).toBe(true);
  });

  it('all rows have status=active', () => {
    const result = calculateTBHIScore(perfectFormData);
    const rows = buildScoreInsertRows(result, ASSESSMENT_ID, ORG_ID_A);
    expect(rows.every((r: (typeof rows)[number]) => r.status === 'active')).toBe(true);
  });
});
