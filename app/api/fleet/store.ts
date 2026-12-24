import { GarbageBox, MissedBoxAlert, Truck } from "@/lib/types";
import {
  DISTRICT_ROUTES,
  DistrictRoute,
  INITIAL_ALERTS,
  INITIAL_BOXES,
  INITIAL_TRUCKS,
} from "@/components/fleet/fleetData";

interface FleetStore {
  trucks: Truck[];
  boxes: GarbageBox[];
  alerts: MissedBoxAlert[];
  routes: DistrictRoute[];
}

declare global {
  var __saafKarachiFleetStore: FleetStore | undefined;
}

function createInitialStore(): FleetStore {
  return {
    trucks: INITIAL_TRUCKS.map((t) => ({ ...t })),
    boxes: INITIAL_BOXES.map((b) => ({ ...b })),
    alerts: INITIAL_ALERTS.map((a) => ({ ...a })),
    routes: DISTRICT_ROUTES.map((r) => ({
      ...r,
      waypoints: r.waypoints.map((w) => ({ ...w })),
    })),
  };
}

export function getFleetStore(): FleetStore {
  if (!globalThis.__saafKarachiFleetStore) {
    globalThis.__saafKarachiFleetStore = createInitialStore();
  }
  return globalThis.__saafKarachiFleetStore;
}

export function resetFleetRoute(truckId: string): FleetStore {
  const store = getFleetStore();
  const truck = store.trucks.find((t) => t.id === truckId);
  if (!truck) return store;

  const route = store.routes.find((r) => r.id === truck.routeId);
  if (route && route.waypoints.length > 0) {
    truck.currentLat = route.waypoints[0].lat;
    truck.currentLng = route.waypoints[0].lng;
  }
  truck.missedAlertsCount = 0;

  store.boxes = store.boxes.map((box) =>
    box.routeId === truck.routeId
      ? {
          ...box,
          status: "pending",
          skipReason: undefined,
          lastUpdatedAt: new Date().toISOString(),
        }
      : box
  );

  store.alerts = store.alerts.filter((a) => a.truckId !== truckId);
  return store;
}
