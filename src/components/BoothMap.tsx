import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Navigation,
  ExternalLink,
  MapPin,
  LocateFixed,
  Search,
  Loader2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { SatelliteMap, type SatelliteMapMarker } from "@/components/SatelliteMap";
import {
  fetchNearbyVenues,
  formatDistance,
  geocodePlace,
  reverseGeocode,
  type GeoPoint,
  type NearbyVenue,
} from "@/lib/boothLookup";

const DEFAULT_CENTER: GeoPoint = { lat: 19.076, lng: 72.8777 };
const DEFAULT_LABEL = "Mumbai";
const SEARCH_RADIUS_METERS = 3000;
const MAX_VENUES = 10;

type OriginSource = "gps" | "search" | "profile" | "default";

/**
 * Live Polling Station & Nearby Venue Map powered by:
 * - Browser GPS geolocation (on demand) + OpenStreetMap Nominatim search
 * - Live OpenStreetMap Overpass API lookup for nearby schools, colleges & civic halls
 * - Free Esri World Imagery satellite tiles + OpenStreetMap street fallback
 */
export function BoothMap({ city }: { city?: string }) {
  const [origin, setOrigin] = useState<GeoPoint>(DEFAULT_CENTER);
  const [originLabel, setOriginLabel] = useState<string>(city?.trim() || DEFAULT_LABEL);
  const [originSource, setOriginSource] = useState<OriginSource>("default");

  const [searchText, setSearchText] = useState("");
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [venues, setVenues] = useState<NearbyVenue[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lastCityRef = useRef<string>("");

  const loadVenuesFor = useCallback(async (point: GeoPoint) => {
    setLoadingVenues(true);
    setError(null);
    try {
      const results = await fetchNearbyVenues(
        point.lat,
        point.lng,
        SEARCH_RADIUS_METERS,
        MAX_VENUES,
      );
      setVenues(results);
      setActiveId((prev) =>
        prev && results.some((v) => v.id === prev) ? prev : (results[0]?.id ?? null),
      );
      if (results.length === 0) {
        setError(
          "No named schools or civic halls found within 3 km on OpenStreetMap. Try searching a nearby area or verify directly on ECI.",
        );
      }
    } catch {
      setVenues([]);
      setActiveId(null);
      setError(
        "Could not load nearby venues right now (OpenStreetMap Overpass is busy). Click Retry or verify directly on ECI.",
      );
    } finally {
      setLoadingVenues(false);
    }
  }, []);

  // Load initial location from profile city (or default Mumbai)
  useEffect(() => {
    const trimmedCity = city?.trim() || "";
    const key = trimmedCity.toLowerCase() || "__default__";
    if (lastCityRef.current === key) return;
    lastCityRef.current = key;

    let cancelled = false;
    async function init() {
      if (!trimmedCity) {
        setOrigin(DEFAULT_CENTER);
        setOriginLabel(DEFAULT_LABEL);
        setOriginSource("default");
        await loadVenuesFor(DEFAULT_CENTER);
        return;
      }

      setSearching(true);
      setError(null);
      try {
        const place = await geocodePlace(trimmedCity);
        if (cancelled) return;
        if (place) {
          setOrigin({ lat: place.lat, lng: place.lng });
          setOriginLabel(place.label);
          setOriginSource("profile");
          await loadVenuesFor({ lat: place.lat, lng: place.lng });
        } else {
          setOrigin(DEFAULT_CENTER);
          setOriginLabel(DEFAULT_LABEL);
          setOriginSource("default");
          await loadVenuesFor(DEFAULT_CENTER);
        }
      } catch {
        if (!cancelled) {
          setOrigin(DEFAULT_CENTER);
          setOriginLabel(DEFAULT_LABEL);
          setOriginSource("default");
          await loadVenuesFor(DEFAULT_CENTER);
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [city, loadVenuesFor]);

  async function handleUseMyLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError(
        "Geolocation is not supported in this browser. Search your city or pincode instead.",
      );
      return;
    }

    setLocating(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const point: GeoPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setOrigin(point);
        setOriginSource("gps");
        setOriginLabel("Your current location");
        setLocating(false);

        const [resolvedLabel] = await Promise.all([
          reverseGeocode(point.lat, point.lng),
          loadVenuesFor(point),
        ]);
        setOriginLabel(resolvedLabel);
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError(
            "Location access was denied. Allow location in browser settings or search your city / pincode above.",
          );
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setError("Location request timed out. Try again or search your city / pincode above.");
        } else {
          setError("Could not detect your location. Search your city / pincode above.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    const query = searchText.trim();
    if (!query) return;

    setSearching(true);
    setError(null);
    try {
      const place = await geocodePlace(query);
      if (!place) {
        setError(`No location found for "${query}". Try a city name, area, or 6-digit pincode.`);
        return;
      }
      setOrigin({ lat: place.lat, lng: place.lng });
      setOriginLabel(place.label);
      setOriginSource("search");
      await loadVenuesFor({ lat: place.lat, lng: place.lng });
    } catch {
      setError("Location search failed. Please check your connection and try again.");
    } finally {
      setSearching(false);
    }
  }

  const markers = useMemo<SatelliteMapMarker[]>(() => {
    const items: SatelliteMapMarker[] = [
      {
        id: "__origin__",
        lat: origin.lat,
        lng: origin.lng,
        kind: "user",
        badge: originSource === "gps" ? "Your GPS Location" : "Search Center",
        title: originSource === "gps" ? `You are near ${originLabel}` : originLabel,
        description: "Showing nearby schools, colleges & civic halls within 3 km.",
      },
    ];
    for (const v of venues) {
      items.push({
        id: v.id,
        lat: v.lat,
        lng: v.lng,
        kind: "booth",
        badge: `${v.category} · ${formatDistance(v.distanceKm)}`,
        title: v.name,
        description:
          v.address ||
          "Nearby public venue from OpenStreetMap — confirm official polling booth on ECI.",
      });
    }
    return items;
  }, [origin, originLabel, originSource, venues]);

  const activeVenue = venues.find((v) => v.id === activeId) || venues[0] || null;

  const directionsUrl = activeVenue
    ? `https://www.openstreetmap.org/directions?from=${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}&to=${activeVenue.lat.toFixed(5)},${activeVenue.lng.toFixed(5)}`
    : `https://www.openstreetmap.org/?mlat=${origin.lat.toFixed(5)}&mlon=${origin.lng.toFixed(5)}#map=15/${origin.lat.toFixed(5)}/${origin.lng.toFixed(5)}`;

  const busy = locating || searching;

  return (
    <div
      className="overflow-hidden rounded-xl border border-border bg-card shadow-soft"
      role="region"
      aria-label="Polling Booth and Nearby Venue Map"
    >
      {/* Location controls bar */}
      <div className="flex flex-col gap-2 border-b border-border bg-card px-3.5 py-3 sm:flex-row sm:items-center sm:px-4">
        <form onSubmit={handleSearch} className="flex min-w-0 flex-1 items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search city, area, or pincode (e.g. Andheri West, 400053)"
              aria-label="Search city, area, or pincode"
              className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !searchText.trim()}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Search"}
          </button>
        </form>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          {locating ? "Locating…" : "Use my location"}
        </button>
      </div>

      {/* Satellite Map */}
      <SatelliteMap
        center={[origin.lat, origin.lng]}
        zoom={14}
        markers={markers}
        activeMarkerId={activeVenue?.id ?? null}
        onSelectMarker={(marker) => setActiveId(marker.id)}
        defaultLayer="satellite"
        fitBounds
      />

      {/* Status & venue count bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2 text-[11px] sm:px-5">
        <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
          {loadingVenues ? (
            <>
              <Loader2 className="h-3 w-3 shrink-0 animate-spin text-primary" />
              <span>Finding schools & civic halls near {originLabel}…</span>
            </>
          ) : (
            <>
              <MapPin className="h-3 w-3 shrink-0 text-leaf" />
              <span className="truncate">
                <strong className="font-semibold text-foreground">{venues.length}</strong> nearby{" "}
                {venues.length === 1 ? "venue" : "venues"} within 3 km of{" "}
                <strong className="font-semibold text-foreground">{originLabel}</strong>
                {originSource === "gps" ? " (GPS)" : ""}
              </span>
            </>
          )}
        </div>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          OpenStreetMap · Verify exact booth on ECI
        </span>
      </div>

      {/* Error notice */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-saffron/30 bg-saffron/10 px-4 py-2.5 text-xs text-foreground sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-saffron-foreground" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadVenuesFor(origin)}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-[11px] font-medium hover:bg-muted"
          >
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      {/* Nearby venues selector list */}
      {venues.length > 0 && (
        <div className="border-t border-border bg-muted/20 px-4 py-2.5 sm:px-5">
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {venues.map((v, idx) => {
              const selected = v.id === activeVenue?.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveId(v.id)}
                  className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                    selected
                      ? "border-primary/40 bg-primary-soft text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="tabular-nums text-[10px] opacity-70">{idx + 1}.</span>
                  <span className="max-w-[190px] truncate">{v.name}</span>
                  <span className="shrink-0 tabular-nums text-[10px] opacity-75">
                    {formatDistance(v.distanceKm)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected venue bar */}
      <div className="flex flex-col justify-between gap-3 border-t border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {activeVenue ? (
              <>
                {activeVenue.category} ·{" "}
                <span className="tabular-nums text-foreground">
                  {formatDistance(activeVenue.distanceKm)} away
                </span>
              </>
            ) : (
              <>
                Area · <span className="text-foreground">{originLabel}</span>
              </>
            )}
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
            {activeVenue ? activeVenue.name : "Verify your official assigned booth on ECI"}
          </div>
          {activeVenue?.address && (
            <div className="truncate text-xs text-muted-foreground">{activeVenue.address}</div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="https://electoralsearch.eci.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            Verify on ECI <ExternalLink className="h-3 w-3 text-muted-foreground" />
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Navigation className="h-3.5 w-3.5" /> Directions
          </a>
        </div>
      </div>
    </div>
  );
}
