"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Route,
  Trash2,
  Upload,
} from "lucide-react";
import CameraCaptureModal from "@/components/citizen/CameraCaptureModal";
import { KARACHI_DISTRICTS, KarachiDistrict } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

interface ProofPhoto {
  url: string;
  countAtSnap: number;
  lat?: number | null;
  lng?: number | null;
  note?: string;
  capturedAt: string;
}

interface DailyCollectionItem {
  id: string;
  district: string;
  roadName: string;
  targetBoxes: number;
  collectedCount: number;
  photoUrls: ProofPhoto[];
  notes: string | null;
  lat: number | null;
  lng: number | null;
  status: string;
  collectionDate: string;
  loaderId: string | null;
  loaderName: string | null;
  updatedAt: string;
}

interface LoaderOption {
  id: string;
  name: string;
  district: string;
}

interface Summary {
  totalCollected: number;
  totalTarget: number;
  totalRoads: number;
  completedRoads: number;
  totalPhotos: number;
  completionPercent: number;
}

export default function DailyCollectionClient() {
  const { data: session } = useSession();
  const user = session?.user as
    | { id?: string; name?: string | null; role?: string; district?: string }
    | undefined;
  const role = String(user?.role || "LOADER");
  const isManagerOrAdmin =
    role === "SUPER_ADMIN" || role === "ADMIN" || role === "MANAGER";

  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [districtFilter, setDistrictFilter] = useState("All");
  const [items, setItems] = useState<DailyCollectionItem[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalCollected: 0,
    totalTarget: 0,
    totalRoads: 0,
    completedRoads: 0,
    totalPhotos: 0,
    completionPercent: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Create new daily road entry form
  const [roadName, setRoadName] = useState("");
  const [district, setDistrict] = useState<KarachiDistrict>(
    KARACHI_DISTRICTS.includes(user?.district as KarachiDistrict)
      ? (user?.district as KarachiDistrict)
      : "Central"
  );
  const [targetBoxes, setTargetBoxes] = useState(10);
  const [assignedLoaderId, setAssignedLoaderId] = useState("");
  const [loaders, setLoaders] = useState<LoaderOption[]>([]);
  const [creating, setCreating] = useState(false);

  // Camera proof capture modal
  const [cameraForId, setCameraForId] = useState<string | null>(null);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ date: selectedDate });
      if (isManagerOrAdmin && districtFilter !== "All") {
        qs.set("district", districtFilter);
      }
      const res = await fetch(`/api/daily-collections?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(
          (data.items || []).map((item: DailyCollectionItem) => ({
            ...item,
            photoUrls: Array.isArray(item.photoUrls) ? item.photoUrls : [],
          }))
        );
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedDate, districtFilter, isManagerOrAdmin]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    if (!isManagerOrAdmin) return;
    fetch("/api/admin/users?role=LOADER")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.users) setLoaders(d.users);
      })
      .catch(() => {});
  }, [isManagerOrAdmin]);

  function getCurrentGps(): Promise<{ lat: number; lng: number } | null> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 6000 }
      );
    });
  }

  async function handleCreateRoad(e: React.FormEvent) {
    e.preventDefault();
    if (!roadName.trim()) return;
    setCreating(true);
    setError("");
    setNotice("");

    try {
      const chosenLoader = loaders.find((l) => l.id === assignedLoaderId);
      const gps = !isManagerOrAdmin ? await getCurrentGps() : null;

      const res = await fetch("/api/daily-collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadName: roadName.trim(),
          district,
          targetBoxes,
          collectionDate: selectedDate,
          loaderId: chosenLoader?.id,
          loaderName: chosenLoader?.name,
          lat: gps?.lat,
          lng: gps?.lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not create road log.");
        return;
      }
      setRoadName("");
      setAssignedLoaderId("");
      setNotice(
        `Added daily road "${data.item.roadName}" (District ${data.item.district}, target ${data.item.targetBoxes} boxes).`
      );
      await loadCollections();
    } catch {
      setError("Network error while creating road log.");
    } finally {
      setCreating(false);
    }
  }

  async function handleCountDelta(item: DailyCollectionItem, delta: number) {
    setBusyId(item.id);
    setError("");
    try {
      const gps = delta > 0 ? await getCurrentGps() : null;
      const res = await fetch(`/api/daily-collections/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incrementBy: delta,
          lat: gps?.lat,
          lng: gps?.lng,
        }),
      });
      if (res.ok) {
        await loadCollections();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function uploadProofPhoto(itemId: string, dataUrl: string) {
    setBusyId(itemId);
    setError("");
    setNotice("");
    try {
      const [upRes, gps] = await Promise.all([
        fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: dataUrl,
            folder: "saaf-karachi/daily-boxes",
          }),
        }),
        getCurrentGps(),
      ]);

      const upData = await upRes.json();
      const photoUrl = upData?.url || dataUrl;

      const patchRes = await fetch(`/api/daily-collections/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPhotoUrl: photoUrl,
          lat: gps?.lat,
          lng: gps?.lng,
        }),
      });

      if (patchRes.ok) {
        setNotice("Spot proof photo saved to Cloudinary & Neon DB!");
        await loadCollections();
      } else {
        setError("Failed to attach proof photo.");
      }
    } catch {
      setError("Could not upload proof photo.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleFileSelect(
    itemId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      await uploadProofPhoto(itemId, dataUrl);
    };
    reader.readAsDataURL(file);
  }

  async function handleToggleComplete(item: DailyCollectionItem) {
    setBusyId(item.id);
    const nextStatus =
      item.status === "completed" ? "in_progress" : "completed";
    try {
      const res = await fetch(`/api/daily-collections/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await loadCollections();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: DailyCollectionItem) {
    if (!isManagerOrAdmin) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/daily-collections/${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadCollections();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <section className="sk-card sk-card--dark p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              <ClipboardList className="h-3.5 w-3.5" />
              Daily Road Box Collection
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Daily Route Box Counter &amp; Photo Proof
            </h1>
            <p className="max-w-2xl text-sm text-white/75">
              Set daily road targets across Karachi districts. Loaders count
              every garbage box collected along the road and snap live spot
              photos as verified proof.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-xs font-semibold text-white"
            />
            {isManagerOrAdmin && (
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-xs font-semibold text-white"
              >
                <option value="All" className="text-black">
                  All Districts
                </option>
                {KARACHI_DISTRICTS.map((d) => (
                  <option key={d} value={d} className="text-black">
                    District {d}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </section>

      {/* Summary KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-semibold text-[var(--sk-text-secondary)]">
              Boxes Collected
            </span>
            <p className="mt-1 text-2xl font-extrabold text-[var(--sk-primary)]">
              {summary.totalCollected}{" "}
              <span className="text-sm font-medium text-[var(--sk-text-secondary)]">
                / {summary.totalTarget}
              </span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-semibold text-[var(--sk-text-secondary)]">
              Daily Target Progress
            </span>
            <p className="mt-1 text-2xl font-extrabold text-[var(--sk-forest)]">
              {summary.completionPercent}%
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--sk-surface-muted)]">
              <div
                className="h-full rounded-full bg-[var(--sk-primary)] transition-all"
                style={{ width: `${summary.completionPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-semibold text-[var(--sk-text-secondary)]">
              Roads Covered
            </span>
            <p className="mt-1 text-2xl font-extrabold text-[var(--sk-forest)]">
              {summary.completedRoads} / {summary.totalRoads}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-semibold text-[var(--sk-text-secondary)]">
              Proof Photos Logged
            </span>
            <p className="mt-1 text-2xl font-extrabold text-[var(--sk-info)]">
              {summary.totalPhotos}
            </p>
          </CardContent>
        </Card>
      </section>

      {notice && (
        <div className="rounded-xl border border-[var(--sk-border-hover)] bg-[var(--sk-success-bg)] px-4 py-3 text-xs font-semibold text-[var(--sk-success)]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[var(--sk-danger)] bg-[var(--sk-danger-bg)] px-4 py-3 text-xs font-semibold text-[var(--sk-danger)]">
          {error}
        </div>
      )}

      {/* Start / Create Daily Road Sheet */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Route className="h-4 w-4 text-[var(--sk-primary)]" />
            {isManagerOrAdmin
              ? "Schedule Daily District Road Route"
              : "Start My Road Box Collection Log"}
          </CardTitle>
          <CardDescription>
            {isManagerOrAdmin
              ? "Add a road with target box count and assign a Loader for today."
              : "Enter the road you are collecting on and increment your box count as you go."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreateRoad}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
          >
            <div className="lg:col-span-4">
              <label className="mb-1 block text-xs font-semibold">
                Road / Street Name
              </label>
              <Input
                required
                placeholder="e.g. University Road (NIPA to Safoora)"
                value={roadName}
                onChange={(e) => setRoadName(e.target.value)}
              />
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                District
              </label>
              <Select
                value={district}
                onChange={(e) => setDistrict(e.target.value as KarachiDistrict)}
              >
                {KARACHI_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                Target Boxes
              </label>
              <Input
                type="number"
                min={1}
                max={200}
                value={targetBoxes}
                onChange={(e) => setTargetBoxes(Number(e.target.value))}
              />
            </div>

            {isManagerOrAdmin && (
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  Assign Loader
                </label>
                <Select
                  value={assignedLoaderId}
                  onChange={(e) => setAssignedLoaderId(e.target.value)}
                >
                  <option value="">Any District Loader</option>
                  {loaders
                    .filter((l) => l.district === district || !district)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.district})
                      </option>
                    ))}
                </Select>
              </div>
            )}

            <div className={isManagerOrAdmin ? "lg:col-span-2" : "lg:col-span-4"}>
              <Button type="submit" className="w-full" disabled={creating}>
                <Plus className="h-4 w-4" />
                {creating ? "Saving..." : "Add Road"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Road Collection Cards */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-[var(--sk-forest)]">
          Active Road Logs ({items.length})
        </h2>

        {loading ? (
          <Card>
            <CardContent className="p-6 text-sm text-[var(--sk-text-secondary)]">
              Loading daily road collections...
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-[var(--sk-text-secondary)]">
              No daily road box logs for {selectedDate} yet. Add a road above to
              start counting boxes and capturing spot photos!
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {items.map((item) => {
              const pct =
                item.targetBoxes > 0
                  ? Math.min(
                      100,
                      Math.round((item.collectedCount / item.targetBoxes) * 100)
                    )
                  : 0;
              const isBusy = busyId === item.id;
              const isDone = item.status === "completed";

              return (
                <Card
                  key={item.id}
                  className={isDone ? "border-[var(--sk-success)]/40" : ""}
                >
                  <CardContent className="space-y-4 p-5">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="new">District {item.district}</Badge>
                          <Badge variant={isDone ? "success" : "warning"}>
                            {isDone ? "Completed" : "In Progress"}
                          </Badge>
                          {item.loaderName && (
                            <span className="text-xs font-medium text-[var(--sk-text-secondary)]">
                              Loader: <strong>{item.loaderName}</strong>
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-[var(--sk-forest)]">
                          {item.roadName}
                        </h3>
                        {item.lat && item.lng && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--sk-text-secondary)]">
                            <MapPin className="h-3 w-3 text-[var(--sk-primary)]" />
                            Last GPS: {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                          </p>
                        )}
                      </div>

                      {isManagerOrAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={isBusy}
                          className="rounded-lg p-1.5 text-[var(--sk-text-muted)] hover:bg-[var(--sk-danger-bg)] hover:text-[var(--sk-danger)]"
                          aria-label="Delete road log"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Box Counter */}
                    <div className="rounded-xl border border-[var(--sk-border)] bg-[var(--sk-mint-light)] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="block text-[11px] font-bold uppercase tracking-wide text-[var(--sk-primary)]">
                            Collected Boxes Count
                          </span>
                          <p className="text-3xl font-extrabold text-[var(--sk-forest)]">
                            {item.collectedCount}
                            <span className="text-base font-semibold text-[var(--sk-text-secondary)]">
                              {" "}
                              / {item.targetBoxes}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy || item.collectedCount <= 0}
                            onClick={() => handleCountDelta(item, -1)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleCountDelta(item, 1)}
                          >
                            <Plus className="h-4 w-4" />
                            +1 Box
                          </Button>
                        </div>
                      </div>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-[var(--sk-primary)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Photo Proof Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setCameraForId(item.id)}
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Take Spot Photo
                      </Button>

                      <label className="sk-btn sk-btn--outline min-h-9 cursor-pointer px-3 py-1.5 text-xs">
                        <Upload className="h-3.5 w-3.5" />
                        Upload Photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => handleFileSelect(item.id, e)}
                        />
                      </label>

                      <Button
                        type="button"
                        variant={isDone ? "outline" : "primary"}
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleToggleComplete(item)}
                        className="ml-auto"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isDone ? "Reopen Road" : "Mark Road Complete"}
                      </Button>
                    </div>

                    {/* Spot Photo Gallery */}
                    {item.photoUrls.length > 0 && (
                      <div className="space-y-2 border-t border-[var(--sk-border)] pt-3">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--sk-text-secondary)]">
                          Spot Proof Photos ({item.photoUrls.length})
                        </span>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {item.photoUrls.map((p, idx) => (
                            <a
                              key={idx}
                              href={p.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group relative overflow-hidden rounded-lg border border-[var(--sk-border)]"
                            >
                              <img
                                src={p.url}
                                alt={`Spot proof at ${p.countAtSnap} boxes`}
                                className="h-20 w-full object-cover transition group-hover:scale-105"
                              />
                              <span className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                <LocateFixed className="h-2.5 w-2.5" />
                                #{p.countAtSnap}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <CameraCaptureModal
        open={Boolean(cameraForId)}
        onClose={() => setCameraForId(null)}
        onCapture={(jpegUrl) => {
          if (cameraForId) {
            uploadProofPhoto(cameraForId, jpegUrl);
          }
        }}
      />
    </div>
  );
}
