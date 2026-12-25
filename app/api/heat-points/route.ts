import { NextRequest, NextResponse } from 'next/server';
import { saafStore } from '@/lib/saaf-store';

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function GET(req: NextRequest) {
  const district = req.nextUrl.searchParams.get('district') || 'Karachi South';
  const latParam = req.nextUrl.searchParams.get('lat');
  const lngParam = req.nextUrl.searchParams.get('lng');
  const lat = latParam ? Number(latParam) : 24.8607;
  const lng = lngParam ? Number(lngParam) : 67.0011;

  let tempC = 37;
  let heatIndexC = 42;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature`,
      { signal: controller.signal, cache: 'no-store' }
    );
    clearTimeout(timer);
    if (weatherRes.ok) {
      const weatherJson = await weatherRes.json();
      if (typeof weatherJson?.current?.temperature_2m === 'number') {
        tempC = Math.round(weatherJson.current.temperature_2m);
      }
      if (typeof weatherJson?.current?.apparent_temperature === 'number') {
        heatIndexC = Math.round(weatherJson.current.apparent_temperature);
      }
    }
  } catch {
    // Use Karachi heatwave fallback if offline
  }

  const level: 'NORMAL' | 'HIGH' | 'EXTREME' =
    heatIndexC >= 41 ? 'EXTREME' : heatIndexC >= 35 ? 'HIGH' : 'NORMAL';

  const advisory =
    level === 'EXTREME'
      ? 'Extreme Heatwave Advisory: Drink water at nearby Sabeels and avoid direct sun 12 PM – 4 PM.'
      : level === 'HIGH'
      ? 'High Heat Advisory: Stay hydrated and use shaded mosques, parks, or cooling shelters.'
      : 'Moderate Karachi Weather: Nearest Sabeels & shaded shelters are mapped below.';

  const points = [...saafStore.heatPoints].sort(
    (a, b) =>
      haversineMeters(lat, lng, a.lat, a.lng) -
      haversineMeters(lat, lng, b.lat, b.lng)
  );

  return NextResponse.json({
    alert: {
      tempC,
      heatIndexC,
      level,
      advisory,
      district,
      updatedAt: new Date().toISOString(),
    },
    points,
  });
}
