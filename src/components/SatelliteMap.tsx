import { useEffect, useRef, useState } from "react";
import { Layers, Plus, Minus, WifiOff, RefreshCw, Maximize2, MapPin } from "lucide-react";
import type * as Leaflet from "leaflet";
import { cn } from "@/lib/utils";

export type MapLayerMode = "satellite" | "street";

export interface SatelliteMapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  description?: string;
  badge?: string;
  kind?: "booth" | "user";
}

interface SatelliteMapProps {
  center: [number, number];
  zoom?: number;
  markers?: SatelliteMapMarker[];
  activeMarkerId?: string | null;
  onSelectMarker?: (marker: SatelliteMapMarker) => void;
  defaultLayer?: MapLayerMode;
  fitBounds?: boolean;
  className?: string;
  ariaLabel?: string;
}

const ESRI_SATELLITE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ESRI_ATTRIBUTION =
  "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community";

const OSM_STREET_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPinIcon(
  L: typeof Leaflet,
  isActive: boolean,
  kind: "booth" | "user" = "booth",
): Leaflet.DivIcon {
  if (kind === "user") {
    return L.divIcon({
      className: "voteroute-leaflet-user",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
      html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;" aria-hidden="true">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(37,99,235,0.32);animation:vr-user-ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
        <span style="position:relative;width:14px;height:14px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 1px 6px rgba(15,23,42,0.4);"></span>
      </div>`,
    });
  }
  const fill = isActive ? "#1D4ED8" : "#059669";
  const ring = isActive ? "rgba(29,78,216,0.28)" : "rgba(5,150,105,0.24)";
  const size = isActive ? 34 : 28;
  return L.divIcon({
    className: "voteroute-leaflet-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size - 2],
    popupAnchor: [0, -(size - 4)],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="12" cy="10" r="9.5" fill="${ring}" />
      <path d="M12 2C7.86 2 4.5 5.36 4.5 9.5C4.5 14.88 12 22 12 22C12 22 19.5 14.88 19.5 9.5C19.5 5.36 16.14 2 12 2Z" fill="${fill}" stroke="#FFFFFF" stroke-width="1.6"/>
      <circle cx="12" cy="9.5" r="3" fill="#FFFFFF"/>
    </svg>`,
  });
}

/**
 * Reusable Leaflet satellite map with Esri World Imagery (default),
 * OpenStreetMap street fallback, SSR safety, and StrictMode-safe cleanup.
 */
export function SatelliteMap({
  center,
  zoom = 14,
  markers = [],
  activeMarkerId = null,
  onSelectMarker,
  defaultLayer = "satellite",
  fitBounds = true,
  className,
  ariaLabel = "Interactive polling booth map",
}: SatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const leafletRef = useRef<typeof Leaflet | null>(null);
  const layersRef = useRef<{ satellite: Leaflet.TileLayer; street: Leaflet.TileLayer } | null>(
    null,
  );
  const markerLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const markerInstancesRef = useRef<globalThis.Map<string, Leaflet.Marker>>(new globalThis.Map());
  const markerKindsRef = useRef<globalThis.Map<string, "booth" | "user">>(new globalThis.Map());
  const markersSignatureRef = useRef<string>("");
  const onSelectRef = useRef(onSelectMarker);
  onSelectRef.current = onSelectMarker;

  const [layer, setLayer] = useState<MapLayerMode>(defaultLayer);
  const [ready, setReady] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );
  const [retryToken, setRetryToken] = useState(0);

  const centerLat = center[0];
  const centerLng = center[1];
  const initialCenterRef = useRef<[number, number]>([centerLat, centerLng]);
  const initialZoomRef = useRef<number>(zoom);
  const initialLayerRef = useRef<MapLayerMode>(defaultLayer);

  useEffect(() => {
    const goOnline = () => {
      setIsOffline(false);
      setTileError(false);
    };
    const goOffline = () => setIsOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Initialize Leaflet dynamically (SSR-safe & StrictMode-safe)
  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const node = containerRef.current;
    const markerInstances = markerInstancesRef.current;
    if (!node) return;

    async function setup() {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      // Clear stale Leaflet instance id if React StrictMode remounts cleanly
      const el = containerRef.current as HTMLDivElement & { _leaflet_id?: number | null };
      if (el._leaflet_id) {
        el._leaflet_id = null;
      }

      const map = L.map(containerRef.current, {
        center: initialCenterRef.current,
        zoom: initialZoomRef.current,
        zoomControl: false,
        attributionControl: true,
      });

      const satellite = L.tileLayer(ESRI_SATELLITE_URL, {
        attribution: ESRI_ATTRIBUTION,
        maxZoom: 19,
      });
      const street = L.tileLayer(OSM_STREET_URL, {
        attribution: OSM_ATTRIBUTION,
        maxZoom: 19,
      });

      let satErrors = 0;
      let osmErrors = 0;
      satellite.on("load", () => {
        satErrors = 0;
        setTileError(false);
      });
      street.on("load", () => {
        osmErrors = 0;
        setTileError(false);
      });
      satellite.on("tileerror", () => {
        satErrors += 1;
        if (satErrors >= 3 && !cancelled) {
          if (navigator.onLine) {
            // Auto-fall back to OpenStreetMap street tiles
            if (map.hasLayer(satellite)) {
              map.removeLayer(satellite);
              street.addTo(map);
              setLayer("street");
            }
          } else {
            setTileError(true);
          }
        }
      });
      street.on("tileerror", () => {
        osmErrors += 1;
        if (osmErrors >= 3 && !cancelled) {
          setTileError(true);
        }
      });

      (initialLayerRef.current === "street" ? street : satellite).addTo(map);
      const markerGroup = L.layerGroup().addTo(map);

      leafletRef.current = L;
      mapRef.current = map;
      layersRef.current = { satellite, street };
      markerLayerRef.current = markerGroup;

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          map.invalidateSize({ animate: false });
        });
        resizeObserver.observe(containerRef.current);
      }

      setReady(true);
    }

    void setup();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      layersRef.current = null;
      markerLayerRef.current = null;
      markerInstances.clear();
      markersSignatureRef.current = "";
      setReady(false);
    };
  }, [retryToken]);

  // Recenter smoothly when center prop updates without recreating the map or dropping active layer
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (markers.length <= 1) {
      map.setView([centerLat, centerLng], zoom, { animate: true });
    }
  }, [ready, centerLat, centerLng, zoom, markers.length]);

  // Switch active tile layer
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;

    if (layer === "satellite") {
      if (map.hasLayer(layers.street)) map.removeLayer(layers.street);
      if (!map.hasLayer(layers.satellite)) layers.satellite.addTo(map);
    } else {
      if (map.hasLayer(layers.satellite)) map.removeLayer(layers.satellite);
      if (!map.hasLayer(layers.street)) layers.street.addTo(map);
    }
  }, [layer]);

  // Render markers, tooltips, popups & fit-bounds when marker data changes
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const group = markerLayerRef.current;
    if (!ready || !L || !map || !group) return;

    group.clearLayers();
    markerInstancesRef.current.clear();
    markerKindsRef.current.clear();
    const boundsPoints: Array<[number, number]> = [];

    for (const m of markers) {
      const kind = m.kind ?? "booth";
      const leafletMarker = L.marker([m.lat, m.lng], {
        icon: buildPinIcon(L, m.id === activeMarkerId, kind),
        title: m.title,
        zIndexOffset: kind === "user" ? 1000 : m.id === activeMarkerId ? 500 : 0,
      });

      leafletMarker.bindTooltip(escapeHtml(m.title), {
        direction: "top",
        offset: [0, kind === "user" ? -14 : -28],
      });

      const popupHtml = `<div style="font-family:Inter,system-ui,sans-serif;min-width:160px;">
        ${m.badge ? `<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${kind === "user" ? "#2563eb" : "#059669"};letter-spacing:0.04em;margin-bottom:2px;">${escapeHtml(m.badge)}</div>` : ""}
        <div style="font-size:13px;font-weight:600;color:#0f172a;">${escapeHtml(m.title)}</div>
        ${m.description ? `<div style="font-size:11px;color:#475569;margin-top:3px;line-height:1.4;">${escapeHtml(m.description)}</div>` : ""}
      </div>`;
      leafletMarker.bindPopup(popupHtml);

      if (kind === "booth") {
        leafletMarker.on("click", () => {
          onSelectRef.current?.(m);
        });
      }

      leafletMarker.addTo(group);
      markerInstancesRef.current.set(m.id, leafletMarker);
      markerKindsRef.current.set(m.id, kind);
      boundsPoints.push([m.lat, m.lng]);
    }

    const signature = markers
      .map((m) => `${m.id}:${m.lat.toFixed(4)},${m.lng.toFixed(4)}`)
      .join("|");
    if (signature !== markersSignatureRef.current) {
      markersSignatureRef.current = signature;
      if (fitBounds && boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 15 });
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], zoom);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- activeMarkerId is updated in place below to preserve zoom & popups
  }, [ready, markers, fitBounds, zoom]);

  // Update active marker icon in place without resetting zoom or closing open popups
  useEffect(() => {
    const L = leafletRef.current;
    if (!ready || !L) return;
    markerInstancesRef.current.forEach((marker, id) => {
      const kind = markerKindsRef.current.get(id) ?? "booth";
      marker.setIcon(buildPinIcon(L, id === activeMarkerId, kind));
      if (kind === "booth") {
        marker.setZIndexOffset(id === activeMarkerId ? 500 : 0);
      }
    });
  }, [ready, activeMarkerId]);

  function handleZoom(delta: number) {
    const map = mapRef.current;
    if (!map) return;
    map.setZoom(Math.max(3, Math.min(19, map.getZoom() + delta)));
  }

  function handleFitBounds() {
    const map = mapRef.current;
    if (!map) return;
    if (markers.length > 1) {
      map.fitBounds(
        markers.map((m) => [m.lat, m.lng] as [number, number]),
        { padding: [36, 36], maxZoom: 15 },
      );
    } else {
      map.setView([centerLat, centerLng], zoom);
    }
  }

  function handleRetry() {
    initialCenterRef.current = [centerLat, centerLng];
    initialZoomRef.current = zoom;
    initialLayerRef.current = layer;
    setTileError(false);
    setRetryToken((n) => n + 1);
  }

  const showFallback = isOffline || tileError;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-muted",
        className || "aspect-video sm:aspect-[21/9]",
      )}
      role="region"
      aria-label={ariaLabel}
    >
      <div ref={containerRef} className="z-0 h-full w-full" />

      {!ready && !showFallback && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-muted">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
            <MapPin className="h-5 w-5" />
          </div>
          <span className="text-xs font-medium text-muted-foreground">Loading satellite map…</span>
        </div>
      )}

      {showFallback && (
        <div className="absolute inset-0 z-[850] flex items-center justify-center bg-muted/90 p-4 backdrop-blur-sm">
          <div className="max-w-xs rounded-xl border border-border bg-card p-5 text-center shadow-soft">
            <div className="mx-auto mb-2.5 grid h-9 w-9 place-items-center rounded-lg bg-saffron/15 text-saffron-foreground">
              <WifiOff className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              {isOffline ? "You appear to be offline" : "Map tiles unavailable"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Switch to the street layer or retry once your connection is restored.
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTileError(false);
                  setLayer((l) => (l === "satellite" ? "street" : "satellite"));
                }}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
              >
                <Layers className="h-3 w-3" /> Switch layer
              </button>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                <RefreshCw className="h-3 w-3" /> Retry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active layer badge */}
      <div className="pointer-events-none absolute left-3 top-3 z-[800]">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card/95 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-sm">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              layer === "satellite" ? "bg-leaf" : "bg-primary",
            )}
          />
          <span>{layer === "satellite" ? "Esri Satellite" : "OpenStreetMap"}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="absolute right-3 top-3 z-[800] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => handleZoom(1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-muted"
          aria-label="Zoom in map"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-muted"
          aria-label="Zoom out map"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setLayer((l) => (l === "satellite" ? "street" : "satellite"))}
          title={
            layer === "satellite"
              ? "Switch to OpenStreetMap street layer"
              : "Switch to Esri Satellite"
          }
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-muted"
          aria-label="Toggle satellite and street map layers"
        >
          <Layers className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleFitBounds}
          title="Recenter map"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-muted"
          aria-label="Fit map to markers"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
