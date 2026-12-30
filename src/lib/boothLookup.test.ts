import { describe, it, expect } from "vitest";
import { formatDistance, haversineKm, parseOverpassVenues } from "./boothLookup";

describe("boothLookup", () => {
  it("computes haversine distance accurately", () => {
    const mumbai = { lat: 19.076, lng: 72.8777 };
    const nearby = { lat: 19.085, lng: 72.8777 };
    const km = haversineKm(mumbai, nearby);
    expect(km).toBeGreaterThan(0.9);
    expect(km).toBeLessThan(1.1);
    expect(haversineKm(mumbai, mumbai)).toBeCloseTo(0, 5);
  });

  it("formats distances cleanly in meters and kilometers", () => {
    expect(formatDistance(0.02)).toBe("50 m");
    expect(formatDistance(0.46)).toBe("450 m");
    expect(formatDistance(1.26)).toBe("1.3 km");
  });

  it("parses, deduplicates, sorts by distance, and respects limit", () => {
    const origin = { lat: 19.076, lng: 72.8777 };
    const venues = parseOverpassVenues(
      [
        {
          type: "way",
          id: 1,
          center: { lat: 19.09, lon: 72.88 },
          tags: { name: "Far High School", amenity: "school", "addr:street": "MG Road" },
        },
        {
          type: "node",
          id: 2,
          lat: 19.077,
          lon: 72.878,
          tags: { name: "Near Community Hall", amenity: "community_centre" },
        },
        {
          type: "node",
          id: 3,
          lat: 19.0775,
          lon: 72.8785,
          tags: { name: "near community hall", amenity: "community_centre" },
        },
        {
          type: "node",
          id: 4,
          lat: 19.078,
          lon: 72.879,
          tags: { amenity: "school" },
        },
        {
          type: "node",
          id: 5,
          lat: 19.08,
          lon: 72.88,
          tags: { name: "City College", amenity: "college" },
        },
      ],
      origin,
      2,
    );

    expect(venues).toHaveLength(2);
    expect(venues[0].name).toBe("Near Community Hall");
    expect(venues[0].category).toBe("Community Hall");
    expect(venues[1].name).toBe("City College");
    expect(venues[1].category).toBe("College");
    expect(venues[0].distanceKm).toBeLessThan(venues[1].distanceKm);
  });
});
