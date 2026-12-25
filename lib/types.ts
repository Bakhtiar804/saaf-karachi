export type KarachiDistrict =
  | "South"
  | "East"
  | "West"
  | "Central"
  | "Malir"
  | "Korangi"
  | "Keamari";

export const KARACHI_DISTRICTS: KarachiDistrict[] = [
  "South",
  "East",
  "West",
  "Central",
  "Malir",
  "Korangi",
  "Keamari",
];

// ==========================================
// PERSON 1: Citizen, Volunteer & Heat-Safety
// ==========================================

export type PileStatus = "open" | "claimed" | "cleaned";

export interface RecyclableItem {
  material: string;
  estimatedPercent: number;
  recyclable: boolean;
  suggestedConversion: string;
  estimatedValuePkr: number;
}

export interface PileReport {
  id: string;
  title: string;
  description?: string;
  district: KarachiDistrict;
  lat: number;
  lng: number;
  photoUrl: string;
  afterPhotoUrl?: string;
  status: PileStatus;
  reportedAt: string;
  claimedById?: string;
  claimedBy?: string;
  aiAnalysis?: {
    isGarbage?: boolean;
    detectedSubject?: string;
    summary: string;
    recyclableItems: RecyclableItem[];
    totalEstimatedValuePkr: number;
    hazardWarning?: string;
  };
}

export type HeatPointType = "water" | "shade";

export interface HeatPoint {
  id: string;
  name: string;
  type: HeatPointType;
  district: KarachiDistrict;
  lat: number;
  lng: number;
  address: string;
  verified: boolean;
}

// ==========================================
// PERSON 2: Fleet, District & Missed-Box Ops
// ==========================================

export type BoxStatus = "pending" | "collected" | "skipped" | "missed";

export interface GarbageBox {
  id: string;
  code: string; // e.g., "KHI-S-104"
  label: string;
  district: KarachiDistrict;
  routeId: string;
  lat: number;
  lng: number;
  geofenceRadiusMeters: number;
  fillPercent: number;
  status: BoxStatus;
  skipReason?: string;
  lastUpdatedAt: string;
}

export interface Truck {
  id: string;
  plateNumber: string;
  driverName: string;
  district: KarachiDistrict;
  routeId: string;
  currentLat: number;
  currentLng: number;
  status: "active" | "idle" | "at_hub";
  missedAlertsCount: number;
}

export interface MissedBoxAlert {
  id: string;
  truckId: string;
  boxId: string;
  boxCode: string;
  district: KarachiDistrict;
  triggeredAt: string;
  message: string;
  acknowledged: boolean;
}

// ==========================================
// PERSON 3: AI Hub, Waste-to-Value & B2B
// ==========================================

export interface WasteConversionScenario {
  material: string;
  tons: number;
  conversionProcess: string;
  sellableOutput: string;
  targetBuyerIndustry: string;
  estimatedRevenuePkr: number;
}

export interface HubBatch {
  id: string;
  truckId: string;
  district: KarachiDistrict;
  incomingTons: number;
  arrivedAt: string;
  aiSummary: string;
  scenarios: WasteConversionScenario[];
  totalProjectedRevenuePkr: number;
}

export interface OfftakeContract {
  id: string;
  buyerCompany: string;
  investorCompany: string;
  material: string;
  contractedTons: number;
  ratePerTonPkr: number;
  grossAmountPkr: number;
  platformFeePercent: 2 | 2.5 | 3;
  platformFeePkr: number; // Saaf Karachi 2-3% share
  investorNetProfitPkr: number; // 97-98% share
  status: "active" | "settled" | "pending";
}
