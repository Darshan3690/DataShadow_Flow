import type { ExecutionDecision, ExecutionMode, RoutingPolicy } from '../types/datashadow';

export interface ConnectivityState {
  online: boolean;
  rttMs: number | null;
}

/**
 * Automatic execution decision engine:
 * routes each capability to LOCAL, REMOTE_MINIMIZED, or LOCAL_FALLBACK
 * based on sensitivity, connectivity, and user privacy policy.
 */
export function decideExecutionPlan(
  policy: RoutingPolicy,
  connectivity: ConnectivityState,
): { primaryEvaluationMode: ExecutionMode; decisions: ExecutionDecision[] } {
  const isOffline = policy === 'simulated-offline' || !connectivity.online;
  const isSlow = connectivity.rttMs !== null && connectivity.rttMs > 1800;

  let evalMode: ExecutionMode = 'REMOTE_MINIMIZED';
  let evalReason = 'Minimized k-anonymous vector dispatched to stateless rate matcher.';

  if (policy === 'strict-local') {
    evalMode = 'LOCAL';
    evalReason = 'Strict Local policy active — zero network requests permitted.';
  } else if (isOffline) {
    evalMode = 'LOCAL_FALLBACK';
    evalReason = 'Offline / restricted connectivity — executing cached ruleset locally.';
  } else if (isSlow) {
    evalMode = 'LOCAL_FALLBACK';
    evalReason = `High network latency (${connectivity.rttMs}ms) — using local fallback rules.`;
  }

  const decisions: ExecutionDecision[] = [
    {
      task: 'PII & Sensitivity Classification',
      mode: 'LOCAL',
      reason: 'CRITICAL_PII never leaves browser; scanned in local Web Worker.',
    },
    {
      task: 'Bank CSV & Cashflow Derivation',
      mode: 'LOCAL',
      reason: 'Raw transaction rows stay in memory/IndexedDB; only DTI & runway derived.',
    },
    {
      task: 'Feature Bucketing & Minimization',
      mode: 'LOCAL',
      reason: 'Exact income, DOB, and credit score generalized before wire.',
    },
    {
      task: 'Multi-Lender Rate Matching',
      mode: evalMode,
      reason: evalReason,
    },
    {
      task: 'Personalized EMI & Surplus Reconstruction',
      mode: 'LOCAL',
      reason: 'Abstract rates hydrated with local exact salary & name in browser.',
    },
  ];

  return { primaryEvaluationMode: evalMode, decisions };
}
