import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { getFleetStore } from "../store";

const EVENT_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "LOADER",
  "DRIVER",
]);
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
  if (!EVENT_ROLES.has(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { truckId, boxId, boxCode, eventType, reason, lat, lng } = body;
  const now = new Date();

  if (prisma && (boxId || boxCode)) {
    try {
      const dbBox = await prisma.garbageBox.findFirst({
        where: boxId ? { id: boxId } : { code: boxCode },
      });

      if (dbBox) {
        if (eventType === "COLLECTED") {
          await prisma.garbageBox.update({
            where: { id: dbBox.id },
            data: {
              status: "collected",
              fillPercent: 0,
              skipReason: null,
              lastUpdatedAt: now,
            },
          });
          await prisma.missedBoxAlert.updateMany({
            where: { boxId: dbBox.id },
            data: { acknowledged: true },
          });
        } else if (eventType === "SKIPPED") {
          await prisma.garbageBox.update({
            where: { id: dbBox.id },
            data: {
              status: "skipped",
              skipReason: reason || "Skipped by driver",
              lastUpdatedAt: now,
            },
          });
          await prisma.missedBoxAlert.updateMany({
            where: { boxId: dbBox.id },
            data: { acknowledged: true },
          });
        } else if (eventType === "MISSED_ALERT") {
          if (dbBox.status === "pending") {
            await prisma.garbageBox.update({
              where: { id: dbBox.id },
              data: { status: "missed", lastUpdatedAt: now },
            });
          }

          const existing = await prisma.missedBoxAlert.findFirst({
            where: { boxId: dbBox.id, acknowledged: false },
          });

          if (!existing) {
            const dbTruck = truckId
              ? await prisma.truck.findUnique({ where: { id: truckId } })
              : null;
            if (dbTruck) {
              await prisma.truck.update({
                where: { id: dbTruck.id },
                data: { missedAlertsCount: { increment: 1 } },
              });
            }
            await prisma.missedBoxAlert.create({
              data: {
                truckId: truckId || "unknown",
                boxId: dbBox.id,
                boxCode: dbBox.code,
                district: dbBox.district,
                message: `Truck ${dbTruck?.plateNumber || truckId} crossed Box ${dbBox.code} (${dbBox.label}) without marking Collected or Skipped.`,
              },
            });
          }
        }

        const alerts = await prisma.missedBoxAlert.findMany({
          orderBy: { triggeredAt: "desc" },
          take: 50,
        });
        return NextResponse.json({ ok: true, alerts, source: "neon-postgres" });
      }
    } catch (err) {
      console.error("Prisma POST /api/fleet/box-event fallback:", err);
    }
  }

  const store = getFleetStore();
  const box = store.boxes.find((b) => b.id === boxId || b.code === boxCode);
  const truck = store.trucks.find((t) => t.id === truckId);
  const nowIso = now.toISOString();

  if (box) {
    if (eventType === "COLLECTED") {
      box.status = "collected";
      box.fillPercent = 0;
      box.skipReason = undefined;
      box.lastUpdatedAt = nowIso;
      store.alerts = store.alerts.map((a) =>
        a.boxId === box.id ? { ...a, acknowledged: true } : a
      );
    } else if (eventType === "SKIPPED") {
      box.status = "skipped";
      box.skipReason = reason || "Skipped by driver";
      box.lastUpdatedAt = nowIso;
      store.alerts = store.alerts.map((a) =>
        a.boxId === box.id ? { ...a, acknowledged: true } : a
      );
    } else if (eventType === "MISSED_ALERT") {
      if (box.status === "pending") {
        box.status = "missed";
        box.lastUpdatedAt = nowIso;
      }

      const alreadyAlerted = store.alerts.some(
        (a) => a.boxId === box.id && !a.acknowledged
      );

      if (!alreadyAlerted) {
        if (truck) {
          truck.missedAlertsCount += 1;
        }
        store.alerts.unshift({
          id: `alert-${Date.now()}`,
          truckId: truckId || "unknown",
          boxId: box.id,
          boxCode: box.code,
          district: box.district,
          triggeredAt: nowIso,
          message: `Truck ${truck?.plateNumber || truckId} crossed Box ${box.code} (${box.label}) without marking Collected or Skipped.`,
          acknowledged: false,
        });
      }
    }
  }

  return NextResponse.json({
    ok: true,
    box,
    truck,
    alerts: store.alerts,
    source: "memory",
    event: {
      id: `evt-${Date.now()}`,
      truckId,
      boxId,
      boxCode,
      eventType,
      reason,
      lat,
      lng,
      recordedAt: nowIso,
    },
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
  if (!MANAGER_ROLES.has(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { alertId } = body;

  if (prisma && alertId) {
    try {
      const updated = await prisma.missedBoxAlert.update({
        where: { id: alertId },
        data: { acknowledged: true },
      });
      return NextResponse.json({ ok: true, alert: updated, source: "neon-postgres" });
    } catch (err) {
      console.error("Prisma PATCH /api/fleet/box-event fallback:", err);
    }
  }

  const store = getFleetStore();
  const alert = store.alerts.find((a) => a.id === alertId);
  if (!alert) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }

  alert.acknowledged = true;
  return NextResponse.json({ ok: true, alert, source: "memory" });
}
