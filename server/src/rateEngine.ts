export interface MinimizedEvaluationRequest {
  sessionToken: string;
  incomeBand: 'under-40k' | '40k-80k' | '80k-120k' | '120k-180k' | '180k+';
  ageBand: '18-24' | '25-34' | '35-49' | '50-64' | '65+';
  dtiTier: 'low' | 'moderate' | 'elevated' | 'high';
  creditTier: 'prime-plus' | 'prime' | 'near-prime' | 'subprime';
  utilizationBand: 'under-10' | '10-30' | '30-50' | '50+';
  runwayTier: '0-1m' | '1-3m' | '3-6m' | '6m+';
  requestedAmount: number;
  tenureMonths: number;
  goalType: 'home-loan' | 'auto-loan' | 'debt-consolidation' | 'personal-credit';
  redactedIntentTags: string[];
}

export interface AbstractOffer {
  offerId: string;
  lenderAlias: string;
  programName: string;
  annualRatePct: number;
  maxEligibleRatio: number;
  processingFeePct: number;
  tierMatch: 'Strong Fit' | 'Conditional Fit' | 'Stretch';
  rationale: string;
}

export interface MinimizedEvaluationResponse {
  sessionToken: string;
  evaluatedAt: string;
  executionMode: 'REMOTE_MINIMIZED';
  marketPercentile: number;
  approvalConfidence: number;
  offers: AbstractOffer[];
  serverNote: string;
}

const CREDIT_BASE_RATE: Record<MinimizedEvaluationRequest['creditTier'], number> = {
  'prime-plus': 7.4,
  prime: 8.9,
  'near-prime': 11.8,
  subprime: 15.6,
};

const GOAL_SPREAD: Record<MinimizedEvaluationRequest['goalType'], number> = {
  'home-loan': -0.8,
  'auto-loan': 0.3,
  'debt-consolidation': 1.2,
  'personal-credit': 2.1,
};

const DTI_SPREAD: Record<MinimizedEvaluationRequest['dtiTier'], number> = {
  low: -0.35,
  moderate: 0.25,
  elevated: 1.4,
  high: 3.2,
};

/**
 * Evaluates loan/program eligibility using only generalized feature bands.
 * Never receives identity, exact income, exact debt, or transaction rows.
 */
export function evaluateMinimizedVector(req: MinimizedEvaluationRequest): MinimizedEvaluationResponse {
  const base = CREDIT_BASE_RATE[req.creditTier] + GOAL_SPREAD[req.goalType] + DTI_SPREAD[req.dtiTier];
  const runwayBonus = req.runwayTier === '6m+' ? -0.3 : req.runwayTier === '3-6m' ? -0.15 : 0.2;
  const utilizationPenalty = req.utilizationBand === '50+' ? 0.9 : req.utilizationBand === '30-50' ? 0.35 : 0;

  const anchorRate = Math.max(5.5, Number((base + runwayBonus + utilizationPenalty).toFixed(2)));

  let confidence = 88;
  if (req.creditTier === 'near-prime') confidence -= 14;
  if (req.creditTier === 'subprime') confidence -= 30;
  if (req.dtiTier === 'elevated') confidence -= 12;
  if (req.dtiTier === 'high') confidence -= 28;
  if (req.runwayTier === '6m+') confidence += 6;
  confidence = Math.max(22, Math.min(97, confidence));

  const marketPercentile = Math.max(15, Math.min(96, Math.round(confidence * 0.94)));

  const offers: AbstractOffer[] = [
    {
      offerId: 'off_core_1',
      lenderAlias: 'Alabaster Cooperative Credit',
      programName: `${req.goalType.replace('-', ' ')} — Tiered Fixed`,
      annualRatePct: anchorRate,
      maxEligibleRatio: req.dtiTier === 'low' ? 1.0 : req.dtiTier === 'moderate' ? 0.9 : 0.7,
      processingFeePct: 0.5,
      tierMatch: confidence >= 75 ? 'Strong Fit' : confidence >= 55 ? 'Conditional Fit' : 'Stretch',
      rationale: `Matched ${req.creditTier} credit + ${req.dtiTier} DTI band without raw income.`,
    },
    {
      offerId: 'off_flex_2',
      lenderAlias: 'Northstar Mutual Pool',
      programName: 'Low-Fee Flex Amortizer',
      annualRatePct: Number((anchorRate + 0.45).toFixed(2)),
      maxEligibleRatio: 1.0,
      processingFeePct: 0.0,
      tierMatch: confidence >= 65 ? 'Strong Fit' : 'Conditional Fit',
      rationale: `Zero origination fee for ${req.incomeBand} income bracket & ${req.runwayTier} runway.`,
    },
    {
      offerId: 'off_shield_3',
      lenderAlias: 'Civic Community Trust',
      programName: 'Stepped Rate Stabilizer',
      annualRatePct: Number(Math.max(5.8, anchorRate - 0.25).toFixed(2)),
      maxEligibleRatio: req.runwayTier === '6m+' || req.runwayTier === '3-6m' ? 1.0 : 0.65,
      processingFeePct: 0.75,
      tierMatch: req.dtiTier === 'high' ? 'Stretch' : 'Conditional Fit',
      rationale: `Rewards ${req.utilizationBand}% utilization band; server blind to identity.`,
    },
  ];

  return {
    sessionToken: req.sessionToken,
    evaluatedAt: new Date().toISOString(),
    executionMode: 'REMOTE_MINIMIZED',
    marketPercentile,
    approvalConfidence: confidence,
    offers,
    serverNote: 'Computed solely on k-anonymous bands; zero PII stored or observed.',
  };
}
