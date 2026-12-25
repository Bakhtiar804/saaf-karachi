import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AuthProvider,
  AuthResponse,
  AuthUser,
  BoxEventPayload,
  FleetRouteResponse,
  GarbagePile,
  HeatPointsResponse,
  UserRole,
} from '../types/saaf';

const API_URL_STORAGE_KEY = 'saaf_karachi_api_url';
const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.100:3000';

let cachedApiUrl: string | null = null;

export async function getApiBaseUrl(): Promise<string> {
  if (cachedApiUrl) return cachedApiUrl;
  const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
  const resolved = (saved || DEFAULT_API_URL).replace(/\/+$/, '');
  cachedApiUrl = resolved;
  return resolved;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, '');
  cachedApiUrl = cleaned;
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, cleaned);
  return cleaned;
}

async function requestJson<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const baseUrl = await getApiBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `Request failed (${res.status})`);
    }
    return data as T;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Request timed out (${baseUrl}${path})`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

// 1. GET /api/piles
export async function fetchPiles(district?: string): Promise<GarbagePile[]> {
  const query = district ? `?district=${encodeURIComponent(district)}` : '';
  const data = await requestJson<{ piles: GarbagePile[] }>(`/api/piles${query}`);
  return data.piles;
}

// 2. POST /api/piles
export async function reportPile(payload: {
  title: string;
  district: string;
  lat: number;
  lng: number;
  photoBase64: string;
  reportedBy?: string;
}): Promise<GarbagePile> {
  const data = await requestJson<{ pile: GarbagePile }>('/api/piles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.pile;
}

// 3. PATCH /api/piles/[id]
export async function updatePileStatus(
  id: string,
  payload: {
    action: 'CLAIM' | 'DONE';
    volunteerName: string;
    afterPhotoBase64?: string;
  }
): Promise<{ pile: GarbagePile; pointsAwarded: number }> {
  return requestJson<{ pile: GarbagePile; pointsAwarded: number }>(
    `/api/piles/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}

// 4. GET /api/heat-points
export async function fetchHeatPoints(
  lat?: number,
  lng?: number,
  district?: string
): Promise<HeatPointsResponse> {
  const params = new URLSearchParams();
  if (lat !== undefined) params.set('lat', String(lat));
  if (lng !== undefined) params.set('lng', String(lng));
  if (district) params.set('district', district);
  const qs = params.toString();
  return requestJson<HeatPointsResponse>(`/api/heat-points${qs ? `?${qs}` : ''}`);
}

// 5. GET /api/fleet/route?truckId=...
export async function fetchFleetRoute(
  truckId: string,
  district?: string
): Promise<FleetRouteResponse> {
  const params = new URLSearchParams({ truckId });
  if (district) params.set('district', district);
  return requestJson<FleetRouteResponse>(`/api/fleet/route?${params.toString()}`);
}

// 6. POST /api/fleet/box-event
export async function sendBoxEvent(
  payload: BoxEventPayload
): Promise<{ ok: boolean; box: FleetRouteResponse['boxes'][number] }> {
  return requestJson<{ ok: boolean; box: FleetRouteResponse['boxes'][number] }>(
    '/api/fleet/box-event',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

// 7. Auth Endpoints
export async function signupWithEmail(payload: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  district: string;
  truckId?: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginWithEmail(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function socialAuth(payload: {
  provider: Exclude<AuthProvider, 'EMAIL'>;
  email: string;
  name: string;
  role: UserRole;
  district: string;
  truckId?: string;
}): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/social', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyDriverEmail(payload: {
  email: string;
  code?: string;
  truckId?: string;
  district?: string;
  resend?: boolean;
}): Promise<{
  verified?: boolean;
  sent?: boolean;
  user?: AuthUser;
  devVerificationCode?: string;
}> {
  return requestJson('/api/auth/verify-driver', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
