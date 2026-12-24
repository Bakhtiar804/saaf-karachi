"use client";

import { GarbageBox, PileReport, Truck } from "@/lib/types";
import { DistrictRoute } from "./fleetData";

interface KarachiFleetMapProps {
  trucks: Truck[];
  boxes: GarbageBox[];
  routes: DistrictRoute[];
  piles?: PileReport[];
  selectedBoxId?: string | null;
  onSelectBox?: (box: GarbageBox) => void;
  onSelectTruck?: (truck: Truck) => void;
  onSelectPile?: (pile: PileReport) => void;
}

const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 400;
const PADDING = 48;

/**
 * Projects Karachi lat/lng coordinates into SVG (x, y) coordinates.
 */
function projectPoint(
  lat: number,
  lng: number,
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }
) {
  const latSpan = Math.max(bounds.maxLat - bounds.minLat, 0.015);
  const lngSpan = Math.max(bounds.maxLng - bounds.minLng, 0.015);

  const x =
    PADDING +
    ((lng - bounds.minLng) / lngSpan) * (VIEW_WIDTH - PADDING * 2);
  const y =
    VIEW_HEIGHT -
    PADDING -
    ((lat - bounds.minLat) / latSpan) * (VIEW_HEIGHT - PADDING * 2);

  return { x, y };
}

function getBoxColor(status: GarbageBox["status"]) {
  switch (status) {
    case "collected":
      return "var(--sk-success)";
    case "skipped":
      return "var(--sk-warning)";
    case "missed":
      return "var(--sk-danger)";
    default:
      return "var(--sk-info)";
  }
}

export default function KarachiFleetMap({
  trucks,
  boxes,
  routes,
  piles = [],
  selectedBoxId,
  onSelectBox,
  onSelectTruck,
  onSelectPile,
}: KarachiFleetMapProps) {
  const allPoints = [
    ...trucks.map((t) => ({ lat: t.currentLat, lng: t.currentLng })),
    ...boxes.map((b) => ({ lat: b.lat, lng: b.lng })),
    ...piles.map((p) => ({ lat: p.lat, lng: p.lng })),
    ...routes.flatMap((r) => r.waypoints),
  ];

  const bounds =
    allPoints.length > 0
      ? {
          minLat: Math.min(...allPoints.map((p) => p.lat)) - 0.004,
          maxLat: Math.max(...allPoints.map((p) => p.lat)) + 0.004,
          minLng: Math.min(...allPoints.map((p) => p.lng)) - 0.006,
          maxLng: Math.max(...allPoints.map((p) => p.lng)) + 0.006,
        }
      : {
          minLat: 24.81,
          maxLat: 24.95,
          minLng: 67.01,
          maxLng: 67.15,
        };

  return (
    <div className="sk-card overflow-hidden">
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
        style={{
          borderColor: "var(--sk-border)",
          background: "var(--sk-surface-muted)",
        }}
      >
        <div>
          <h2 className="text-sm font-semibold" style={{ color: "var(--sk-text)" }}>
            Live Karachi GPS &amp; Geofence Map
          </h2>
          <p className="text-xs" style={{ color: "var(--sk-text-secondary)" }}>
            Click any Garbage Box, Citizen Pile, or Truck pin to inspect telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: "var(--sk-info)" }}
            />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: "var(--sk-success)" }}
            />
            Collected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: "var(--sk-warning)" }}
            />
            Skipped
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: "var(--sk-danger)" }}
            />
            Missed Alert
          </span>
          {piles.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rotate-45"
                style={{ background: "var(--sk-amber)" }}
              />
              Citizen Pile
            </span>
          )}
        </div>
      </div>

      <div className="relative w-full" style={{ background: "var(--sk-mint-light)" }}>
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className="h-[320px] w-full sm:h-[380px]"
          role="img"
          aria-label="Karachi district fleet and garbage box map"
        >
          {/* Subtle coordinate grid */}
          {[80, 160, 240, 320].map((y) => (
            <line
              key={`h-${y}`}
              x1={0}
              y1={y}
              x2={VIEW_WIDTH}
              y2={y}
              stroke="var(--sk-border)"
              strokeDasharray="4 4"
            />
          ))}
          {[160, 320, 480, 640].map((x) => (
            <line
              key={`v-${x}`}
              x1={x}
              y1={0}
              x2={x}
              y2={VIEW_HEIGHT}
              stroke="var(--sk-border)"
              strokeDasharray="4 4"
            />
          ))}

          {/* District Route Polylines */}
          {routes.map((route) => {
            const pts = route.waypoints
              .map((wp) => {
                const { x, y } = projectPoint(wp.lat, wp.lng, bounds);
                return `${x},${y}`;
              })
              .join(" ");

            return (
              <polyline
                key={route.id}
                points={pts}
                fill="none"
                stroke="var(--sk-primary)"
                strokeOpacity={0.35}
                strokeWidth={3}
                strokeDasharray="6 4"
              />
            );
          })}

          {/* Citizen-Reported Open Piles (from Person 1) */}
          {piles.map((pile) => {
            const { x, y } = projectPoint(pile.lat, pile.lng, bounds);
            return (
              <g
                key={`pile-${pile.id}`}
                className="cursor-pointer"
                onClick={() => onSelectPile?.(pile)}
              >
                <polygon
                  points={`${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}`}
                  fill="var(--sk-amber)"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={y - 12}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="var(--sk-warning)"
                >
                  PILE
                </text>
              </g>
            );
          })}

          {/* Pinned Garbage Boxes + Geofence Circles */}
          {boxes.map((box) => {
            const { x, y } = projectPoint(box.lat, box.lng, bounds);
            const color = getBoxColor(box.status);
            const isSelected = selectedBoxId === box.id;

            return (
              <g
                key={box.id}
                className="cursor-pointer"
                onClick={() => onSelectBox?.(box)}
              >
                {/* Geofence radius ring */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 26 : 20}
                  fill={color}
                  fillOpacity={box.status === "missed" ? 0.18 : 0.1}
                  stroke={color}
                  strokeWidth={isSelected ? 2 : 1}
                  strokeDasharray="3 3"
                />
                {/* Box marker */}
                <circle
                  cx={x}
                  cy={y}
                  r={7}
                  fill={color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                {/* Box Code Label */}
                <text
                  x={x}
                  y={y - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--sk-forest)"
                >
                  {box.code}
                </text>
              </g>
            );
          })}

          {/* Live Truck Markers */}
          {trucks.map((truck) => {
            const { x, y } = projectPoint(
              truck.currentLat,
              truck.currentLng,
              bounds
            );
            const hasAlert = truck.missedAlertsCount > 0;

            return (
              <g
                key={truck.id}
                className="cursor-pointer"
                onClick={() => onSelectTruck?.(truck)}
              >
                <rect
                  x={x - 14}
                  y={y - 10}
                  width={28}
                  height={20}
                  rx={6}
                  fill={hasAlert ? "var(--sk-danger)" : "var(--sk-forest)"}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={y + 3}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  TRK
                </text>
                <text
                  x={x}
                  y={y + 22}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--sk-forest)"
                >
                  {truck.plateNumber}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
