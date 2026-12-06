import { Activity, ArrowRight, Check, CheckCircle2, Copy, Cpu, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FlowSnapshot, SensitivityTier, WireXrayEvent } from '../types/datashadow';
import { clearWireXray, subscribeWireXray } from '../utils/wireXray';

interface ShadowWireProps {
  snapshot: FlowSnapshot | null;
  onTestPiiGuard: () => Promise<void>;
}

type InspectorTab = 'classify' | 'decide' | 'wire' | 'xray' | 'reconstruct';

const TIER_STYLES: Record<SensitivityTier, string> = {
  CRITICAL_PII: 'bg-[#DC2626]/10 text-[#DC2626]',
  SENSITIVE_RAW: 'bg-[#D97706]/10 text-[#D97706]',
  DERIVABLE: 'bg-[#6366F1]/10 text-[#6366F1]',
  PUBLIC_PARAM: 'bg-[#15803D]/10 text-[#15803D]',
};

export function ShadowWire({ snapshot, onTestPiiGuard }: ShadowWireProps) {
  const [tab, setTab] = useState<InspectorTab>('wire');
  const [testingGuard, setTestingGuard] = useState(false);
  const [copiedWire, setCopiedWire] = useState(false);
  const [xrayEvents, setXrayEvents] = useState<WireXrayEvent[]>([]);

  useEffect(() => {
    return subscribeWireXray(setXrayEvents);
  }, []);

  if (!snapshot) {
    return (
      <aside className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
        <h2 className="font-serif text-2xl text-[#141413]">Shadow Wire Inspector</h2>
        <p className="mt-2 text-xs text-[#6B6A65]">
          Run Flow to inspect classification, execution routing, minimized wire payload, and local
          reconstruction.
        </p>
      </aside>
    );
  }

  return (
    <aside className="flow-enter rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-[0_2px_12px_rgba(20,20,19,0.03)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl tracking-tight text-[#141413]">
            Shadow Wire Inspector
          </h2>
          <p className="font-mono text-[11px] text-[#6B6A65]">
            {snapshot.diff.reductionPct}% payload minimized · {snapshot.diff.wireBytes}B on wire
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Shadow Wire Inspector Tabs"
          className="flex rounded-full border border-[#E6E4DD] bg-[#FAF9F6] p-0.5 text-[11px]"
        >
          {(
            [
              { id: 'classify', label: 'Classify' },
              { id: 'decide', label: 'Decide' },
              { id: 'wire', label: 'Wire Diff' },
              { id: 'xray', label: `X-Ray (${xrayEvents.length})` },
              { id: 'reconstruct', label: 'Reconstruct' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-full px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#141413] text-[#FAF9F6]'
                  : 'text-[#6B6A65] hover:text-[#141413]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'classify' && (
        <div className="space-y-2">
          {snapshot.classified.map((item) => (
            <div
              key={item.field}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#141413]">{item.label}</p>
                <p className="truncate font-mono text-[11px] text-[#6B6A65]">{item.rawPreview}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${TIER_STYLES[item.tier]}`}>
                  {item.tier}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] text-[#141413] border border-[#E6E4DD]">
                  {item.action}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'decide' && (
        <div className="space-y-2.5">
          {snapshot.decisions.map((dec) => (
            <div
              key={dec.task}
              className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#141413]">
                  <Cpu className="h-3.5 w-3.5 text-[#6366F1]" />
                  {dec.task}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                    dec.mode === 'LOCAL'
                      ? 'bg-[#15803D]/10 text-[#15803D]'
                      : dec.mode === 'REMOTE_MINIMIZED'
                        ? 'bg-[#D97706]/10 text-[#D97706]'
                        : 'bg-[#6366F1]/10 text-[#6366F1]'
                  }`}
                >
                  {dec.mode}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6B6A65]">{dec.reason}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'wire' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[10px] text-[#6B6A65]">Raw Local Size</p>
                <p className="font-mono text-sm font-semibold text-[#141413]">
                  {snapshot.diff.rawBytes} B
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#6B6A65]">Wire Size</p>
                <p className="font-mono text-sm font-semibold text-[#15803D]">
                  {snapshot.diff.wireBytes} B
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#6B6A65]">Minimized</p>
                <p className="font-mono text-sm font-semibold text-[#6366F1]">
                  -{snapshot.diff.reductionPct}%
                </p>
              </div>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E6E4DD]">
              <div
                className="h-full rounded-full bg-[#15803D] transition-all duration-500"
                style={{
                  width: `${Math.max(8, Math.round((snapshot.diff.wireBytes / Math.max(1, snapshot.diff.rawBytes)) * 100))}%`,
                }}
              />
            </div>
            <p className="mt-1 text-right font-mono text-[10px] text-[#6B6A65]">
              Wire footprint vs raw local vault
            </p>
            <p className="mt-1.5 rounded-lg bg-white px-2.5 py-1 font-mono text-[10px] text-[#6366F1] border border-[#E6E4DD]">
              {snapshot.diff.dpPerturbationNote}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#141413]">Generalized Before Transmission</p>
            {snapshot.diff.generalizedFields.map((g) => (
              <div
                key={g.field}
                className="flex items-center justify-between rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-1.5 font-mono text-[11px]"
              >
                <span className="text-[#6B6A65]">{g.field}</span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[#DC2626] line-through">{g.from}</span>
                  <ArrowRight className="h-3 w-3 text-[#6B6A65]" />
                  <span className="font-medium text-[#15803D]">{g.to}</span>
                </span>
              </div>
            ))}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[11px] font-medium text-[#141413]">
                Actual Wire Payload (Zero PII)
              </p>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(JSON.stringify(snapshot.wirePayload, null, 2));
                  setCopiedWire(true);
                  setTimeout(() => setCopiedWire(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-medium text-[#6B6A65] hover:text-[#141413] cursor-pointer"
              >
                {copiedWire ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                {copiedWire ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre className="max-h-52 overflow-auto rounded-xl border border-[#E6E4DD] bg-[#141413] p-3 font-mono text-[11px] text-[#FAF9F6]">
              {JSON.stringify(snapshot.wirePayload, null, 2)}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3">
            <div className="text-[11px] text-[#6B6A65]">
              Prove server zero-trust guardrail rejects raw PII:
            </div>
            <button
              type="button"
              disabled={testingGuard}
              onClick={() => {
                setTestingGuard(true);
                void onTestPiiGuard().finally(() => setTestingGuard(false));
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/30 bg-white px-3 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-[#DC2626]/5 disabled:opacity-50 cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              {testingGuard ? 'Testing Guard…' : 'Test Raw PII Rejection (422)'}
            </button>
          </div>

          {snapshot.wireBlockedTestMessage && (
            <div className="rounded-xl border border-[#15803D]/30 bg-[#15803D]/5 p-2.5 font-mono text-[11px] text-[#15803D]">
              {snapshot.wireBlockedTestMessage}
            </div>
          )}
        </div>
      )}

      {tab === 'xray' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#141413]">
              <Activity className="h-3.5 w-3.5 text-[#6366F1]" />
              Live Outgoing <code className="font-mono">/api/*</code> Fetch Interceptor
            </p>
            {xrayEvents.length > 0 && (
              <button
                type="button"
                onClick={clearWireXray}
                className="inline-flex items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-0.5 text-[10px] font-medium text-[#6B6A65] hover:text-[#141413] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            )}
          </div>

          {xrayEvents.length === 0 ? (
            <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-4 text-center text-xs text-[#6B6A65]">
              Zero network calls intercepted yet. In Strict Local / Offline mode, this stays empty.
            </div>
          ) : (
            <div className="max-h-96 space-y-2 overflow-auto pr-1">
              {xrayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3 font-mono text-[11px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#141413]">
                      {ev.method} {ev.url}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          ev.status === 200
                            ? 'bg-[#15803D]/10 text-[#15803D]'
                            : 'bg-[#DC2626]/10 text-[#DC2626]'
                        }`}
                      >
                        {ev.status}
                      </span>
                      <span className="text-[10px] text-[#6B6A65]">
                        {ev.requestBytes}B · {ev.durationMs}ms
                      </span>
                    </div>
                  </div>
                  {ev.requestPreview && (
                    <pre className="mt-2 max-h-24 overflow-auto rounded-lg bg-[#141413] p-2 text-[10px] text-[#FAF9F6]">
                      {ev.requestPreview}
                    </pre>
                  )}
                  <p className="mt-1.5 truncate text-[10px] text-[#6B6A65]">
                    Res: {ev.responsePreview}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'reconstruct' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-[#141413]">
              <Sparkles className="h-3.5 w-3.5 text-[#6366F1]" />
              Local Hydration via <code className="font-mono">{snapshot.result.sessionToken}</code>
            </p>
            <p className="mt-1 text-[11px] text-[#6B6A65]">
              Server returned abstract rates only. Browser re-joined exact local salary ($
              {snapshot.result.localSummary.exactMonthlyIncome.toLocaleString()}/mo), exact surplus,
              and local identity ({snapshot.result.greetingName}) without exposing raw data.
            </p>
          </div>

          <div className="space-y-1.5">
            {snapshot.result.offers.map((o) => (
              <div
                key={o.offerId}
                className="flex items-center justify-between rounded-lg border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-[11px]"
              >
                <span className="font-medium text-[#141413]">{o.lenderAlias}</span>
                <span className="font-mono text-[#6B6A65]">
                  {o.annualRatePct}% APR <ArrowRight className="inline h-3 w-3" /> $
                  {o.monthlyEmi.toLocaleString()}/mo EMI
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#15803D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Vault encrypted at {new Date(snapshot.vaultEncryptedAt).toLocaleTimeString()}
          </div>
        </div>
      )}
    </aside>
  );
}
