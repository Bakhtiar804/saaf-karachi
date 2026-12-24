import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { KarachiDistrict } from "@/lib/types";
import { getFleetStore } from "../store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    code,
    label,
    district,
    routeId,
    lat,
    lng,
    geofenceRadiusMeters = 80,
    fillPercent = 75,
  } = body as {
    code: string;
    label: string;
    district: KarachiDistrict;
    routeId?: string;
    lat: number;
    lng: number;
    geofenceRadiusMeters?: number;
    fillPercent?: number;
  };

  if (!code || !label || !district) {
    return NextResponse.json(
      { error: "code, label, and district are required" },
      { status: 400 }
    );
  }

  const store = getFleetStore();
  const matchedRoute =
    store.routes.find((r) => r.id === routeId) ||
    store.routes.find((r) => r.district === district) ||
    store.routes[0];

  const normalizedCode = code.trim().toUpperCase();
  const resolvedLat = Number(lat) || matchedRoute.waypoints[1]?.lat || 24.86;
  const resolvedLng = Number(lng) || matchedRoute.waypoints[1]?.lng || 67.03;

  if (prisma) {
    try {
      const created = await prisma.garbageBox.create({
        data: {
          code: normalizedCode,
          label: label.trim(),
          district,
          routeId: matchedRoute.id,
          lat: resolvedLat,
          lng: resolvedLng,
          geofenceRadiusMeters: Number(geofenceRadiusMeters) || 80,
          fillPercent: Number(fillPercent) || 75,
          status: "pending",
        },
      });
      return NextResponse.json(
        { ok: true, box: created, source: "neon-postgres" },
        { status: 201 }
      );
    } catch (err) {
      console.error("Prisma POST /api/fleet/boxes fallback:", err);
    }
  }

  const newBox = {
    id: `box-${Date.now()}`,
    code: normalizedCode,
    label: label.trim(),
    district,
    routeId: matchedRoute.id,
    lat: resolvedLat,
    lng: resolvedLng,
    geofenceRadiusMeters: Number(geofenceRadiusMeters) || 80,
    fillPercent: Number(fillPercent) || 75,
    status: "pending" as const,
    lastUpdatedAt: new Date().toISOString(),
  };

  store.boxes.push(newBox);
  return NextResponse.json({ ok: true, box: newBox, source: "memory" }, { status: 201 });
}
