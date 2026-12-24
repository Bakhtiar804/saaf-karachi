import { MOCK_BOXES, MOCK_TRUCKS } from "@/lib/mockData";

/**
 * OWNER: Person 2 (feat/fleet-tracking)
 * Feature: District-wise Live Truck Tracking, Pinned Garbage Boxes & Missed-Box Escalations
 */
export default function FleetCommandPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
        <span className="inline-block rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
          Person 2 • Fleet Command
        </span>
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">
          District Fleet &amp; Garbage Box Tracking
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Monitor every district truck, pinned garbage box status, and live
          geofence missed-box alerts.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">
            Active Trucks ({MOCK_TRUCKS.length})
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {MOCK_TRUCKS.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2"
              >
                <span>
                  <strong>{t.plateNumber}</strong> • {t.driverName} (
                  {t.district})
                </span>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                  {t.status}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-900">
            Pinned Garbage Boxes ({MOCK_BOXES.length})
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {MOCK_BOXES.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2"
              >
                <span>
                  <strong>{b.code}</strong> — {b.label}
                </span>
                <span className="rounded bg-zinc-200 px-2 py-0.5 text-xs font-medium">
                  {b.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
