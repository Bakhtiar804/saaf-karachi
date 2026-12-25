"use client";

import { useMemo, useState } from "react";
import { GarbageBox, KarachiDistrict, PileReport, Truck } from "@/lib/types";
import { DistrictRoute } from "./fleetData";
import { Compass, Layers, LocateFixed, Maximize2, Minus, Plus } from "lucide-react";

interface KarachiFleetMapProps {
  trucks: Truck[];
  boxes: GarbageBox[];
  routes: DistrictRoute[];
  piles?: PileReport[];
  selectedBoxId?: string | null;
  activeDistrict?: string;
  onSelectBox?: (box: GarbageBox) => void;
  onSelectTruck?: (truck: Truck) => void;
  onSelectPile?: (pile: PileReport) => void;
}

interface LatLng {
  lat: number;
  lng: number;
}

interface DistrictPolygon {
  district: KarachiDistrict;
  label: string;
  labelPos: LatLng;
  fill: string;
  polygon: LatLng[];
}

const VIEW_WIDTH = 920;
const VIEW_HEIGHT = 480;
const PADDING = 42;

/**
 * Full Karachi city outer coastline / boundary bounds (lat/lng).
 * Spans from Keamari/Hawksbay in the west to Malir/Bin Qasim in the east,
 * and from Clifton/DHA coast in the south to Surjani/Gadap in the north.
 */
const KARACHI_FULL_BOUNDS = {
  minLat: 24.755,
  maxLat: 25.045,
  minLng: 66.855,
  maxLng: 67.305,
};

// Realistic relative administrative boundaries for all 7 Karachi districts
const DISTRICT_POLYGONS: DistrictPolygon[] = [
  {
    district: "Keamari",
    label: "KEAMARI",
    labelPos: { lat: 24.855, lng: 66.935 },
    fill: "#EEF4EE",
    polygon: [
      { lat: 24.94, lng: 66.87 },
      { lat: 24.945, lng: 66.96 },
      { lat: 24.915, lng: 66.995 },
      { lat: 24.875, lng: 67.005 },
      { lat: 24.845, lng: 67.005 },
      { lat: 24.805, lng: 66.995 },
      { lat: 24.795, lng: 66.97 },
      { lat: 24.815, lng: 66.91 },
      { lat: 24.855, lng: 66.865 },
    ],
  },
  {
    district: "West",
    label: "WEST",
    labelPos: { lat: 24.965, lng: 66.96 },
    fill: "#F3F6EF",
    polygon: [
      { lat: 25.025, lng: 66.915 },
      { lat: 25.035, lng: 67.02 },
      { lat: 24.975, lng: 67.02 },
      { lat: 24.925, lng: 67.015 },
      { lat: 24.915, lng: 66.995 },
      { lat: 24.945, lng: 66.96 },
      { lat: 24.94, lng: 66.87 },
      { lat: 24.99, lng: 66.885 },
    ],
  },
  {
    district: "Central",
    label: "CENTRAL",
    labelPos: { lat: 24.948, lng: 67.058 },
    fill: "#E9F4EB",
    polygon: [
      { lat: 25.035, lng: 67.02 },
      { lat: 25.025, lng: 67.095 },
      { lat: 24.96, lng: 67.105 },
      { lat: 24.93, lng: 67.082 },
      { lat: 24.902, lng: 67.065 },
      { lat: 24.888, lng: 67.032 },
      { lat: 24.925, lng: 67.015 },
      { lat: 24.975, lng: 67.02 },
    ],
  },
  {
    district: "South",
    label: "SOUTH",
    labelPos: { lat: 24.832, lng: 67.042 },
    fill: "#E2F0E6",
    polygon: [
      { lat: 24.888, lng: 67.032 },
      { lat: 24.888, lng: 67.068 },
      { lat: 24.855, lng: 67.092 },
      { lat: 24.812, lng: 67.095 },
      { lat: 24.782, lng: 67.055 },
      { lat: 24.792, lng: 67.012 },
      { lat: 24.805, lng: 66.995 },
      { lat: 24.845, lng: 67.005 },
      { lat: 24.875, lng: 67.005 },
    ],
  },
  {
    district: "East",
    label: "EAST",
    labelPos: { lat: 24.918, lng: 67.115 },
    fill: "#EDF5EC",
    polygon: [
      { lat: 24.96, lng: 67.105 },
      { lat: 24.968, lng: 67.168 },
      { lat: 24.918, lng: 67.175 },
      { lat: 24.875, lng: 67.145 },
      { lat: 24.855, lng: 67.092 },
      { lat: 24.888, lng: 67.068 },
      { lat: 24.888, lng: 67.032 },
      { lat: 24.902, lng: 67.065 },
      { lat: 24.93, lng: 67.082 },
    ],
  },
  {
    district: "Korangi",
    label: "KORANGI",
    labelPos: { lat: 24.845, lng: 67.152 },
    fill: "#E6F1E9",
    polygon: [
      { lat: 24.875, lng: 67.145 },
      { lat: 24.902, lng: 67.195 },
      { lat: 24.858, lng: 67.215 },
      { lat: 24.812, lng: 67.198 },
      { lat: 24.788, lng: 67.148 },
      { lat: 24.812, lng: 67.095 },
      { lat: 24.855, lng: 67.092 },
    ],
  },
  {
    district: "Malir",
    label: "MALIR",
    labelPos: { lat: 24.948, lng: 67.235 },
    fill: "#F0F5EE",
    polygon: [
      { lat: 25.025, lng: 67.095 },
      { lat: 25.035, lng: 67.285 },
      { lat: 24.87, lng: 67.295 },
      { lat: 24.825, lng: 67.245 },
      { lat: 24.858, lng: 67.215 },
      { lat: 24.902, lng: 67.195 },
      { lat: 24.875, lng: 67.145 },
      { lat: 24.918, lng: 67.175 },
      { lat: 24.968, lng: 67.168 },
      { lat: 24.96, lng: 67.105 },
    ],
  },
];

