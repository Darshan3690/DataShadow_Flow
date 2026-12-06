import type {
  AbstractOffer,
  MinimizedPayload,
  ServerEvaluateResponse,
} from '../types/datashadow';

interface FallbackRules {
  version: string;
  creditBaseRates: Record<MinimizedPayload['creditTier'], number>;
  goalSpreads: Record<MinimizedPayload['goalType'], number>;
  dtiSpreads: Record<MinimizedPayload['dtiTier'], number>;
}

const DEFAULT_RULES: FallbackRules = {
  version: '2026.1-offline-embedded',
  creditBaseRates: {
    'prime-plus': 7.6,
    prime: 9.1,
    'near-prime': 12.1,
    subprime: 15.9,
  },
  goalSpreads: {
    'home-loan': -0.7,
    'auto-loan': 0.4,
    'debt-consolidation': 1.3,
    'personal-credit': 2.2,
  },
  dtiSpreads: {
    low: -0.3,
    moderate: 0.3,
    elevated: 1.5,
    high: 3.3,
  },
};

export async function loadCachedRules(): Promise<FallbackRules> {
  try {
    const res = await fetch('/rules-fallback.json');
    if (res.ok) {
      return (await res.json()) as FallbackRules;
    }
  } catch {
    // Offline without SW cache hit: fall back to embedded rules
  }
  return DEFAULT_RULES;
}

export function evaluateLocally(
  payload: MinimizedPayload,
  mode: 'LOCAL' | 'LOCAL_FALLBACK',
  rules: FallbackRules = DEFAULT_RULES,
): ServerEvaluateResponse {
  const base =
    rules.creditBaseRates[payload.creditTier] +
    rules.goalSpreads[payload.goalType] +
    rules.dtiSpreads[payload.dtiTier];

  const anchorRate = Math.max(5.8, Number(base.toFixed(2)));
  const confidence =
    payload.creditTier === 'prime-plus'
      ? 90
      : payload.creditTier === 'prime'
        ? 78
        : payload.creditTier === 'near-prime'
          ? 60
          : 38;

  const offers: AbstractOffer[] = [
    {
      offerId: 'local_core_1',
      lenderAlias: 'Cached Cooperative Benchmark',
      programName: `${payload.goalType.replace('-', ' ')} — Local Rule`,
      annualRatePct: anchorRate,
      maxEligibleRatio: payload.dtiTier === 'high' ? 0.65 : 1.0,
      processingFeePct: 0.5,
      tierMatch: confidence >= 75 ? 'Strong Fit' : confidence >= 55 ? 'Conditional Fit' : 'Stretch',
      rationale: `Computed offline via ${rules.version} ruleset.`,
    },
    {
      offerId: 'local_flex_2',
      lenderAlias: 'Offline Mutual Estimate',
      programName: 'Zero-Fee Baseline Estimate',
      annualRatePct: Number((anchorRate + 0.5).toFixed(2)),
      maxEligibleRatio: 1.0,
      processingFeePct: 0.0,
      tierMatch: 'Conditional Fit',
      rationale: 'Local resilience estimate; syncs live rates when online.',
    },
  ];

  return {
    sessionToken: payload.sessionToken,
    evaluatedAt: new Date().toISOString(),
    executionMode: mode,
    marketPercentile: Math.round(confidence * 0.9),
    approvalConfidence: confidence,
    offers,
    serverNote:
      mode === 'LOCAL'
        ? 'Strict Local mode: zero bytes transmitted over network.'
        : 'Offline/Restricted connectivity fallback: executed cached local ruleset.',
  };
}
