import {
  GarbageBox,
  KarachiDistrict,
  MissedBoxAlert,
  Truck,
} from "@/lib/types";
import { MOCK_BOXES, MOCK_TRUCKS } from "@/lib/mockData";

export interface RouteWaypoint {
  lat: number;
  lng: number;
}

export interface DistrictRoute {
  id: string;
  name: string;
  district: KarachiDistrict;
  waypoints: RouteWaypoint[];
}

export const DISTRICT_ROUTES: DistrictRoute[] = [
  {
    id: "route-south-1",
    name: "South Corridor — Clifton to Gizri",
    district: "South",
    waypoints: [
      { lat: 24.824, lng: 67.0255 },
      { lat: 24.8265, lng: 67.0285 }, // KHI-S-101
      { lat: 24.8315, lng: 67.0338 }, // KHI-S-102
      { lat: 24.836, lng: 67.041 }, // KHI-S-103
      { lat: 24.8405, lng: 67.0465 },
    ],
  },
  {
    id: "route-east-1",
    name: "East Corridor — Gulshan Block 13-D to Jauhar",
    district: "East",
    waypoints: [
      { lat: 24.911, lng: 67.087 },
      { lat: 24.9145, lng: 67.092 }, // KHI-E-201
      { lat: 24.9185, lng: 67.0985 }, // KHI-E-202
      { lat: 24.922, lng: 67.105 }, // KHI-E-203
      { lat: 24.926, lng: 67.111 },
    ],
  },
  {
    id: "route-central-1",
    name: "Central Corridor — Nazimabad to North Karachi",
    district: "Central",
    waypoints: [
      { lat: 24.921, lng: 67.032 },
      { lat: 24.927, lng: 67.036 }, // KHI-C-301
      { lat: 24.934, lng: 67.041 }, // KHI-C-302
      { lat: 24.941, lng: 67.045 },
    ],
  },
  {
    id: "route-korangi-1",
    name: "Korangi Industrial & Landhi Loop",
    district: "Korangi",
    waypoints: [
      { lat: 24.835, lng: 67.121 },
      { lat: 24.841, lng: 67.129 }, // KHI-K-401
      { lat: 24.847, lng: 67.137 }, // KHI-K-402
      { lat: 24.852, lng: 67.144 },
    ],
  },
  {
    id: "route-malir-1",
    name: "Malir Corridor — Airport to Quaidabad",
    district: "Malir",
    waypoints: [
      { lat: 24.906, lng: 67.168 },
      { lat: 24.896, lng: 67.196 },
      { lat: 24.882, lng: 67.224 },
      { lat: 24.868, lng: 67.252 },
    ],
  },
  {
    id: "route-west-1",
    name: "West Corridor — Orangi to Surjani",
    district: "West",
    waypoints: [
      { lat: 24.945, lng: 66.982 },
      { lat: 24.962, lng: 66.976 },
      { lat: 24.985, lng: 66.968 },
      { lat: 25.002, lng: 66.962 },
    ],
  },
  {
    id: "route-keamari-1",
    name: "Keamari Corridor — Harbour to Baldia",
    district: "Keamari",
    waypoints: [
      { lat: 24.818, lng: 66.978 },
      { lat: 24.842, lng: 66.965 },
      { lat: 24.868, lng: 66.942 },
      { lat: 24.895, lng: 66.925 },
    ],
  },
];

export const EXTRA_TRUCKS: Truck[] = [
  {
    id: "trk-03",
    plateNumber: "KHI-GB-518",
    driverName: "Sami",
    district: "Central",
    routeId: "route-central-1",
    currentLat: 24.927,
    currentLng: 67.036,
    status: "active",
    missedAlertsCount: 0,
  },
  {
    id: "trk-04",
    plateNumber: "KHI-GB-884",
    driverName: "Salman Raza",
    district: "Korangi",
    routeId: "route-korangi-1",
    currentLat: 24.841,
    currentLng: 67.129,
    status: "at_hub",
    missedAlertsCount: 0,
  },
  {
    id: "trk-05",
    plateNumber: "KHI-GB-912",
    driverName: "Fuzail",
    district: "Malir",
    routeId: "route-malir-1",
    currentLat: 24.896,
    currentLng: 67.196,
    status: "active",
    missedAlertsCount: 0,
  },
  {
    id: "trk-06",
    plateNumber: "KHI-GB-627",
    driverName: "West Fleet Crew",
    district: "West",
    routeId: "route-west-1",
    currentLat: 24.962,
    currentLng: 66.976,
    status: "active",
    missedAlertsCount: 0,
  },
  {
    id: "trk-07",
    plateNumber: "KHI-GB-341",
    driverName: "Keamari Fleet Crew",
    district: "Keamari",
    routeId: "route-keamari-1",
    currentLat: 24.842,
    currentLng: 66.965,
    status: "active",
    missedAlertsCount: 0,
  },
];