// Major Karachi roads / arteries for spatial orientation
const MAJOR_ROADS: { name: string; points: LatLng[] }[] = [
  {
    name: "Shahrah-e-Faisal",
    points: [
      { lat: 24.854, lng: 67.028 },
      { lat: 24.864, lng: 67.068 },
      { lat: 24.878, lng: 67.118 },
      { lat: 24.896, lng: 67.165 },
      { lat: 24.893, lng: 67.205 },
    ],
  },
  {
    name: "University Rd",
    points: [
      { lat: 24.883, lng: 67.058 },
      { lat: 24.905, lng: 67.082 },
      { lat: 24.922, lng: 67.102 },
      { lat: 24.948, lng: 67.135 },
    ],
  },
  {
    name: "Lyari Expressway",
    points: [
      { lat: 24.842, lng: 66.988 },
      { lat: 24.878, lng: 67.02 },
      { lat: 24.918, lng: 67.048 },
      { lat: 24.946, lng: 67.085 },
    ],
  },
  {
    name: "Korangi Rd",
    points: [
      { lat: 24.846, lng: 67.04 },
      { lat: 24.841, lng: 67.088 },
      { lat: 24.835, lng: 67.132 },
      { lat: 24.832, lng: 67.18 },
    ],
  },
  {
    name: "Northern Bypass",
    points: [
      { lat: 24.962, lng: 66.92 },
      { lat: 25.008, lng: 66.995 },
      { lat: 25.012, lng: 67.095 },
      { lat: 25.002, lng: 67.215 },
    ],
  },
];

// Arabian Sea shoreline polygon (southern edge of Karachi)
const ARABIAN_SEA_POLY: LatLng[] = [
  { lat: 24.855, lng: 66.845 },
  { lat: 24.815, lng: 66.91 },
  { lat: 24.795, lng: 66.97 },
  { lat: 24.805, lng: 66.995 },
  { lat: 24.792, lng: 67.012 },
  { lat: 24.782, lng: 67.055 },
  { lat: 24.812, lng: 67.095 },
  { lat: 24.788, lng: 67.148 },
  { lat: 24.812, lng: 67.198 },
  { lat: 24.825, lng: 67.245 },
  { lat: 24.87, lng: 67.295 },
  { lat: 24.87, lng: 67.33 },
  { lat: 24.72, lng: 67.33 },
  { lat: 24.72, lng: 66.845 },
];

