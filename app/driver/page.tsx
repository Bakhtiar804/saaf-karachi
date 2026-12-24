"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DistrictRoute,
  SKIP_REASONS,
} from "@/components/fleet/fleetData";
import {
  checkMissedBox,
  getDistanceMeters,
  interpolateRoutePosition,
  isInsideGeofence,
} from "@/lib/geofence";
import { getNearestKarachiDistrict } from "@/lib/karachiGeo";
import { GarbageBox, MissedBoxAlert, Truck } from "@/lib/types";

/**
 * Plays a short two-tone alert sound using the Web Audio API (no external file needed).
 */
function playAlertBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + offset + 0.16
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.17);
    });
  } catch {
    // Ignore audio errors if browser blocks autoplay
  }
}

export default function DriverPortalPage() {
  const { data: session } = useSession();
  const sessionUser = session?.user as
    | { name?: string | null; role?: string; district?: string }
    | undefined;
  const userRole = String(sessionUser?.role || "LOADER");
  const canViewFleetCommand =
    userRole === "SUPER_ADMIN" ||
    userRole === "ADMIN" ||
    userRole === "MANAGER";

  const [selectedTruckId, setSelectedTruckId] = useState("trk-01");
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [truck, setTruck] = useState<Truck | null>(null);
  const [boxes, setBoxes] = useState<GarbageBox[]>([]);
  const [route, setRoute] = useState<DistrictRoute | null>(null);
  const [alerts, setAlerts] = useState<MissedBoxAlert[]>([]);

  // Simulator state
  const [progress, setProgress] = useState(0);
  const [simPos, setSimPos] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [isAutoDriving, setIsAutoDriving] = useState(false);
  const enteredBoxesRef = useRef<Set<string>>(new Set());
  const alertedBoxesRef = useRef<Set<string>>(new Set());

  // Skip modal/inline state
  const [skippingBoxId, setSkippingBoxId] = useState<string | null>(null);
  const [skipReason, setSkipReason] = useState<string>(SKIP_REASONS[0]);

  const loadRoute = useCallback(async (truckId: string) => {
    const res = await fetch(
      `/api/fleet/route?truckId=${encodeURIComponent(truckId)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    setTruck(data.truck);
    setTrucks(data.trucks || []);
    setBoxes(data.boxes || []);
    setRoute(data.route || null);
    setAlerts(data.alerts || []);

    if (data.truck) {
      setSimPos({
        lat: data.truck.currentLat,
        lng: data.truck.currentLng,
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    enteredBoxesRef.current.clear();
    alertedBoxesRef.current.clear();

    fetch(`/api/fleet/route?truckId=${encodeURIComponent(selectedTruckId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || cancelled) return;
        setTruck(data.truck);
        setTrucks(data.trucks || []);
        setBoxes(data.boxes || []);
        setRoute(data.route || null);
        setAlerts(data.alerts || []);
        if (data.truck) {
          setSimPos({
            lat: data.truck.currentLat,
            lng: data.truck.currentLng,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [selectedTruckId]);

  // Evaluate geofence whenever truck position changes
  const evaluateGeofences = useCallback(
    async (lat: number, lng: number) => {
      if (!truck) return;

      for (const box of boxes) {
        if (box.status === "collected" || box.status === "skipped") {
          continue;
        }

        if (isInsideGeofence(box, lat, lng)) {
          enteredBoxesRef.current.add(box.id);
        }

        const wasInside = enteredBoxesRef.current.has(box.id);
        const missed = checkMissedBox(box, wasInside, lat, lng);

        if (missed && !alertedBoxesRef.current.has(box.id)) {
          alertedBoxesRef.current.add(box.id);
          playAlertBeep();

          const res = await fetch("/api/fleet/box-event", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              truckId: truck.id,
              boxId: box.id,
              boxCode: box.code,
              eventType: "MISSED_ALERT",
              lat,
              lng,
            }),
          });

          if (res.ok) {
            const data = await res.json();
            setBoxes((prev) =>
              prev.map((b) =>
                b.id === box.id ? { ...b, status: "missed" } : b
              )
            );
            if (data.alerts) {
              setAlerts(
                data.alerts.filter(
                  (a: MissedBoxAlert) => a.truckId === truck.id
                )
              );
            }
          }
        }
      }
    },
    [boxes, truck]
  );

  // Handle route slider movement
  const updateSimulationProgress = useCallback(
    (nextProgress: number) => {
      setProgress(nextProgress);
      if (!route) return;
      const pos = interpolateRoutePosition(route.waypoints, nextProgress);
      setSimPos(pos);
      evaluateGeofences(pos.lat, pos.lng);

      if (truck) {
        fetch("/api/fleet/route", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            truckId: truck.id,
            lat: pos.lat,
            lng: pos.lng,
          }),
        }).catch(() => {});
      }
    },
    [route, truck, evaluateGeofences]
  );

  // Auto-drive loop
  useEffect(() => {
    if (!isAutoDriving) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 4;
        if (next >= 100) {
          setIsAutoDriving(false);
          updateSimulationProgress(100);
          return 100;
        }
        updateSimulationProgress(next);
        return next;
      });
    }, 600);

    return () => clearInterval(timer);
  }, [isAutoDriving, updateSimulationProgress]);

  async function handleMarkCollected(box: GarbageBox) {
    if (!truck) return;
    const res = await fetch("/api/fleet/box-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        truckId: truck.id,
        boxId: box.id,
        boxCode: box.code,
        eventType: "COLLECTED",
        lat: simPos?.lat ?? truck.currentLat,
        lng: simPos?.lng ?? truck.currentLng,
      }),
    });

    if (res.ok) {
      alertedBoxesRef.current.delete(box.id);
      await loadRoute(truck.id);
    }
  }

  async function handleConfirmSkip(box: GarbageBox) {
    if (!truck) return;
    const res = await fetch("/api/fleet/box-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        truckId: truck.id,
        boxId: box.id,
        boxCode: box.code,
        eventType: "SKIPPED",
        reason: skipReason,
        lat: simPos?.lat ?? truck.currentLat,
        lng: simPos?.lng ?? truck.currentLng,
      }),
    });

    if (res.ok) {
      setSkippingBoxId(null);
      alertedBoxesRef.current.delete(box.id);
      await loadRoute(truck.id);
    }
  }

  async function handleResetRoute() {
    if (!truck) return;
    setIsAutoDriving(false);
    enteredBoxesRef.current.clear();
    alertedBoxesRef.current.clear();
    setProgress(0);
    await fetch("/api/fleet/route", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ truckId: truck.id, action: "reset" }),
    });
    await loadRoute(truck.id);
  }

  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const collectedCount = boxes.filter((b) => b.status === "collected").length;
  const currentLat = simPos?.lat ?? truck?.currentLat ?? 24.83;
  const currentLng = simPos?.lng ?? truck?.currentLng ?? 67.03;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header & Truck Selector */}
      <section className="sk-card sk-card--mint p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="sk-badge sk-badge--new">
                Driver Portal • Mobile Route Checklist
              </span>
              {sessionUser?.name && (
                <span className="sk-badge sk-badge--info">
                  {sessionUser.name} ({sessionUser.role || "LOADER"})
                </span>
              )}
            </div>
            <h1
              className="mt-2 text-xl font-bold sm:text-2xl"
              style={{ color: "var(--sk-forest)" }}
            >
              {route ? route.name : "Assigned Collection Route"}
            </h1>
            {truck && (
              <p
                className="mt-0.5 text-xs sm:text-sm"
                style={{ color: "var(--sk-text-secondary)" }}
              >
                Truck <strong>{truck.plateNumber}</strong> • Driver:{" "}
                {truck.driverName} • District {truck.district}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/heat" className="sk-btn sk-btn--secondary text-xs">
              Heat &amp; Water Map
            </Link>
            {canViewFleetCommand && (
              <Link href="/fleet" className="sk-btn sk-btn--outline text-xs">
                View Fleet Command
              </Link>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="truck-select"
              className="mb-1 block text-xs font-semibold"
            >
              Switch Assigned Truck
            </label>
            <select
              id="truck-select"
              value={selectedTruckId}
              onChange={(e) => {
                setProgress(0);
                setIsAutoDriving(false);
                setSelectedTruckId(e.target.value);
              }}
              className="sk-field text-sm"
            >
              {trucks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.plateNumber} — {t.driverName} (District {t.district})
                </option>
              ))}
            </select>
          </div>

          <div
            className="flex items-center justify-between rounded-xl bg-white px-4 py-2.5"
            style={{ border: "1px solid var(--sk-border)" }}
          >
            <div>
              <span
                className="block text-xs"
                style={{ color: "var(--sk-text-secondary)" }}
              >
                Shift Progress
              </span>
              <span
                className="text-lg font-bold"
                style={{ color: "var(--sk-primary)" }}
              >
                {collectedCount} / {boxes.length} Collected
              </span>
            </div>
            <span
              className={`sk-badge ${
                activeAlerts.length > 0
                  ? "sk-badge--danger"
                  : "sk-badge--success"
              }`}
            >
              {activeAlerts.length > 0
                ? `${activeAlerts.length} Missed Alert`
                : "On Track"}
            </span>
          </div>
        </div>
      </section>

      {/* 🚨 Live Red Missed-Box Geofence Alert Banner */}
      {activeAlerts.length > 0 && (
        <section
          role="alert"
          className="sk-card p-4"
          style={{
            background: "var(--sk-danger)",
            color: "#FFFFFF",
            borderColor: "var(--sk-danger-hover)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">
                Geofence Alert: Missed Garbage Box!
              </p>
              {activeAlerts.map((alert) => (
                <p key={alert.id} className="mt-1 text-sm">
                  You crossed Box <strong>#{alert.boxCode}</strong> without
                  marking it Collected or Skipped!
                </p>
              ))}
            </div>
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold">
              LOGGED TO FLEET
            </span>
          </div>
        </section>
      )}

      {/* Route Simulator Controls (Demo Geofence Trigger) */}
      <section className="sk-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              className="text-sm font-bold"
              style={{ color: "var(--sk-forest)" }}
            >
              Simulate Truck Route (Geofence Test)
            </h2>
            <p
              className="text-xs"
              style={{ color: "var(--sk-text-secondary)" }}
            >
              Move the slider or press Auto-Drive. Crossing a box without
              marking Collected triggers a Missed-Box Alert.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAutoDriving((prev) => !prev)}
              className="sk-btn sk-btn--primary text-xs"
            >
              {isAutoDriving ? "Pause Drive" : "Auto-Drive Route"}
            </button>
            <button
              type="button"
              onClick={handleResetRoute}
              className="sk-btn sk-btn--secondary text-xs"
            >
              Reset Route
            </button>
          </div>
        </div>

        <div className="mt-4">
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => updateSimulationProgress(Number(e.target.value))}
            className="w-full accent-emerald-700"
            aria-label="Simulate truck route progress"
          />
          <div
            className="mt-1 flex justify-between text-xs"
            style={{ color: "var(--sk-text-secondary)" }}
          >
            <span>Start Depot (0%)</span>
            <span>
              Current GPS: {currentLat.toFixed(4)}, {currentLng.toFixed(4)} •
              District {getNearestKarachiDistrict(currentLat, currentLng)} (
              {progress}%)
            </span>
            <span>Garbage Hub (100%)</span>
          </div>
        </div>
      </section>

      {/* Ordered Pinned Garbage Boxes Checklist */}
      <section className="space-y-3">
        <h2
          className="text-base font-semibold"
          style={{ color: "var(--sk-forest)" }}
        >
          Pinned Garbage Boxes on Route ({boxes.length})
        </h2>

        {boxes.map((box, index) => {
          const distanceMeters = getDistanceMeters(
            currentLat,
            currentLng,
            box.lat,
            box.lng
          );
          const inside = isInsideGeofence(box, currentLat, currentLng);
          const isSkipping = skippingBoxId === box.id;

          const statusBadge =
            box.status === "collected"
              ? "sk-badge--success"
              : box.status === "missed"
                ? "sk-badge--danger"
                : box.status === "skipped"
                  ? "sk-badge--warning"
                  : "sk-badge--info";

          return (
            <div
              key={box.id}
              className="sk-card p-4"
              style={
                box.status === "missed"
                  ? {
                      borderColor: "var(--sk-danger)",
                      background: "var(--sk-danger-bg)",
                    }
                  : inside && box.status === "pending"
                    ? {
                        borderColor: "var(--sk-primary)",
                        background: "var(--sk-mint-light)",
                      }
                    : undefined
              }
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-xs font-bold"
                      style={{ color: "var(--sk-text-secondary)" }}
                    >
                      Stop #{index + 1}
                    </span>
                    <span className="sk-badge sk-badge--new">{box.code}</span>
                    <span className={`sk-badge ${statusBadge}`}>
                      {box.status}
                    </span>
                    {inside && box.status === "pending" && (
                      <span className="sk-badge sk-badge--success">
                        Inside Geofence ({distanceMeters}m)
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-semibold">{box.label}</h3>
                  <p
                    className="text-xs"
                    style={{ color: "var(--sk-text-secondary)" }}
                  >
                    Fill: {box.fillPercent}% • Geofence:{" "}
                    {box.geofenceRadiusMeters}m • Distance from truck:{" "}
                    <strong>{distanceMeters}m</strong>
                    {box.skipReason ? ` • Reason: ${box.skipReason}` : ""}
                  </p>
                </div>

                {/* Action Buttons */}
                {box.status !== "collected" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleMarkCollected(box)}
                      className="sk-btn sk-btn--primary text-xs"
                    >
                      Mark Collected
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSkippingBoxId(isSkipping ? null : box.id)
                      }
                      className="sk-btn sk-btn--outline text-xs"
                    >
                      {isSkipping ? "Cancel" : "Skip"}
                    </button>
                  </div>
                )}
              </div>

              {/* Inline Skip Reason Picker */}
              {isSkipping && (
                <div
                  className="mt-3 flex flex-col gap-2 rounded-xl bg-white p-3 sm:flex-row sm:items-center"
                  style={{ border: "1px solid var(--sk-border)" }}
                >
                  <select
                    value={skipReason}
                    onChange={(e) => setSkipReason(e.target.value)}
                    className="sk-field text-xs"
                  >
                    {SKIP_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleConfirmSkip(box)}
                    className="sk-btn sk-btn--danger shrink-0 text-xs"
                  >
                    Confirm Skip
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
