"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import KarachiFleetMap from "@/components/fleet/KarachiFleetMap";
import { DistrictRoute } from "@/components/fleet/fleetData";
import {
  GarbageBox,
  KARACHI_DISTRICTS,
  KarachiDistrict,
  MissedBoxAlert,
  PileReport,
  Truck,
} from "@/lib/types";

export default function FleetCommandPage() {
  const { data: session } = useSession();
  const sessionUser = session?.user as
    | { name?: string | null; role?: string; district?: string }
    | undefined;
  const hasSpecificDistrict = Boolean(
    sessionUser?.district && sessionUser.district.toUpperCase() !== "ALL"
  );

  const [selectedDistrict, setSelectedDistrict] = useState<string>("All");
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [boxes, setBoxes] = useState<GarbageBox[]>([]);
  const [alerts, setAlerts] = useState<MissedBoxAlert[]>([]);
  const [routes, setRoutes] = useState<DistrictRoute[]>([]);
  const [openPiles, setOpenPiles] = useState<PileReport[]>([]);
  const [selectedBox, setSelectedBox] = useState<GarbageBox | null>(null);
  const [dispatchingPileId, setDispatchingPileId] = useState<string | null>(null);
  const [dispatchNotice, setDispatchNotice] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Pin New Box Modal / Inline Form State
  const [showAddBox, setShowAddBox] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newDistrict, setNewDistrict] = useState<KarachiDistrict>("South");
  const [newLat, setNewLat] = useState("");
  const [newLng, setNewLng] = useState("");
  const [newRadius, setNewRadius] = useState(80);
  const [submittingBox, setSubmittingBox] = useState(false);
  const [pinGpsStatus, setPinGpsStatus] = useState("");

  const fetchFleetData = useCallback(async () => {
    try {
      const [fleetRes, pilesRes] = await Promise.all([
        fetch(`/api/fleet/route?district=${encodeURIComponent(selectedDistrict)}`),
        fetch("/api/piles"),
      ]);
      if (fleetRes.ok) {
        const data = await fleetRes.json();
        setTrucks(data.trucks || []);
        setBoxes(data.boxes || []);
        setAlerts(data.alerts || []);
        setRoutes(data.routes || []);
      }
      if (pilesRes.ok) {
        const pData = await pilesRes.json();
        const allPiles: PileReport[] = pData.piles || [];
        setOpenPiles(
          allPiles.filter(
            (p) =>
              p.status !== "cleaned" &&
              (selectedDistrict === "All" || p.district === selectedDistrict)
          )
        );
      }
    } finally {
      setLoading(false);
    }
  }, [selectedDistrict]);

  useEffect(() => {
    fetchFleetData();
    const interval = setInterval(fetchFleetData, 4000);
    return () => clearInterval(interval);
  }, [fetchFleetData]);

  async function handleAcknowledgeAlert(alertId: string) {
    await fetch("/api/fleet/box-event", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId }),
    });
    fetchFleetData();
  }

  async function handlePinNewBox(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setSubmittingBox(true);
    try {
      const res = await fetch("/api/fleet/boxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newLabel,
          district: newDistrict,
          lat: newLat ? Number(newLat) : undefined,
          lng: newLng ? Number(newLng) : undefined,
          geofenceRadiusMeters: newRadius,
        }),
      });
      if (res.ok) {
        setNewLabel("");
        setNewLat("");
        setNewLng("");
        setPinGpsStatus("");
        setShowAddBox(false);
        await fetchFleetData();
      }
    } finally {
      setSubmittingBox(false);
    }
  }

  function handleDetectBoxGps() {
    if (!navigator.geolocation) {
      setPinGpsStatus("Geolocation not supported in this browser.");
      return;
    }
    setPinGpsStatus("Detecting GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNewLat(pos.coords.latitude.toFixed(5));
        setNewLng(pos.coords.longitude.toFixed(5));
        setPinGpsStatus("GPS pinned!");
      },
      () => {
        setPinGpsStatus("Could not access GPS; route default will be used.");
      }
    );
  }

  async function handleDispatchPileAsBox(pile: PileReport) {
    setDispatchingPileId(pile.id);
    setDispatchNotice("");
    try {
      const code = `PIL-${pile.district.slice(0, 1).toUpperCase()}-${String(Date.now()).slice(-3)}`;
      const res = await fetch("/api/fleet/boxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          label: pile.title,
          district: pile.district,
          lat: pile.lat,
          lng: pile.lng,
          geofenceRadiusMeters: 80,
          fillPercent: 90,
        }),
      });
      if (res.ok) {
        setDispatchNotice(`Pinned "${pile.title}" as route box ${code} in District ${pile.district}.`);
        await fetchFleetData();
      }
    } finally {
      setDispatchingPileId(null);
    }
  }

  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const collectedCount = boxes.filter((b) => b.status === "collected").length;
  const routeCompletion =
    boxes.length > 0 ? Math.round((collectedCount / boxes.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="sk-card sk-card--mint p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="sk-badge sk-badge--new">
                District Command • Live Fleet OS
              </span>
              {sessionUser?.name && (
                <span className="sk-badge sk-badge--info">
                  {sessionUser.name} ({sessionUser.role || "MANAGER"})
                  {!hasSpecificDistrict && " • All Districts"}
                </span>
              )}
            </div>
            <h1
              className="mt-2 text-2xl font-bold tracking-tight"
              style={{ color: "var(--sk-forest)" }}
            >
              Karachi District Fleet &amp; Garbage Box Command
            </h1>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--sk-text-secondary)" }}
            >
              Track every garbage truck by district, monitor pinned garbage
              boxes, and dispatch to {openPiles.length} open citizen pile(s).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasSpecificDistrict &&
              selectedDistrict !== sessionUser?.district && (
                <button
                  type="button"
                  onClick={() => setSelectedDistrict(sessionUser!.district!)}
                  className="sk-btn sk-btn--outline whitespace-nowrap text-xs sm:text-sm"
                >
                  My District ({sessionUser!.district})
                </button>
              )}
            <Link
              href="/team"
              className="sk-btn sk-btn--outline whitespace-nowrap text-xs sm:text-sm"
            >
              {sessionUser?.role === "SUPER_ADMIN" ||
              sessionUser?.role === "ADMIN"
                ? "Manage Team"
                : "Manage Loaders"}
            </Link>
            <button
              type="button"
              onClick={() => setShowAddBox((prev) => !prev)}
              className="sk-btn sk-btn--outline whitespace-nowrap text-xs sm:text-sm"
            >
              {showAddBox ? "Close Box Form" : "+ Pin Garbage Box"}
            </button>
            <Link
              href="/driver"
              className="sk-btn sk-btn--primary whitespace-nowrap text-xs sm:text-sm"
            >
              Open Driver Portal
            </Link>
          </div>
        </div>

        {/* District Filter Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {["All", ...KARACHI_DISTRICTS].map((dist) => {
            const active = selectedDistrict === dist;
            return (
              <button
                key={dist}
                type="button"
                onClick={() => setSelectedDistrict(dist)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active ? "sk-btn--primary" : "bg-white text-zinc-700"
                }`}
                style={
                  active
                    ? undefined
                    : {
                        border: "1px solid var(--sk-border)",
                        color: "var(--sk-text)",
                      }
                }
              >
                {dist === "All" ? "All 7 Districts" : `District ${dist}`}
              </button>
            );
          })}
        </div>
      </section>

      {/* Pin New Garbage Box Form */}
      {showAddBox && (
        <form onSubmit={handlePinNewBox} className="sk-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                className="text-base font-semibold"
                style={{ color: "var(--sk-forest)" }}
              >
                Pin New Garbage Point to District Route
              </h2>
              <p
                className="text-xs"
                style={{ color: "var(--sk-text-secondary)" }}
              >
                No box ID needed — pin by location name &amp; GPS (or dispatch
                directly from citizen photo reports).
              </p>
            </div>
            <button
              type="button"
              onClick={handleDetectBoxGps}
              className="sk-btn sk-btn--outline min-h-9 px-3 text-xs"
            >
              Use Current GPS
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium">
                Location / Landmark
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Clifton Block 5 Main Boulevard"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="sk-field text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">District</label>
              <select
                value={newDistrict}
                onChange={(e) => setNewDistrict(e.target.value as KarachiDistrict)}
                className="sk-field text-sm"
              >
                {KARACHI_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Geofence Radius (m)
              </label>
              <input
                type="number"
                min={30}
                max={200}
                value={newRadius}
                onChange={(e) => setNewRadius(Number(e.target.value))}
                className="sk-field text-sm"
              />
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-4 sm:items-end">
            <div>
              <label className="mb-1 block text-xs font-medium">
                Latitude (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 24.8315"
                value={newLat}
                onChange={(e) => setNewLat(e.target.value)}
                className="sk-field text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">
                Longitude (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 67.0338"
                value={newLng}
                onChange={(e) => setNewLng(e.target.value)}
                className="sk-field text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between gap-3">
              <span
                className="text-xs"
                style={{ color: "var(--sk-text-secondary)" }}
              >
                {pinGpsStatus || "Tracking ID is auto-generated automatically."}
              </span>
              <button
                type="submit"
                disabled={submittingBox}
                className="sk-btn sk-btn--primary whitespace-nowrap text-sm"
              >
                {submittingBox ? "Pinning..." : "Save Pinned Point"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* KPI Summary Row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sk-card p-4">
          <p className="text-xs font-medium" style={{ color: "var(--sk-text-secondary)" }}>
            Active District Trucks
          </p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--sk-forest)" }}>
            {trucks.length}
          </p>
        </div>
        <div className="sk-card p-4">
          <p className="text-xs font-medium" style={{ color: "var(--sk-text-secondary)" }}>
            Pinned Garbage Boxes
          </p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--sk-forest)" }}>
            {boxes.length}
          </p>
        </div>
        <div className="sk-card p-4">
          <p className="text-xs font-medium" style={{ color: "var(--sk-text-secondary)" }}>
            Route Collection Progress
          </p>
          <p className="mt-1 text-2xl font-bold" style={{ color: "var(--sk-primary)" }}>
            {routeCompletion}%
          </p>
        </div>
        <div
          className="sk-card p-4"
          style={
            activeAlerts.length > 0
              ? { background: "var(--sk-danger-bg)", borderColor: "var(--sk-danger)" }
              : undefined
          }
        >
          <p
            className="text-xs font-medium"
            style={{
              color:
                activeAlerts.length > 0
                  ? "var(--sk-danger)"
                  : "var(--sk-text-secondary)",
            }}
          >
            Unacknowledged Missed Alerts
          </p>
          <p
            className="mt-1 text-2xl font-bold"
            style={{
              color:
                activeAlerts.length > 0
                  ? "var(--sk-danger)"
                  : "var(--sk-forest)",
            }}
          >
            {activeAlerts.length}
          </p>
        </div>
      </section>

      {/* Live Missed-Box Escalations */}
      {activeAlerts.length > 0 && (
        <section
          className="sk-card p-5"
          style={{
            background: "var(--sk-danger-bg)",
            borderColor: "var(--sk-danger)",
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" style={{ color: "var(--sk-danger)" }}>
              Missed-Box Geofence Alerts ({activeAlerts.length})
            </h2>
            <span className="sk-badge sk-badge--danger">Action Required</span>
          </div>
          <div className="mt-3 space-y-2">
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex flex-col justify-between gap-3 rounded-xl bg-white p-3.5 sm:flex-row sm:items-center"
                style={{ border: "1px solid var(--sk-border)" }}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="sk-badge sk-badge--danger">
                      {alert.boxCode}
                    </span>
                    <span className="text-xs font-medium" style={{ color: "var(--sk-text-secondary)" }}>
                      District {alert.district}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium">{alert.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAcknowledgeAlert(alert.id)}
                  className="sk-btn sk-btn--outline text-xs"
                >
                  Acknowledge
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Karachi Fleet Map */}
      <KarachiFleetMap
        trucks={trucks}
        boxes={boxes}
        piles={openPiles}
        routes={
          selectedDistrict === "All"
            ? routes
            : routes.filter((r) => r.district === selectedDistrict)
        }
        selectedBoxId={selectedBox?.id}
        onSelectBox={(box) => setSelectedBox(box)}
      />

      {dispatchNotice && (
        <div
          className="sk-card p-3.5 text-sm font-medium"
          style={{
            background: "var(--sk-success-bg)",
            color: "var(--sk-success)",
            borderColor: "var(--sk-success)",
          }}
        >
          {dispatchNotice}
        </div>
      )}

      {selectedBox && (
        <div className="sk-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <span className="sk-badge sk-badge--info">{selectedBox.code}</span>
            <h3 className="mt-1 font-semibold">{selectedBox.label}</h3>
            <p className="text-xs" style={{ color: "var(--sk-text-secondary)" }}>
              District {selectedBox.district} • Fill: {selectedBox.fillPercent}%
              • Geofence: {selectedBox.geofenceRadiusMeters}m • GPS:{" "}
              {selectedBox.lat.toFixed(4)}, {selectedBox.lng.toFixed(4)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedBox(null)}
            className="sk-btn sk-btn--secondary text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Trucks & Pinned Boxes Lists */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Active Trucks */}
        <div className="sk-card p-5">
          <h2 className="text-base font-semibold" style={{ color: "var(--sk-forest)" }}>
            District Trucks ({trucks.length})
          </h2>
          {loading ? (
            <p className="mt-3 text-sm" style={{ color: "var(--sk-text-secondary)" }}>
              Loading fleet telemetry...
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {trucks.map((truck) => {
                const truckBoxes = boxes.filter(
                  (b) => b.routeId === truck.routeId
                );
                const done = truckBoxes.filter(
                  (b) => b.status === "collected"
                ).length;
                const pct =
                  truckBoxes.length > 0
                    ? Math.round((done / truckBoxes.length) * 100)
                    : 0;

                return (
                  <li
                    key={truck.id}
                    className="rounded-xl p-3.5"
                    style={{
                      background: "var(--sk-surface-muted)",
                      border: "1px solid var(--sk-border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">{truck.plateNumber}</span>
                        <span
                          className="ml-2 text-xs"
                          style={{ color: "var(--sk-text-secondary)" }}
                        >
                          {truck.driverName} • District {truck.district}
                        </span>
                      </div>
                      <span
                        className={`sk-badge ${
                          truck.status === "active"
                            ? "sk-badge--success"
                            : truck.status === "at_hub"
                              ? "sk-badge--info"
                              : "sk-badge--warning"
                        }`}
                      >
                        {truck.status.replace("_", " ")}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span style={{ color: "var(--sk-text-secondary)" }}>
                        Route Progress: {done}/{truckBoxes.length} boxes ({pct}%)
                      </span>
                      {truck.missedAlertsCount > 0 && (
                        <span
                          className="font-semibold"
                          style={{ color: "var(--sk-danger)" }}
                        >
                          {truck.missedAlertsCount} Missed Alert(s)
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Pinned Garbage Boxes */}
        <div className="sk-card p-5">
          <h2 className="text-base font-semibold" style={{ color: "var(--sk-forest)" }}>
            Pinned Garbage Boxes ({boxes.length})
          </h2>
          <ul className="mt-4 space-y-3">
            {boxes.map((box) => {
              const badgeClass =
                box.status === "collected"
                  ? "sk-badge--success"
                  : box.status === "missed"
                    ? "sk-badge--danger"
                    : box.status === "skipped"
                      ? "sk-badge--warning"
                      : "sk-badge--info";

              return (
                <li
                  key={box.id}
                  onClick={() => setSelectedBox(box)}
                  className="cursor-pointer rounded-xl p-3.5 transition-colors hover:opacity-90"
                  style={{
                    background: "var(--sk-surface-muted)",
                    border: "1px solid var(--sk-border)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold">{box.code}</span>
                      <span className="ml-2 text-sm">{box.label}</span>
                    </div>
                    <span className={`sk-badge ${badgeClass}`}>
                      {box.status}
                    </span>
                  </div>
                  <div
                    className="mt-1 flex flex-wrap items-center gap-3 text-xs"
                    style={{ color: "var(--sk-text-secondary)" }}
                  >
                    <span>District {box.district}</span>
                    <span>Fill: {box.fillPercent}%</span>
                    <span>Geofence: {box.geofenceRadiusMeters}m</span>
                    {box.skipReason && <span>Reason: {box.skipReason}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Citizen-Reported Open Piles Queue (from Person 1) */}
      <section className="sk-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              className="text-base font-semibold"
              style={{ color: "var(--sk-forest)" }}
            >
              Citizen-Reported Piles Queue ({openPiles.length})
            </h2>
            <p
              className="text-xs"
              style={{ color: "var(--sk-text-secondary)" }}
            >
              Live feed from Citizen Portal (/report). Pin any pile onto a
              district truck route as a tracked collection stop.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/volunteer" className="sk-btn sk-btn--outline text-xs">
              Volunteer Feed
            </Link>
            <Link href="/report" className="sk-btn sk-btn--secondary text-xs">
              Report Pile
            </Link>
          </div>
        </div>

        {openPiles.length === 0 ? (
          <p
            className="mt-3 text-sm"
            style={{ color: "var(--sk-text-secondary)" }}
          >
            No uncleaned citizen piles in this district.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {openPiles.map((pile) => (
              <div
                key={pile.id}
                className="flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
                style={{
                  background: "var(--sk-surface-muted)",
                  border: "1px solid var(--sk-border)",
                }}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`sk-badge ${
                        pile.status === "claimed"
                          ? "sk-badge--info"
                          : "sk-badge--warning"
                      }`}
                    >
                      {pile.status}
                    </span>
                    <span
                      className="text-xs font-medium"
                      style={{ color: "var(--sk-text-secondary)" }}
                    >
                      District {pile.district}
                    </span>
                    {pile.aiAnalysis && (
                      <span className="sk-badge sk-badge--success">
                        AI Est. Rs.{" "}
                        {pile.aiAnalysis.totalEstimatedValuePkr.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold">{pile.title}</h3>
                  <p
                    className="text-xs"
                    style={{ color: "var(--sk-text-secondary)" }}
                  >
                    GPS: {pile.lat.toFixed(4)}, {pile.lng.toFixed(4)}
                    {pile.claimedBy ? ` • Claimed by ${pile.claimedBy}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={dispatchingPileId === pile.id}
                  onClick={() => handleDispatchPileAsBox(pile)}
                  className="sk-btn sk-btn--primary shrink-0 text-xs"
                >
                  {dispatchingPileId === pile.id
                    ? "Pinning..."
                    : "Dispatch as Box"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
