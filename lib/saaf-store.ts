import crypto from 'crypto';

export interface PileRecord {
  id: string;
  title: string;
  district: string;
  lat: number;
  lng: number;
  photoUrl: string;
  afterPhotoUrl?: string | null;
  status: 'OPEN' | 'CLAIMED' | 'CLEANED';
  recyclables: string[];
  estValuePkr: number;
  aiSummary: string;
  reportedBy?: string;
  claimedBy?: string | null;
  civicPointsAwarded: number;
  createdAt: string;
}

export interface HeatPointRecord {
  id: string;
  name: string;
  type: 'WATER' | 'SHADE';
  category: 'Sabeel' | 'Park' | 'Mosque' | 'Shelter';
  district: string;
  lat: number;
  lng: number;
  isOpen: boolean;
}

export interface GarbageBoxRecord {
  id: string;
  code: string;
  label: string;
  district: string;
  truckId: string;
  lat: number;
  lng: number;
  status: 'PENDING' | 'COLLECTED' | 'SKIPPED' | 'MISSED';
  skipReason?: string | null;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  provider: 'EMAIL' | 'GOOGLE' | 'FACEBOOK';
  role: 'CITIZEN' | 'DRIVER';
  emailVerified: boolean;
  truckId?: string;
  district: string;
  otpCode?: string;
  createdAt: string;
}

// Global mutable store so Next.js dev server keeps dynamic state across API calls
const globalStore = globalThis as unknown as {
  __saafStore?: {
    users: UserRecord[];
    piles: PileRecord[];
    heatPoints: HeatPointRecord[];
    boxes: GarbageBoxRecord[];
    boxEvents: Array<Record<string, unknown>>;
  };
};

if (!globalStore.__saafStore) {
  globalStore.__saafStore = {
    users: [
      {
        id: 'usr-driver-1',
        name: 'Tariq Mahmood',
        email: 'driver@saafkarachi.pk',
        provider: 'EMAIL',
        role: 'DRIVER',
        emailVerified: true,
        truckId: 'KHI-TRK-04',
        district: 'Karachi South',
        createdAt: new Date().toISOString(),
      },
    ],
    piles: [
      {
        id: 'pile-101',
        title: 'Empress Market Corner Pile',
        district: 'Karachi South',
        lat: 24.8622,
        lng: 67.0285,
        photoUrl: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=400',
        status: 'OPEN',
        recyclables: ['Plastic Bottles', 'Cardboard'],
        estValuePkr: 420,
        aiSummary: 'Recyclables detected: Plastic Bottles, Cardboard — Est. Value: Rs. 420',
        reportedBy: 'Citizen',
        civicPointsAwarded: 0,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'pile-102',
        title: 'Burns Road Food Street Alley',
        district: 'Karachi South',
        lat: 24.8568,
        lng: 67.0156,
        photoUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=400',
        status: 'CLAIMED',
        recyclables: ['Aluminum Cans', 'Paperboard'],
        estValuePkr: 650,
        aiSummary: 'Recyclables detected: Aluminum Cans, Paperboard — Est. Value: Rs. 650',
        reportedBy: 'Ayesha K.',
        claimedBy: 'Ali Raza',
        civicPointsAwarded: 0,
        createdAt: new Date().toISOString(),
      },
    ],
    heatPoints: [
      {
        id: 'hp-1',
        name: 'Edhi Sabeel — Saddar Regal Chowk',
        type: 'WATER',
        category: 'Sabeel',
        district: 'Karachi South',
        lat: 24.8615,
        lng: 67.0249,
        isOpen: true,
      },
      {
        id: 'hp-2',
        name: 'Frere Hall Shaded Park',
        type: 'SHADE',
        category: 'Park',
        district: 'Karachi South',
        lat: 24.8473,
        lng: 67.0329,
        isOpen: true,
      },
      {
        id: 'hp-3',
        name: 'Chhipa Cool Water Point — Clifton',
        type: 'WATER',
        category: 'Sabeel',
        district: 'Karachi South',
        lat: 24.8205,
        lng: 67.0338,
        isOpen: true,
      },
      {
        id: 'hp-4',
        name: 'Masjid-e-Tooba Heat Shelter',
        type: 'SHADE',
        category: 'Mosque',
        district: 'Korangi',
        lat: 24.8439,
        lng: 67.0715,
        isOpen: true,
      },
      {
        id: 'hp-5',
        name: 'Jinnah Park Cooling Canopy',
        type: 'SHADE',
        category: 'Shelter',
        district: 'Karachi East',
        lat: 24.8898,
        lng: 67.0742,
        isOpen: true,
      },
    ],
    boxes: [
      {
        id: 'box-1',
        code: 'KHI-S-104',
        label: 'Saddar Empress Market Gate 1',
        district: 'Karachi South',
        truckId: 'KHI-TRK-04',
        lat: 24.8625,
        lng: 67.0281,
        status: 'PENDING',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'box-2',
        code: 'KHI-S-105',
        label: 'MA Jinnah Rd — Bolton Market',
        district: 'Karachi South',
        truckId: 'KHI-TRK-04',
        lat: 24.8532,
        lng: 67.0038,
        status: 'PENDING',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'box-3',
        code: 'KHI-S-106',
        label: 'I.I. Chundrigar Rd — Shaheen Complex',
        district: 'Karachi South',
        truckId: 'KHI-TRK-04',
        lat: 24.8504,
        lng: 67.0153,
        status: 'PENDING',
        updatedAt: new Date().toISOString(),
      },
    ],
    boxEvents: [],
  };
}

