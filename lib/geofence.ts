import { GarbageBox } from "./types";

/**
 * Haversine distance between two GPS coordinates in meters.
 */
export function getDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // Earth radius in meters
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
  return R * c;
}

/**
 * Checks whether a truck crossed a garbage box's geofence without collecting/skipping it.
 * - wasInsideGeofence: true if truck was previously within box.geofenceRadiusMeters
 * - currentLat/Lng: truck's latest GPS position
 */
export function checkMissedBox(
  box: GarbageBox,
  wasInsideGeofence: boolean,
  currentLat: number,
  currentLng: number
): boolean {
  if (box.status === "collected" || box.status === "skipped") {
    return false;
  }
  const dist = getDistanceMeters(currentLat, currentLng, box.lat, box.lng);
  const exitThreshold = box.geofenceRadiusMeters * 1.5;
  return wasInsideGeofence && dist > exitThreshold;
}
