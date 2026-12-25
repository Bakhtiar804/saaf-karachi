"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Gauge,
  LocateFixed,
  MapPin,
  Navigation,
  Play,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Truck as TruckIcon,
} from "lucide-react";
import KarachiFleetMap from "@/components/fleet/KarachiFleetMap";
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
import {
  GarbageBox,
  MissedBoxAlert,
  PileReport,
  Truck,
} from "@/lib/types";

function playAlertBeep() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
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

function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${Math.round(meters)} m`;
}

export default function DriverPortalPage() {
  const { data: session } = useSession();
  const sessionUser = session?.user as
    | { id?: string; name?: string | null; role?: string; district?: string }
    | undefined;
  const userRole = String(sessionUser?.role || "LOADER");
  const canViewFleetCommand =
    userRole === "SUPER_ADMIN" ||
    userRole === "ADMIN" ||
    userRole === "MANAGER";

  const [selectedTruckId, setSelectedTruckId] = useState("trk-01");
  const autoMatchedDistrictRef = useRef(false);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [truck, setTruck] = useState<Truck | null>(null);
  const [boxes, setBoxes] = useState<GarbageBox[]>([]);
  const [route, setRoute] = useState<DistrictRoute | null>(null);
  const [alerts, setAlerts] = useState<MissedBoxAlert[]>([]);
  const [assignedPiles, setAssignedPiles] = useState<PileReport[]>([]);
  const [busyPileId, setBusyPileId] = useState<string | null>(null);

  // Real Live GPS state
  const [isLiveGpsOn, setIsLiveGpsOn] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsSpeedKmh, setGpsSpeedKmh] = useState<number>(0);
  const [lastGpsFixAt, setLastGpsFixAt] = useState<string>("");
  const watchIdRef = useRef<number | null>(null);
  const lastSyncRef = useRef<number>(0);

  // Current position (real GPS or simulator)
  const [livePos, setLivePos] = useState<{ lat: number; lng: number } | null>(
    null
  );

  // Collapsible desktop route test simulator
  const [showSimulator, setShowSimulator] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isAutoDriving, setIsAutoDriving] = useState(false);

  const enteredBoxesRef = useRef<Set<string>>(new Set());
  const alertedBoxesRef = useRef<Set<string>>(new Set());

  // Skip inline state
  const [skippingBoxId, setSkippingBoxId] = useState<string | null>(null);
  const [skipReason, setSkipReason] = useState<string>(SKIP_REASONS[0]);

  const loadAssignedPiles = useCallback(async () => {
    try {
      const res = await fetch("/api/piles");
      if (!res.ok) return;
      const data = await res.json();
      const all: PileReport[] = data.piles || [];
      const loaderName = (sessionUser?.name || "").toLowerCase();
      const loaderDistrict = sessionUser?.district || "";

      const relevant = all.filter((p) => {
        if (p.status === "cleaned") return false;
        if (canViewFleetCommand) return true;
        if (sessionUser?.id && p.claimedById === sessionUser.id) return true;
        if (loaderName && p.claimedBy?.toLowerCase() === loaderName) return true;
        if (loaderDistrict && p.district === loaderDistrict) return true;
        return false;
      });
      setAssignedPiles(relevant);
    } catch {
      // Ignore transient fetch errors
    }
  }, [canViewFleetCommand, sessionUser?.district, sessionUser?.id, sessionUser?.name]);

  const loadRoute = useCallback(async (truckId: string) => {
    const res = await fetch(
      `/api/fleet/route?truckId=${encodeURIComponent(truckId)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    const fetchedTrucks: Truck[] = data.trucks || [];
    setTrucks(fetchedTrucks);

    // Auto-select the truck matching the logged-in Loader's assigned district (once)
    const loaderDistrict = sessionUser?.district;
    if (
      !autoMatchedDistrictRef.current &&
      loaderDistrict &&
      loaderDistrict !== "ALL" &&
      data.truck &&
      data.truck.district !== loaderDistrict
    ) {
      const matchingTruck = fetchedTrucks.find(
        (t) => t.district === loaderDistrict
      );
      if (matchingTruck) {
        autoMatchedDistrictRef.current = true;
        setSelectedTruckId(matchingTruck.id);
        return;
      }
    }

    setTruck(data.truck || null);
    setBoxes(data.boxes || []);
    setRoute(data.route || null);
    setAlerts(data.alerts || []);
    if (data.truck && !isLiveGpsOn) {
      setLivePos({
        lat: data.truck.currentLat,
        lng: data.truck.currentLng,
      });
    }
  }, [isLiveGpsOn, sessionUser?.district]);

  useEffect(() => {
    enteredBoxesRef.current.clear();
    alertedBoxesRef.current.clear();
    loadRoute(selectedTruckId);
    loadAssignedPiles();
  }, [selectedTruckId, loadRoute, loadAssignedPiles]);

  // Evaluate geofence whenever truck/loader position changes
  const evaluateGeofences = useCallback(
    async (lat: number, lng: number) => {
      if (!truck) return;

      for (const box of boxes) {
        if (box.status === "collected" || box.status === "skipped") continue;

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

  // Sync position to backend (throttled to avoid spamming API)
  const syncPositionToServer = useCallback(
    (lat: number, lng: number, force = false) => {
      if (!truck) return;
      const now = Date.now();
      if (!force && now - lastSyncRef.current < 3500) return;
      lastSyncRef.current = now;

      fetch("/api/fleet/route", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ truckId: truck.id, lat, lng }),
      }).catch(() => {});
    },
    [truck]
  );

  const stopLiveGps = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== "undefined" &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsLiveGpsOn(false);
  }, []);

  const startLiveGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsError(
        "Live GPS is not supported on this device/browser. Use Route Test below."
      );
      return;
    }

    setIsAutoDriving(false);
    setGpsError("");
    setIsLiveGpsOn(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setLivePos({ lat: nextLat, lng: nextLng });
        setGpsAccuracy(
          typeof pos.coords.accuracy === "number"
            ? Math.round(pos.coords.accuracy)
            : null
        );
        setGpsSpeedKmh(
          typeof pos.coords.speed === "number" && pos.coords.speed > 0
            ? Math.round(pos.coords.speed * 3.6)
            : 0
        );
        setLastGpsFixAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        setGpsError("");
        evaluateGeofences(nextLat, nextLng);
        syncPositionToServer(nextLat, nextLng);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            "Location permission denied. Allow GPS in browser settings to track live."
          );
        } else {
          setGpsError("Unable to read live GPS signal. Retrying or use Route Test.");
        }
        stopLiveGps();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 12000,
      }
    );
  }, [evaluateGeofences, stopLiveGps, syncPositionToServer]);

  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof navigator !== "undefined" &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Route simulator slider movement (for desktop testing)
  const updateSimulationProgress = useCallback(
    (nextProgress: number) => {
      stopLiveGps();
      setProgress(nextProgress);
      if (!route) return;
      const pos = interpolateRoutePosition(route.waypoints, nextProgress);
      setLivePos(pos);
      evaluateGeofences(pos.lat, pos.lng);
      syncPositionToServer(pos.lat, pos.lng, true);
    },
    [route, evaluateGeofences, stopLiveGps, syncPositionToServer]
  );

  // Auto-drive simulator loop
  useEffect(() => {
    if (!isAutoDriving) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 5;
        if (next >= 100) {
          setIsAutoDriving(false);
          updateSimulationProgress(100);
          return 100;
        }
        updateSimulationProgress(next);
        return next;
      });
    }, 650);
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
        lat: currentLat,
        lng: currentLng,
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
        lat: currentLat,
        lng: currentLng,
      }),
    });

    if (res.ok) {
      setSkippingBoxId(null);
      alertedBoxesRef.current.delete(box.id);
      await loadRoute(truck.id);
    }
  }

  async function handleCompletePile(pile: PileReport) {
    setBusyPileId(pile.id);
    try {
      const res = await fetch(`/api/piles/${pile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "cleaned",
          claimedBy: sessionUser?.name || pile.claimedBy || "Loader",
        }),
      });
      if (res.ok) {
        setAssignedPiles((prev) => prev.filter((p) => p.id !== pile.id));
      }
    } finally {
      setBusyPileId(null);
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
  const currentLat = livePos?.lat ?? truck?.currentLat ?? 24.8607;
  const currentLng = livePos?.lng ?? truck?.currentLng ?? 67.03;
  const currentDistrict = getNearestKarachiDistrict(currentLat, currentLng);

  const mapTrucks = useMemo(() => {
    if (!truck) return [];
    return [
      {
        ...truck,
        currentLat,
        currentLng,
      },
    ];
  }, [truck, currentLat, currentLng]);

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <section className="sk-card sk-card--dark p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <TruckIcon className="h-3.5 w-3.5" />
                Loader / Driver Portal
              </span>
              {sessionUser?.name && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sk-primary)] px-3 py-1 text-xs font-semibold text-white">
                  {sessionUser.name}
                  {sessionUser.district && sessionUser.district !== "ALL"
                    ? ` • District ${sessionUser.district}`
                    : ""}
                </span>
              )}
              {isLiveGpsOn && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
                  LIVE GPS ACTIVE
                </span>
              )}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {route ? route.name : "Assigned Collection Route"}
            </h1>
            <p className="text-sm text-white/75">
              Turn on Live GPS to stream your real truck position, measure
              distance to every pickup stop, and trigger geofence alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isLiveGpsOn ? (
              <button
                type="button"
                onClick={stopLiveGps}
                className="sk-btn whitespace-nowrap bg-[var(--sk-danger)] text-xs font-semibold text-white hover:bg-[var(--sk-danger-hover)]"
              >
                <Square className="h-3.5 w-3.5" />
                Stop Live GPS
              </button>
            ) : (
              <button
                type="button"
                onClick={startLiveGps}
                className="sk-btn whitespace-nowrap bg-white text-xs font-semibold text-[var(--sk-forest)] hover:bg-[var(--sk-mint)]"
              >
                <Radio className="h-4 w-4 text-[var(--sk-primary)]" />
                Start Live GPS Tracking
              </button>
            )}
            <Link
              href="/heat"
              className="sk-btn whitespace-nowrap border border-white/30 bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Droplets className="h-3.5 w-3.5" />
              Water &amp; Shade
            </Link>
            {canViewFleetCommand && (
              <Link
                href="/fleet"
                className="sk-btn whitespace-nowrap border border-white/30 bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
              >
                Fleet Command
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Live GPS Telemetry Bar */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sk-card p-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-secondary)]">
            <LocateFixed className="h-3.5 w-3.5 text-[var(--sk-primary)]" />
            Live Coordinates
          </span>
          <p className="mt-1.5 text-sm font-bold text-[var(--sk-forest)]">
            {currentLat.toFixed(5)}, {currentLng.toFixed(5)}
          </p>
          <p className="text-[11px] text-[var(--sk-text-secondary)]">
            District {currentDistrict}
            {gpsAccuracy ? ` • ±${gpsAccuracy}m` : ""}
          </p>
        </div>

        <div className="sk-card p-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-secondary)]">
            <Gauge className="h-3.5 w-3.5 text-[var(--sk-primary)]" />
            Speed &amp; Status
          </span>
          <p className="mt-1.5 text-lg font-extrabold text-[var(--sk-forest)]">
            {isLiveGpsOn ? `${gpsSpeedKmh} km/h` : isAutoDriving ? "Sim" : "Idle"}
          </p>
          <p className="text-[11px] text-[var(--sk-text-secondary)]">
            {lastGpsFixAt ? `Updated ${lastGpsFixAt}` : "Tap Start Live GPS"}
          </p>
        </div>

        <div className="sk-card p-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-secondary)]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sk-success)]" />
            Route Stops
          </span>
          <p className="mt-1.5 text-lg font-extrabold text-[var(--sk-primary)]">
            {collectedCount} / {boxes.length} Collected
          </p>
          <p className="text-[11px] text-[var(--sk-text-secondary)]">
            {assignedPiles.length} assigned citizen report(s)
          </p>
        </div>

        <div className="sk-card p-4">
          {canViewFleetCommand ? (
            <>
              <label
                htmlFor="truck-select"
                className="block text-xs font-semibold text-[var(--sk-text-secondary)]"
              >
                Switch Assigned Truck
              </label>
              <select
                id="truck-select"
                value={truck?.id || selectedTruckId}
                onChange={(e) => {
                  setProgress(0);
                  setIsAutoDriving(false);
                  setSelectedTruckId(e.target.value);
                }}
                className="sk-field mt-1.5 min-h-9 py-1 text-xs font-semibold"
              >
                {trucks.length === 0 ? (
                  <option value="">Loading trucks...</option>
                ) : (
                  trucks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.plateNumber} — {t.district} ({t.driverName})
                    </option>
                  ))
                )}
              </select>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-secondary)]">
                <TruckIcon className="h-3.5 w-3.5 text-[var(--sk-primary)]" />
                My Assigned Truck
              </span>
              <p className="mt-1.5 text-sm font-bold text-[var(--sk-forest)]">
                {truck ? truck.plateNumber : "Assigning..."}
              </p>
              <p className="text-[11px] text-[var(--sk-text-secondary)]">
                {truck
                  ? `District ${truck.district} • ${truck.status.toUpperCase()}`
                  : "Fetching district truck..."}
              </p>
            </>
          )}
        </div>
      </section>

      {gpsError && (
        <div className="rounded-xl border border-[var(--sk-warning)] bg-[var(--sk-warning-bg)] px-4 py-3 text-xs font-semibold text-[var(--sk-warning)]">
          {gpsError}
        </div>
      )}

      {/* Missed-Box Geofence Alert Banner */}
      {activeAlerts.length > 0 && (
        <section
          role="alert"
          className="sk-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
          style={{
            background: "var(--sk-danger)",
            color: "#FFFFFF",
            borderColor: "var(--sk-danger-hover)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">
                Geofence Alert: Missed Garbage Stop!
              </p>
              {activeAlerts.map((alert) => (
                <p key={alert.id} className="mt-0.5 text-xs text-white/95">
                  You crossed stop <strong>#{alert.boxCode}</strong> without
                  marking it Collected or Skipped.
                </p>
              ))}
            </div>
          </div>
          <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold">
            ALERT SENT TO FLEET
          </span>
        </section>
      )}

      {/* Live Karachi Map + Assigned Citizen Pickups */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <KarachiFleetMap
            trucks={mapTrucks}
            boxes={boxes}
            routes={route ? [route] : []}
            piles={assignedPiles}
            activeDistrict={truck?.district || "All"}
          />
        </div>

        {/* Assigned Citizen Pickups for this Loader */}
        <section className="sk-card flex flex-col p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--sk-forest)]">
                Assigned Citizen Pickups ({assignedPiles.length})
              </h2>
              <p className="text-xs text-[var(--sk-text-secondary)]">
                Garbage piles assigned to you by Manager / Fleet Command.
              </p>
            </div>
          </div>

          <div className="mt-4 flex-1 space-y-3 overflow-y-auto max-h-[380px]">
            {assignedPiles.length === 0 ? (
              <div className="rounded-xl bg-[var(--sk-surface-muted)] p-5 text-center text-xs text-[var(--sk-text-secondary)]">
                No pending citizen pickups assigned to your district yet.
              </div>
            ) : (
              assignedPiles.map((pile) => {
                const dist = getDistanceMeters(
                  currentLat,
                  currentLng,
                  pile.lat,
                  pile.lng
                );
                return (
                  <div
                    key={pile.id}
                    className="rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface-muted)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--sk-primary)]">
                          District {pile.district}
                          {pile.claimedBy ? ` • ${pile.claimedBy}` : ""}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--sk-forest)]">
                          {pile.title}
                        </h3>
                      </div>
                      <span className="sk-badge sk-badge--info shrink-0 text-[10px]">
                        {formatDistance(dist)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${pile.lat},${pile.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sk-btn sk-btn--outline min-h-8 px-3 py-1 text-xs"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Navigate
                      </a>
                      <button
                        type="button"
                        disabled={busyPileId === pile.id}
                        onClick={() => handleCompletePile(pile)}
                        className="sk-btn sk-btn--primary min-h-8 px-3 py-1 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyPileId === pile.id
                          ? "Saving..."
                          : "Mark Collected"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Collapsible Desktop Route Test Simulator */}
      <section className="sk-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSimulator((s) => !s)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-[var(--sk-surface-muted)]"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--sk-forest)]">
            <SlidersHorizontal className="h-4 w-4 text-[var(--sk-primary)]" />
            Demo Route Test (Use only if testing on desktop without moving)
          </div>
          <span className="text-xs font-semibold text-[var(--sk-primary)]">
            {showSimulator ? "Hide" : "Show"}
          </span>
        </button>

        {showSimulator && (
          <div className="border-t border-[var(--sk-border)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[var(--sk-text-secondary)]">
                Slide or press Auto-Drive to move the truck along the route and
                verify geofence Missed-Box Alerts.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsAutoDriving((p) => !p)}
                  className="sk-btn sk-btn--primary min-h-9 px-3 text-xs"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isAutoDriving ? "Pause" : "Auto-Drive"}
                </button>
                <button
                  type="button"
                  onClick={handleResetRoute}
                  className="sk-btn sk-btn--outline min-h-9 px-3 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div>
              <input
                type="range"
                min={0}
                max={100}
                value={progress}
                onChange={(e) =>
                  updateSimulationProgress(Number(e.target.value))
                }
                className="w-full accent-[var(--sk-primary)]"
                aria-label="Simulate truck route progress"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[var(--sk-text-secondary)]">
                <span>Depot (0%)</span>
                <span>Progress: {progress}%</span>
                <span>Hub (100%)</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Route Garbage Stops Checklist */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[var(--sk-forest)]">
          Route Collection Stops ({boxes.length})
        </h2>

        {boxes.length === 0 ? (
          <div className="sk-card p-6 text-center text-sm text-[var(--sk-text-secondary)]">
            No pinned stops on this route yet. Assigned citizen reports above
            can still be navigated and collected live!
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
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
                  <div className="flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[var(--sk-text-secondary)]">
                          Stop #{index + 1}
                        </span>
                        <span className={`sk-badge ${statusBadge}`}>
                          {box.status}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sk-primary)]">
                          <MapPin className="h-3 w-3" />
                          {formatDistance(distanceMeters)}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-sm font-bold text-[var(--sk-forest)]">
                        {box.label}
                      </h3>
                      <p className="text-xs text-[var(--sk-text-secondary)]">
                        District {box.district} • Fill {box.fillPercent}% •
                        Geofence {box.geofenceRadiusMeters}m
                        {box.skipReason ? ` • ${box.skipReason}` : ""}
                      </p>
                    </div>

                    {box.status !== "collected" && (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${box.lat},${box.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sk-btn sk-btn--outline min-h-8 px-3 py-1 text-xs"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Navigate
                        </a>
                        <button
                          type="button"
                          onClick={() => handleMarkCollected(box)}
                          className="sk-btn sk-btn--primary min-h-8 px-3 py-1 text-xs"
                        >
                          Mark Collected
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSkippingBoxId(isSkipping ? null : box.id)
                          }
                          className="sk-btn sk-btn--outline min-h-8 px-3 py-1 text-xs"
                        >
                          {isSkipping ? "Cancel" : "Skip"}
                        </button>
                      </div>
                    )}
                  </div>

                  {isSkipping && (
                    <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[var(--sk-border)] bg-white p-3 sm:flex-row sm:items-center">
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
                        className="sk-btn sk-btn--danger shrink-0 min-h-9 px-3 text-xs"
                      >
                        Confirm Skip
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
