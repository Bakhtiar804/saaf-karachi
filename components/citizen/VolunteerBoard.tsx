"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { KARACHI_DISTRICTS, PileReport, PileStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { CheckCircle2, HandHeart, MapPin, Sun, Upload } from "lucide-react";

export default function VolunteerBoard() {
  const { data: session } = useSession();
  const [piles, setPiles] = useState<PileReport[]>([]);
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/piles")
      .then((r) => r.json())
      .then((d) => setPiles(d.piles || []));
  }, []);

  async function handleClaim(pileId: string) {
    setBusyId(pileId);
    const volunteerName = session?.user?.name || "Karachi Volunteer";
    const res = await fetch(`/api/piles/${pileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "claimed", claimedBy: volunteerName }),
    });
    if (res.ok) {
      setPiles((prev) =>
        prev.map((p) =>
          p.id === pileId
            ? { ...p, status: "claimed", claimedBy: volunteerName }
            : p
        )
      );
    }
    setBusyId(null);
  }

  async function handleMarkDone(
    pileId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyId(pileId);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const upRes = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: dataUrl,
          folder: "saaf-karachi/after",
        }),
      });
      const upData = await upRes.json();
      const afterPhotoUrl = upData.url || dataUrl;

      const res = await fetch(`/api/piles/${pileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "cleaned",
          afterPhotoUrl,
          claimedBy: session?.user?.name || "Karachi Volunteer",
        }),
      });
      if (res.ok) {
        setPiles((prev) =>
          prev.map((p) =>
            p.id === pileId ? { ...p, status: "cleaned", afterPhotoUrl } : p
          )
        );
      }
      setBusyId(null);
    };
    reader.readAsDataURL(file);
  }

  const filtered = piles.filter((p) => {
    if (districtFilter !== "ALL" && p.district !== districtFilter) return false;
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    return true;
  });

  const badgeVariant = (s: PileStatus) =>
    s === "cleaned" ? "success" : s === "claimed" ? "info" : "warning";

  return (
    <div className="space-y-6">
      <div className="sk-card sk-card--mint p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="new">Clean &amp; Cool • Volunteer Portal</Badge>
            <h1 className="mt-2 text-2xl font-bold text-[var(--sk-text)]">
              Volunteer Clean-Up Missions
            </h1>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              Claim an open pile, clean it during safe hours, and upload an
              after-photo to mark it Done.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-warning-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--sk-warning)]">
            <Sun className="h-4 w-4 shrink-0" />
            Heat Advisory: Carry water &amp; avoid 12 PM – 4 PM sun
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="w-48">
          <Select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
          >
            <option value="ALL">All Karachi Districts</option>
            {KARACHI_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                District {d}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-44">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="open">Open</option>
            <option value="claimed">Claimed</option>
            <option value="cleaned">Cleaned</option>
          </Select>
        </div>
      </div>

      {/* Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((pile) => (
          <Card key={pile.id} interactive>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[var(--sk-primary)]">
                  District {pile.district}
                </span>
                <Badge variant={badgeVariant(pile.status)}>{pile.status}</Badge>
              </div>
              <CardTitle className="mt-1 text-base">{pile.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs text-[var(--sk-text-secondary)]">
                <MapPin className="h-3.5 w-3.5" />
                {pile.lat.toFixed(4)}, {pile.lng.toFixed(4)}
                {pile.claimedBy && ` • Claimed by ${pile.claimedBy}`}
              </div>

              {pile.aiAnalysis && (
                <p className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-surface-muted)] p-2.5 text-xs text-[var(--sk-text)]">
                  <strong>AI Spotter:</strong> {pile.aiAnalysis.summary}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {pile.status === "open" && (
                  <Button
                    size="sm"
                    onClick={() => handleClaim(pile.id)}
                    disabled={busyId === pile.id}
                  >
                    <HandHeart className="h-3.5 w-3.5" />
                    Claim Clean-Up
                  </Button>
                )}

                {pile.status === "claimed" && (
                  <label className="sk-btn sk-btn--primary min-h-9 cursor-pointer px-3 py-1.5 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    Upload After Photo &amp; Mark Done
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleMarkDone(pile.id, e)}
                    />
                  </label>
                )}

                {pile.status === "cleaned" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-success)]">
                    <CheckCircle2 className="h-4 w-4" />
                    Verified Cleaned (+50 Civic Points)
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
