import { Lock, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlowDock } from './components/FlowDock';
import { ProfileInput } from './components/ProfileInput';
import { ResultCards } from './components/ResultCards';
import { ShadowWire } from './components/ShadowWire';
import { PROFILE_PRESETS } from './data/presets';
import { computeLocalMetrics } from './engine/localCompute';
import { evaluateLocally, loadCachedRules } from './engine/localFallback';
import { minimizeForWire } from './engine/minimizer';
import { reconstructResults } from './engine/reconstructor';
import { decideExecutionPlan } from './engine/router';
import { loadEncryptedProfile, saveEncryptedProfile, clearEncryptedVault } from './storage/vault';
import { installWireXrayInterceptor } from './utils/wireXray';
import type {
  ClassifiedField,
  FlowSnapshot,
  LocalMetrics,
  RawProfile,
  RoutingPolicy,
  ServerEvaluateResponse,
} from './types/datashadow';

export function App() {
  const [profile, setProfile] = useState<RawProfile>(PROFILE_PRESETS[0].profile);
  const [activePresetId, setActivePresetId] = useState<string | null>(PROFILE_PRESETS[0].id);
  const [policy, setPolicy] = useState<RoutingPolicy>('auto');
  const [epsilon, setEpsilon] = useState<number>(1.5);
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isRunning, setIsRunning] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<FlowSnapshot | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerReqIdRef = useRef(0);

  const runInWorker = useCallback(
    (input: RawProfile): Promise<{ classified: ClassifiedField[]; metrics: LocalMetrics }> => {
      if (typeof Worker === 'undefined') {
        return Promise.resolve(computeLocalMetrics(input));
      }
      return new Promise((resolve) => {
        if (!workerRef.current) {
          workerRef.current = new Worker(new URL('./workers/compute.worker.ts', import.meta.url), {
            type: 'module',
          });
        }
        workerReqIdRef.current += 1;
        const reqId = workerReqIdRef.current;
        const worker = workerRef.current;
        const onMessage = (
          e: MessageEvent<{ id: number; classified: ClassifiedField[]; metrics: LocalMetrics }>,
        ) => {
          if (e.data.id !== reqId) return;
          worker.removeEventListener('message', onMessage);
          worker.removeEventListener('error', onError);
          resolve({ classified: e.data.classified, metrics: e.data.metrics });
        };
        const onError = () => {
          worker.removeEventListener('message', onMessage);
          worker.removeEventListener('error', onError);
          resolve(computeLocalMetrics(input));
        };
        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', onError);
        worker.postMessage({ id: reqId, profile: input });
      });
    },
    [],
  );

  const executeFlow = useCallback(
    async (
      targetProfile: RawProfile = profile,
      targetPolicy: RoutingPolicy = policy,
      targetEpsilon: number = epsilon,
    ) => {
      setIsRunning(true);
      setApiError(null);
      try {
        const { classified, metrics } = await runInWorker(targetProfile);
        const { wirePayload, diff } = minimizeForWire(
          targetProfile,
          metrics,
          undefined,
          targetEpsilon,
        );
        const vaultEncryptedAt = await saveEncryptedProfile(targetProfile, wirePayload.sessionToken);

        const rttStart = performance.now();
        const { primaryEvaluationMode, decisions } = decideExecutionPlan(targetPolicy, {
          online,
          rttMs: null,
        });

        let evalMode = primaryEvaluationMode;
        let serverResp: ServerEvaluateResponse;

        if (evalMode === 'REMOTE_MINIMIZED') {
          try {
            const res = await fetch('/api/evaluate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(wirePayload),
            });
            if (res.status >= 400 && res.status < 500) {
              const errBody = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
              setApiError(
                `Server rejected request (HTTP ${res.status}): ${errBody.message ?? errBody.error ?? 'Client validation error'}`,
              );
              return;
            }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            serverResp = (await res.json()) as ServerEvaluateResponse;
            const rtt = Math.round(performance.now() - rttStart);
            if (rtt > 1800) {
              serverResp.serverNote += ` (RTT ${rtt}ms)`;
            }
          } catch {
            // Automatic fallback only when backend unreachable or 5xx
            evalMode = 'LOCAL_FALLBACK';
            const rules = await loadCachedRules();
            serverResp = evaluateLocally(wirePayload, 'LOCAL_FALLBACK', rules);
          }
        } else {
          const rules = await loadCachedRules();
          serverResp = evaluateLocally(wirePayload, evalMode, rules);
        }

        const result = reconstructResults(serverResp, targetProfile, metrics, evalMode);

        setSnapshot({
          classified,
          metrics,
          decisions,
          wirePayload,
          diff,
          result,
          vaultEncryptedAt,
        });
        setIsDirty(false);
      } finally {
        setIsRunning(false);
      }
    },
    [epsilon, online, policy, profile, runInWorker],
  );

  useEffect(() => {
    installWireXrayInterceptor();
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let cancelled = false;
    loadEncryptedProfile().then((saved) => {
      if (cancelled) return;
      const initial = saved ?? PROFILE_PRESETS[0].profile;
      setProfile(initial);
      void executeFlow(initial, 'auto');
    });

    return () => {
      cancelled = true;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      workerRef.current?.terminate();
      workerRef.current = null;
    };
    // Run initial hydration once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTestPiiGuard = async () => {
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionToken: snapshot?.wirePayload.sessionToken ?? 'tok_test',
          fullName: profile.fullName,
          govId: profile.govId,
          annualIncome: profile.annualIncome,
        }),
      });
      const data = (await res.json()) as { error?: string; violation?: { reason: string } };
      const msg = `Server returned HTTP ${res.status} (${data.error}): ${data.violation?.reason ?? 'Rejected'}`;
      setSnapshot((prev) => (prev ? { ...prev, wireBlockedTestMessage: msg } : prev));
    } catch {
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              wireBlockedTestMessage:
                'Server offline — start server (`pnpm dev:server`) to test live HTTP 422 PII Guard.',
            }
          : prev,
      );
    }
  };

  const handleClearVault = async () => {
    await clearEncryptedVault();
    const fresh = PROFILE_PRESETS[0].profile;
    setProfile(fresh);
    setActivePresetId(PROFILE_PRESETS[0].id);
    setPolicy('auto');
    void executeFlow(fresh, 'auto');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-36 text-[#141413] sm:pb-28">
      <header className="mx-auto max-w-6xl px-5 pt-7 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#6B6A65]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-white px-2.5 py-0.5 text-[#15803D] shadow-2xs">
                <ShieldCheck className="h-3.5 w-3.5" /> Zero-Trust Browser-First
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <Lock className="h-3 w-3" /> WebCrypto + Worker
              </span>
            </div>
            <h1 className="mt-2 font-serif text-4xl tracking-tight text-[#141413] sm:text-5xl">
              DataShadow Flow
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="scene-3d hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#E6E4DD] bg-white shadow-xs sm:flex"
            >
              <div className="relative flex h-10 w-10 items-center justify-center">
                <div className="orbit-ring-3d absolute inset-0 rounded-full border-2 border-[#6366F1]/50" />
                <div className="float-3d flex h-5 w-5 items-center justify-center rounded-md bg-[#141413] shadow-sm">
                  <Lock className="h-2.5 w-2.5 text-[#FAF9F6]" />
                </div>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#6B6A65]">
              Sensitive computation stays in your browser. Only k-anonymous derived bands cross the
              wire, and personalized results are reconstructed locally.
            </p>
          </div>
        </div>

        <div className="scene-3d mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            {
              step: '01 · Classify',
              detail: snapshot
                ? `${snapshot.classified.length} fields tagged`
                : 'Scanning PII…',
            },
            {
              step: '02 · Local Compute',
              detail: snapshot
                ? `DTI ${snapshot.metrics.dtiPct.toFixed(1)}% in Worker`
                : 'Web Worker ready',
            },
            {
              step: '03 · Minimize',
              detail: snapshot
                ? `${snapshot.diff.reductionPct}% stripped on wire`
                : 'k-anonymous bands',
            },
            {
              step: '04 · Reconstruct',
              detail: snapshot
                ? `${snapshot.result.executionMode}`
                : 'Local hydration',
            },
          ].map((stage) => (
            <div
              key={stage.step}
              className="card-3d rounded-xl border border-[#E6E4DD] bg-white/85 px-3 py-2.5 shadow-2xs"
            >
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#6B6A65]">
                {stage.step}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-[#141413]">{stage.detail}</p>
            </div>
          ))}
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-5 lg:grid-cols-12">
        {apiError && (
          <div className="lg:col-span-12 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/5 px-4 py-2.5 font-mono text-xs text-[#DC2626]">
            {apiError}
          </div>
        )}
        <div className="space-y-5 lg:col-span-7">
          <ProfileInput
            profile={profile}
            activePresetId={activePresetId}
            onChange={(next) => {
              setProfile(next);
              setActivePresetId(null);
              setIsDirty(true);
            }}
            onApplyPreset={(presetId, nextProfile, nextPolicy) => {
              setProfile(nextProfile);
              setActivePresetId(presetId);
              setPolicy(nextPolicy);
              void executeFlow(nextProfile, nextPolicy);
            }}
            onClearVault={() => void handleClearVault()}
          />
          <ResultCards
            result={snapshot?.result ?? null}
            csvCategoryTotals={snapshot?.metrics.csvCategoryTotals}
          />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-6">
            <ShadowWire snapshot={snapshot} onTestPiiGuard={handleTestPiiGuard} />
          </div>
        </div>
      </main>

      <FlowDock
        policy={policy}
        onPolicyChange={(next) => {
          setPolicy(next);
          void executeFlow(profile, next, epsilon);
        }}
        epsilon={epsilon}
        onEpsilonChange={(nextEps) => {
          setEpsilon(nextEps);
          void executeFlow(profile, policy, nextEps);
        }}
        online={online}
        isRunning={isRunning}
        isDirty={isDirty}
        activeMode={snapshot?.result.executionMode ?? null}
        onRun={() => void executeFlow(profile, policy, epsilon)}
      />
    </div>
  );
}

export default App;
