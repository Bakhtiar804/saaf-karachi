import { MOCK_CONTRACTS } from "@/lib/mockData";

/**
 * OWNER: Person 3 (feat/hub-marketplace)
 * Feature: B2B Offtake Contracts + Investor ROI Ledger (2-3% Saaf Karachi Platform Fee)
 */
export default function MarketplacePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6">
        <span className="inline-block rounded-full bg-purple-600 px-3 py-1 text-xs font-semibold text-white">
          Person 3 • B2B &amp; Investors
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          Offtake Contracts &amp; Investor Profit Split (2–3% Fee)
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Quantity-based buyer contracts. Saaf Karachi retains 2–3% platform
          commission and routes 97–98% net profit to the Investor Company.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {MOCK_CONTRACTS.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-purple-700">
                {c.material}
              </span>
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                {c.status}
              </span>
            </div>
            <h2 className="font-semibold text-zinc-900">{c.buyerCompany}</h2>
            <p className="text-xs text-zinc-500">
              Investor: {c.investorCompany}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-zinc-50 p-3 text-xs">
              <div>
                <span className="block text-zinc-500">Gross</span>
                <strong>Rs. {c.grossAmountPkr.toLocaleString()}</strong>
              </div>
              <div>
                <span className="block text-zinc-500">
                  SK Fee ({c.platformFeePercent}%)
                </span>
                <strong className="text-purple-700">
                  Rs. {c.platformFeePkr.toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="block text-zinc-500">Investor Net</span>
                <strong className="text-emerald-700">
                  Rs. {c.investorNetProfitPkr.toLocaleString()}
                </strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
