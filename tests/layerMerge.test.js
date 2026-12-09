import { describe, expect, it } from "vitest";
import { buildMergedServices } from "../src/components/map/ArcGisMapView";

describe("ArcGisMapView buildMergedServices", () => {
  it("merges multiple GIS_LAYERS groups sharing the same MapServer URL", () => {
    const merged = buildMergedServices();
    const urbanTemp = merged.find((s) => s.url.includes("temp_n/urbangis_temp/MapServer"));
    expect(urbanTemp).toBeDefined();
    // Administrative Boundaries (7) + Properties (5) + Green Space (9) + Transportation (10) + Water Bodies (3) + Landmarks (1) = 35 unique sublayers
    const ids = urbanTemp.layers.map((l) => l.id);
    expect(ids).toContain(3);   // MP District (Administrative Boundaries)
    expect(ids).toContain(94);  // MP ULB (Administrative Boundaries)
    expect(ids).toContain(14);  // Property (Properties)
    expect(ids).toContain(45);  // Roads (Transportation)
    expect(ids).toContain(69);  // Rivers (Water Bodies)
    expect(ids).toContain(79);  // Important Landmarks (Landmarks)
    expect(new Set(ids).size).toBe(ids.length);
  });
});
