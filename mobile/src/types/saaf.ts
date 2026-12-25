export type UserRole = 'CITIZEN' | 'DRIVER';

export type AuthProvider = 'EMAIL' | 'GOOGLE' | 'FACEBOOK';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: AuthProvider;
  role: UserRole;
  emailVerified: boolean;
  truckId?: string;
  district: string;
}

export interface AuthResponse {
  user: AuthUser;
  requiresDriverVerification?: boolean;
  devVerificationCode?: string;
}

export type PileStatus = 'OPEN' | 'CLAIMED' | 'CLEANED';

export interface GarbagePile {
  id: string;
  title: string;
  district: string;
  lat: number;
  lng: number;
  photoUrl: string;
  afterPhotoUrl?: string | null;
  status: PileStatus;
  recyclables: string[];
  estValuePkr: number;
  aiSummary: string;
  reportedBy?: string;
  claimedBy?: string | null;
  civicPointsAwarded: number;
  createdAt: string;
}

export type HeatPointType = 'WATER' | 'SHADE';

export interface HeatPoint {
  id: string;
  name: string;
  type: HeatPointType;
  category: 'Sabeel' | 'Park' | 'Mosque' | 'Shelter';
  district: string;
  lat: number;
  lng: number;
  isOpen: boolean;
  notes?: string;
}

export interface HeatAlert {
  tempC: number;
  heatIndexC: number;
  level: 'NORMAL' | 'HIGH' | 'EXTREME';
  advisory: string;
  district: string;
  updatedAt: string;
}

export interface HeatPointsResponse {
  alert: HeatAlert;
  points: HeatPoint[];
}

export type BoxStatus = 'PENDING' | 'COLLECTED' | 'SKIPPED' | 'MISSED';

export interface GarbageBox {
  id: string;
  code: string;
  label: string;
  district: string;
  lat: number;
  lng: number;
  status: BoxStatus;
  skipReason?: string | null;
  updatedAt?: string;
}

export interface FleetRouteResponse {
  truckId: string;
  driverName: string;
  district: string;
  geofenceRadiusMeters: number;
  boxes: GarbageBox[];
}

export type BoxEventType = 'COLLECTED' | 'SKIPPED' | 'MISSED_ALERT';

export interface BoxEventPayload {
  truckId: string;
  boxId: string;
  boxCode: string;
  eventType: BoxEventType;
  reason?: string;
  lat: number;
  lng: number;
  timestamp: string;
}

export const KARACHI_DISTRICTS = [
  'Karachi South',
  'Karachi East',
  'Karachi Central',
  'Karachi West',
  'Korangi',
  'Malir',
  'Keamari',
] as const;

export const KARACHI_DEFAULT_REGION = {
  latitude: 24.8607,
  longitude: 67.0011,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};
