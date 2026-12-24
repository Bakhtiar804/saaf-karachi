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
  return Math.round(R * c);
}

/**
 * Checks whether a truck is currently inside a garbage box's geofence radius.
 */
export function isInsideGeofence(
  box: GarbageBox,
  currentLat: number,
  currentLng: number
): boolean {
  const dist = getDistanceMeters(currentLat, currentLng, box.lat, box.lng);
  return dist <= box.geofenceRadiusMeters;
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

/**
 * Linearly interpolates a GPS position along a list of waypoints for route simulation.
 * progressPercent: 0 to 100
 */
export function interpolateRoutePosition(
  waypoints: Array<{ lat: number; lng: number }>,
  progressPercent: number
): { lat: number; lng: number } {
  if (waypoints.length === 0) {
    return { lat: 24.8607, lng: 67.0011 }; // Karachi center fallback
  }
  if (waypoints.length === 1 || progressPercent <= 0) {
    return waypoints[0];
  }
  if (progressPercent >= 100) {
    return waypoints[waypoints.length - 1];
  }

  const totalSegments = waypoints.length - 1;
  const scaled = (progressPercent / 100) * totalSegments;
  const segmentIndex = Math.min(Math.floor(scaled), totalSegments - 1);
  const segmentT = scaled - segmentIndex;

  const start = waypoints[segmentIndex];
  const end = waypoints[segmentIndex + 1];

  return {
    lat: start.lat + (end.lat - start.lat) * segmentT,
    lng: start.lng + (end.lng - start.lng) * segmentT,
  };
}
