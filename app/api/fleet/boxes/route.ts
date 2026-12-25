import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { KarachiDistrict } from "@/lib/types";
import { getFleetStore } from "../store";

const MANAGER_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "MANAGER"]);

export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in first." },
      { status: 401 }
    );
  }
  const role = String(token.role || "CITIZEN");
  if (!MANAGER_ROLES.has(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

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
    code?: string;
    label: string;
    district: KarachiDistrict;
    routeId?: string;
    lat?: number;
    lng?: number;
    geofenceRadiusMeters?: number;
    fillPercent?: number;
  };

  if (!label || !district) {
    return NextResponse.json(
      { error: "label and district are required" },
      { status: 400 }
    );
  }

  const store = getFleetStore();
  const matchedRoute =
    store.routes.find((r) => r.id === routeId) ||
    store.routes.find((r) => r.district === district) ||
    store.routes[0];

  const districtInitial = district.slice(0, 1).toUpperCase();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const normalizedCode = code?.trim()
    ? code.trim().toUpperCase()
    : `PIN-${districtInitial}-${randomSuffix}`;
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
