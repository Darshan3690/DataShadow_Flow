import { CheckCircle2, Shield } from 'lucide-react';
import type { ReconstructedResult } from '../types/datashadow';

interface ResultCardsProps {
  result: ReconstructedResult | null;
}

export function ResultCards({ result }: ResultCardsProps) {
  if (!result) return null;

  return (
    <section className="flow-enter rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-[0_2px_12px_rgba(20,20,19,0.03)]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#15803D]">
            <Shield className="h-3 w-3" />
            {result.executionMode}
          </span>
          <h2 className="mt-1.5 font-serif text-2xl tracking-tight text-[#141413]">
            Personalized Plan for {result.greetingName}
          </h2>
          <p className="text-xs text-[#6B6A65]">{result.serverNote}</p>
        </div>

        <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-right">
          <p className="text-[10px] text-[#6B6A65]">Approval Confidence</p>
          <p className="font-mono text-lg font-semibold text-[#141413]">
            {result.approvalConfidence}%
          </p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <MetricBox
          label="Monthly Income"
          value={`$${result.localSummary.exactMonthlyIncome.toLocaleString()}`}
        />
        <MetricBox
          label="Monthly Surplus"
          value={`$${result.localSummary.exactMonthlySurplus.toLocaleString()}`}
        />
        <MetricBox label="Exact DTI" value={`${result.localSummary.exactDtiPct}%`} />
        <MetricBox label="Cash Runway" value={`${result.localSummary.runwayMonths} mo`} />
      </div>

      <div className="space-y-2.5">
        {result.offers.map((offer) => (
          <div
            key={offer.offerId}
            className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3.5 transition-colors hover:border-[#141413]/30"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#141413]">{offer.lenderAlias}</p>
                <p className="text-xs text-[#6B6A65]">{offer.programName}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-[#E6E4DD] bg-white px-2.5 py-0.5 font-mono text-xs font-medium text-[#141413]">
                  {offer.annualRatePct}% APR
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    offer.affordabilityVerdict === 'Comfortable'
                      ? 'bg-[#15803D]/10 text-[#15803D]'
                      : offer.affordabilityVerdict === 'Manageable'
                        ? 'bg-[#D97706]/10 text-[#D97706]'
                        : 'bg-[#DC2626]/10 text-[#DC2626]'
                  }`}
                >
                  {offer.affordabilityVerdict}
                </span>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#141413]">
              <span>Eligible: ${offer.eligibleAmount.toLocaleString()}</span>
              <span>EMI: ${offer.monthlyEmi.toLocaleString()}/mo</span>
              <span>Post-Loan Surplus: ${offer.postLoanSurplus.toLocaleString()}/mo</span>
            </div>

            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#6B6A65]">
              <CheckCircle2 className="h-3 w-3 shrink-0 text-[#15803D]" />
              {offer.rationale}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2">
      <p className="text-[10px] text-[#6B6A65]">{label}</p>
      <p className="font-mono text-sm font-semibold text-[#141413]">{value}</p>
    </div>
  );
}
