"use client";

import { useEffect, useState } from "react";
import { KARACHI_DISTRICTS, KarachiDistrict, PileReport } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  XCircle,
  Upload,
} from "lucide-react";
import CameraCaptureModal from "@/components/citizen/CameraCaptureModal";
import { resolveKarachiDistrict } from "@/lib/karachiGeo";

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
  const [aiResult, setAiResult] = useState<PileReport["aiAnalysis"] | null>(
    null
  );
  const [aiError, setAiError] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);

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
    setGpsStatus("Detecting GPS & Karachi district...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setLat(nextLat.toFixed(5));
        setLng(nextLng.toFixed(5));

        const { district: detectedDistrict, areaLabel } =
          await resolveKarachiDistrict(nextLat, nextLng);
        setDistrict(detectedDistrict);
        if (areaLabel && !title.trim()) {
          setTitle(`Garbage Pile near ${areaLabel}`);
        }
        setGpsStatus(
          areaLabel
            ? `GPS detected: District ${detectedDistrict} (${areaLabel})`
            : `GPS detected: District ${detectedDistrict}`
        );
      },
      (err) => {
        setGpsStatus(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Please allow GPS in browser settings."
            : "Could not access GPS; please select district manually."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  async function normalizeImageToJpeg(file: File): Promise<string> {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () =>
          reject(
            new Error(
              "Could not read this image file. Please upload a standard JPG, PNG, or WebP photo (HEIC/AVIF/SVG are not supported)."
            )
          );
        el.src = objectUrl;
      });

      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not process image in browser.");
      }

      // Fill white background so transparent PNGs convert cleanly to JPEG
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      return canvas.toDataURL("image/jpeg", 0.85);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function processPhotoDataUrl(dataUrl: string) {
    setPhotoPreview(dataUrl);
    setUploadedUrl("");
    setAiResult(null);
    setAiError("");
    setAnalyzing(true);
    setFeedback("");

    try {
      // 1) Run Gemini Vision verification + recyclable scan FIRST
      const aiRes = await fetch("/api/gemini/analyze-pile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: dataUrl, title }),
      });
      const aiData = await aiRes.json();

      if (!aiRes.ok) {
        setAiError(
          aiData?.error || "Gemini AI scan failed. Please try another photo."
        );
        return;
      }

      const analysis: NonNullable<PileReport["aiAnalysis"]> = {
        isGarbage: Boolean(aiData.isGarbage),
        detectedSubject: aiData.detectedSubject,
        summary: aiData.summary,
        recyclableItems: aiData.recyclableItems || [],
        totalEstimatedValuePkr: aiData.totalEstimatedValuePkr || 0,
        hazardWarning: aiData.hazardWarning || undefined,
      };
      setAiResult(analysis);

      // 2) Only upload to Cloudinary if the image actually contains garbage/waste
      if (analysis.isGarbage) {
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
      }
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Network error during AI scan. Please retry."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Allow re-selecting the same file after an error
    e.target.value = "";

    setPhotoPreview("");
    setUploadedUrl("");
    setAiResult(null);
    setAiError("");
    setAnalyzing(true);
    setFeedback("");

    try {
      const dataUrl = await normalizeImageToJpeg(file);
      await processPhotoDataUrl(dataUrl);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Could not read this image file."
      );
      setAnalyzing(false);
    }
  }

  const isRejectedNonGarbage = aiResult?.isGarbage === false;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isRejectedNonGarbage) {
      return;
    }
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
        setAiError("");
        setFeedback(
          "Report submitted! District Fleet & Managers can now see it."
        );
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
              Snap a live photo or upload with GPS pin. Gemini AI verifies
              it&apos;s real waste, spots recyclables, and routes it to the
              district fleet.
            </p>
          </div>
          <div className="flex gap-2">
            <a href="/heat" className="sk-btn sk-btn--outline text-xs">
              Heat &amp; Water Map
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
              Photos are verified by Gemini Vision and stored via Cloudinary.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Capture & Upload */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text)]">
                  1. Take or Upload Photo
                </label>

                <div className="rounded-[var(--sk-radius-md)] border-2 border-dashed border-[var(--sk-border-hover)] bg-[var(--sk-mint-light)] p-4 text-center">
                  {photoPreview ? (
                    <div className="space-y-3">
                      <img
                        src={photoPreview}
                        alt="Uploaded pile preview"
                        className="mx-auto max-h-52 rounded-[var(--sk-radius-sm)] object-cover shadow-sm"
                      />
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => setCameraOpen(true)}
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Retake with Camera
                        </Button>
                        <label className="sk-btn sk-btn--outline min-h-9 cursor-pointer px-3 py-1.5 text-xs">
                          <Upload className="h-3.5 w-3.5" />
                          Upload Another
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handlePhotoChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 py-2">
                      <Camera className="mx-auto h-8 w-8 text-[var(--sk-primary)]" />
                      <div>
                        <p className="text-sm font-semibold text-[var(--sk-forest)]">
                          Capture live or upload a garbage pile photo
                        </p>
                        <p className="text-xs text-[var(--sk-text-secondary)]">
                          Supports live camera &amp; JPG, PNG, WebP
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setCameraOpen(true)}
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Take Photo (Camera)
                        </Button>
                        <label className="sk-btn sk-btn--outline min-h-9 cursor-pointer px-3 py-1.5 text-xs">
                          <Upload className="h-3.5 w-3.5" />
                          Upload File
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handlePhotoChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <CameraCaptureModal
                  open={cameraOpen}
                  onClose={() => setCameraOpen(false)}
                  onCapture={(jpegUrl) => processPhotoDataUrl(jpegUrl)}
                />
              </div>

              {/* Loading */}
              {analyzing && (
                <div className="flex items-center gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-mint)] p-3 text-sm font-medium text-[var(--sk-primary)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gemini AI is verifying your photo...
                </div>
              )}

              {/* Honest Error Banner (never shows fake plastic/food data) */}
              {aiError && !analyzing && (
                <div className="flex items-start gap-2 rounded-[var(--sk-radius-md)] border border-[var(--sk-danger)] bg-[var(--sk-danger-bg)] p-4 text-xs text-[var(--sk-danger)]">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-bold">AI Scan Unavailable</p>
                    <p className="mt-0.5">{aiError}</p>
                  </div>
                </div>
              )}

              {/* Rejected Non-Garbage Photo */}
              {aiResult && aiResult.isGarbage === false && !analyzing && (
                <div className="rounded-[var(--sk-radius-md)] border border-[var(--sk-danger)] bg-[var(--sk-danger-bg)] p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-danger)]">
                      <XCircle className="h-4 w-4" />
                      Not a Garbage Pile
                    </span>
                    {aiResult.detectedSubject && (
                      <Badge variant="danger">
                        Detected: {aiResult.detectedSubject}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--sk-text)]">
                    {aiResult.summary}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--sk-danger)]">
                    Please upload an actual photo of garbage, litter, or
                    recyclable waste to submit a report.
                  </p>
                </div>
              )}

              {/* Verified Garbage Scan Result */}
              {aiResult && aiResult.isGarbage !== false && !analyzing && (
                <div className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border-hover)] bg-[var(--sk-mint-light)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--sk-primary)]">
                      <Sparkles className="h-4 w-4" />
                      Gemini AI Recyclable Scan
                    </span>
                    <Badge variant="success">
                      Verified Waste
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
                        className="flex items-center justify-between gap-2 rounded-[var(--sk-radius-sm)] bg-[var(--sk-surface)] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[var(--sk-text)]">
                            {item.material} ({item.estimatedPercent}%)
                          </span>
                          <span className="block text-[11px] text-[var(--sk-text-secondary)]">
                            {item.suggestedConversion}
                          </span>
                        </div>
                        <Badge
                          variant={item.recyclable ? "success" : "warning"}
                          className="text-[10px]"
                        >
                          {item.recyclable ? "Recyclable" : "Residual"}
                        </Badge>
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
                disabled={submitting || analyzing || isRejectedNonGarbage}
              >
                {isRejectedNonGarbage
                  ? "Upload a Valid Garbage Photo to Submit"
                  : submitting
                    ? "Submitting Report..."
                    : "Submit Garbage Report"}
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
                        AI Detected:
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
