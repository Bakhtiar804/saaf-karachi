import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PileReport } from "@/lib/types";

declare global {
  var __saafKarachiPiles: PileReport[] | undefined;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const status = (body.status as PileReport["status"]) || "claimed";
  const claimedBy = (body.claimedBy as string | undefined) || "Volunteer";
  const afterPhotoUrl = body.afterPhotoUrl as string | undefined;

  if (prisma) {
    try {
      const updated = await prisma.pileReport.update({
        where: { id },
        data: {
          status,
          claimedName: claimedBy,
          afterPhotoUrl,
        },
      });
      return NextResponse.json({
        id: updated.id,
        status: updated.status,
        claimedBy: updated.claimedName,
        afterPhotoUrl: updated.afterPhotoUrl,
        updatedAt: updated.updatedAt.toISOString(),
        source: "neon-postgres",
      });
    } catch (err) {
      console.error("Prisma PATCH /api/piles/[id] fallback:", err);
    }
  }

  if (globalThis.__saafKarachiPiles) {
    const idx = globalThis.__saafKarachiPiles.findIndex((p) => p.id === id);
    if (idx !== -1) {
      globalThis.__saafKarachiPiles[idx] = {
        ...globalThis.__saafKarachiPiles[idx],
        status,
        claimedBy,
        afterPhotoUrl:
          afterPhotoUrl ?? globalThis.__saafKarachiPiles[idx].afterPhotoUrl,
      };
    }
  }

  return NextResponse.json({
    id,
    status,
    claimedBy,
    afterPhotoUrl,
    updatedAt: new Date().toISOString(),
    source: "memory",
  });
}
