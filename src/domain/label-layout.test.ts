import { describe, expect, it } from "vitest";
import { en } from "../i18n/en";
import { ja } from "../i18n/ja";
import { zh } from "../i18n/zh";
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
  const bike = zh.segments["bike-lane-protected"];
  const lines = (width: number) => fitSegmentName(bike, width, 10).lines;

  it("goes from full name to short name to one character per line", () => {
    expect(lines(63)).toEqual(["實體自行車道"]);
    expect(lines(62)).toEqual(["自行車道"]);
    expect(lines(42)).toEqual(["自", "行", "車", "道"]);
    expect(lines(9)).toEqual([]);
  });

  it("rotates whole Latin words instead of stacking letters", () => {
    const text = en.segments["bike-lane-protected"];
    expect(fitSegmentName(text, 14, 10)).toEqual({ lines: [text.short], rotated: true });
    expect(fitSegmentName(text, 9, 10).lines).toEqual([]);
  });

  it("keeps short names unique, and CJK ones at most four characters without ー", () => {
    for (const dict of [zh, en, ja]) {
      const names = Object.values(dict.segments).map((text) => text.short);
      expect(new Set(names).size).toBe(names.length);
    }
    for (const dict of [zh, ja]) {
      for (const { short } of Object.values(dict.segments)) {
        expect(short.length).toBeLessThanOrEqual(4);
        expect(short).not.toContain("ー");
      }
    }
  });
});
