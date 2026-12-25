import { NextRequest, NextResponse } from 'next/server';
import { saafStore } from '@/lib/saaf-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { truckId, boxId, boxCode, eventType, reason, lat, lng, timestamp } = body;

    if (!truckId || !boxId || !eventType) {
      return NextResponse.json(
        { error: 'truckId, boxId, and eventType are required' },
        { status: 400 }
      );
    }

    const box = saafStore.boxes.find((b) => b.id === boxId || b.code === boxCode);
    if (box) {
      if (eventType === 'COLLECTED') {
        box.status = 'COLLECTED';
        box.skipReason = null;
      } else if (eventType === 'SKIPPED') {
        box.status = 'SKIPPED';
        box.skipReason = reason || 'Skipped by driver';
      } else if (eventType === 'MISSED_ALERT') {
        box.status = 'MISSED';
        box.skipReason = reason || 'Geofence exited without collection';
      }
      box.updatedAt = new Date().toISOString();
    }

    saafStore.boxEvents.unshift({
      id: `evt-${Date.now()}`,
      truckId,
      boxId,
      boxCode,
      eventType,
      reason,
      lat,
      lng,
      timestamp: timestamp || new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, box });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to log box event' },
      { status: 500 }
    );
  }
}
