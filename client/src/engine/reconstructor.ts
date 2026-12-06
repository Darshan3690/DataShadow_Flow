import type {
  ExecutionMode,
  LocalMetrics,
  RawProfile,
  ReconstructedOffer,
  ReconstructedResult,
  ServerEvaluateResponse,
} from '../types/datashadow';

function calculateMonthlyEmi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const monthlyRate = annualRatePct / 100 / 12;
  if (monthlyRate === 0) return Math.round(principal / months);
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}

/**
 * Reconstructs personalized financial outputs locally inside the browser
 * by combining abstract server offers with private local vault values.
 */
export function reconstructResults(
  serverResp: ServerEvaluateResponse,
  profile: RawProfile,
  metrics: LocalMetrics,
  executionMode: ExecutionMode,
): ReconstructedResult {
  const offers: ReconstructedOffer[] = serverResp.offers.map((offer) => {
    const eligibleAmount = Math.round(profile.requestedAmount * offer.maxEligibleRatio);
    const monthlyEmi = calculateMonthlyEmi(eligibleAmount, offer.annualRatePct, profile.tenureMonths);
    const processingFeeAmount = Math.round(eligibleAmount * (offer.processingFeePct / 100));
    const postLoanSurplus = Math.round(metrics.monthlySurplus - monthlyEmi);

    let affordabilityVerdict: ReconstructedOffer['affordabilityVerdict'] = 'Comfortable';
    if (postLoanSurplus < 0) {
      affordabilityVerdict = 'Tight';
    } else if (postLoanSurplus < metrics.monthlyIncome * 0.12) {
      affordabilityVerdict = 'Manageable';
    }

    return {
      ...offer,
      eligibleAmount,
      monthlyEmi,
      processingFeeAmount,
      postLoanSurplus,
      affordabilityVerdict,
    };
  });

  return {
    sessionToken: serverResp.sessionToken,
    greetingName: profile.fullName.trim() || 'Private User',
    executionMode,
    marketPercentile: serverResp.marketPercentile,
    approvalConfidence: serverResp.approvalConfidence,
    localSummary: {
      exactMonthlyIncome: Math.round(metrics.monthlyIncome),
      exactMonthlySurplus: Math.round(metrics.monthlySurplus),
      exactDtiPct: Number(metrics.dtiPct.toFixed(1)),
      runwayMonths: Number(metrics.runwayMonths.toFixed(1)),
    },
    offers,
    serverNote: serverResp.serverNote,
  };
}
