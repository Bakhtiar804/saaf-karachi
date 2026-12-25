import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";

const ALLOWED_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "LOADER",
  "DRIVER",
]);

interface ProofPhoto {
  url: string;
  countAtSnap: number;
  lat?: number | null;
  lng?: number | null;
  note?: string;
  capturedAt: string;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }
    const role = String(token.role || "CITIZEN");
    if (!ALLOWED_ROLES.has(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!prisma) {
      return NextResponse.json(
        { error: "Database connection is not configured." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    const existing = await prisma.dailyBoxCollection.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Collection log not found." },
        { status: 404 }
      );
    }

    const body = await req.json();
    let nextCount = existing.collectedCount;

    if (typeof body?.incrementBy === "number") {
      nextCount = Math.max(0, existing.collectedCount + body.incrementBy);
    } else if (typeof body?.collectedCount === "number") {
      nextCount = Math.max(0, Math.round(body.collectedCount));
    }

    const currentPhotos = Array.isArray(existing.photoUrls)
      ? (existing.photoUrls as unknown as ProofPhoto[])
      : [];

    const nextPhotos: ProofPhoto[] = [...currentPhotos];
    if (typeof body?.newPhotoUrl === "string" && body.newPhotoUrl) {
      nextPhotos.unshift({
        url: body.newPhotoUrl,
        countAtSnap: nextCount,
        lat: typeof body?.lat === "number" ? body.lat : existing.lat,
        lng: typeof body?.lng === "number" ? body.lng : existing.lng,
        note: typeof body?.photoNote === "string" ? body.photoNote : undefined,
        capturedAt: new Date().toISOString(),
      });
    }

    const nextStatus =
      body?.status === "completed" || body?.status === "in_progress"
        ? body.status
        : existing.status;

    const updated = await prisma.dailyBoxCollection.update({
      where: { id },
      data: {
        collectedCount: nextCount,
        photoUrls: JSON.parse(JSON.stringify(nextPhotos)),
        status: nextStatus,
        lat: typeof body?.lat === "number" ? body.lat : existing.lat,
        lng: typeof body?.lng === "number" ? body.lng : existing.lng,
        notes: typeof body?.notes === "string" ? body.notes : existing.notes,
        loaderId: existing.loaderId || String(token.uid || token.sub || ""),
        loaderName:
          existing.loaderName || String(token.name || "Loader"),
      },
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error("PATCH /api/daily-collections/[id] error:", err);
    return NextResponse.json(
      { error: "Could not update collection entry." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = String(token.role || "CITIZEN");
  if (role !== "SUPER_ADMIN" && role !== "ADMIN" && role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!prisma) {
    return NextResponse.json(
      { error: "Database connection is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  await prisma.dailyBoxCollection.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
