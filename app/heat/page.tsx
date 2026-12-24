import { MOCK_HEAT_POINTS } from "@/lib/mockData";

/**
 * OWNER: Person 1 (feat/citizen-heat)
 * Feature: Heatwave Warning Banner + Nearby Water (Sabeel) & Shade Points Map
 */
export default function HeatSafetyPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-orange-300 bg-orange-50 p-6">
        <span className="inline-block rounded-full bg-orange-600 px-3 py-1 text-xs font-semibold text-white">
          Heat Warning • 42°C Feels Like
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          Karachi Heat &amp; Shade Relief Map
        </h1>
        <p className="mt-1 text-sm text-zinc-700">
          Find the nearest chilled drinking water (Sabeel) and shaded cooling
          shelters across Karachi districts.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {MOCK_HEAT_POINTS.map((point) => (
          <div
            key={point.id}
            className="rounded-xl border border-zinc-200 bg-white p-5"
          >
            <span
              className={`inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase ${
                point.type === "water"
                  ? "bg-sky-100 text-sky-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {point.type}
            </span>
            <h2 className="mt-2 font-semibold text-zinc-900">{point.name}</h2>
            <p className="mt-1 text-xs text-zinc-500">
              {point.address} • District {point.district}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
