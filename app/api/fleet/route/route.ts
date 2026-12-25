import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { KarachiDistrict } from "@/lib/types";
import { getFleetStore, resetFleetRoute } from "../store";

const FLEET_VIEW_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "LOADER",
  "DRIVER",
]);

function isAllowedRole(role: string, allowed: Set<string>): boolean {
  return allowed.has(role);
}

export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in first." },
      { status: 401 }
    );
  }
  const role = String(token.role || "CITIZEN");
  if (!isAllowedRole(role, FLEET_VIEW_ROLES)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const store = getFleetStore();
  const truckId = req.nextUrl.searchParams.get("truckId");
  const district = req.nextUrl.searchParams.get("district");

  if (prisma) {
    try {
      const dbTrucks = await prisma.truck.findMany({
        orderBy: { plateNumber: "asc" },
      });
      const dbBoxes = await prisma.garbageBox.findMany({
        orderBy: { code: "asc" },
      });
      const dbAlerts = await prisma.missedBoxAlert.findMany({
        orderBy: { triggeredAt: "desc" },
        take: 50,
      });

      if (dbTrucks.length > 0 || dbBoxes.length > 0) {
        const trucks =
          dbTrucks.length > 0
            ? dbTrucks.map((t) => ({
                id: t.id,
                plateNumber: t.plateNumber,
                driverName: t.driverName,
                district: t.district as KarachiDistrict,
                routeId: t.routeId,
                currentLat: t.currentLat,
                currentLng: t.currentLng,
                status: t.status as "active" | "idle" | "at_hub",
                missedAlertsCount: t.missedAlertsCount,
              }))
            : store.trucks;

        const boxes = dbBoxes.map((b) => ({
          id: b.id,
          code: b.code,
          label: b.label,
          district: b.district as KarachiDistrict,
          routeId: b.routeId,
          lat: b.lat,
          lng: b.lng,
          geofenceRadiusMeters: b.geofenceRadiusMeters,
          fillPercent: b.fillPercent,
          status: b.status as "pending" | "collected" | "skipped" | "missed",
          skipReason: b.skipReason ?? undefined,
          lastUpdatedAt: b.lastUpdatedAt.toISOString(),
        }));

        const alerts = dbAlerts.map((a) => ({
          id: a.id,
          truckId: a.truckId,
          boxId: a.boxId,
          boxCode: a.boxCode,
          district: a.district as KarachiDistrict,
          triggeredAt: a.triggeredAt.toISOString(),
          message: a.message,
          acknowledged: a.acknowledged,
        }));

        if (truckId) {
          const truck = trucks.find((t) => t.id === truckId) || trucks[0];
          const routeBoxes = truck
            ? boxes.filter((b) => b.routeId === truck.routeId)
            : [];
          const route = truck
            ? store.routes.find((r) => r.id === truck.routeId) || null
            : null;
          const truckAlerts = truck
            ? alerts.filter((a) => a.truckId === truck.id)
            : [];

          return NextResponse.json({
            truck,
            boxes: routeBoxes,
            route,
            alerts: truckAlerts,
            trucks,
            source: dbTrucks.length > 0 ? "neon-postgres" : "hybrid-neon-boxes",
          });
        }

        const filterByDistrict =
          district && district.toUpperCase() !== "ALL";
        return NextResponse.json({
          trucks: filterByDistrict
            ? trucks.filter((t) => t.district === district)
            : trucks,
          boxes: filterByDistrict
            ? boxes.filter((b) => b.district === district)
            : boxes,
          alerts: filterByDistrict
            ? alerts.filter((a) => a.district === district)
            : alerts,
          routes: store.routes,
          source: "neon-postgres",
        });
      }
    } catch (err) {
      console.error("Prisma GET /api/fleet/route fallback:", err);
    }
  }

  // Single-truck route query (used by Driver Portal)
  if (truckId) {
    const truck =
      store.trucks.find((t) => t.id === truckId) || store.trucks[0];
    const boxes = store.boxes.filter((b) => b.routeId === truck.routeId);
    const route = store.routes.find((r) => r.id === truck.routeId) || null;
    const alerts = store.alerts.filter((a) => a.truckId === truck.id);

    return NextResponse.json({
      truck,
      boxes,
      route,
      alerts,
      trucks: store.trucks,
      source: "memory",
    });
  }

  // District / Command query (used by Fleet Command)
  const filterByDistrict = district && district.toUpperCase() !== "ALL";
  const trucks = filterByDistrict
    ? store.trucks.filter((t) => t.district === district)
    : store.trucks;
  const boxes = filterByDistrict
    ? store.boxes.filter((b) => b.district === district)
    : store.boxes;
  const alerts = filterByDistrict
    ? store.alerts.filter((a) => a.district === district)
    : store.alerts;

  return NextResponse.json({
    trucks,
    boxes,
    alerts,
    routes: store.routes,
    source: "memory",
  });
}

export async function PATCH(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in first." },
      { status: 401 }
    );
  }
  const role = String(token.role || "CITIZEN");
  if (!isAllowedRole(role, FLEET_VIEW_ROLES)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { truckId, lat, lng, status, action } = body;

  if (action === "reset" && truckId) {
    if (prisma) {
      try {
        const dbTruck = await prisma.truck.findUnique({ where: { id: truckId } });
        if (dbTruck) {
          const store = getFleetStore();
          const route = store.routes.find((r) => r.id === dbTruck.routeId);
          const start = route?.waypoints[0];
          await prisma.truck.update({
            where: { id: truckId },
            data: {
              ...(start ? { currentLat: start.lat, currentLng: start.lng } : {}),
              missedAlertsCount: 0,
            },
          });
          await prisma.garbageBox.updateMany({
            where: { routeId: dbTruck.routeId },
            data: {
              status: "pending",
              skipReason: null,
              lastUpdatedAt: new Date(),
            },
          });
          await prisma.missedBoxAlert.deleteMany({ where: { truckId } });
        }
      } catch (err) {
        console.error("Prisma PATCH reset /api/fleet/route fallback:", err);
      }
    }

    const updated = resetFleetRoute(truckId);
    const truck = updated.trucks.find((t) => t.id === truckId);
    const boxes = truck
      ? updated.boxes.filter((b) => b.routeId === truck.routeId)
      : [];
    return NextResponse.json({ ok: true, truck, boxes, alerts: [] });
  }

  if (prisma && truckId) {
    try {
      const updatedTruck = await prisma.truck.update({
        where: { id: truckId },
        data: {
          ...(typeof lat === "number" ? { currentLat: lat } : {}),
          ...(typeof lng === "number" ? { currentLng: lng } : {}),
          ...(status ? { status } : {}),
        },
      });
      return NextResponse.json({ ok: true, truck: updatedTruck, source: "neon-postgres" });
    } catch (err) {
      console.error("Prisma PATCH /api/fleet/route fallback:", err);
    }
  }

  const store = getFleetStore();
  const truck = store.trucks.find((t) => t.id === truckId);
  if (!truck) {
    return NextResponse.json({ error: "Truck not found" }, { status: 404 });
  }

  if (typeof lat === "number") truck.currentLat = lat;
  if (typeof lng === "number") truck.currentLng = lng;
  if (status) truck.status = status;

  return NextResponse.json({ ok: true, truck, source: "memory" });
}
