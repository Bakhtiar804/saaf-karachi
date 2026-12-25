import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { KarachiDistrict, PileReport } from "@/lib/types";
import { getFleetStore } from "../store";

declare global {
  var __saafKarachiPiles: PileReport[] | undefined;
}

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
    pileId,
    assignedLoaderId,
    assignedLoaderName,
  } = body as {
    code?: string;
    label: string;
    district: KarachiDistrict;
    routeId?: string;
    lat?: number;
    lng?: number;
    geofenceRadiusMeters?: number;
    fillPercent?: number;
    pileId?: string;
    assignedLoaderId?: string;
    assignedLoaderName?: string;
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
      // If assigned from a citizen report, update the pile status & assigned loader in DB
      if (pileId && assignedLoaderName) {
        await prisma.pileReport
          .update({
            where: { id: pileId },
            data: {
              status: "claimed",
              claimedById: assignedLoaderId || null,
              claimedName: assignedLoaderName,
            },
          })
          .catch((e) => console.error("Pile assign update skipped:", e));
      }

      // Avoid creating duplicate pending stops when reassigning the same report
      const existingBox = await prisma.garbageBox.findFirst({
        where: {
          label: label.trim(),
          district,
          status: "pending",
        },
      });

      const savedBox = existingBox
        ? await prisma.garbageBox.update({
            where: { id: existingBox.id },
            data: {
              routeId: matchedRoute.id,
              lat: resolvedLat,
              lng: resolvedLng,
              geofenceRadiusMeters: Number(geofenceRadiusMeters) || 80,
              fillPercent: Number(fillPercent) || 75,
              lastUpdatedAt: new Date(),
            },
          })
        : await prisma.garbageBox.create({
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
        {
          ok: true,
          box: savedBox,
          assignedLoaderName: assignedLoaderName || null,
          source: "neon-postgres",
        },
        { status: existingBox ? 200 : 201 }
      );
    } catch (err) {
      console.error("Prisma POST /api/fleet/boxes fallback:", err);
    }
  }

  // Fallback in-memory sync for citizen pile assignment
  if (pileId && assignedLoaderName && globalThis.__saafKarachiPiles) {
    const idx = globalThis.__saafKarachiPiles.findIndex((p) => p.id === pileId);
    if (idx !== -1) {
      globalThis.__saafKarachiPiles[idx] = {
        ...globalThis.__saafKarachiPiles[idx],
        status: "claimed",
        claimedBy: assignedLoaderName,
      };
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
