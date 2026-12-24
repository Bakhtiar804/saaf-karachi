"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Camera, Check, RotateCcw, SwitchCamera, X } from "lucide-react";

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (jpegDataUrl: string) => void;
}

export default function CameraCaptureModal({
  open,
  onClose,
  onCapture,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [capturedUrl, setCapturedUrl] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [starting, setStarting] = useState<boolean>(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setError("");
      setStarting(true);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setError(
          "Camera is not available in this browser. Please use Upload Photo instead."
        );
        setStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === "NotAllowedError"
            ? "Camera permission denied. Please allow camera access in your browser settings or use Upload Photo."
            : "Could not open camera on this device. Please use Upload Photo instead.";
        setError(msg);
      } finally {
        setStarting(false);
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCapturedUrl("");
      setError("");
      return;
    }

    if (!capturedUrl) {
      startCamera(facingMode);
    }

    return () => {
      stopCamera();
    };
  }, [open, facingMode, capturedUrl, startCamera, stopCamera]);

  function handleSnap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stopCamera();
    setCapturedUrl(jpegDataUrl);
  }

  function handleRetake() {
    setCapturedUrl("");
  }

  function handleUsePhoto() {
    if (!capturedUrl) return;
    onCapture(capturedUrl);
    onClose();
  }

  function handleFlip() {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Take garbage pile photo"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-[var(--sk-radius-lg)] border border-[var(--sk-border)] bg-[var(--sk-surface)] shadow-[var(--sk-shadow-lg)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--sk-border)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-[var(--sk-primary)]" />
            <span className="text-sm font-bold text-[var(--sk-forest)]">
              Take Garbage Pile Photo
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[var(--sk-text-secondary)] hover:bg-[var(--sk-surface-muted)]"
            aria-label="Close camera"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Viewport */}
        <div className="relative aspect-video bg-[var(--sk-forest)]">
          {error ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-white/90">
              <Camera className="mb-3 h-10 w-10 text-white/50" />
              <p>{error}</p>
            </div>
          ) : capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Captured preview"
              className="h-full w-full object-contain"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-medium text-white">
                  Opening camera...
                </div>
              )}
            </>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--sk-surface)] px-4 py-3">
          {capturedUrl ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRetake}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake
              </Button>
              <Button type="button" size="sm" onClick={handleUsePhoto}>
                <Check className="h-3.5 w-3.5" />
                Use Photo &amp; Scan AI
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleFlip}
                disabled={Boolean(error)}
              >
                <SwitchCamera className="h-3.5 w-3.5" />
                Flip Camera
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSnap}
                disabled={Boolean(error) || starting}
              >
                <Camera className="h-3.5 w-3.5" />
                Capture Photo
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
