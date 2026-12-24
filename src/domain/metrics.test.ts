import { zh } from "../i18n/zh";
import { describe, expect, it } from "vitest";
import { SEGMENT_CATALOG } from "./catalog";
import { evaluateStreet, scooterLanePph } from "./metrics";
import { STREET_PRESETS } from "./presets";
import type { LaneDirection, SegmentKind, StreetDesign } from "./types";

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

    expect(after.capacityPph.total).toBeGreaterThan(before.capacityPph.total);
    expect(after.crossingTimeSeniorS).toBeLessThan(before.crossingTimeSeniorS);
    expect(after.physicalSidewalkWidthM).toBeGreaterThanOrEqual(5);
    expect(after.hasRefugeIsland).toBe(true);
  });

  it("grades LOS F without a physical sidewalk, however wide the painted or arcade space is", () => {
    expect(los([{ id: "a", kind: "marked-sidewalk", widthM: 3 }])).toBe("F");
    expect(los([{ id: "a", kind: "arcade", widthM: 4.5 }])).toBe("F");
    expect(los([{ id: "a", kind: "sidewalk", widthM: 2 }])).toBe("A");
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

const sidewalk1m = (vp: number) =>
  evaluateStreet(
    { name: "los", rowWidthM: 20, segments: [{ id: "a", kind: "sidewalk", widthM: 1 }] },
    { peakPedFlowPph: vp * 60, shyDistanceM: 0 },
  ).pedestrianLos;

const refuge = (motorWidths: number[], island = false) => {
  const found = evaluateStreet({
    name: "refuge",
    rowWidthM: 40,
    segments: [
      ...motorWidths.map((widthM, i) => ({ id: `m${i}`, kind: "motor-lane" as const, widthM })),
      ...(island ? [{ id: "r", kind: "refuge-island" as const, widthM: 2 }] : []),
    ],
  }).diagnostics.find((d) => d.id === "missing-refuge-island");
  return found && zh.diagnostics["missing-refuge-island"](found as never).title;
};

const narrow = (rowWidthM: number, widthM: number) =>
  evaluateStreet({
    name: "sw",
    rowWidthM,
    segments: [{ id: "a", kind: "sidewalk", widthM }],
  }).diagnostics.some((d) => d.id === "narrow-sidewalk");

const street = (left: number, right: number) =>
  evaluateStreet({
    name: "sides",
    rowWidthM: 20,
    segments: [
      ...(left ? [{ id: "l", kind: "sidewalk" as const, widthM: left }] : []),
      { id: "b", kind: "buffer", widthM: 1 },
      { id: "m1", kind: "motor-lane", widthM: 3 },
      { id: "m2", kind: "motor-lane", widthM: 3 },
      ...(right ? [{ id: "r", kind: "sidewalk" as const, widthM: right }] : []),
    ],
  });

const losAtPhf = (peakHourFactor: number) =>
  evaluateStreet(
    { name: "phf", rowWidthM: 20, segments: [{ id: "a", kind: "sidewalk", widthM: 1 }] },
    { peakPedFlowPph: 22 * 60, shyDistanceM: 0, peakHourFactor },
  ).pedestrianLos;

describe("pedestrian LOS by side", () => {
  it("does not let a wide sidewalk hide a missing one on the other side", () => {
    const m = street(3, 0);
    expect([m.sides.left.los, m.sides.right.los, m.pedestrianLos]).toEqual(["A", "F", "F"]);
  });

  it("subtracts shy distance on both edges and reports the worse side", () => {
    const m = street(3, 1); // 右側有效 0.4 m，承擔 300 人／時 → 12.5 人/分/公尺
    expect([m.sides.left.effectiveWidthM, m.sides.right.effectiveWidthM]).toEqual([2.4, 0.4]);
    expect(m.pedestrianLos).toBe("A");
    const busy = evaluateStreet(
      { name: "busy", rowWidthM: 20, segments: [
        { id: "l", kind: "sidewalk", widthM: 3 },
        { id: "m", kind: "motor-lane", widthM: 3 },
        { id: "r", kind: "sidewalk", widthM: 1 },
      ] },
      { peakPedFlowPph: 1200 },
    );
    expect([busy.sides.left.los, busy.sides.right.los, busy.pedestrianLos]).toEqual(["A", "B", "B"]);
  });

  it("raises the flow rate when demand is concentrated (PHF)", () => {
    expect([losAtPhf(1), losAtPhf(0.8)]).toEqual(["A", "B"]);
  });
});

const lanes = (...directions: (LaneDirection | undefined)[]) =>
  evaluateStreet({
    name: "dir",
    rowWidthM: 20,
    segments: directions.map((direction, i) => ({
      id: `m${i}`,
      kind: "motor-lane" as const,
      widthM: 3,
      ...(direction && { direction }),
    })),
  });

describe("directional capacity", () => {
  it("splits a symmetric four-lane road so PPHPD is half of the two-way total", () => {
    const m = lanes(undefined, undefined, undefined, undefined);
    expect(m.capacityPph.total).toBe(4400);
    expect(m.capacityByDirection).toEqual({ up: 2200, down: 2200 });
    expect(m.peakDirectionPphpd).toBe(2200);
  });

  it("respects explicit directions and shares a middle lane", () => {
    expect(lanes("up", "up", "up", "down").peakDirectionPphpd).toBe(3300);
    expect(lanes(undefined, undefined, undefined).capacityByDirection).toEqual({
      up: 1650,
      down: 1650,
    });
  });
});

const single = (kind: SegmentKind, widthM: number, params = {}) =>
  evaluateStreet(
    { name: "one", rowWidthM: 20, segments: [{ id: "a", kind, widthM }] },
    params,
  ).capacityPph.total;

describe("new lane kinds and adjustable parameters", () => {
  it("derives scooter capacity from the capacity manual and never extrapolates past W90 = 3.4 m", () => {
    expect(single("scooter-lane", 2)).toBe(SEGMENT_CATALOG["scooter-lane"].basePphpd);
    expect(scooterLanePph(1.5)).toBeLessThan(scooterLanePph(2));
    expect(scooterLanePph(4)).toBe(scooterLanePph(3));
  });

  it("does not count turning lanes or bus bays as through capacity", () => {
    expect([single("left-turn-lane", 3), single("bus-bay", 3)]).toEqual([0, 0]);
  });

  it("keeps the documented bases at default parameters and scales with inputs", () => {
    expect([single("motor-lane", 3), single("bus-lane", 3)]).toEqual([
      SEGMENT_CATALOG["motor-lane"].basePphpd,
      SEGMENT_CATALOG["bus-lane"].basePphpd,
    ]);
    expect(single("motor-lane", 3, { carOccupancy: 1.7 })).toBe(1438);
    expect(single("bus-lane", 3, { busesPerHour: 12, busLoad: 40 })).toBe(480);
  });

  it("applies bus-stop losses only on the side without a bus bay", () => {
    const m = evaluateStreet(
      {
        name: "bay",
        rowWidthM: 20,
        segments: [
          { id: "b", kind: "bus-bay", widthM: 3 },
          { id: "l", kind: "motor-lane", widthM: 3 },
          { id: "r", kind: "motor-lane", widthM: 3 },
        ],
      },
      { busStopLossPct: 20 },
    );
    expect(m.capacityByDirection).toEqual({ down: 1100, up: 880 });
  });
});

describe("sourced thresholds (docs/MODEL.md)", () => {
  it("uses the Taiwan capacity manual table 19.5 commercial thresholds", () => {
    const limits = [22, 29, 48, 59, 72];
    expect(limits.map(sidewalk1m)).toEqual(["A", "B", "C", "D", "E"]);
    expect(limits.map((v) => sidewalk1m(v + 1))).toEqual(["B", "C", "D", "E", "F"]);
  });

  it("asks for a refuge island by crossing length: 15 m advised, 25 m required", () => {
    expect(refuge([3.5, 3.5, 3.5, 3.5])).toBeUndefined(); // 14 m
    expect(refuge([3, 3, 3, 3, 3])).toContain("15 m");
    expect(refuge([4, 4, 4, 4, 4.5, 4.5])).toContain("25 m");
    expect(refuge([3, 3, 3, 3, 3], true)).toBeUndefined();
  });

  it("allows 1.2 m sidewalks only on streets up to 12 m wide", () => {
    expect([narrow(12, 1.25), narrow(12, 1), narrow(15, 1.25), narrow(15, 1.5)]).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it("walks at 1.0 m/s (general) and 0.8 m/s (senior)", () => {
    const m = evaluateStreet(STREET_PRESETS.find((p) => p.id === "khh-20m-before")!.design);
    expect([m.crossingTimeAdultS, m.crossingTimeSeniorS]).toEqual([17, 21.25]);
  });

  it("rates one LRT track at the current Kaohsiung timetable: 6 trains x 250 people", () => {
    const m = evaluateStreet({
      name: "lrt",
      rowWidthM: 20,
      segments: [{ id: "a", kind: "lrt-lane", widthM: 3.5 }],
    });
    expect(m.capacityPph.total).toBe(1500);
  });
});