export const EXTRA_BOXES: GarbageBox[] = [
  {
    id: "box-4",
    code: "KHI-E-201",
    label: "Gulshan Chowrangi Market Bin",
    district: "East",
    routeId: "route-east-1",
    lat: 24.9145,
    lng: 67.092,
    geofenceRadiusMeters: 80,
    fillPercent: 88,
    status: "collected",
    lastUpdatedAt: "2026-12-25T01:35:00+05:00",
  },
  {
    id: "box-5",
    code: "KHI-E-202",
    label: "NIPA Flyover Service Road Box",
    district: "East",
    routeId: "route-east-1",
    lat: 24.9185,
    lng: 67.0985,
    geofenceRadiusMeters: 80,
    fillPercent: 95,
    status: "missed",
    lastUpdatedAt: "2026-12-25T01:48:00+05:00",
  },
  {
    id: "box-6",
    code: "KHI-E-203",
    label: "Jauhar Mor Block 14 Bin",
    district: "East",
    routeId: "route-east-1",
    lat: 24.922,
    lng: 67.105,
    geofenceRadiusMeters: 80,
    fillPercent: 64,
    status: "pending",
    lastUpdatedAt: "2026-12-25T01:50:00+05:00",
  },
  {
    id: "box-7",
    code: "KHI-C-301",
    label: "Nazimabad No. 2 Chowk Box",
    district: "Central",
    routeId: "route-central-1",
    lat: 24.927,
    lng: 67.036,
    geofenceRadiusMeters: 75,
    fillPercent: 78,
    status: "collected",
    lastUpdatedAt: "2026-12-25T01:25:00+05:00",
  },
  {
    id: "box-8",
    code: "KHI-C-302",
    label: "Sakhi Hassan Commercial Bin",
    district: "Central",
    routeId: "route-central-1",
    lat: 24.934,
    lng: 67.041,
    geofenceRadiusMeters: 75,
    fillPercent: 82,
    status: "pending",
    lastUpdatedAt: "2026-12-25T01:25:00+05:00",
  },
  {
    id: "box-9",
    code: "KHI-K-401",
    label: "Korangi Crossing Industrial Bin",
    district: "Korangi",
    routeId: "route-korangi-1",
    lat: 24.841,
    lng: 67.129,
    geofenceRadiusMeters: 90,
    fillPercent: 91,
    status: "collected",
    lastUpdatedAt: "2026-12-25T01:15:00+05:00",
  },
  {
    id: "box-10",
    code: "KHI-K-402",
    label: "Korangi No. 4 Market Box",
    district: "Korangi",
    routeId: "route-korangi-1",
    lat: 24.847,
    lng: 67.137,
    geofenceRadiusMeters: 90,
    fillPercent: 76,
    status: "collected",
    lastUpdatedAt: "2026-12-25T01:22:00+05:00",
  },
];

export const INITIAL_TRUCKS: Truck[] = [...MOCK_TRUCKS, ...EXTRA_TRUCKS];
export const INITIAL_BOXES: GarbageBox[] = [...MOCK_BOXES, ...EXTRA_BOXES];

export const INITIAL_ALERTS: MissedBoxAlert[] = [
  {
    id: "alert-201",
    truckId: "trk-02",
    boxId: "box-5",
    boxCode: "KHI-E-202",
    district: "East",
    triggeredAt: "2026-12-25T01:48:00+05:00",
    message:
      "Truck KHI-GB-719 crossed Box KHI-E-202 (NIPA Flyover Service Road) without marking Collected or Skipped.",
    acknowledged: false,
  },
];

export const SKIP_REASONS = [
  "Road Blocked / Construction",
  "Box Empty",
  "Box Damaged / Inaccessible",
  "Extreme Heat / Crew Safety Stop",
] as const;
