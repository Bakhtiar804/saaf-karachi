import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeGarbageWithGemini,
  PileRecord,
  saafStore,
  uploadImageToCloudinary,
} from '@/lib/saaf-store';

export async function GET(req: NextRequest) {
  const district = req.nextUrl.searchParams.get('district');
  const piles = district
    ? saafStore.piles.filter(
        (p) => p.district.toLowerCase() === district.toLowerCase()
      )
    : saafStore.piles;

  return NextResponse.json({ piles });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, district, lat, lng, photoBase64, reportedBy } = body;

    if (!photoBase64 || lat === undefined || lng === undefined) {
      return NextResponse.json(
        { error: 'photoBase64, lat, and lng are required' },
        { status: 400 }
      );
    }

    const [photoUrl, ai] = await Promise.all([
      uploadImageToCloudinary(photoBase64),
      analyzeGarbageWithGemini(photoBase64),
    ]);

    const newPile: PileRecord = {
      id: `pile-${Date.now()}`,
      title: title || `Garbage Pile (${district || 'Karachi'})`,
      district: district || 'Karachi South',
      lat: Number(lat),
      lng: Number(lng),
      photoUrl,
      status: 'OPEN',
      recyclables: ai.recyclables,
      estValuePkr: ai.estValuePkr,
      aiSummary: ai.aiSummary,
      reportedBy: reportedBy || 'Citizen',
      civicPointsAwarded: 0,
      createdAt: new Date().toISOString(),
    };

    saafStore.piles.unshift(newPile);
    return NextResponse.json({ pile: newPile }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create pile' },
      { status: 500 }
    );
  }
}
