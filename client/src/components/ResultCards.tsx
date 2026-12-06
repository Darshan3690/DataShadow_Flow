import { CheckCircle2, PieChart, Shield } from 'lucide-react';
import type { ReconstructedResult } from '../types/datashadow';

interface ResultCardsProps {
  result: ReconstructedResult | null;
  csvCategoryTotals?: Record<string, number>;
}

export function ResultCards({ result, csvCategoryTotals }: ResultCardsProps) {
  if (!result) return null;

  const categories = Object.entries(csvCategoryTotals ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <section className="flow-enter rounded-2xl border border-[#E6E4DD] bg-gradient-to-b from-white to-[#FAF9F6]/60 p-5 shadow-[0_4px_20px_rgba(20,20,19,0.04)]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#15803D]">
            <Shield className="h-3 w-3" />
            {result.executionMode}
          </span>
          <h2 className="mt-1.5 font-serif text-3xl tracking-tight text-[#141413]">
            Personalized Plan for {result.greetingName}
          </h2>
          <p className="text-xs text-[#6B6A65]">{result.serverNote}</p>
        </div>

        <div className="min-w-[140px] rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2.5 text-right shadow-xs">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#6B6A65]">
            Approval Confidence
          </p>
          <p className="font-mono text-xl font-semibold text-[#141413]">
            {result.approvalConfidence}%
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E4DD]">
            <div
              className="h-full rounded-full bg-[#15803D] transition-all duration-500"
              style={{ width: `${result.approvalConfidence}%` }}
            />
          </div>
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

      {categories.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white/80 px-3 py-2">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#6B6A65]">
            <PieChart className="h-3 w-3" /> Local CSV Outflow:
          </span>
          {categories.map(([cat, total]) => (
            <span
              key={cat}
              className="rounded-full border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-0.5 font-mono text-[11px] text-[#141413]"
            >
              {cat}: ${Math.round(total).toLocaleString()}
            </span>
          ))}
        </div>
      )}

      <div className="scene-3d space-y-2.5">
        {result.offers.map((offer, idx) => (
          <div
            key={offer.offerId}
            className={`card-3d rounded-xl border p-4 transition-all ${
              idx === 0
                ? 'border-[#15803D]/35 bg-white shadow-[0_2px_12px_rgba(21,128,61,0.06)]'
                : 'border-[#E6E4DD] bg-[#FAF9F6]/80 hover:border-[#141413]/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-[#141413]">{offer.lenderAlias}</p>
                  {idx === 0 && (
                    <span className="rounded-full bg-[#15803D] px-2 py-0.5 text-[10px] font-medium text-white">
                      Best Match
                    </span>
                  )}
                </div>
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

            <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#E6E4DD]/70 pt-2.5 font-mono text-[11px] text-[#141413]">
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
    <div className="rounded-xl border border-[#E6E4DD] bg-white px-3 py-2.5 shadow-2xs">
      <p className="text-[10px] font-medium text-[#6B6A65]">{label}</p>
      <p className="font-mono text-sm font-semibold text-[#141413]">{value}</p>
    </div>
  );
}
