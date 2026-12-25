import { NextRequest, NextResponse } from 'next/server';
import { saafStore } from '@/lib/saaf-store';

export async function GET(req: NextRequest) {
  const truckId = req.nextUrl.searchParams.get('truckId') || 'KHI-TRK-04';
  const district = req.nextUrl.searchParams.get('district') || 'Karachi South';

  const matching = saafStore.boxes.filter(
    (b) =>
      b.truckId.toLowerCase() === truckId.toLowerCase() ||
      b.district.toLowerCase() === district.toLowerCase()
  );

  return NextResponse.json({
    truckId,
    driverName: 'Assigned Driver',
    district,
    geofenceRadiusMeters: 75,
    boxes: matching.length > 0 ? matching : saafStore.boxes,
  });
}
