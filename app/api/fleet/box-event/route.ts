import { NextRequest, NextResponse } from "next/server";
import { getFleetStore } from "../store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { truckId, boxId, boxCode, eventType, reason, lat, lng } = body;

  const store = getFleetStore();
  const box = store.boxes.find((b) => b.id === boxId || b.code === boxCode);
  const truck = store.trucks.find((t) => t.id === truckId);
  const now = new Date().toISOString();

  if (box) {
    if (eventType === "COLLECTED") {
      box.status = "collected";
      box.fillPercent = 0;
      box.skipReason = undefined;
      box.lastUpdatedAt = now;
      // Resolve any unacknowledged missed alert for this box
      store.alerts = store.alerts.map((a) =>
        a.boxId === box.id ? { ...a, acknowledged: true } : a
      );
    } else if (eventType === "SKIPPED") {
      box.status = "skipped";
      box.skipReason = reason || "Skipped by driver";
      box.lastUpdatedAt = now;
      store.alerts = store.alerts.map((a) =>
        a.boxId === box.id ? { ...a, acknowledged: true } : a
      );
    } else if (eventType === "MISSED_ALERT") {
      if (box.status === "pending") {
        box.status = "missed";
        box.lastUpdatedAt = now;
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
          triggeredAt: now,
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
    event: {
      id: `evt-${Date.now()}`,
      truckId,
      boxId,
      boxCode,
      eventType,
      reason,
      lat,
      lng,
      recordedAt: now,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { alertId } = body;
  const store = getFleetStore();

  const alert = store.alerts.find((a) => a.id === alertId);
  if (!alert) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }

  alert.acknowledged = true;
  return NextResponse.json({ ok: true, alert });
}
