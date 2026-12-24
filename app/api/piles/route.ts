import { NextRequest, NextResponse } from "next/server";
import { MOCK_PILES } from "@/lib/mockData";
import { PileReport } from "@/lib/types";

// In-memory store for hackathon demo; replace with Supabase/Postgres in Phase 2
const pilesStore: PileReport[] = [...MOCK_PILES];

export async function GET() {
  return NextResponse.json({ piles: pilesStore });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const newPile: PileReport = {
      id: `pile-${Date.now()}`,
      title: body.title || "Reported Garbage Pile",
      description: body.description,
      district: body.district || "South",
      lat: Number(body.lat) || 24.8607,
      lng: Number(body.lng) || 67.0011,
      photoUrl: body.photoUrl || "/window.svg",
      status: "open",
      reportedAt: new Date().toISOString(),
      aiAnalysis: body.aiAnalysis ?? {
        summary: "AI scan pending or simulated: Plastic & Organic detected.",
        totalEstimatedValuePkr: 3500,
        recyclableItems: [
          {
            material: "Mixed Plastic",
            estimatedPercent: 40,
            recyclable: true,
            suggestedConversion: "Mechanical Recycling",
            estimatedValuePkr: 2500,
          },
          {
            material: "Organic Waste",
            estimatedPercent: 45,
            recyclable: true,
            suggestedConversion: "Compost / Biogas",
            estimatedValuePkr: 1000,
          },
        ],
      },
    };

    pilesStore.unshift(newPile);
    return NextResponse.json({ pile: newPile }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid pile report payload" },
      { status: 400 }
    );
  }
}
