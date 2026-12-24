import { MOCK_BOXES } from "@/lib/mockData";

/**
 * OWNER: Person 2 (feat/fleet-tracking)
 * Feature: Truck Worker Portal + Geofence Missed-Box Alert Simulator
 */
export default function DriverPortalPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
        <span className="inline-block rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
          Person 2 • Driver Portal
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          Truck Worker Route &amp; Box Checklist
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Mark each pinned box as Collected or Skipped. Crossing a box without
          marking triggers an instant Missed-Box Alert via{" "}
          <code>lib/geofence.ts</code>.
        </p>
      </div>

      <div className="space-y-3">
        {MOCK_BOXES.map((box) => (
          <div
            key={box.id}
            className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center"
          >
            <div>
              <span className="text-xs font-bold text-blue-700">{box.code}</span>
              <h2 className="font-semibold text-zinc-900">{box.label}</h2>
              <p className="text-xs text-zinc-500">
                Fill: {box.fillPercent}% • Geofence: {box.geofenceRadiusMeters}m
              </p>
            </div>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase">
              {box.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
