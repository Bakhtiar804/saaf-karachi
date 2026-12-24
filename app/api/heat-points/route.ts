import { NextRequest, NextResponse } from "next/server";
import { MOCK_HEAT_POINTS } from "@/lib/mockData";
import { prisma } from "@/lib/prisma";
import { HeatPoint } from "@/lib/types";

declare global {
  var __saafKarachiHeatPoints: HeatPoint[] | undefined;
}

function getMemoryHeatPoints(): HeatPoint[] {
  if (!globalThis.__saafKarachiHeatPoints) {
    globalThis.__saafKarachiHeatPoints = [...MOCK_HEAT_POINTS];
  }
  return globalThis.__saafKarachiHeatPoints;
}

export async function GET() {
  const heatAlert = {
    temperatureC: 42,
    feelsLikeC: 46,
    level: "EXTREME",
    message:
      "Extreme Heat Warning in Karachi — stay hydrated, avoid peak 12 PM – 4 PM sun, and use nearby Sabeel & Shade points.",
  };

  if (prisma) {
    try {
      const rows = await prisma.heatPoint.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      if (rows.length > 0) {
        return NextResponse.json({
          heatAlert,
          points: rows,
          source: "neon-postgres",
        });
      }
    } catch (err) {
      console.error("Prisma GET /api/heat-points fallback:", err);
    }
  }

  return NextResponse.json({
    heatAlert,
    points: getMemoryHeatPoints(),
    source: "memory",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = body.name || "Community Sabeel";
    const type = (body.type as HeatPoint["type"]) || "water";
    const district = body.district || "South";
    const lat = Number(body.lat) || 24.8607;
    const lng = Number(body.lng) || 67.0011;
    const address = body.address || "Karachi";

    if (prisma) {
      try {
        const created = await prisma.heatPoint.create({
          data: { name, type, district, lat, lng, address, verified: false },
        });
        return NextResponse.json(
          { point: created, source: "neon-postgres" },
          { status: 201 }
        );
      } catch (err) {
        console.error("Prisma POST /api/heat-points fallback:", err);
      }
    }

    const point: HeatPoint = {
      id: `hp-${Date.now()}`,
      name,
      type,
      district,
      lat,
      lng,
      address,
      verified: false,
    };
    getMemoryHeatPoints().unshift(point);
    return NextResponse.json({ point, source: "memory" }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid heat point payload" },
      { status: 400 }
    );
  }
}
