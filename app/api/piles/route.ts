import { NextRequest, NextResponse } from "next/server";
import { MOCK_PILES } from "@/lib/mockData";
import { prisma } from "@/lib/prisma";
import { PileReport, RecyclableItem } from "@/lib/types";

declare global {
  var __saafKarachiPiles: PileReport[] | undefined;
}

function getMemoryPiles(): PileReport[] {
  if (!globalThis.__saafKarachiPiles) {
    globalThis.__saafKarachiPiles = [...MOCK_PILES];
  }
  return globalThis.__saafKarachiPiles;
}

export async function GET() {
  if (prisma) {
    try {
      const rows = await prisma.pileReport.findMany({
        orderBy: { reportedAt: "desc" },
        take: 50,
      });
      if (rows.length > 0) {
        const piles: PileReport[] = rows.map((r) => ({
          id: r.id,
          title: r.title,
          description: r.description ?? undefined,
          district: r.district as PileReport["district"],
          lat: r.lat,
          lng: r.lng,
          photoUrl: r.photoUrl,
          afterPhotoUrl: r.afterPhotoUrl ?? undefined,
          status: r.status as PileReport["status"],
          reportedAt: r.reportedAt.toISOString(),
          claimedById: r.claimedById ?? undefined,
          claimedBy: r.claimedName ?? undefined,
          aiAnalysis: r.aiSummary
            ? {
                summary: r.aiSummary,
                recyclableItems:
                  (r.aiRecyclables as unknown as RecyclableItem[]) || [],
                totalEstimatedValuePkr: r.estimatedValuePkr ?? 0,
              }
            : undefined,
        }));
        return NextResponse.json({ piles, source: "neon-postgres" });
      }
    } catch (err) {
      console.error("Prisma GET /api/piles fallback:", err);
    }
  }

  return NextResponse.json({ piles: getMemoryPiles(), source: "memory" });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = body.title || "Reported Garbage Pile";
    const description = body.description || undefined;
    const district = body.district || "South";
    const lat = Number(body.lat) || 24.8607;
    const lng = Number(body.lng) || 67.0011;
    const photoUrl = body.photoUrl || "/window.svg";
    const aiAnalysis = body.aiAnalysis as PileReport["aiAnalysis"] | undefined;

    if (prisma) {
      try {
        const created = await prisma.pileReport.create({
          data: {
            title,
            description,
            district,
            lat,
            lng,
            photoUrl,
            status: "open",
            aiSummary: aiAnalysis?.summary,
            aiRecyclables: aiAnalysis?.recyclableItems
              ? JSON.parse(JSON.stringify(aiAnalysis.recyclableItems))
              : undefined,
            estimatedValuePkr: aiAnalysis?.totalEstimatedValuePkr,
          },
        });
        const pile: PileReport = {
          id: created.id,
          title: created.title,
          description: created.description ?? undefined,
          district: created.district as PileReport["district"],
          lat: created.lat,
          lng: created.lng,
          photoUrl: created.photoUrl,
          status: "open",
          reportedAt: created.reportedAt.toISOString(),
          aiAnalysis,
        };
        return NextResponse.json({ pile, source: "neon-postgres" }, { status: 201 });
      } catch (err) {
        console.error("Prisma POST /api/piles fallback:", err);
      }
    }

    const newPile: PileReport = {
      id: `pile-${Date.now()}`,
      title,
      description,
      district,
      lat,
      lng,
      photoUrl,
      status: "open",
      reportedAt: new Date().toISOString(),
      aiAnalysis,
    };

    getMemoryPiles().unshift(newPile);
    return NextResponse.json({ pile: newPile, source: "memory" }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid pile report payload" },
      { status: 400 }
    );
  }
}
