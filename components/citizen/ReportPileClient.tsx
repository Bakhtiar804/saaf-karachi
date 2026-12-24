"use client";

import { useEffect, useState } from "react";
import { KARACHI_DISTRICTS, KarachiDistrict, PileReport } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  Camera,
  MapPin,
  Sparkles,
  CheckCircle2,
  Loader2,
  Recycle,
  AlertTriangle,
} from "lucide-react";

export default function ReportPileClient() {
  const [piles, setPiles] = useState<PileReport[]>([]);
  const [loadingPiles, setLoadingPiles] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [district, setDistrict] = useState<KarachiDistrict>("South");
  const [lat, setLat] = useState("24.8315");
  const [lng, setLng] = useState("67.0338");
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [uploadedUrl, setUploadedUrl] = useState<string>("");

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [aiResult, setAiResult] = useState<PileReport["aiAnalysis"] | null>(null);
  const [feedback, setFeedback] = useState<string>("");

  async function loadPiles() {
    try {
      const res = await fetch("/api/piles");
      const data = await res.json();
      setPiles(data.piles || []);
    } finally {
      setLoadingPiles(false);
    }
  }

  useEffect(() => {
    loadPiles();
  }, []);

  function handleDetectGPS() {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation not supported in this browser.");
      return;
    }
    setGpsStatus("Detecting GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(5));
        setLng(pos.coords.longitude.toFixed(5));
        setGpsStatus("GPS locked!");
      },
      () => {
        setGpsStatus("Could not access GPS; using Karachi default pin.");
      }
    );
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setPhotoPreview(dataUrl);
      setAnalyzing(true);
      setFeedback("");

      try {
        // 1) Upload to Cloudinary (or inline fallback)
        const upRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: dataUrl,
            folder: "saaf-karachi/piles",
          }),
        });
        const upData = await upRes.json();
        setUploadedUrl(upData.url || dataUrl);

        // 2) Run Gemini Vision recyclable scan
        const aiRes = await fetch("/api/gemini/analyze-pile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: dataUrl, title }),
        });
        const aiData = await aiRes.json();
        setAiResult({
          summary: aiData.summary,
          recyclableItems: aiData.recyclableItems || [],
          totalEstimatedValuePkr: aiData.totalEstimatedValuePkr || 0,
          hazardWarning: aiData.hazardWarning || undefined,
        });
      } catch {
        setFeedback("AI scan failed, you can still submit the report.");
      } finally {
        setAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback("");

    try {
      const res = await fetch("/api/piles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title || `Garbage Pile in District ${district}`,
          description,
          district,
          lat: Number(lat),
          lng: Number(lng),
          photoUrl: uploadedUrl || photoPreview || "/window.svg",
          aiAnalysis: aiResult ?? undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPiles((prev) => [data.pile, ...prev]);
        setTitle("");
        setDescription("");
        setPhotoPreview("");
        setUploadedUrl("");
        setAiResult(null);
        setFeedback("Report submitted! Volunteers & District Fleet can now see it.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="sk-card sk-card--mint p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="new">Clean &amp; Cool • Citizen Portal</Badge>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sk-text)] sm:text-3xl">
              Report a Garbage Pile
            </h1>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              Snap a photo + GPS pin. Gemini AI instantly spots recyclables and
              routes the pile to nearby volunteers &amp; district trucks.
            </p>
          </div>
          <div className="flex gap-2">
            <a href="/heat" className="sk-btn sk-btn--outline text-xs">
              Heat &amp; Water Map
            </a>
            <a href="/volunteer" className="sk-btn sk-btn--primary text-xs">
              Claim Clean-Up
            </a>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Report Form */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Submit Pile Report</CardTitle>
            <CardDescription>
              Photos are stored via Cloudinary and analyzed by Gemini Vision.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Upload */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  1. Take or Upload Photo
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-md)] border-2 border-dashed border-[var(--sk-border-hover)] bg-[var(--sk-mint-light)] p-5 text-center transition hover:border-[var(--sk-primary)]">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Uploaded pile preview"
                      className="max-h-48 rounded-[var(--sk-radius-sm)] object-cover"
                    />
                  ) : (
                    <>
                      <Camera className="h-8 w-8 text-[var(--sk-primary)]" />
                      <span className="mt-2 text-sm font-semibold text-[var(--sk-primary)]">
                        Tap to capture or choose image
                      </span>
                      <span className="text-xs text-[var(--sk-text-secondary)]">
                        Supports JPG, PNG, WebP
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Gemini AI Scan Result */}
              {analyzing && (
                <div className="flex items-center gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-mint)] p-3 text-sm font-medium text-[var(--sk-primary)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gemini AI is scanning recyclables in your photo...
                </div>
              )}

              {aiResult && !analyzing && (
                <div className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border-hover)] bg-[var(--sk-mint-light)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-primary)]">
                      <Sparkles className="h-4 w-4" />
                      Gemini AI Recyclable Scan
                    </span>
                    <Badge variant="success">
                      Est. Rs. {aiResult.totalEstimatedValuePkr.toLocaleString()}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--sk-text)]">
                    {aiResult.summary}
                  </p>
                  {aiResult.hazardWarning && (
                    <div className="flex items-center gap-1.5 rounded bg-[var(--sk-warning-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sk-warning)]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {aiResult.hazardWarning}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    {aiResult.recyclableItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-[var(--sk-radius-sm)] bg-[var(--sk-surface)] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[var(--sk-text)]">
                            {item.material} ({item.estimatedPercent}%)
                          </span>
                          <span className="block text-[11px] text-[var(--sk-text-secondary)]">
                            {item.suggestedConversion}
                          </span>
                        </div>
                        <span className="font-semibold text-[var(--sk-success)]">
                          Rs. {item.estimatedValuePkr.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  2. Location Title
                </label>
                <Input
                  required
                  placeholder="e.g., Overflowing bin near Teen Talwar"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                    District
                  </label>
                  <Select
                    value={district}
                    onChange={(e) =>
                      setDistrict(e.target.value as KarachiDistrict)
                    }
                  >
                    {KARACHI_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                    Latitude
                  </label>
                  <Input value={lat} onChange={(e) => setLat(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                    Longitude
                  </label>
                  <Input value={lng} onChange={(e) => setLng(e.target.value)} />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleDetectGPS}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Auto-Detect My GPS
                </Button>
                {gpsStatus && (
                  <span className="text-xs text-[var(--sk-text-secondary)]">
                    {gpsStatus}
                  </span>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  Notes (Optional)
                </label>
                <Textarea
                  placeholder="e.g., Blocking pedestrian path, heavy plastic & food waste"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {feedback && (
                <div className="flex items-center gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-success-bg)] p-3 text-xs font-semibold text-[var(--sk-success)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {feedback}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={submitting || analyzing}
              >
                {submitting ? "Submitting Report..." : "Submit Garbage Report"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Recent Reported Piles */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Live Reported Piles ({piles.length})</CardTitle>
            <CardDescription>
              Real-time feed synced across Web &amp; Mobile App.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadingPiles ? (
              <p className="text-sm text-[var(--sk-text-secondary)]">
                Loading reports...
              </p>
            ) : (
              piles.map((pile) => (
                <div
                  key={pile.id}
                  className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border)] bg-[var(--sk-surface-muted)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--sk-primary)]">
                        District {pile.district}
                      </span>
                      <h4 className="font-semibold text-[var(--sk-text)]">
                        {pile.title}
                      </h4>
                    </div>
                    <Badge
                      variant={
                        pile.status === "cleaned"
                          ? "success"
                          : pile.status === "claimed"
                            ? "info"
                            : "warning"
                      }
                    >
                      {pile.status}
                    </Badge>
                  </div>

                  <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
                    GPS: {pile.lat.toFixed(4)}, {pile.lng.toFixed(4)}
                    {pile.claimedBy ? ` • Claimed by ${pile.claimedBy}` : ""}
                  </p>

                  {pile.aiAnalysis && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sk-primary)]">
                        <Recycle className="h-3.5 w-3.5" />
                        AI Value: Rs.{" "}
                        {pile.aiAnalysis.totalEstimatedValuePkr.toLocaleString()}
                      </span>
                      {pile.aiAnalysis.recyclableItems.map((r, i) => (
                        <Badge key={i} variant="new" className="text-[10px]">
                          {r.material}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
