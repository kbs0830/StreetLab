import { describe, expect, it } from "vitest";
import { SEGMENT_CATALOG } from "./catalog";
import { fitSegmentName, staggerLabels } from "./label-layout";

const row = (count: number, pitch: number, width: number) =>
  Array.from({ length: count }, (_, i) => ({ center: i * pitch, width }));

describe("staggerLabels", () => {
  it("keeps one line when there is room", () => {
    expect(staggerLabels(row(3, 50, 30), 3)).toEqual([0, 0, 0]);
  });

  it("alternates levels for crowded neighbours", () => {
    expect(staggerLabels(row(4, 18, 30), 3)).toEqual([0, 1, 0, 1]);
  });

  it("drops a label instead of drawing it over another one", () => {
    expect(staggerLabels(row(4, 5, 30), 3)).toEqual([0, 1, 2, null]);
  });
});

describe("fitSegmentName", () => {
  const bike = SEGMENT_CATALOG["bike-lane-protected"];

  it("goes from full name to short name to one character per line", () => {
    expect(fitSegmentName(bike, 63, 10)).toEqual(["實體自行車道"]);
    expect(fitSegmentName(bike, 62, 10)).toEqual(["自行車道"]);
    expect(fitSegmentName(bike, 42, 10)).toEqual(["自", "行", "車", "道"]);
    expect(fitSegmentName(bike, 9, 10)).toEqual([]);
  });

  it("keeps every short name unique and at most four characters", () => {
    const names = Object.values(SEGMENT_CATALOG).map((spec) => spec.shortZh);
    expect(new Set(names).size).toBe(names.length);
    expect(Math.max(...names.map((name) => name.length))).toBeLessThanOrEqual(4);
  });
});