export const saafStore = globalStore.__saafStore;

/**
 * Uploads base64 image to Cloudinary if env vars are present; otherwise returns data URI.
 */
export async function uploadImageToCloudinary(base64OrUrl: string): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret || !base64OrUrl.startsWith('data:')) {
    return base64OrUrl;
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHash('sha1')
      .update(`folder=saaf-karachi&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');

    const form = new FormData();
    form.append('file', base64OrUrl);
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', 'saaf-karachi');
    form.append('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: form }
    );
    const data = await res.json();
    if (res.ok && data.secure_url) {
      return data.secure_url as string;
    }
  } catch {
    // Fallback to original data URI if Cloudinary upload fails
  }
  return base64OrUrl;
}

/**
 * Runs Gemini Vision scan on garbage photo if GEMINI_API_KEY is configured.
 */
export async function analyzeGarbageWithGemini(base64DataUri: string): Promise<{
  recyclables: string[];
  estValuePkr: number;
  aiSummary: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  const fallback = {
    recyclables: ['Plastic', 'Cardboard'],
    estValuePkr: 380,
    aiSummary: 'Recyclables detected: Plastic, Cardboard — Est. Value: Rs. 380',
  };

  if (!apiKey || !base64DataUri.includes(',')) {
    return fallback;
  }

  try {
    const [meta, rawBase64] = base64DataUri.split(',');
    const mimeType = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg';

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Identify recyclable materials in this garbage pile photo (e.g. Plastic, Cardboard, Metal, Glass) and estimate total scrap value in Pakistani Rupees (PKR). Respond ONLY with JSON: {"recyclables":["..."],"estValuePkr":350}',
                },
                { inline_data: { mime_type: mimeType, data: rawBase64 } },
              ],
            },
          ],
        }),
      }
    );
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      const recyclables: string[] = Array.isArray(parsed.recyclables)
        ? parsed.recyclables
        : ['Plastic', 'Cardboard'];
      const estValuePkr = Number(parsed.estValuePkr) || 350;
      return {
        recyclables,
        estValuePkr,
        aiSummary: `Recyclables detected: ${recyclables.join(', ')} — Est. Value: Rs. ${estValuePkr}`,
      };
    }
  } catch {
    // Use fallback
  }
  return fallback;
}
