import { NextRequest, NextResponse } from "next/server";
import { getFleetStore } from "../store";
import { KarachiDistrict } from "@/lib/types";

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

  const newBox = {
    id: `box-${Date.now()}`,
    code: code.trim().toUpperCase(),
    label: label.trim(),
    district,
    routeId: matchedRoute.id,
    lat: Number(lat) || matchedRoute.waypoints[1]?.lat || 24.86,
    lng: Number(lng) || matchedRoute.waypoints[1]?.lng || 67.03,
    geofenceRadiusMeters: Number(geofenceRadiusMeters) || 80,
    fillPercent: Number(fillPercent) || 75,
    status: "pending" as const,
    lastUpdatedAt: new Date().toISOString(),
  };

  store.boxes.push(newBox);
  return NextResponse.json({ ok: true, box: newBox }, { status: 201 });
}
