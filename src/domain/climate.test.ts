import { describe, expect, it } from "vitest";
import { evaluateClimate } from "./climate";
import { compareMetrics } from "./compare";
import { evaluateStreet } from "./metrics";
import type { SegmentKind, StreetDesign } from "./types";

type Lane = readonly [SegmentKind, number];

function street(lanes: readonly Lane[], rowWidthM = 20): StreetDesign {
  return {
    name: "climate",
    rowWidthM,
    segments: lanes.map(([kind, widthM], i) => ({ id: `s${i}`, kind, widthM })),
  };
}

describe("shade", () => {
  it("counts arcades as fully covered", () => {
    expect(evaluateClimate(street([["arcade", 2.5], ["motor-lane", 3]])).shadePct).toBe(100);
  });

  it("casts a 2 m crown from the centre of a planting strip onto neighbours", () => {
    // 設施帶中心在 4.5，樹冠涵蓋 2.5–6.5；人行道 0–4 只有 1.5 m 在樹下
    const result = evaluateClimate(street([["sidewalk", 4], ["buffer", 1], ["motor-lane", 3]]));
    expect(result.shadedWidthM).toBe(1.5);
    expect(result.shadePct).toBe(37.5);
    expect(result.shade).toEqual([{ fromM: 2.5, toM: 6.5 }]);
  });

  it("does not count overlapping crowns or covered arcades twice", () => {
    const result = evaluateClimate(
      street([["buffer", 0.75], ["sidewalk", 1], ["buffer", 0.75]]),
    );
    expect(result.shadePct).toBe(100);
    expect(result.shadedWidthM).toBe(1);
    const arcade = evaluateClimate(street([["arcade", 2], ["buffer", 1]]));
    expect(arcade.shadedWidthM).toBe(2);
  });

  it("plants trees only from 0.75 m, including refuge islands", () => {
    expect(evaluateClimate(street([["sidewalk", 2], ["buffer", 0.5]])).shadePct).toBe(0);
    expect(evaluateClimate(street([["sidewalk", 2], ["buffer", 0.75]])).shadePct).toBeGreaterThan(0);
    expect(evaluateClimate(street([["sidewalk", 2], ["refuge-island", 1.5]])).shadePct).toBe(62.5);
  });

  it("has no shade share without pedestrian space", () => {
    expect(evaluateClimate(street([["motor-lane", 3]])).shadePct).toBeNull();
  });
});

describe("permeable share", () => {
  it("is measured against the right-of-way, leftover space counted as paved", () => {
    const result = evaluateClimate(street([["buffer", 2], ["refuge-island", 2]], 20));
    expect(result.permeablePct).toBe(15);
    expect(result.pavedPct).toBe(85);
  });

  it("stays within 0–100 when wider than the right-of-way", () => {
    const full = evaluateClimate(
      street([["buffer", 3], ["buffer", 3], ["buffer", 3]], 8),
    );
    expect(full.permeablePct).toBe(100);
    expect(full.pavedPct).toBe(0);
  });

  it("adds physical sidewalks only when they are permeable paving", () => {
    const design = street([["sidewalk", 4], ["marked-sidewalk", 2], ["motor-lane", 4]], 10);
    expect(evaluateClimate(design).permeablePct).toBe(0);
    expect(evaluateClimate(design, { permeableSidewalk: true }).permeablePct).toBe(40);
  });
});

describe("no-shade diagnostic", () => {
  const find = (lanes: readonly Lane[]) =>
    evaluateStreet(street(lanes)).diagnostics.find((d) => d.id === "no-shade");

  it("is an info note when pedestrians have neither arcade nor trees", () => {
    expect(find([["sidewalk", 2.5], ["motor-lane", 3]])?.severity).toBe("info");
    expect(find([["sidewalk", 2.5], ["buffer", 0.5]])).toBeDefined();
    expect(find([["sidewalk", 2.5], ["buffer", 0.75]])).toBeUndefined();
    expect(find([["arcade", 2.5]])).toBeUndefined();
    expect(find([["motor-lane", 3]])).toBeUndefined();
  });

  it("does not change the safety warning count of the before/after comparison", () => {
    const bare = evaluateStreet(street([["sidewalk", 2.5], ["motor-lane", 4]]));
    const shaded = evaluateStreet(street([["sidewalk", 2.5], ["buffer", 0.75], ["motor-lane", 4]]));
    expect(compareMetrics(shaded, bare).warningCountDelta).toBe(0);
  });
});
