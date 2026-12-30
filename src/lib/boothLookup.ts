export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface GeocodedPlace extends GeoPoint {
  label: string;
}

export interface NearbyVenue extends GeoPoint {
  id: string;
  name: string;
  category: string;
  address?: string;
  distanceKm: number;
}

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const AMENITY_LABELS: Record<string, string> = {
  school: "School",
  college: "College",
  university: "University",
  community_centre: "Community Hall",
  townhall: "Town Hall",
};

const geocodeCache = new Map<string, GeocodedPlace>();
const venueCache = new Map<string, NearbyVenue[]>();

/** Great-circle distance in kilometers between two coordinates. */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Human-readable distance label (e.g. "450 m" or "1.4 km"). */
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  }
  return `${km.toFixed(1)} km`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 9000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildShortPlaceLabel(
  address?: Record<string, string | undefined>,
  fallback?: string,
): string {
  if (!address) {
    return fallback?.split(",").slice(0, 2).join(",").trim() || "Selected area";
  }
  const primary =
    address.suburb ||
    address.neighbourhood ||
    address.city_district ||
    address.town ||
    address.city ||
    address.village ||
    address.county;
  const secondary =
    address.city && address.city !== primary
      ? address.city
      : address.state_district || address.state;
  const parts = [primary, secondary].filter(Boolean);
  if (parts.length > 0) return parts.join(", ");
  return fallback?.split(",").slice(0, 2).join(",").trim() || "Selected area";
}

/** Geocode an Indian city, locality, or pincode using free OpenStreetMap Nominatim. */
export async function geocodePlace(query: string): Promise<GeocodedPlace | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const cacheKey = trimmed.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached) return cached;

  const url = `${NOMINATIM_BASE}/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=in&q=${encodeURIComponent(
    trimmed,
  )}`;
  const res = await fetchWithTimeout(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Location search failed (${res.status})`);
  }

  const data = (await res.json()) as Array<{
    lat: string;
    lon: string;
    display_name?: string;
    address?: Record<string, string | undefined>;
  }>;
  const first = data[0];
  if (!first) return null;

  const lat = Number(first.lat);
  const lng = Number(first.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const result: GeocodedPlace = {
    lat,
    lng,
    label: buildShortPlaceLabel(first.address, first.display_name),
  };
  geocodeCache.set(cacheKey, result);
  return result;
}

/** Reverse geocode coordinates into a short readable area label. */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&zoom=14&lat=${lat.toFixed(5)}&lon=${lng.toFixed(5)}`;
    const res = await fetchWithTimeout(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return "Your current location";
    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    return buildShortPlaceLabel(data.address, data.display_name);
  } catch {
    return "Your current location";
  }
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string | undefined>;
}

/** Parse, deduplicate, and sort Overpass elements into nearest named public venues. */
export function parseOverpassVenues(
  elements: OverpassElement[],
  origin: GeoPoint,
  limit = 10,
): NearbyVenue[] {
  const seenNames = new Set<string>();
  const parsed: NearbyVenue[] = [];

  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat !== "number" || typeof lng !== "number") continue;

    const tags = el.tags ?? {};
    const rawName = tags.name?.trim() || tags["name:en"]?.trim();
    if (!rawName) continue;

    const normName = rawName.toLowerCase().replace(/\s+/g, " ");
    if (seenNames.has(normName)) continue;
    seenNames.add(normName);

    const amenity = tags.amenity ?? "";
    const category = AMENITY_LABELS[amenity] || "Public Venue";
    const addrParts = [
      tags["addr:street"],
      tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:city"],
      tags["addr:postcode"],
    ].filter(Boolean);

    parsed.push({
      id: `${el.type}-${el.id}`,
      lat,
      lng,
      name: rawName,
      category,
      address: addrParts.length > 0 ? addrParts.join(", ") : undefined,
      distanceKm: haversineKm(origin, { lat, lng }),
    });
  }

  return parsed.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
}

/**
 * Fetch nearby public venues (schools, colleges, community halls, town halls)
 * commonly designated as polling stations in India using free Overpass API.
 */
export async function fetchNearbyVenues(
  lat: number,
  lng: number,
  radiusMeters = 3000,
  limit = 10,
): Promise<NearbyVenue[]> {
  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)},${radiusMeters}`;
  const cached = venueCache.get(cacheKey);
  if (cached) return cached;

  const query = `[out:json][timeout:10];(
    nwr["amenity"~"^(school|college|community_centre|townhall)$"]["name"](around:${radiusMeters},${lat.toFixed(5)},${lng.toFixed(5)});
  );out center 40;`;

  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: `data=${encodeURIComponent(query)}`,
        },
        11000,
      );
      if (!res.ok) {
        lastError = new Error(`Venue lookup failed (${res.status})`);
        continue;
      }
      const json = (await res.json()) as { elements?: OverpassElement[] };
      const venues = parseOverpassVenues(json.elements ?? [], { lat, lng }, limit);
      venueCache.set(cacheKey, venues);
      return venues;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error("Venue lookup failed");
    }
  }

  throw lastError ?? new Error("Nearby venue lookup timed out");
}
