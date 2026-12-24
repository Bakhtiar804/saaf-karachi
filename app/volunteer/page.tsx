import { MOCK_PILES } from "@/lib/mockData";

/**
 * OWNER: Person 1 (feat/citizen-heat)
 * Feature: Volunteer Clean-Up Feed — Claim a pile & upload "After" photo to mark Done
 */
export default function VolunteerPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <span className="inline-block rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
          Person 1 • Clean &amp; Cool
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          Volunteer Clean-Ups
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Claim a reported garbage pile, follow heat-safe hours, and upload an
          after-photo to mark it cleaned.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {MOCK_PILES.map((pile) => (
          <div
            key={pile.id}
            className="rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-emerald-700">
                District {pile.district}
              </span>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium">
                {pile.status}
              </span>
            </div>
            <h2 className="mt-2 font-semibold text-zinc-900">{pile.title}</h2>
            <p className="mt-1 text-xs text-zinc-500">
              GPS: {pile.lat}, {pile.lng}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
