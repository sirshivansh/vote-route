import { useMemo, useState } from "react";
import { Navigation, ExternalLink, MapPin } from "lucide-react";
import { SatelliteMap, type SatelliteMapMarker } from "@/components/SatelliteMap";

/**
 * Polling Booth Map powered by free Leaflet + Esri World Imagery satellite tiles
 * with automatic OpenStreetMap street-layer fallback (zero paid API keys required).
 */
export function BoothMap({ city }: { city?: string }) {
  const locationLabel = city?.trim() || "Mumbai";

  const markers = useMemo<SatelliteMapMarker[]>(
    () => [
      {
        id: "booth-14a",
        lat: 19.076,
        lng: 72.8777,
        badge: "Sample Station · 14A",
        title: `Govt. Primary School, ${locationLabel}`,
        description: "Confirm your exact assigned polling booth on electoralsearch.eci.gov.in.",
      },
      {
        id: "booth-14b",
        lat: 19.0802,
        lng: 72.8824,
        badge: "Sample Station · 14B",
        title: `Municipal High School, ${locationLabel}`,
        description: "Alternative preview marker — verify official booth details on ECI.",
      },
    ],
    [locationLabel],
  );

  const [activeId, setActiveId] = useState<string>("booth-14a");
  const activeBooth = markers.find((m) => m.id === activeId) || markers[0];

  const directionsUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(
    `polling booth ${locationLabel}`,
  )}`;

  return (
    <div
      className="overflow-hidden rounded-xl border border-border bg-card shadow-soft"
      role="region"
      aria-label="Polling Booth Map"
    >
      <SatelliteMap
        center={[19.076, 72.8777]}
        zoom={14}
        markers={markers}
        activeMarkerId={activeId}
        onSelectMarker={(marker) => setActiveId(marker.id)}
        defaultLayer="satellite"
        fitBounds
      />

      {/* Station selector pills */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/40 px-4 py-2.5 sm:px-5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Stations:
        </span>
        {markers.map((m) => {
          const selected = m.id === activeId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveId(m.id)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                selected
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <MapPin className="h-3 w-3" />
              {m.badge?.replace("Sample Station · ", "Booth ")}
            </button>
          );
        })}
      </div>

      {/* Selected station bar */}
      <div className="flex flex-col justify-between gap-3 border-t border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Selected · <span className="tabular-nums text-foreground">{activeBooth.badge}</span>
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
            {activeBooth.title}
          </div>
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
            <Navigation className="h-3.5 w-3.5" /> Open Map
          </a>
        </div>
      </div>
    </div>
  );
}
