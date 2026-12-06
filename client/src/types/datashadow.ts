export type SensitivityTier =
  | 'CRITICAL_PII'
  | 'SENSITIVE_RAW'
  | 'DERIVABLE'
  | 'PUBLIC_PARAM';

export type RoutingPolicy = 'auto' | 'strict-local' | 'simulated-offline';

export type ExecutionMode = 'LOCAL' | 'REMOTE_MINIMIZED' | 'LOCAL_FALLBACK';

export type GoalType =
  | 'home-loan'
  | 'auto-loan'
  | 'debt-consolidation'
  | 'personal-credit';

export interface RawProfile {
  fullName: string;
  email: string;
  phone: string;
  govId: string; // PAN / SSN
  dob: string; // YYYY-MM-DD
  annualIncome: number;
  monthlyDebt: number;
  creditScore: number;
  creditLimit: number;
  creditBalance: number;
  liquidSavings: number;
  requestedAmount: number;
  tenureMonths: number;
  goalType: GoalType;
  freeTextNotes: string;
  bankCsv: string;
}

export interface ClassifiedField {
  field: string;
  label: string;
  tier: SensitivityTier;
  rawPreview: string;
  action: 'STRIP' | 'BUCKET_LOCAL' | 'DERIVE_LOCAL' | 'ALLOW_WIRE';
  inlinePiiHits: string[];
}

export interface LocalMetrics {
  age: number;
  monthlyIncome: number;
  dtiPct: number;
  creditUtilizationPct: number;
  monthlyExpenseFromCsv: number;
  monthlySurplus: number;
  runwayMonths: number;
  csvCategoryTotals: Record<string, number>;
  redactedNotes: string;
  redactedIntentTags: string[];
  inlinePiiDetected: string[];
}

export interface MinimizedPayload {
  sessionToken: string;
  incomeBand: 'under-40k' | '40k-80k' | '80k-120k' | '120k-180k' | '180k+';
  ageBand: '18-24' | '25-34' | '35-49' | '50-64' | '65+';
  dtiTier: 'low' | 'moderate' | 'elevated' | 'high';
  creditTier: 'prime-plus' | 'prime' | 'near-prime' | 'subprime';
  utilizationBand: 'under-10' | '10-30' | '30-50' | '50+';
  runwayTier: '0-1m' | '1-3m' | '3-6m' | '6m+';
  requestedAmount: number;
  tenureMonths: number;
  goalType: GoalType;
  redactedIntentTags: string[];
}

export interface MinimizationDiff {
  rawBytes: number;
  wireBytes: number;
  reductionPct: number;
  epsilon: number;
  dpPerturbationNote: string;
  strippedFields: string[];
  generalizedFields: Array<{ field: string; from: string; to: string }>;
}

export interface WireXrayEvent {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  status: number | 'BLOCKED_OR_OFFLINE';
  durationMs: number;
  requestBytes: number;
  requestPreview: string;
  responsePreview: string;
}

export interface ExecutionDecision {
  task: string;
  mode: ExecutionMode;
  reason: string;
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

export interface ServerEvaluateResponse {
  sessionToken: string;
  evaluatedAt: string;
  executionMode: 'REMOTE_MINIMIZED' | 'LOCAL_FALLBACK' | 'LOCAL';
  marketPercentile: number;
  approvalConfidence: number;
  offers: AbstractOffer[];
  serverNote: string;
}

export interface ReconstructedOffer extends AbstractOffer {
  eligibleAmount: number;
  monthlyEmi: number;
  processingFeeAmount: number;
  postLoanSurplus: number;
  affordabilityVerdict: 'Comfortable' | 'Manageable' | 'Tight';
}

export interface ReconstructedResult {
  sessionToken: string;
  greetingName: string;
  executionMode: ExecutionMode;
  marketPercentile: number;
  approvalConfidence: number;
  localSummary: {
    exactMonthlyIncome: number;
    exactMonthlySurplus: number;
    exactDtiPct: number;
    runwayMonths: number;
  };
  offers: ReconstructedOffer[];
  serverNote: string;
}

export interface FlowSnapshot {
  classified: ClassifiedField[];
  metrics: LocalMetrics;
  decisions: ExecutionDecision[];
  wirePayload: MinimizedPayload;
  diff: MinimizationDiff;
  result: ReconstructedResult;
  vaultEncryptedAt: string;
  wireBlockedTestMessage?: string;
}
