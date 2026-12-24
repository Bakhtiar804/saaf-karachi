import { MOCK_PILES } from "@/lib/mockData";

/**
 * OWNER: Person 1 (feat/citizen-heat)
 * Feature: Citizen Garbage Pile Reporting (Photo + GPS) + Gemini AI Recyclable Spotter
 */
export default function ReportPilePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <span className="inline-block rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
          Person 1 • Clean &amp; Cool
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          Report a Garbage Pile
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Upload a photo &amp; GPS location. Gemini AI will automatically spot
          recyclable materials and estimate recovery value.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">New Report Form (TODO)</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Build photo upload + browser geolocation + POST /api/piles + Gemini
            AI result card inside <code>components/citizen/</code>.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">
            Recent Reports ({MOCK_PILES.length})
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {MOCK_PILES.map((pile) => (
              <li
                key={pile.id}
                className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2"
              >
                <span className="font-medium text-zinc-800">{pile.title}</span>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  {pile.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
