import { Lock, Play, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import type { ExecutionMode, RoutingPolicy } from '../types/datashadow';

interface FlowDockProps {
  policy: RoutingPolicy;
  onPolicyChange: (policy: RoutingPolicy) => void;
  epsilon: number;
  onEpsilonChange: (epsilon: number) => void;
  online: boolean;
  isRunning: boolean;
  isDirty: boolean;
  activeMode: ExecutionMode | null;
  onRun: () => void;
}

const WAVE_BARS = [0, 1, 2, 3, 4];

export function FlowDock({
  policy,
  onPolicyChange,
  epsilon,
  onEpsilonChange,
  online,
  isRunning,
  isDirty,
  activeMode,
  onRun,
}: FlowDockProps) {
  const effectiveOnline = online && policy !== 'simulated-offline';

  return (
    <div className="fixed bottom-5 left-1/2 z-40 w-[min(96vw,880px)] -translate-x-1/2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6E4DD] bg-white/85 px-4 py-2.5 shadow-[0_16px_44px_rgba(20,20,19,0.1)] ring-1 ring-black/[0.03] backdrop-blur-xl sm:rounded-full">
        <div className="flex items-center gap-3">
          <div className="flex h-8 items-center gap-0.5 rounded-full bg-[#F4F2EC] px-2.5">
            {WAVE_BARS.map((bar) => (
              <span
                key={bar}
                style={{ animationDelay: `${bar * 120}ms` }}
                className={`w-0.5 rounded-full transition-all ${
                  isRunning
                    ? 'h-4 bg-[#6366F1] animate-flow-wave'
                    : activeMode === 'REMOTE_MINIMIZED'
                      ? 'h-2.5 bg-[#D97706]'
                      : 'h-2.5 bg-[#15803D]'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#141413]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
              {isRunning
                ? 'Classifying & Minimizing…'
                : isDirty
                  ? 'Unsynced Edits · Click Run'
                  : activeMode === 'REMOTE_MINIMIZED'
                    ? 'Minimized Wire Active'
                    : activeMode === 'LOCAL_FALLBACK'
                      ? 'Offline Fallback Active'
                      : activeMode === 'LOCAL'
                        ? 'Strict Local Active'
                        : 'Local Vault Encrypted'}
            </span>
            <span className="flex items-center gap-1 text-[11px] text-[#6B6A65]">
              {effectiveOnline ? (
                <>
                  <Wifi className="h-3 w-3 text-[#15803D]" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-[#D97706]" /> Restricted / Offline
                </>
              )}
              <span>·</span>
              <Lock className="h-2.5 w-2.5" /> AES-GCM
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className="flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1 text-[11px]"
            title="Differential Privacy Budget (lower epsilon = stronger noise)"
          >
            <span className="font-mono text-[10px] font-medium text-[#141413]">
              ε={epsilon.toFixed(2)}
            </span>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.25}
              value={epsilon}
              onChange={(e) => onEpsilonChange(Number(e.target.value))}
              aria-label="Differential Privacy Epsilon Budget"
              className="h-1 w-16 accent-[#141413] cursor-pointer"
            />
          </label>

          <div
            role="group"
            aria-label="Execution Routing Policy"
            className="flex rounded-full border border-[#E6E4DD] bg-[#FAF9F6] p-0.5 text-[11px]"
          >
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'strict-local', label: 'Strict Local' },
                { id: 'simulated-offline', label: 'Offline' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={policy === opt.id}
                onClick={() => onPolicyChange(opt.id)}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  policy === opt.id
                    ? 'bg-[#141413] text-[#FAF9F6]'
                    : 'text-[#6B6A65] hover:text-[#141413]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-[#FAF9F6] transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
              isDirty ? 'bg-[#6366F1]' : 'bg-[#141413]'
            }`}
          >
            <Play className="h-3 w-3 fill-current" />
            {isDirty ? 'Sync Flow' : 'Run Flow'}
          </button>
        </div>
      </div>
    </div>
  );
}
