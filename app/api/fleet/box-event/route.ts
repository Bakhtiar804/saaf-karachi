import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { truckId, boxId, boxCode, eventType, reason, lat, lng } = body;

  return NextResponse.json({
    ok: true,
    event: {
      id: `evt-${Date.now()}`,
      truckId,
      boxId,
      boxCode,
      eventType, // "COLLECTED" | "SKIPPED" | "MISSED_ALERT"
      reason,
      lat,
      lng,
      recordedAt: new Date().toISOString(),
    },
  });
}