// Notable Karachi landmarks for orientation
const LANDMARKS: { name: string; pos: LatLng }[] = [
  { name: "Clifton", pos: { lat: 24.814, lng: 67.03 } },
  { name: "Saddar", pos: { lat: 24.856, lng: 67.022 } },
  { name: "Gulshan", pos: { lat: 24.918, lng: 67.096 } },
  { name: "Nazimabad", pos: { lat: 24.922, lng: 67.032 } },
  { name: "Airport", pos: { lat: 24.906, lng: 67.16 } },
  { name: "Port", pos: { lat: 24.823, lng: 66.975 } },
];

function getBoxColor(status: GarbageBox["status"]) {
  switch (status) {
    case "collected":
      return "#27814E";
    case "skipped":
      return "#B7791F";
    case "missed":
      return "#D65353";
    default:
      return "#347C9B";
  }
}

export default function KarachiFleetMap({
  trucks,
  boxes,
  routes,
  piles = [],
  selectedBoxId,
  activeDistrict = "All",
  onSelectBox,
  onSelectTruck,
  onSelectPile,
}: KarachiFleetMapProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [showRoads, setShowRoads] = useState<boolean>(true);
  const [hoveredInfo, setHoveredInfo] = useState<{
    title: string;
    subtitle: string;
    tone: "box" | "truck" | "pile";
  } | null>(null);

  const bounds = useMemo(() => {
    if (activeDistrict && activeDistrict !== "All") {
      const targetPoly = DISTRICT_POLYGONS.find(
        (d) => d.district === activeDistrict
      );
      const pts: LatLng[] = [
        ...(targetPoly ? targetPoly.polygon : []),
        ...boxes.map((b) => ({ lat: b.lat, lng: b.lng })),
        ...trucks.map((t) => ({ lat: t.currentLat, lng: t.currentLng })),
        ...piles.map((p) => ({ lat: p.lat, lng: p.lng })),
      ];
      if (pts.length > 0) {
        const minLat = Math.min(...pts.map((p) => p.lat));
        const maxLat = Math.max(...pts.map((p) => p.lat));
        const minLng = Math.min(...pts.map((p) => p.lng));
        const maxLng = Math.max(...pts.map((p) => p.lng));
        const latPad = Math.max((maxLat - minLat) * 0.16, 0.015);
        const lngPad = Math.max((maxLng - minLng) * 0.16, 0.02);
        return {
          minLat: minLat - latPad,
          maxLat: maxLat + latPad,
          minLng: minLng - lngPad,
          maxLng: maxLng + lngPad,
        };
      }
    }
    return KARACHI_FULL_BOUNDS;
  }, [activeDistrict, boxes, trucks, piles]);

  const zoomedBounds = useMemo(() => {
    const centerLat = (bounds.minLat + bounds.maxLat) / 2;
    const centerLng = (bounds.minLng + bounds.maxLng) / 2;
    const halfLat = (bounds.maxLat - bounds.minLat) / 2 / zoom;
    const halfLng = (bounds.maxLng - bounds.minLng) / 2 / zoom;
    return {
      minLat: centerLat - halfLat,
      maxLat: centerLat + halfLat,
      minLng: centerLng - halfLng,
      maxLng: centerLng + halfLng,
    };
  }, [bounds, zoom]);

  const project = (pt: LatLng) => {
    const latSpan = Math.max(zoomedBounds.maxLat - zoomedBounds.minLat, 0.01);
    const lngSpan = Math.max(zoomedBounds.maxLng - zoomedBounds.minLng, 0.01);
    const x =
      PADDING +
      ((pt.lng - zoomedBounds.minLng) / lngSpan) * (VIEW_WIDTH - PADDING * 2);
    const y =
      VIEW_HEIGHT -
      PADDING -
      ((pt.lat - zoomedBounds.minLat) / latSpan) * (VIEW_HEIGHT - PADDING * 2);
    return { x, y };
  };

  const toPointsStr = (pts: LatLng[]) =>
    pts
      .map((p) => {
        const { x, y } = project(p);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className="sk-card overflow-hidden">
      {/* Top Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
        style={{
          borderColor: "var(--sk-border)",
          background: "var(--sk-surface)",
        }}
      >
        <div>
          <h2
            className="text-sm font-bold tracking-tight"
            style={{ color: "var(--sk-forest)" }}
          >
            Karachi District Map —{" "}
            <span style={{ color: "var(--sk-primary)" }}>
              {activeDistrict === "All"
                ? "All 7 Administrative Districts"
                : `District ${activeDistrict}`}
            </span>
          </h2>
          <p
            className="text-xs"
            style={{ color: "var(--sk-text-secondary)" }}
          >
            Real-time district boundaries, truck corridors, pinned garbage stops
            &amp; citizen reports
          </p>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#347C9B]" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#27814E]" />
            Collected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B7791F]" />
            Skipped
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D65353]" />
            Missed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[#F2B94B]" />
            Citizen Pile
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-[3px] bg-[#173F30]" />
            Truck
          </span>
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative w-full overflow-hidden bg-[#DCECF2]">
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className="h-[360px] w-full sm:h-[440px]"
          role="img"
          aria-label="Karachi district boundaries, coastline, fleet and garbage points map"
        >
          <defs>
            {/* Subtle water pattern */}
            <pattern
              id="sk-sea-waves"
              width="36"
              height="18"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 9 Q9 4 18 9 T36 9"
                fill="none"
                stroke="#9FCADB"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
            </pattern>
            {/* Land shadow */}
            <filter
              id="sk-land-shadow"
              x="-5%"
              y="-5%"
              width="110%"
              height="110%"
            >
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="3"
                floodColor="#173F30"
                floodOpacity="0.14"
              />
            </filter>
            {/* Marker shadow */}
            <filter id="sk-pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="2"
                floodColor="#173F30"
                floodOpacity="0.28"
              />
            </filter>
          </defs>

          {/* Outer Sindh Land Backdrop */}
          <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="#F2F4EC" />

          {/* Arabian Sea Water Body */}
          <polygon points={toPointsStr(ARABIAN_SEA_POLY)} fill="#CDE5F0" />
          <polygon
            points={toPointsStr(ARABIAN_SEA_POLY)}
            fill="url(#sk-sea-waves)"
          />

          {/* Subtle lat/lng graticule */}
          {[24.8, 24.85, 24.9, 24.95, 25.0].map((lat) => {
            const p1 = project({ lat, lng: 66.84 });
            const p2 = project({ lat, lng: 67.33 });
            return (
              <line
                key={`lat-${lat}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#173F30"
                strokeOpacity="0.06"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            );
          })}
          {[66.9, 66.95, 67.0, 67.05, 67.1, 67.15, 67.2, 67.25].map((lng) => {
            const p1 = project({ lat: 24.74, lng });
            const p2 = project({ lat: 25.05, lng });
            return (
              <line
                key={`lng-${lng}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#173F30"
                strokeOpacity="0.06"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            );
          })}

          {/* All 7 Karachi District Boundary Polygons */}
          <g filter="url(#sk-land-shadow)">
            {DISTRICT_POLYGONS.map((d) => {
              const isSelected = activeDistrict === d.district;
              const isDimmed = activeDistrict !== "All" && !isSelected;
              return (
                <polygon
                  key={d.district}
                  points={toPointsStr(d.polygon)}
                  fill={isSelected ? "#D7EFE0" : d.fill}
                  fillOpacity={isDimmed ? 0.55 : 0.96}
                  stroke={isSelected ? "#087C55" : "#4A7C62"}
                  strokeWidth={isSelected ? 2.6 : 1.5}
                  strokeDasharray={isSelected ? "none" : "5 3"}
                  strokeLinejoin="round"
                />
              );
            })}
          </g>

          {/* Outer Coastline Crisp Accent */}
          <polyline
            points={toPointsStr(ARABIAN_SEA_POLY.slice(0, 11))}
            fill="none"
            stroke="#347C9B"
            strokeWidth="2.5"
            strokeOpacity="0.6"
          />

          {/* Arabian Sea Water Label */}
          {(() => {
            const sea = project({ lat: 24.77, lng: 66.96 });
            return (
              <text
                x={sea.x}
                y={sea.y}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                letterSpacing="3"
                fill="#2C6B87"
                opacity="0.72"
              >
                ARABIAN SEA
              </text>
            );
          })()}

          {/* Major Karachi Road Arteries */}
          {showRoads &&
            MAJOR_ROADS.map((road) => (
              <polyline
                key={road.name}
                points={toPointsStr(road.points)}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.88"
              />
            ))}
          {showRoads &&
            MAJOR_ROADS.map((road) => (
              <polyline
                key={`${road.name}-edge`}
                points={toPointsStr(road.points)}
                fill="none"
                stroke="#8EA89A"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.55"
              />
            ))}

          {/* District Boundary Labels */}
          {DISTRICT_POLYGONS.map((d) => {
            const pos = project(d.labelPos);
            const isSelected = activeDistrict === d.district;
            return (
              <g key={`lbl-${d.district}`} pointerEvents="none">
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  fontSize={isSelected ? "13" : "10.5"}
                  fontWeight="800"
                  letterSpacing="1.6"
                  fill={isSelected ? "#066746" : "#2D5A45"}
                  opacity={isSelected ? 0.9 : 0.48}
                >
                  {d.label}
                </text>
              </g>
            );
          })}

          {/* Reference Neighborhood Labels */}
          {LANDMARKS.map((lm) => {
            const pos = project(lm.pos);
            return (
              <g key={lm.name} pointerEvents="none">
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={2}
                  fill="#4A7C62"
                  opacity="0.55"
                />
                <text
                  x={pos.x + 5}
                  y={pos.y + 3}
                  fontSize="8.5"
                  fontWeight="600"
                  fill="#3C6350"
                  opacity="0.72"
                >
                  {lm.name}
                </text>
              </g>
            );
          })}

          {/* District Truck Route Polylines */}
          {routes.map((route) => {
            const pts = toPointsStr(route.waypoints);
            return (
              <g key={route.id}>
                <polyline
                  points={pts}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity={0.65}
                />
                <polyline
                  points={pts}
                  fill="none"
                  stroke="#087C55"
                  strokeWidth={2.6}
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Citizen-Reported Piles */}
          {piles.map((pile) => {
            const { x, y } = project({ lat: pile.lat, lng: pile.lng });
            return (
              <g
                key={`pile-${pile.id}`}
                className="cursor-pointer"
                filter="url(#sk-pin-shadow)"
                onClick={() => onSelectPile?.(pile)}
                onMouseEnter={() =>
                  setHoveredInfo({
                    title: pile.title,
                    subtitle: `Citizen Report • District ${pile.district} • ${pile.status}`,
                    tone: "pile",
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={14}
                  fill="#F2B94B"
                  fillOpacity="0.22"
                />
                <polygon
                  points={`${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`}
                  fill="#F2B94B"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={y - 14}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill="#925C0D"
                >
                  REPORT
                </text>
              </g>
            );
          })}

          {/* Pinned Garbage Boxes + Geofence Circles */}
          {boxes.map((box) => {
            const { x, y } = project({ lat: box.lat, lng: box.lng });
            const color = getBoxColor(box.status);
            const isSelected = selectedBoxId === box.id;

            return (
              <g
                key={box.id}
                className="cursor-pointer"
                onClick={() => onSelectBox?.(box)}
                onMouseEnter={() =>
                  setHoveredInfo({
                    title: box.label,
                    subtitle: `District ${box.district} • Fill ${box.fillPercent}% • ${box.status.toUpperCase()}`,
                    tone: "box",
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 26 : 18}
                  fill={color}
                  fillOpacity={box.status === "missed" ? 0.22 : 0.12}
                  stroke={color}
                  strokeWidth={isSelected ? 2 : 1.2}
                  strokeDasharray="3 3"
                />
                {box.status === "missed" && (
                  <circle
                    cx={x}
                    cy={y}
                    r={12}
                    fill="none"
                    stroke="#D65353"
                    strokeWidth={2}
                    strokeOpacity={0.75}
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={6.5}
                  fill={color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  filter="url(#sk-pin-shadow)"
                />
                {isSelected && (
                  <text
                    x={x}
                    y={y - 14}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="800"
                    fill="#173F30"
                  >
                    {box.label.slice(0, 22)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Live Truck Markers */}
          {trucks.map((truck) => {
            const { x, y } = project({
              lat: truck.currentLat,
              lng: truck.currentLng,
            });
            const hasAlert = truck.missedAlertsCount > 0;

            return (
              <g
                key={truck.id}
                className="cursor-pointer"
                filter="url(#sk-pin-shadow)"
                onClick={() => onSelectTruck?.(truck)}
                onMouseEnter={() =>
                  setHoveredInfo({
                    title: `${truck.plateNumber} — ${truck.driverName}`,
                    subtitle: `District ${truck.district} • ${hasAlert ? `${truck.missedAlertsCount} missed alert(s)` : "On route"}`,
                    tone: "truck",
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
              >
                <rect
                  x={x - 16}
                  y={y - 11}
                  width={32}
                  height={22}
                  rx={6}
                  fill={hasAlert ? "#D65353" : "#173F30"}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={y + 3.5}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  letterSpacing="0.4"
                  fill="#FFFFFF"
                >
                  TRK
                </text>
                <rect
                  x={x - 30}
                  y={y + 13}
                  width={60}
                  height={14}
                  rx={4}
                  fill="#FFFFFF"
                  fillOpacity="0.92"
                />
                <text
                  x={x}
                  y={y + 23}
                  textAnchor="middle"
                  fontSize="8.2"
                  fontWeight="700"
                  fill="#173F30"
                >
                  {truck.plateNumber}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Compass Rose (Top-Left) */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-[var(--sk-border)] bg-white/92 px-2.5 py-1 text-[11px] font-bold text-[var(--sk-forest)] shadow-sm backdrop-blur">
          <Compass className="h-3.5 w-3.5 text-[var(--sk-primary)]" />
          <span>N</span>
        </div>

        {/* Floating Map Controls (Top-Right) */}
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.3).toFixed(1))))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sk-border)] bg-white/95 text-[var(--sk-forest)] shadow-sm hover:border-[var(--sk-primary)]"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.3).toFixed(1))))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sk-border)] bg-white/95 text-[var(--sk-forest)] shadow-sm hover:border-[var(--sk-primary)]"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sk-border)] bg-white/95 text-[var(--sk-forest)] shadow-sm hover:border-[var(--sk-primary)]"
            title="Reset view"
            aria-label="Reset view"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowRoads((s) => !s)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm ${
              showRoads
                ? "border-[var(--sk-primary)] bg-[var(--sk-mint)] text-[var(--sk-primary)]"
                : "border-[var(--sk-border)] bg-white/95 text-[var(--sk-text-secondary)]"
            }`}
            title="Toggle major roads"
            aria-label="Toggle major roads"
          >
            <Layers className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Hover Info Tooltip (Bottom-Left) */}
        {hoveredInfo ? (
          <div className="pointer-events-none absolute bottom-3 left-3 max-w-xs rounded-xl border border-[var(--sk-border)] bg-white/95 px-3.5 py-2 shadow-md backdrop-blur">
            <p className="text-xs font-bold text-[var(--sk-forest)]">
              {hoveredInfo.title}
            </p>
            <p className="text-[11px] text-[var(--sk-text-secondary)]">
              {hoveredInfo.subtitle}
            </p>
          </div>
        ) : (
          <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full border border-[var(--sk-border)] bg-white/90 px-3 py-1 text-[11px] font-medium text-[var(--sk-text-secondary)] shadow-sm">
            <LocateFixed className="h-3 w-3 text-[var(--sk-primary)]" />
            Hover or click any truck, garbage point, or citizen report
          </div>
        )}
      </div>
    </div>
  );
}
