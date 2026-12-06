import { describe, expect, it } from 'vitest';
import { PROFILE_PRESETS } from '../data/presets';
import { computeLocalMetrics } from './localCompute';
import { evaluateLocally } from './localFallback';
import { minimizeForWire } from './minimizer';
import { reconstructResults } from './reconstructor';
import { decideExecutionPlan } from './router';

describe('DataShadow Zero-Trust Engine', () => {
  const sample = PROFILE_PRESETS[0].profile;

  it('classifies CRITICAL_PII and redacts inline PII from free-text notes', () => {
    const { classified, metrics } = computeLocalMetrics(sample);

    const govField = classified.find((f) => f.field === 'govId');
    expect(govField?.tier).toBe('CRITICAL_PII');
    expect(govField?.action).toBe('STRIP');

    expect(metrics.redactedNotes).not.toContain('415-555-0194');
    expect(metrics.redactedNotes).not.toContain('priya.sharma@example.com');
    expect(metrics.redactedNotes).not.toContain('ABCDE1234F');
    expect(metrics.inlinePiiDetected.length).toBeGreaterThan(0);
  });

  it('strips 100% of raw PII and exact income/DOB before wire', () => {
    const { metrics } = computeLocalMetrics(sample);
    const { wirePayload, diff } = minimizeForWire(sample, metrics, 'tok_unit_test');

    const serialized = JSON.stringify(wirePayload);
    expect(serialized).not.toContain('Priya');
    expect(serialized).not.toContain('priya.sharma@example.com');
    expect(serialized).not.toContain('ABCDE1234F');
    expect(serialized).not.toContain('138000');
    expect(serialized).not.toContain('1994-05-12');

    expect(wirePayload.incomeBand).toBe('120k-180k');
    expect(wirePayload.creditTier).toBe('prime-plus');
    expect(diff.reductionPct).toBeGreaterThan(30);
  });

  it('routes to LOCAL_FALLBACK when offline and LOCAL when strict-local', () => {
    const offlinePlan = decideExecutionPlan('auto', { online: false, rttMs: null });
    expect(offlinePlan.primaryEvaluationMode).toBe('LOCAL_FALLBACK');

    const strictPlan = decideExecutionPlan('strict-local', { online: true, rttMs: 25 });
    expect(strictPlan.primaryEvaluationMode).toBe('LOCAL');

    const onlinePlan = decideExecutionPlan('auto', { online: true, rttMs: 40 });
    expect(onlinePlan.primaryEvaluationMode).toBe('REMOTE_MINIMIZED');
  });

  it('reconstructs personalized EMI and local name from abstract server response', () => {
    const { metrics } = computeLocalMetrics(sample);
    const { wirePayload } = minimizeForWire(sample, metrics, 'tok_recon_1');
    const fallbackResp = evaluateLocally(wirePayload, 'LOCAL_FALLBACK');
    const reconstructed = reconstructResults(fallbackResp, sample, metrics, 'LOCAL_FALLBACK');

    expect(reconstructed.greetingName).toBe('Priya Sharma');
    expect(reconstructed.offers[0].monthlyEmi).toBeGreaterThan(0);
    expect(reconstructed.localSummary.exactMonthlyIncome).toBe(11500);
  });

  it('handles quoted CSV fields, currency symbols, and zero income safely', () => {
    const edgeProfile = {
      ...sample,
      annualIncome: 0,
      monthlyDebt: 0,
      bankCsv: '"2026-11-03","Whole Foods, Inc.","Groceries","-$480.50"\n"2026-11-04","Rent","Housing","-$1,200.00"',
    };
    const { metrics } = computeLocalMetrics(edgeProfile);
    expect(metrics.monthlyExpenseFromCsv).toBeCloseTo(1680.5, 2);
    expect(Number.isFinite(metrics.dtiPct)).toBe(true);
    expect(metrics.dtiPct).toBe(0);
  });

  it('applies Differential Privacy rounding and note when epsilon is strict (0.5)', () => {
    const { metrics } = computeLocalMetrics(sample);
    const { wirePayload, diff } = minimizeForWire(
      { ...sample, requestedAmount: 32400 },
      metrics,
      'tok_dp_test',
      0.5,
    );
    expect(wirePayload.requestedAmount % 5000).toBe(0);
    expect(diff.epsilon).toBe(0.5);
    expect(diff.dpPerturbationNote).toContain('DP active');
  });
});
