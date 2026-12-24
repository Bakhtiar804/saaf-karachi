import { NextRequest, NextResponse } from "next/server";
import { MOCK_BOXES, MOCK_TRUCKS } from "@/lib/mockData";

export async function GET(req: NextRequest) {
  const truckId = req.nextUrl.searchParams.get("truckId");
  const truck = truckId
    ? MOCK_TRUCKS.find((t) => t.id === truckId) || MOCK_TRUCKS[0]
    : MOCK_TRUCKS[0];

  const boxes = MOCK_BOXES.filter((b) => b.routeId === truck.routeId);
  return NextResponse.json({ truck, boxes });
}
