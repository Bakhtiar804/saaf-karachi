import { KarachiDistrict } from "./types";

interface DistrictAnchor {
  district: KarachiDistrict;
  lat: number;
  lng: number;
  keywords: string[];
}

// Representative neighborhood anchors across Karachi's 7 administrative districts
const DISTRICT_ANCHORS: DistrictAnchor[] = [
  {
    district: "South",
    lat: 24.8355,
    lng: 67.0285,
    keywords: [
      "clifton",
      "saddar",
      "dha",
      "defence",
      "bath island",
      "civil lines",
      "gizri",
      "garden",
      "lyari",
      "burnes road",
      "i.i. chundrigar",
      "teen talwar",
      "boat basin",
      "aram bagh",
    ],
  },
  {
    district: "East",
    lat: 24.918,
    lng: 67.0971,
    keywords: [
      "gulshan",
      "jauhar",
      "johar",
      "pechs",
      "bahadurabad",
      "tariq road",
      "jamshed",
      "karsaz",
      "tipu sultan",
      "university road",
      "safoora",
      "scheme 33",
      "askari",
      "shahrah-e-faisal",
      "nursery",
    ],
  },
  {
    district: "Central",
    lat: 24.9388,
    lng: 67.0434,
    keywords: [
      "nazimabad",
      "north nazimabad",
      "federal b",
      "fb area",
      "gulberg",
      "liaquatabad",
      "north karachi",
      "new karachi",
      "shadman",
      "buffer zone",
      "hydri",
      "water pump",
    ],
  },
  {
    district: "Korangi",
    lat: 24.8419,
    lng: 67.1476,
    keywords: [
      "korangi",
      "landhi",
      "shah faisal",
      "model colony",
      "qayyumabad",
      "mehmodabad",
      "mahmoodabad",
      "bhittai",
      "chakragoath",
      "darul uloom",
    ],
  },
  {
    district: "Malir",
    lat: 24.8937,
    lng: 67.2163,
    keywords: [
      "malir",
      "airport",
      "jinnah terminal",
      "gadap",
      "bin qasim",
      "steel town",
      "gulshan-e-hadid",
      "hadeed",
      "shah latif",
      "memon goth",
      "quaidabad",
      "khokhrapar",
      "cantt",
    ],
  },
  {
    district: "West",
    lat: 24.9565,
    lng: 66.9896,
    keywords: [
      "orangi",
      "manghopir",
      "surjani",
      "mominabad",
      "qasba",
      "banaras",
      "frontier",
      "metroville",
      "pahar ganj",
    ],
  },
  {
    district: "Keamari",
    lat: 24.8266,
    lng: 66.9736,
    keywords: [
      "keamari",
      "kemari",
      "hawksbay",
      "manora",
      "sandspit",
      "baldia",
      "site",
      "shershah",
      "maripur",
      "mauripur",
      "hub river",
      "itihad town",
      "saeedabad",
      "harbour",
      "port",
    ],
  },
];

function squaredDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = lat1 - lat2;
  const dLng = lng1 - lng2;
  return dLat * dLat + dLng * dLng;
}

export function getNearestKarachiDistrict(
  lat: number,
  lng: number
): KarachiDistrict {
  let best = DISTRICT_ANCHORS[0];
  let bestDist = Infinity;

  for (const anchor of DISTRICT_ANCHORS) {
    const dist = squaredDistance(lat, lng, anchor.lat, anchor.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = anchor;
    }
  }
  return best.district;
}

export function matchKarachiDistrictFromText(
  text: string
): KarachiDistrict | null {
  const lower = text.toLowerCase();
  for (const anchor of DISTRICT_ANCHORS) {
    if (anchor.keywords.some((kw) => lower.includes(kw))) {
      return anchor.district;
    }
  }
  return null;
}

export async function resolveKarachiDistrict(
  lat: number,
  lng: number
): Promise<{ district: KarachiDistrict; areaLabel: string | null }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const areaLabel: string | null =
        addr.suburb ||
        addr.neighbourhood ||
        addr.city_district ||
        addr.town ||
        addr.county ||
        null;

      const searchBlob = [
        addr.city_district,
        addr.county,
        addr.suburb,
        addr.neighbourhood,
        addr.town,
        addr.road,
        data?.display_name,
      ]
        .filter(Boolean)
        .join(" ");

      const matched = matchKarachiDistrictFromText(searchBlob);
      if (matched) {
        return { district: matched, areaLabel };
      }
      return {
        district: getNearestKarachiDistrict(lat, lng),
        areaLabel,
      };
    }
  } catch {
    // Offline or rate-limited — gracefully fall back to nearest district anchor
  }

  return {
    district: getNearestKarachiDistrict(lat, lng),
    areaLabel: null,
  };
}
