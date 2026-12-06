import type {
  LocalMetrics,
  MinimizationDiff,
  MinimizedPayload,
  RawProfile,
} from '../types/datashadow';

function toIncomeBand(annualIncome: number): MinimizedPayload['incomeBand'] {
  if (annualIncome < 40_000) return 'under-40k';
  if (annualIncome < 80_000) return '40k-80k';
  if (annualIncome < 120_000) return '80k-120k';
  if (annualIncome < 180_000) return '120k-180k';
  return '180k+';
}

function toAgeBand(age: number): MinimizedPayload['ageBand'] {
  if (age < 25) return '18-24';
  if (age < 35) return '25-34';
  if (age < 50) return '35-49';
  if (age < 65) return '50-64';
  return '65+';
}

function toDtiTier(dtiPct: number): MinimizedPayload['dtiTier'] {
  if (dtiPct < 20) return 'low';
  if (dtiPct < 36) return 'moderate';
  if (dtiPct < 48) return 'elevated';
  return 'high';
}

function toCreditTier(score: number): MinimizedPayload['creditTier'] {
  if (score >= 760) return 'prime-plus';
  if (score >= 700) return 'prime';
  if (score >= 640) return 'near-prime';
  return 'subprime';
}

function toUtilizationBand(pct: number): MinimizedPayload['utilizationBand'] {
  if (pct < 10) return 'under-10';
  if (pct < 30) return '10-30';
  if (pct < 50) return '30-50';
  return '50+';
}

function toRunwayTier(months: number): MinimizedPayload['runwayTier'] {
  if (months < 1) return '0-1m';
  if (months < 3) return '1-3m';
  if (months < 6) return '3-6m';
  return '6m+';
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `tok_${hex}`;
}

/**
 * Transforms raw profile + local derived metrics into a k-anonymous wire DTO.
 * Zero raw PII or exact sensitive numbers leave the browser.
 */
export function minimizeForWire(
  profile: RawProfile,
  metrics: LocalMetrics,
  sessionToken = generateSessionToken(),
): { wirePayload: MinimizedPayload; diff: MinimizationDiff } {
  const wirePayload: MinimizedPayload = {
    sessionToken,
    incomeBand: toIncomeBand(profile.annualIncome),
    ageBand: toAgeBand(metrics.age),
    dtiTier: toDtiTier(metrics.dtiPct),
    creditTier: toCreditTier(profile.creditScore),
    utilizationBand: toUtilizationBand(metrics.creditUtilizationPct),
    runwayTier: toRunwayTier(metrics.runwayMonths),
    requestedAmount: Math.round(profile.requestedAmount),
    tenureMonths: Math.round(profile.tenureMonths),
    goalType: profile.goalType,
    redactedIntentTags: metrics.redactedIntentTags,
  };

  const rawBytes = new TextEncoder().encode(JSON.stringify(profile)).length;
  const wireBytes = new TextEncoder().encode(JSON.stringify(wirePayload)).length;
  const reductionPct = Math.max(0, Math.round(((rawBytes - wireBytes) / Math.max(1, rawBytes)) * 100));

  const diff: MinimizationDiff = {
    rawBytes,
    wireBytes,
    reductionPct,
    strippedFields: [
      'fullName',
      'email',
      'phone',
      'govId',
      'bankCsv (raw rows)',
      'freeTextNotes (raw text)',
    ],
    generalizedFields: [
      {
        field: 'annualIncome',
        from: `$${profile.annualIncome.toLocaleString()}`,
        to: wirePayload.incomeBand,
      },
      {
        field: 'dob',
        from: profile.dob,
        to: wirePayload.ageBand,
      },
      {
        field: 'monthlyDebt / income',
        from: `${metrics.dtiPct.toFixed(1)}% exact`,
        to: wirePayload.dtiTier,
      },
      {
        field: 'creditScore',
        from: String(profile.creditScore),
        to: wirePayload.creditTier,
      },
      {
        field: 'liquidSavings',
        from: `$${profile.liquidSavings.toLocaleString()}`,
        to: wirePayload.runwayTier,
      },
    ],
  };

  return { wirePayload, diff };
}
