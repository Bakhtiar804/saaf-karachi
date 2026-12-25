import { Linking, Platform } from 'react-native';

const EARTH_RADIUS_METERS = 6371000;

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function detectKarachiDistrict(lat: number, lng: number): string {
  if (lat < 24.87 && lng < 67.06 && lng >= 66.98) return 'Karachi South';
  if (lat < 24.87 && lng >= 67.06 && lng < 67.18) return 'Korangi';
  if (lat >= 24.87 && lat < 24.94 && lng >= 67.04 && lng < 67.16) return 'Karachi East';
  if (lat >= 24.91 && lng >= 67.01 && lng < 67.09) return 'Karachi Central';
  if (lng < 66.98 && lat >= 24.85) return 'Karachi West';
  if (lng < 66.98 && lat < 24.85) return 'Keamari';
  if (lng >= 67.16) return 'Malir';
  return 'Karachi South';
}

/**
 * Free reverse geocoding (OpenStreetMap Nominatim) to convert GPS coords
 * into real Karachi street/suburb names without needing Google Maps API keys.
 */
export async function reverseGeocodeCoords(
  lat: number,
  lng: number
): Promise<{ address: string; district: string }> {
  const fallbackDistrict = detectKarachiDistrict(lat, lng);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'SaafKarachiApp/1.0' },
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const neighbourhood =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.road ||
        data.name ||
        'Karachi';
      return {
        address: `${neighbourhood}, ${addr.city || 'Karachi'}`,
        district: fallbackDistrict,
      };
    }
  } catch {
    // offline or network timeout
  }
  return {
    address: `${fallbackDistrict}, Karachi`,
    district: fallbackDistrict,
  };
}

export async function openGoogleMapsNavigation(
  lat: number,
  lng: number,
  label?: string
): Promise<void> {
  const encodedLabel = encodeURIComponent(label || 'Destination');
  const url = Platform.select({
    ios: `maps://app?daddr=${lat},${lng}&q=${encodedLabel}`,
    android: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  });
  if (url) {
    await Linking.openURL(url);
  }
}
