"use client";

import { useEffect, useState } from "react";
import { HeatPoint, KARACHI_DISTRICTS, KarachiDistrict } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Droplets, MapPin, Navigation, PlusCircle, Sun, Trees } from "lucide-react";

interface HeatAlert {
  temperatureC: number;
  feelsLikeC: number;
  level: string;
  message: string;
}

export default function HeatReliefBoard() {
  const [points, setPoints] = useState<HeatPoint[]>([]);
  const [alert, setAlert] = useState<HeatAlert | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | "water" | "shade">("all");
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");

  // Add new point form
  const [name, setName] = useState("");
  const [type, setType] = useState<"water" | "shade">("water");
  const [district, setDistrict] = useState<KarachiDistrict>("South");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/heat-points")
      .then((r) => r.json())
      .then((d) => {
        setPoints(d.points || []);
        setAlert(d.heatAlert || null);
      });
  }, []);

  async function handleAddPoint(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/heat-points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          district,
          address,
          lat: 24.8607,
          lng: 67.0011,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPoints((prev) => [data.point, ...prev]);
        setName("");
        setAddress("");
      }
    } finally {
      setSaving(false);
    }
  }

  const filtered = points.filter((p) => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (districtFilter !== "ALL" && p.district !== districtFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6 sk-section--heat">
      {/* Live Heat Warning Banner */}
      <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-amber)] bg-[var(--sk-warning-bg)] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="warning">
                <Sun className="h-3.5 w-3.5" />
                {alert?.level || "EXTREME"} HEAT ALERT
              </Badge>
              <span className="text-sm font-bold text-[var(--sk-warning)]">
                {alert?.temperatureC ?? 42}°C (Feels like{" "}
                {alert?.feelsLikeC ?? 46}°C)
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[var(--sk-text)]">
              Karachi Water (Sabeel) &amp; Shade Relief Map
            </h1>
            <p className="mt-1 text-sm text-[var(--sk-text)]">
              {alert?.message ||
                "Find nearby chilled drinking water (Sabeel) and shaded cooling shelters."}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={typeFilter === "all" ? "primary" : "outline"}
          onClick={() => setTypeFilter("all")}
        >
          All Points ({points.length})
        </Button>
        <Button
          size="sm"
          variant={typeFilter === "water" ? "primary" : "outline"}
          onClick={() => setTypeFilter("water")}
        >
          <Droplets className="h-3.5 w-3.5" />
          Water / Sabeel
        </Button>
        <Button
          size="sm"
          variant={typeFilter === "shade" ? "primary" : "outline"}
          onClick={() => setTypeFilter("shade")}
        >
          <Trees className="h-3.5 w-3.5" />
          Shade Shelters
        </Button>
        <div className="ml-auto w-48">
          <Select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
          >
            <option value="ALL">All Districts</option>
            {KARACHI_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                District {d}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Points List */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {filtered.map((pt) => (
            <Card key={pt.id} interactive>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant={pt.type === "water" ? "info" : "success"}>
                    {pt.type === "water" ? (
                      <>
                        <Droplets className="h-3 w-3" /> Water / Sabeel
                      </>
                    ) : (
                      <>
                        <Trees className="h-3 w-3" /> Shade Point
                      </>
                    )}
                  </Badge>
                  <span className="text-xs font-medium text-[var(--sk-text-secondary)]">
                    District {pt.district}
                  </span>
                </div>
                <CardTitle className="mt-2 text-base">{pt.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="flex items-center gap-1.5 text-xs text-[var(--sk-text-secondary)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {pt.address}
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${pt.lat},${pt.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sk-btn sk-btn--secondary min-h-9 w-full text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Open Directions
                </a>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Add New Point Form */}
        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PlusCircle className="h-4 w-4 text-[var(--sk-primary)]" />
              Add Water / Shade Point
            </CardTitle>
            <CardDescription>
              Help neighbors find a new Sabeel or shaded cooling spot.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddPoint} className="space-y-3">
              <Input
                required
                placeholder="Point Name (e.g. Tariq Rd Sabeel)"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Select
                value={type}
                onChange={(e) => setType(e.target.value as "water" | "shade")}
              >
                <option value="water">Drinking Water (Sabeel)</option>
                <option value="shade">Shade / Cooling Shelter</option>
              </Select>
              <Select
                value={district}
                onChange={(e) => setDistrict(e.target.value as KarachiDistrict)}
              >
                {KARACHI_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    District {d}
                  </option>
                ))}
              </Select>
              <Input
                required
                placeholder="Street / Landmark Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Saving..." : "Add Relief Point"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
