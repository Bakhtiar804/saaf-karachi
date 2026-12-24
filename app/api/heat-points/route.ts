import { NextRequest, NextResponse } from "next/server";
import { MOCK_HEAT_POINTS } from "@/lib/mockData";

export async function GET() {
  return NextResponse.json({
    heatAlert: {
      temperatureC: 42,
      feelsLikeC: 46,
      level: "EXTREME",
      message: "Extreme Heat Warning in Karachi — stay hydrated & use shade points.",
    },
    points: MOCK_HEAT_POINTS,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  return NextResponse.json(
    {
      point: {
        id: `hp-${Date.now()}`,
        name: body.name || "Community Sabeel",
        type: body.type || "water",
        district: body.district || "South",
        lat: Number(body.lat) || 24.8607,
        lng: Number(body.lng) || 67.0011,
        address: body.address || "Karachi",
        verified: false,
      },
    },
    { status: 201 }
  );
}
