import { NextRequest, NextResponse } from "next/server";
import { getFleetStore, resetFleetRoute } from "../store";

export async function GET(req: NextRequest) {
  const store = getFleetStore();
  const truckId = req.nextUrl.searchParams.get("truckId");
  const district = req.nextUrl.searchParams.get("district");

  // Single-truck route query (used by Driver Portal)
  if (truckId) {
    const truck =
      store.trucks.find((t) => t.id === truckId) || store.trucks[0];
    const boxes = store.boxes.filter((b) => b.routeId === truck.routeId);
    const route = store.routes.find((r) => r.id === truck.routeId) || null;
    const alerts = store.alerts.filter((a) => a.truckId === truck.id);

    return NextResponse.json({
      truck,
      boxes,
      route,
      alerts,
      trucks: store.trucks,
    });
  }

  // District / Command query (used by Fleet Command)
  const filterByDistrict = district && district !== "All";
  const trucks = filterByDistrict
    ? store.trucks.filter((t) => t.district === district)
    : store.trucks;
  const boxes = filterByDistrict
    ? store.boxes.filter((b) => b.district === district)
    : store.boxes;
  const alerts = filterByDistrict
    ? store.alerts.filter((a) => a.district === district)
    : store.alerts;

  return NextResponse.json({
    trucks,
    boxes,
    alerts,
    routes: store.routes,
  });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { truckId, lat, lng, status, action } = body;

  if (action === "reset" && truckId) {
    const updated = resetFleetRoute(truckId);
    const truck = updated.trucks.find((t) => t.id === truckId);
    const boxes = truck
      ? updated.boxes.filter((b) => b.routeId === truck.routeId)
      : [];
    return NextResponse.json({ ok: true, truck, boxes, alerts: [] });
  }

  const store = getFleetStore();
  const truck = store.trucks.find((t) => t.id === truckId);
  if (!truck) {
    return NextResponse.json({ error: "Truck not found" }, { status: 404 });
  }

  if (typeof lat === "number") truck.currentLat = lat;
  if (typeof lng === "number") truck.currentLng = lng;
  if (status) truck.status = status;

  return NextResponse.json({ ok: true, truck });
}
