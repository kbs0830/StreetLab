import { zh } from "../i18n/zh";
import { describe, expect, it } from "vitest";
import {
  addSegment,
  buildDeltaTiles,
  compareMetrics,
  computeModeEfficiency,
  mirrorLeftHalf,
  moveSegment,
  removeSegment,
  resizeSegment,
  setSegmentDirection,
  withStableIds,
} from "./compare";
import { evaluateStreet } from "./metrics";
import { STREET_PRESETS } from "./presets";

describe("compareMetrics & computeModeEfficiency", () => {
  it("computes positive capacity delta and faster crossing for Kaohsiung 20m redesign", () => {
    const beforeDesign = STREET_PRESETS.find((p) => p.id === "khh-20m-before")!.design;
    const afterDesign = STREET_PRESETS.find((p) => p.id === "khh-20m-after")!.design;
    const before = evaluateStreet(beforeDesign);
    const after = evaluateStreet(afterDesign);

    const delta = compareMetrics(before, after);
    expect(delta.capacityDelta).toBeGreaterThan(0);
    expect(delta.capacityPct).not.toBeNull();
    expect(delta.seniorCrossingDeltaS).toBeLessThan(0);
    expect(delta.physicalSidewalkDeltaM).toBeGreaterThan(0);
    expect(delta.warningCountDelta).toBeLessThan(0);

    const rows = computeModeEfficiency(afterDesign.segments, after);
    expect(rows).toHaveLength(4);
    const sumCapPct = rows.reduce((a, r) => a + r.capacitySharePct, 0);
    expect(sumCapPct).toBeGreaterThan(99);
    expect(sumCapPct).toBeLessThanOrEqual(101);
  });
});

describe("withStableIds", () => {
  const decoded = [
    { id: "u1", kind: "motor-lane" as const, widthM: 3 },
    { id: "u2", kind: "sidewalk" as const, widthM: 2 },
  ];

  it("keeps remembered ids in order", () => {
    expect(withStableIds(decoded, ["b", "a"]).map((s) => s.id)).toEqual(["b", "a"]);
  });

  it("falls back to positional ids when the count no longer matches", () => {
    expect(withStableIds(decoded, ["a"]).map((s) => s.id)).toEqual(["u1", "u2"]);
  });
});

describe("segment editing ops", () => {
  it("adds, resizes with clamping, moves, removes, and mirrors segments cleanly", () => {
    const initial = [
      { id: "s1", kind: "sidewalk" as const, widthM: 2.0 },
      { id: "s2", kind: "motor-lane" as const, widthM: 3.25 },
      { id: "s3", kind: "refuge-island" as const, widthM: 2.0 },
    ];

    const { segments: afterAdd, addedId } = addSegment(initial, "bike-lane-protected", 0);
    expect(afterAdd).toHaveLength(4);
    expect(afterAdd[1]?.id).toBe(addedId);

    const resized = resizeSegment(afterAdd, addedId, -10);
    expect(resized[1]?.widthM).toBe(1.25); // clamped to minWidthM

    const moved = moveSegment(resized, 1, 2);
    expect(moved[2]?.id).toBe(addedId);

    const removed = removeSegment(moved, addedId);
    expect(removed).toHaveLength(3);

    const mirrored = mirrorLeftHalf([
      { id: "a", kind: "sidewalk", widthM: 2.5 },
      { id: "b", kind: "motor-lane", widthM: 3.0 },
      { id: "c", kind: "refuge-island", widthM: 2.0 },
      { id: "d", kind: "motor-lane", widthM: 3.5 },
      { id: "e", kind: "marked-sidewalk", widthM: 1.5 },
    ]);
    expect(mirrored.map((s) => [s.kind, s.widthM])).toEqual([
      ["sidewalk", 2.5],
      ["motor-lane", 3.0],
      ["refuge-island", 2.0],
      ["motor-lane", 3.0],
      ["sidewalk", 2.5],
    ]);
  });

  it("flips explicit directions when mirroring, and can clear them again", () => {
    const left = [
      { id: "a", kind: "motor-lane" as const, widthM: 3, direction: "down" as const },
      { id: "b", kind: "motor-lane" as const, widthM: 3 },
    ];
    expect(mirrorLeftHalf(left).map((s) => s.direction)).toEqual(["down", "up"]);
    expect(setSegmentDirection(left, "b", "bi")[1]?.direction).toBe("bi");
    expect(setSegmentDirection(left, "a", null)[0]).toEqual({
      id: "a",
      kind: "motor-lane",
      widthM: 3,
    });
  });
});

function metricsFor(sidewalkM: number) {
  return evaluateStreet({
    name: "t",
    rowWidthM: 20,
    segments: [
      ...(sidewalkM > 0 ? [{ id: "a", kind: "sidewalk" as const, widthM: sidewalkM }] : []),
      { id: "b", kind: "motor-lane" as const, widthM: 3 },
    ],
  });
}

function sidewalkTile(before: number, after: number) {
  return buildDeltaTiles(metricsFor(before), metricsFor(after), zh).find((t) => t.id === "sidewalk")!;
}

describe("sidewalk percentage and delta tiles", () => {
  it("shows the percentage change", () => {
    expect(compareMetrics(metricsFor(2), metricsFor(3)).physicalSidewalkPct).toBe(50);
    expect(sidewalkTile(2, 3).detail).toBe("+50% · 2m → 3m");
  });

  it("never invents a percentage from a zero baseline", () => {
    expect(compareMetrics(metricsFor(0), metricsFor(3)).physicalSidewalkPct).toBeNull();
    expect(sidewalkTile(0, 3)).toMatchObject({ value: "+3m", detail: "原本沒有 · 0m → 3m" });
    expect(sidewalkTile(0, 0).detail).toBe("原本沒有，目前也沒有");
  });
});
