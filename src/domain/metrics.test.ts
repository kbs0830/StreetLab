import { describe, expect, it } from "vitest";
import { evaluateStreet } from "./metrics";
import { STREET_PRESETS } from "./presets";
import type { StreetDesign } from "./types";

function los(segments: StreetDesign["segments"]) {
  return evaluateStreet({ name: "los", rowWidthM: 20, segments }).pedestrianLos;
}

describe("STREET_PRESETS invariants", () => {
  it("every preset sums exactly to its declared ROW width with zero overflow", () => {
    for (const preset of STREET_PRESETS) {
      const m = evaluateStreet(preset.design);
      expect(m.usedWidthM, preset.id).toBe(preset.design.rowWidthM);
      expect(m.remainingWidthM, preset.id).toBe(0);
      expect(m.diagnostics.some((d) => d.id === "row-overflow"), preset.id).toBe(false);
    }
  });
});

describe("evaluateStreet", () => {
  it("flags Kaohsiung 20m car-centric preset for missing physical sidewalk, wide lanes, and no refuge island", () => {
    const before = STREET_PRESETS.find((p) => p.id === "khh-20m-before")!;
    const m = evaluateStreet(before.design);

    const ids = new Set(m.diagnostics.map((d) => d.id));
    expect(ids.has("no-physical-sidewalk")).toBe(true);
    expect(ids.has("missing-refuge-island")).toBe(true);
    expect(ids.has("wide-motor-lane")).toBe(true);
    expect(m.maxConsecutiveMotorLanes).toBe(4);
  });

  it("shows human-centered 20m redesign increases total PPHPD and shortens crossing exposure", () => {
    const before = evaluateStreet(STREET_PRESETS.find((p) => p.id === "khh-20m-before")!.design);
    const after = evaluateStreet(STREET_PRESETS.find((p) => p.id === "khh-20m-after")!.design);

    expect(after.capacityPphpd.total).toBeGreaterThan(before.capacityPphpd.total);
    expect(after.crossingTimeSeniorS).toBeLessThan(before.crossingTimeSeniorS);
    expect(after.physicalSidewalkWidthM).toBeGreaterThanOrEqual(5);
    expect(after.hasRefugeIsland).toBe(true);
  });

  it("grades LOS F without a physical sidewalk, however wide the painted or arcade space is", () => {
    expect(los([{ id: "a", kind: "marked-sidewalk", widthM: 3 }])).toBe("F");
    expect(los([{ id: "a", kind: "arcade", widthM: 4.5 }])).toBe("F");
    expect(los([{ id: "a", kind: "sidewalk", widthM: 1 }])).toBe("A");
  });

  it("reports row-overflow when segments exceed ROW width", () => {
    const m = evaluateStreet({
      name: "overflow",
      rowWidthM: 12,
      segments: [
        { id: "a", kind: "motor-lane", widthM: 3.5 },
        { id: "b", kind: "motor-lane", widthM: 3.5 },
        { id: "c", kind: "motor-lane", widthM: 3.5 },
        { id: "d", kind: "sidewalk", widthM: 2.5 },
      ],
    });
    expect(m.remainingWidthM).toBe(-1);
    expect(m.diagnostics.some((d) => d.id === "row-overflow")).toBe(true);
  });
});

function crossing(segments: StreetDesign["segments"]) {
  return evaluateStreet({ name: "x", rowWidthM: 20, segments }).maxContinuousCrossingM;
}

describe("crossing distance", () => {
  it("excludes painted sidewalks at both outer edges (20 m preset is 17 m)", () => {
    const m = evaluateStreet(STREET_PRESETS.find((p) => p.id === "khh-20m-before")!.design);
    expect(m.maxContinuousCrossingM).toBe(17);
    expect(m.crossingTimeSeniorS).toBe(21.25);
  });

  it("excludes a whole contiguous pedestrian run at an edge", () => {
    expect(
      crossing([
        { id: "a", kind: "arcade", widthM: 2 },
        { id: "b", kind: "marked-sidewalk", widthM: 1.5 },
        { id: "c", kind: "motor-lane", widthM: 3 },
        { id: "d", kind: "marked-sidewalk", widthM: 1 },
        { id: "e", kind: "marked-sidewalk", widthM: 1 },
      ]),
    ).toBe(3);
  });

  it("still counts painted sidewalk in the middle of the street", () => {
    expect(
      crossing([
        { id: "a", kind: "motor-lane", widthM: 3 },
        { id: "b", kind: "marked-sidewalk", widthM: 1.5 },
        { id: "c", kind: "motor-lane", widthM: 3 },
      ]),
    ).toBe(7.5);
  });

  it("is zero when the street is all pedestrian space", () => {
    expect(crossing([{ id: "a", kind: "marked-sidewalk", widthM: 3 }])).toBe(0);
  });
});
