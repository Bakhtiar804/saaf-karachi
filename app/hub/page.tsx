import { MOCK_HUB_BATCH } from "@/lib/mockData";

/**
 * OWNER: Person 3 (feat/hub-marketplace)
 * Feature: Garbage Hub Weighbridge Intake + Gemini AI Waste-to-Value Intelligence Report
 */
export default function AIHubPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6">
        <span className="inline-block rounded-full bg-purple-600 px-3 py-1 text-xs font-semibold text-white">
          Person 3 • AI Garbage Hub
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          Hub Intake &amp; AI Waste-to-Value Engine
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {MOCK_HUB_BATCH.aiSummary}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Tons</th>
              <th className="px-4 py-3">Conversion</th>
              <th className="px-4 py-3">Sellable Output</th>
              <th className="px-4 py-3">Est. Value (PKR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {MOCK_HUB_BATCH.scenarios.map((s) => (
              <tr key={s.material}>
                <td className="px-4 py-3 font-medium text-zinc-900">
                  {s.material}
                </td>
                <td className="px-4 py-3">{s.tons}t</td>
                <td className="px-4 py-3 text-zinc-600">
                  {s.conversionProcess}
                </td>
                <td className="px-4 py-3 text-zinc-600">{s.sellableOutput}</td>
                <td className="px-4 py-3 font-semibold text-emerald-700">
                  Rs. {s.estimatedRevenuePkr.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
