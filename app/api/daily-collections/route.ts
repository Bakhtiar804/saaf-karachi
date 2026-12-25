import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import { KARACHI_DISTRICTS } from "@/lib/types";

const ALLOWED_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "LOADER",
  "DRIVER",
]);

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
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

  const date = req.nextUrl.searchParams.get("date") || getTodayDateString();
  const district = req.nextUrl.searchParams.get("district");
  const isManagerOrAdmin =
    role === "SUPER_ADMIN" || role === "ADMIN" || role === "MANAGER";
  const userDistrict = String(token.district || "");
  const userId = String(token.uid || token.sub || "");

  const whereClause: {
    collectionDate?: string;
    district?: string;
    OR?: Array<{ loaderId?: string; district?: string }>;
  } = {};

  if (date !== "all") {
    whereClause.collectionDate = date;
  }

  if (isManagerOrAdmin) {
    if (district && district !== "All" && district !== "ALL") {
      whereClause.district = district;
    }
  } else {
    // Loaders see roads assigned directly to them OR in their assigned district
    whereClause.OR = [
      ...(userId ? [{ loaderId: userId }] : []),
      ...(userDistrict && userDistrict !== "ALL"
        ? [{ district: userDistrict }]
        : []),
    ];
  }

  const items = await prisma.dailyBoxCollection.findMany({
    where: whereClause,
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
  });

  const totalCollected = items.reduce((s, i) => s + i.collectedCount, 0);
  const totalTarget = items.reduce((s, i) => s + i.targetBoxes, 0);
  const totalPhotos = items.reduce(
    (s, i) => s + (Array.isArray(i.photoUrls) ? i.photoUrls.length : 0),
    0
  );
  const completedRoads = items.filter((i) => i.status === "completed").length;

  return NextResponse.json({
    items,
    summary: {
      totalCollected,
      totalTarget,
      totalRoads: items.length,
      completedRoads,
      totalPhotos,
      completionPercent:
        totalTarget > 0
          ? Math.min(100, Math.round((totalCollected / totalTarget) * 100))
          : 0,
    },
    date,
  });
}

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const roadName = String(body?.roadName || "").trim();
    const rawDistrict = String(
      body?.district ||
        (token.district && token.district !== "ALL" ? token.district : "South")
    );
    const district = KARACHI_DISTRICTS.includes(
      rawDistrict as (typeof KARACHI_DISTRICTS)[number]
    )
      ? rawDistrict
      : "South";

    if (roadName.length < 2) {
      return NextResponse.json(
        { error: "Please enter a road or area name." },
        { status: 400 }
      );
    }

    const targetBoxes = Math.max(1, Number(body?.targetBoxes) || 10);
    const collectedCount = Math.max(0, Number(body?.collectedCount) || 0);
    const collectionDate =
      typeof body?.collectionDate === "string" && body.collectionDate
        ? body.collectionDate
        : getTodayDateString();
    const notes =
      typeof body?.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;
    const lat = typeof body?.lat === "number" ? body.lat : null;
    const lng = typeof body?.lng === "number" ? body.lng : null;

    const loaderId =
      typeof body?.loaderId === "string" && body.loaderId
        ? body.loaderId
        : role === "LOADER" || role === "DRIVER"
          ? String(token.uid || token.sub || "")
          : null;
    const loaderName =
      typeof body?.loaderName === "string" && body.loaderName
        ? body.loaderName
        : role === "LOADER" || role === "DRIVER"
          ? String(token.name || "Loader")
          : null;

    const initialPhotos =
      typeof body?.photoUrl === "string" && body.photoUrl
        ? [
            {
              url: body.photoUrl,
              countAtSnap: collectedCount,
              lat,
              lng,
              note: notes || undefined,
              capturedAt: new Date().toISOString(),
            },
          ]
        : [];

    const created = await prisma.dailyBoxCollection.create({
      data: {
        district,
        roadName,
        targetBoxes,
        collectedCount,
        photoUrls: initialPhotos,
        notes,
        lat,
        lng,
        status:
          collectedCount >= targetBoxes && collectedCount > 0
            ? "completed"
            : "in_progress",
        collectionDate,
        loaderId,
        loaderName,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/daily-collections error:", err);
    return NextResponse.json(
      { error: "Could not create daily road collection entry." },
      { status: 500 }
    );
  }
}
