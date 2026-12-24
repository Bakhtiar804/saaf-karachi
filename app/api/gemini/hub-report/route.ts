import { NextRequest, NextResponse } from "next/server";
import { MOCK_HUB_BATCH } from "@/lib/mockData";

/**
 * OWNER: Person 3
 * Plug in @google/genai + process.env.GEMINI_API_KEY here to generate the full Hub Waste-to-Value report.
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const incomingTons = Number(body?.incomingTons) || 10;
  const scale = incomingTons / 10;

  return NextResponse.json({
    batch: {
      ...MOCK_HUB_BATCH,
      id: `batch-${Date.now()}`,
      incomingTons,
      totalProjectedRevenuePkr: Math.round(
        MOCK_HUB_BATCH.totalProjectedRevenuePkr * scale
      ),
      scenarios: MOCK_HUB_BATCH.scenarios.map((s) => ({
        ...s,
        tons: Number((s.tons * scale).toFixed(2)),
        estimatedRevenuePkr: Math.round(s.estimatedRevenuePkr * scale),
      })),
    },
  });
}
